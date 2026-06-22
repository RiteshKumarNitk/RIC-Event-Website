"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentMember } from "@/lib/auth-helpers";
import { revalidatePath } from "next/cache";
import { sendBookingConfirmation } from "./email-actions";
import { RIC_AUDITORIUM } from "@/lib/seat-layouts";

/**
 * Creates a booking for an authenticated member (reads member-token JWT cookie).
 * Members get tickets at configurable member prices (default ₹0).
 * Supports multiple seats per booking. Members can book again for the same event
 * (only the duplicate seat-level check applies, not per-event).
 */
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
    const currentMember = await getCurrentMember();
    if (!currentMember) {
      return { success: false, error: "You must be logged in as a member." };
    }

    const member = await prisma.member.findUnique({
      where: { memberId: currentMember.memberId },
      select: { id: true, userId: true },
    });
    if (!member) {
      return { success: false, error: "Member record not found." };
    }

    // Find the booking and verify ownership
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      return { success: false, error: "Booking not found." };
    }

    // Check if this booking belongs to this member (via userId or attendee memberId)
    const attendees = booking.attendees as any[];
    const isOwner =
      booking.userId === member.userId ||
      attendees.some((a) => a.memberId === String(currentMember.memberId));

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

export async function createMemberBooking(
  eventId: string,
  seatIds: string[],
  showtime?: string,
  guestDetails?: { name: string; phone?: string; email?: string }
): Promise<{ success: boolean; bookingId?: string; error?: string }> {
  try {
    // 1. Authenticate via member-token cookie
    const currentMember = await getCurrentMember();
    if (!currentMember) {
      return { success: false, error: "You must be logged in as a member to book." };
    }

    // 2. Look up the full member record from DB
    const member = await prisma.member.findUnique({
      where: { memberId: currentMember.memberId },
      select: {
        id: true,
        memberId: true,
        name: true,
        email: true,
        userId: true,
      },
    });

    if (!member) {
      return { success: false, error: "Member record not found." };
    }

    // 3. Ensure we have a website User record linked to this member
    let userId = member.userId;
    if (!userId) {
      const newUser = await prisma.user.create({
        data: {
          name: member.name,
          email: member.email,
          role: "USER",
        },
      });
      userId = newUser.id;
      await prisma.member.update({
        where: { id: member.id },
        data: { userId: newUser.id },
      });
    }

    // 4. Get event details (including ticketTypes for member pricing)
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, name: true, date: true, venue: true, image: true, ticketTypes: true },
    });

    if (!event) {
      return { success: false, error: "Event not found." };
    }

    // 5. Check that none of the requested seats are already booked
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

    // Validate: max 2 seats per member booking
    if (seatIds.length > 2) {
      return { success: false, error: "Members can book a maximum of 2 seats (self + 1 guest)." };
    }

    // Validate guest details are provided when booking 2 seats
    if (seatIds.length === 2 && (!guestDetails || !guestDetails.name || !guestDetails.name.trim())) {
      return { success: false, error: "Please provide guest details for the second seat." };
    }

    // ─── Multi-seat support: max 2 seats (self + 1 guest) ───
    // Members can book up to 2 seats per event (the seat-level check above
    // prevents double-booking the same seat).

    // 6. Acquire seat locks to prevent race conditions
    const lockExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.$transaction(
      seatIds.map((seatId) =>
        prisma.seatLock.upsert({
          where: { eventId_seatId: { eventId, seatId } },
          update: { userId: userId as string, expiresAt: lockExpiry },
          create: { eventId, seatId, userId: userId as string, expiresAt: lockExpiry },
        })
      )
    );

    // 7. Extract event ticketTypes for member pricing
    const ticketTypes = (event.ticketTypes as any[]) || [];

    // Build a lookup: blockId → seat category (e.g. "FLW" → "Standard", "FRW" → "VIP")
    const blockCategoryMap = new Map<string, string>();
    for (const block of RIC_AUDITORIUM.blocks) {
      blockCategoryMap.set(block.id, block.category);
    }

    // 8. Build attendees — use configurable member price per seat category
    const attendees = seatIds.map((seatId, index) => {
      // Resolve category: map block prefix (e.g. "FLW") to category (e.g. "Standard")
      const blockPrefix = seatId.split('-')[0];
      const category = blockCategoryMap.get(blockPrefix) || blockPrefix;
      const ticketType = ticketTypes.find((t: any) => t.type === category);
      const memberPrice = ticketType?.memberPrice ?? 0;
      const isGuest = index === 1 && seatIds.length === 2;
      return {
        seatId,
        price: memberPrice,
        attendeeName: isGuest ? guestDetails!.name.trim() : member.name,
        memberId: String(member.memberId),
        isMember: !isGuest,
        memberIdVerified: true,
        ...(isGuest && guestDetails ? {
          guestPhone: guestDetails.phone?.trim() || undefined,
          guestEmail: guestDetails.email?.trim() || undefined,
        } : {}),
      };
    });
    const totalAmount = attendees.reduce((sum, a) => sum + a.price, 0);

    // 9. Create the booking
    const booking = await prisma.booking.create({
      data: {
        userId,
        eventId: event.id,
        eventName: event.name,
        eventDate: event.date,
        attendees: attendees as any,
        total: totalAmount,
        bookingDate: new Date(),
        paymentInfo: {
          method: totalAmount === 0 ? "member-benefit" : "member-paid",
          status: totalAmount === 0 ? "completed" : "pending",
          memberId: member.memberId,
          memberName: member.name,
          subtotal: totalAmount,
        },
      },
    });

    // 9. Create CONFIRMED SeatReservation records so seats appear in admin reservations panel
    // (uses upsert to handle the [eventId, seatId] unique constraint gracefully)
    const reservationExpiry = new Date(event.date.getTime() + 24 * 60 * 60 * 1000); // expire 24h after event
    await prisma.$transaction(
      seatIds.map((seatId) =>
        prisma.seatReservation.upsert({
          where: { eventId_seatId: { eventId, seatId } },
          update: { status: "CONFIRMED", memberId: member.memberId, memberName: member.name },
          create: {
            eventId,
            seatId,
            memberId: member.memberId,
            memberName: member.name,
            guestCount: seatIds.length > 1 ? 1 : 0,
            status: "CONFIRMED",
            expiresAt: reservationExpiry,
          },
        })
      )
    );

    // 10. Release the locks
    await prisma.seatLock.deleteMany({
      where: { eventId, seatId: { in: seatIds } },
    });

    // 10. Send email confirmation
    if (member.email) {
      sendBookingConfirmation({
        email: member.email,
        name: member.name,
        bookingId: booking.id,
        eventName: event.name,
        eventDate: event.date.toISOString(),
        eventVenue: (event as any).venue || "RIC Jaipur",
        attendees: attendees.map((a) => ({
          name: a.attendeeName,
          seat: a.seatId,
          price: a.price,
        })),
        total: totalAmount,
        qrData: JSON.stringify({
          bookingId: booking.id,
          eventName: event.name,
          user: member.email,
          seats: seatIds.join(", "),
        }),
      }).catch((err) => {
        console.error("Failed to send email confirmation:", err);
      });
    }

    // 11. Revalidate paths
    revalidatePath(`/events/${eventId}/seats`);
    revalidatePath(`/member/events/${eventId}`);

    return { success: true, bookingId: booking.id };
  } catch (error) {
    console.error("Error creating member booking:", error);
    return { success: false, error: "Failed to create booking. Please try again." };
  }
}


