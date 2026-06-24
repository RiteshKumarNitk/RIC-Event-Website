"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { RIC_AUDITORIUM } from "@/lib/seat-layouts";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server-auth";
import { auth } from "@/auth";
import { rateLimitServerAction } from "@/lib/rate-limit";

// Extract member-only seat block prefixes from the auditorium layout
const MEMBER_ONLY_PREFIXES: string[] = RIC_AUDITORIUM.blocks
  .filter(b => b.membersOnly && b.id)
  .map(b => b.id + "-");

function isMemberOnlySeat(seatId: string): boolean {
  return MEMBER_ONLY_PREFIXES.some(p => seatId.startsWith(p));
}

// --- Zod Schemas ---
const attendeeSchema = z.object({
  seatId: z.string().optional(), // Optional for registration-based events
  price: z.number().min(0),
  attendeeName: z.string().min(1, "Attendee name is required"),
  memberId: z.string().optional(),
  isMember: z.boolean().default(false),
  memberIdVerified: z.boolean().default(false),
  registrationType: z.enum(["MEMBER", "FAMILY_MEMBER", "GUEST"]).optional(),
});

const createBookingSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  eventId: z.string().min(1, "Event ID is required"),
  eventName: z.string().min(1, "Event name is required"),
  eventDate: z.string().min(1, "Event date is required"),
  attendees: z.array(attendeeSchema).min(1, "At least one attendee is required"),
  total: z.number().min(0, "Total must be non-negative"),
  paymentInfo: z.any().optional(),
  bookingSource: z.enum(["MEMBER", "PUBLIC", "BOOKMYSHOW", "ADMIN"]).optional().default("PUBLIC"),
});

// Seat lock TTL in milliseconds (10 minutes)
const SEAT_LOCK_TTL_MS = 10 * 60 * 1000;

export async function createBooking(data: any) {
  try {
    rateLimitServerAction("booking", 10, 60_000);
    // Zod validation
    const parsed = createBookingSchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.errors[0].message };
    }
    const validated = parsed.data;
    const { userId, eventId, attendees, bookingSource } = validated;

    // Get event to check mode
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { eventMode: true, capacity: true, registeredCount: true },
    });

    if (!event) {
      return { success: false, error: "Event not found" };
    }

    const isRegistrationBased = event.eventMode === "REGISTRATION_BASED";

    if (isRegistrationBased) {
      // --- REGISTRATION_BASED Flow ---
      // Check capacity
      if (event.capacity && event.registeredCount + attendees.length > event.capacity) {
        return {
          success: false,
          error: `Sorry, this event is full. Only ${event.capacity - event.registeredCount} registrations remaining.`,
        };
      }

      // Create booking (no seat locking needed)
      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId,
          eventName: validated.eventName,
          eventDate: new Date(validated.eventDate),
          attendees: validated.attendees as any,
          total: validated.total,
          bookingDate: new Date(),
          paymentInfo: (validated.paymentInfo as any) || null,
          bookingSource: bookingSource || "PUBLIC",
        },
      });

      // Increment registered count
      await prisma.event.update({
        where: { id: eventId },
        data: { registeredCount: { increment: attendees.length } },
      });

      revalidatePath(`/events/${eventId}`);
      revalidatePath(`/member/events/${eventId}`);

      return { success: true, bookingId: booking.id };
    }

    // --- SEAT_BASED Flow ---
    // Verify member-only seat access via external member ID in the attendees
    const hasMemberOnlySeat = attendees.some((a) => a.seatId && isMemberOnlySeat(a.seatId));
    if (hasMemberOnlySeat) {
      const unverifiedMemberOnlySeats = attendees.filter(
        (a) => a.seatId && isMemberOnlySeat(a.seatId) && !(a.isMember && a.memberIdVerified)
      );
      if (unverifiedMemberOnlySeats.length > 0) {
        return { success: false, error: "You must be a verified RIC member to book member-exclusive seats. Please log in as a member first." };
      }
    }

    // --- Atomic seat lock check ---
    // 1. Clean up expired locks
    await prisma.seatLock.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    // 1.5 Check ExternalSeatLocks (BookMyShow locked/booked seats)
    const externalLocks = await prisma.externalSeatLock.findMany({
      where: {
        eventId,
        seatId: { in: seatIds },
        status: { in: ["LOCKED", "BOOKED"] },
      },
      select: { seatId: true },
    });
    if (externalLocks.length > 0) {
      return {
        success: false,
        error: `Seats ${externalLocks.map(l => l.seatId).join(", ")} are externally locked (BookMyShow). Please select different seats.`,
      };
    }

    // 2. Check if any requested seats are already locked by another user
    const seatIds = attendees.map((a) => a.seatId).filter(Boolean) as string[];
    if (seatIds.length === 0) {
      return { success: false, error: "No seats selected for a seat-based event." };
    }

    const existingLocks = await prisma.seatLock.findMany({
      where: {
        eventId,
        seatId: { in: seatIds },
        userId: { not: userId },
      },
      select: { seatId: true },
    });

    if (existingLocks.length > 0) {
      return {
        success: false,
        error: `Seats ${existingLocks.map(l => l.seatId).join(", ")} are currently being booked by another user. Please try again in a moment.`,
      };
    }

    // 3. Check if seats are already booked
    const existingBookings = await prisma.booking.findMany({
      where: { eventId },
      select: { attendees: true },
    });
    const bookedSeatIds = new Set<string>();
    for (const booking of existingBookings) {
      const atts = booking.attendees as any[];
      if (Array.isArray(atts)) {
        for (const a of atts) {
          if (a.seatId) bookedSeatIds.add(a.seatId);
        }
      }
    }
    const alreadyBooked = seatIds.filter((id) => bookedSeatIds.has(id));
    if (alreadyBooked.length > 0) {
      return {
        success: false,
        error: `Seats ${alreadyBooked.join(", ")} are already booked. Please select different seats.`,
      };
    }

    // 3.5 Check SeatReservations
    const reservations = await prisma.seatReservation.findMany({
      where: { eventId, seatId: { in: seatIds }, status: { in: ["RESERVED", "CONFIRMED"] } }
    });
    
    if (reservations.length > 0) {
      for (const res of reservations) {
        const matchingAttendee = attendees.find((a: any) => a.seatId === res.seatId);
        if (!matchingAttendee || !matchingAttendee.isMember || String(matchingAttendee.memberId) !== String(res.memberId)) {
           return { success: false, error: `Seat ${res.seatId} is reserved for another member.` };
        }
      }
    }

    // 4. Acquire locks for the seats (upsert to handle re-tries)
    const lockExpiry = new Date(Date.now() + SEAT_LOCK_TTL_MS);
    await prisma.$transaction(
      seatIds.map((seatId) =>
        prisma.seatLock.upsert({
          where: { eventId_seatId: { eventId, seatId } },
          update: { userId, expiresAt: lockExpiry },
          create: { eventId, seatId, userId, expiresAt: lockExpiry },
        })
      )
    );

    // 5. Create the booking
    const booking = await prisma.booking.create({
      data: {
        userId,
        eventId,
        eventName: validated.eventName,
        eventDate: new Date(validated.eventDate),
        attendees: validated.attendees as any,
        total: validated.total,
        bookingDate: new Date(),
        paymentInfo: (validated.paymentInfo as any) || null,
        bookingSource: bookingSource || "PUBLIC",
        paymentStatus: bookingSource === "MEMBER" ? "FREE_MEMBER_BOOKING" : null,
      },
    });

    // 6. Release the locks (seats are now in the booking)
    await prisma.seatLock.deleteMany({
      where: { eventId, seatId: { in: seatIds } },
    });
    
    // Revalidate the seating page so the new booked seats show up immediately
    revalidatePath(`/events/${eventId}/seats`);
    
    return { success: true, bookingId: booking.id };
  } catch (error: any) {
    console.error("Error creating booking:", error);
    if (error?.message?.includes("Rate limit")) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create booking" };
  }
}

export async function getBookedSeats(eventId: string) {
  try {
    const [bookings, blockedSeats, reservations] = await Promise.all([
      prisma.booking.findMany({
        where: { eventId },
        select: { attendees: true }
      }),
      prisma.blockedSeat.findMany({
        where: { eventId },
        select: { seatId: true }
      }),
      prisma.seatReservation.findMany({
        where: {
          eventId,
          status: { in: ["RESERVED", "CONFIRMED"] },
        },
        select: { seatId: true, memberId: true, memberName: true },
      }),
    ]);
    
    const seatIds = new Set<string>();
    const reservedMap = new Map<string, { memberId: number; memberName: string }>();
    
    // Add all booked seats
    bookings.forEach(booking => {
      const attendees = booking.attendees as any[];
      if (Array.isArray(attendees)) {
        attendees.forEach(a => {
          if (a.seatId) seatIds.add(a.seatId);
        });
      }
    });
    
    // Add all admin-blocked seats
    blockedSeats.forEach(bs => seatIds.add(bs.seatId));
    
    // Add all reserved seats (shown as unavailable to non-members, but available to the reserving member)
    reservations.forEach(r => {
      reservedMap.set(r.seatId, { memberId: r.memberId, memberName: r.memberName });
    });
    
    return {
      success: true,
      seatIds: Array.from(seatIds),
      reservedSeats: Object.fromEntries(reservedMap),
    };
  } catch (error) {
    console.error("Error fetching booked seats:", error);
    return { success: false, error: "Failed to fetch booked seats" };
  }
}

export async function getUserBookings(_userId?: string) {
  try {
    // ALWAYS get the authenticated user from the server session — never trust client params
    const session = await auth();
    const sessionUserId = session?.user?.id;

    if (!sessionUserId || typeof sessionUserId !== "string") {
      return { success: false, error: "You must be logged in to view your bookings." };
    }

    // If the caller passed a userId, verify it matches the session (backward compat)
    if (_userId && _userId !== sessionUserId) {
      return { success: false, error: "Unauthorized: you can only view your own bookings." };
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: sessionUserId },
      orderBy: { bookingDate: "desc" }
    });
    
    return { success: true, bookings };
  } catch (error) {
    console.error("Error fetching user bookings:", error);
    return { success: false, error: "Failed to fetch user bookings" };
  }
}

export async function getEventBookings(eventId: string) {
  try {
    await requireAdminSession();
    const bookings = await prisma.booking.findMany({
      where: { eventId },
      include: { user: true },
      orderBy: { bookingDate: "desc" }
    });
    
    return { success: true, bookings };
  } catch (error) {
    console.error("Error fetching event bookings:", error);
    return { success: false, error: "Failed to fetch event bookings" };
  }
}

export async function getAdminStats() {
  try {
    await requireAdminSession();
    const bookings = await prisma.booking.findMany({
      select: { total: true }
    });
    const totalRevenue = bookings.reduce((acc, booking) => acc + booking.total, 0);
    const totalBookings = await prisma.booking.count();
    const totalUsers = await prisma.user.count();
    
    return { success: true, stats: { totalRevenue, totalUsers, totalBookings } };
  } catch (error) {
    console.error("Error fetching admin stats:", error);
    return { success: false, error: "Failed to fetch admin stats" };
  }
}

export async function getAllUsers() {
  try {
    await requireAdminSession();
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true },
    });
    return { success: true, users };
  } catch (error) {
    console.error("Error fetching all users:", error);
    return { success: false, error: "Failed to fetch users" };
  }
}

// --- REGISTRATION_BASED Helpers ---

export async function getEventRegistrationStatus(eventId: string) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: {
        eventMode: true,
        capacity: true,
        registeredCount: true,
        memberRegistrationQuota: true,
        publicRegistrationQuota: true,
      },
    });

    if (!event || event.eventMode !== "REGISTRATION_BASED") {
      return { success: true, isRegistrationBased: false };
    }

    const remainingCapacity = event.capacity
      ? Math.max(0, event.capacity - event.registeredCount)
      : null;

    return {
      success: true,
      isRegistrationBased: true,
      capacity: event.capacity,
      registeredCount: event.registeredCount,
      remainingCapacity,
      memberRegistrationQuota: event.memberRegistrationQuota,
      publicRegistrationQuota: event.publicRegistrationQuota,
    };
  } catch (error) {
    console.error("Error fetching registration status:", error);
    return { success: false, error: "Failed to fetch registration status" };
  }
}

export async function checkEventCapacity(eventId: string) {
  try {
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { capacity: true, registeredCount: true, eventMode: true },
    });

    if (!event || event.eventMode !== "REGISTRATION_BASED") {
      return { success: true, hasCapacity: true };
    }

    const remaining = event.capacity
      ? Math.max(0, event.capacity - event.registeredCount)
      : null;

    return {
      success: true,
      hasCapacity: remaining === null || remaining > 0,
      remaining,
      totalCapacity: event.capacity,
    };
  } catch (error) {
    console.error("Error checking capacity:", error);
    return { success: false, error: "Failed to check capacity" };
  }
}
