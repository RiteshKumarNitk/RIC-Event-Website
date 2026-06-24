"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentMemberSession } from "@/lib/member-session";
import { revalidatePath } from "next/cache";
import { sendBookingConfirmation } from "./email-actions";
import { RIC_AUDITORIUM } from "@/lib/seat-layouts";
import { rateLimitServerAction } from "@/lib/rate-limit";

/**
 * Fetch full booking details for a member.
 * Verifies the member owns the booking before returning.
 */
export async function getMemberBookingDetails(
  bookingId: string
): Promise<{
  success: boolean;
  booking?: {
    id: string;
    eventId: string;
    eventName: string;
    eventDate: Date;
    total: number;
    bookingDate: Date;
    attendees: any[];
  };
  error?: string;
}> {
  try {
    const session = await getCurrentMemberSession();
    if (!session) {
      return { success: false, error: "You must be logged in as a member." };
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        eventId: true,
        eventName: true,
        eventDate: true,
        total: true,
        bookingDate: true,
        attendees: true,
        userId: true,
      },
    });

    if (!booking) {
      return { success: false, error: "Booking not found." };
    }

    // Check if this booking belongs to this member (via attendee memberId)
    const attendees = booking.attendees as any[];
    const isOwner = attendees.some((a) => String(a.memberId) === session.memberId);

    if (!isOwner) {
      return { success: false, error: "You do not have access to this booking." };
    }

    return {
      success: true,
      booking: {
        id: booking.id,
        eventId: booking.eventId,
        eventName: booking.eventName,
        eventDate: booking.eventDate,
        total: booking.total,
        bookingDate: booking.bookingDate,
        attendees,
      },
    };
  } catch (error) {
    console.error("Error fetching member booking details:", error);
    return { success: false, error: "Failed to fetch booking details." };
  }
}

/**
 * Create a member booking using the external Membership API session.
 * Members get FREE seats (total = 0, paymentStatus = FREE_MEMBER_BOOKING).
 * Max 3 seats (self + 1 family member + 1 guest).
 * Booking status = CONFIRMED, QR generated immediately.
 */
export async function createMemberBooking(
  eventId: string,
  seatIds: string[],
  guestDetails?: {
    familyMemberName?: string;
    guestName?: string;
    familyMemberPhone?: string;
    guestPhone?: string;
  }
): Promise<{ success: boolean; bookingId?: string; error?: string }> {
  try {
    rateLimitServerAction("member-booking", 5, 60_000);
    // 1. Authenticate via member-token cookie (external API session)
    const session = await getCurrentMemberSession();
    if (!session) {
      return { success: false, error: "You must be logged in as a member to book." };
    }

    // 2. Validate: max 3 seats (self + 1 family + 1 guest)
    if (seatIds.length > 3) {
      return { success: false, error: "Members can book a maximum of 3 seats (self + 1 family member + 1 guest)." };
    }

    if (seatIds.length < 1) {
      return { success: false, error: "At least one seat must be selected." };
    }

    // 3. Get event details
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, name: true, date: true, venue: true, image: true, ticketTypes: true },
    });

    if (!event) {
      return { success: false, error: "Event not found." };
    }

    // 4. Check that none of the requested seats are already booked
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

    // Also check ExternalSeatLocks (BookMyShow locked/booked seats)
    const externalLocks = await prisma.externalSeatLock.findMany({
      where: {
        eventId,
        seatId: { in: seatIds },
        status: { in: ["LOCKED", "BOOKED"] },
      },
      select: { seatId: true },
    });
    externalLocks.forEach(l => bookedSeatIds.add(l.seatId));

    const alreadyBooked = seatIds.filter((id) => bookedSeatIds.has(id));
    if (alreadyBooked.length > 0) {
      return {
        success: false,
        error: `Seats ${alreadyBooked.join(", ")} are already booked. Please select different seats.`,
      };
    }

    // 5. Create or find a User record for the member's email
    let userId: string;
    const existingUser = await prisma.user.findUnique({
      where: { email: session.email },
    });

    if (existingUser) {
      userId = existingUser.id;
    } else {
      const newUser = await prisma.user.create({
        data: {
          name: session.memberName,
          email: session.email,
          role: "USER",
        },
      });
      userId = newUser.id;
    }

    // 6. Acquire seat locks to prevent race conditions
    const lockExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.$transaction(
      seatIds.map((seatId) =>
        prisma.seatLock.upsert({
          where: { eventId_seatId: { eventId, seatId } },
          update: { userId, expiresAt: lockExpiry },
          create: { eventId, seatId, userId, expiresAt: lockExpiry },
        })
      )
    );

    // 7. Build attendees: self + optional family member + optional guest
    const blockCategoryMap = new Map<string, string>();
    for (const block of RIC_AUDITORIUM.blocks) {
      blockCategoryMap.set(block.id, block.category);
    }

    const attendees = seatIds.map((seatId, index) => {
      let attendeeName = session.memberName;
      let isMember = true;
      let registrationType: string | undefined;

      if (index === 1) {
        // Family member spot
        attendeeName = guestDetails?.familyMemberName?.trim() || "Family Member";
        isMember = false;
        registrationType = "FAMILY_MEMBER";
      } else if (index === 2) {
        // Guest spot
        attendeeName = guestDetails?.guestName?.trim() || "Guest";
        isMember = false;
        registrationType = "GUEST";
      }

      return {
        seatId,
        price: 0, // Free member booking
        attendeeName,
        memberId: session.memberId,
        isMember,
        memberIdVerified: true,
        registrationType,
      };
    });

    // 8. Create the booking with FREE_MEMBER_BOOKING status
    const booking = await prisma.booking.create({
      data: {
        userId,
        eventId: event.id,
        eventName: event.name,
        eventDate: event.date,
        attendees: attendees as any,
        total: 0,
        bookingDate: new Date(),
        bookingSource: "MEMBER",
        paymentStatus: "FREE_MEMBER_BOOKING",
        paymentInfo: {
          method: "member-free",
          status: "completed",
          memberId: session.memberId,
          memberName: session.memberName,
          memberEmail: session.email,
          subtotal: 0,
        },
      },
    });

    // 9. Release the locks
    await prisma.seatLock.deleteMany({
      where: { eventId, seatId: { in: seatIds } },
    });

    // 10. Send email confirmation
    if (session.email) {
      sendBookingConfirmation({
        email: session.email,
        name: session.memberName,
        bookingId: booking.id,
        eventName: event.name,
        eventDate: event.date.toISOString(),
        eventVenue: (event as any).venue || "RIC Jaipur",
        attendees: attendees.map((a) => ({
          name: a.attendeeName,
          seat: a.seatId,
          price: 0,
        })),
        total: 0,
        qrData: JSON.stringify({
          bookingId: booking.id,
          eventName: event.name,
          user: session.email,
          seats: seatIds.join(", "),
        }),
      }).catch((err) => {
        console.error("Failed to send email confirmation:", err);
      });
    }

    revalidatePath(`/events/${eventId}/seats`);
    revalidatePath(`/member/events/${eventId}`);

    return { success: true, bookingId: booking.id };
  } catch (error: any) {
    console.error("Error creating member booking:", error);
    if (error?.message?.includes("Rate limit")) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to create booking. Please try again." };
  }
}
