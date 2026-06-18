"use server";

import { prisma } from "@/lib/prisma";

export async function getBookingByQrData(qrData: string) {
  try {
    let parsed: any;
    try {
      parsed = JSON.parse(qrData);
    } catch {
      return { success: false, error: "Invalid QR code format." };
    }

    const { bookingId } = parsed;
    if (!bookingId) {
      return { success: false, error: "Invalid QR code: missing booking ID." };
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: { select: { name: true, email: true } } },
    });

    if (!booking) {
      return { success: false, error: "Booking not found." };
    }

    const event = await prisma.event.findUnique({
      where: { id: booking.eventId },
      select: { name: true, venue: true, location: true, category: true, date: true },
    });

    const checkIns = await prisma.checkIn.findMany({
      where: { bookingId: booking.id },
      select: { seatId: true, checkedInAt: true },
    });

    const checkedInSeats = new Set(checkIns.map((c) => c.seatId));

    const attendeesRaw = booking.attendees as any[];

    // Look up member details for attendees with verified member IDs
    const memberIds = attendeesRaw
      .filter((a) => a.isMember && a.memberId)
      .map((a) => parseInt(a.memberId, 10))
      .filter((id) => !isNaN(id));

    const members = memberIds.length > 0
      ? await prisma.member.findMany({
          where: { memberId: { in: memberIds } },
          select: { memberId: true, name: true, categoryType: true },
        })
      : [];

    const memberMap = new Map(members.map((m) => [m.memberId, m]));

    const attendees = attendeesRaw.map((a) => {
      const memberInfo = a.isMember && a.memberId ? memberMap.get(parseInt(a.memberId, 10)) : null;
      return {
        ...a,
        memberName: memberInfo?.name || null,
        memberCategory: memberInfo?.categoryType || null,
        checkedIn: checkedInSeats.has(a.seatId),
        checkedInAt: checkIns.find((c) => c.seatId === a.seatId)?.checkedInAt || null,
      };
    });

    return {
      success: true,
      booking: {
        id: booking.id,
        eventId: booking.eventId,
        eventName: booking.eventName,
        eventDate: booking.eventDate.toISOString(),
        eventVenue: event?.venue || null,
        eventLocation: event?.location || null,
        eventCategory: event?.category || null,
        total: booking.total,
        bookingDate: booking.bookingDate.toISOString(),
        user: booking.user,
        attendees,
        allCheckedIn: attendees.every((a: any) => a.checkedIn),
      },
    };
  } catch (error) {
    console.error("Error looking up booking:", error);
    return { success: false, error: "Failed to look up booking." };
  }
}

export async function checkInAttendee(bookingId: string, seatId: string, attendeeName: string, eventId: string, checkedBy?: string) {
  try {
    const existing = await prisma.checkIn.findUnique({
      where: { bookingId_seatId: { bookingId, seatId } },
    });
    if (existing) {
      return { success: true, message: "Already checked in.", checkedInAt: existing.checkedInAt.toISOString() };
    }

    await prisma.checkIn.create({
      data: { bookingId, eventId, seatId, attendeeName, checkedBy },
    });

    return { success: true, message: "Check-in successful." };
  } catch (error) {
    console.error("Error checking in:", error);
    return { success: false, error: "Failed to check in." };
  }
}

export async function checkInAllAttendees(bookingId: string, eventId: string, attendees: { seatId: string; attendeeName: string }[], checkedBy?: string) {
  const results = await Promise.allSettled(
    attendees.map((a) =>
      prisma.checkIn.upsert({
        where: { bookingId_seatId: { bookingId, seatId: a.seatId } },
        update: {},
        create: { bookingId, eventId, seatId: a.seatId, attendeeName: a.attendeeName, checkedBy },
      })
    )
  );

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  const failed = results.filter((r) => r.status === "rejected").length;

  if (failed > 0) {
    console.error("Some check-ins failed:", results.filter(r => r.status === "rejected").map(r => (r as PromiseRejectedResult).reason));
    return { success: failed < attendees.length, message: `${succeeded} of ${attendees.length} checked in (${failed} failed).` };
  }

  return { success: true, message: `${succeeded} of ${attendees.length} checked in.` };
}

export async function getCheckedInCount(eventId: string) {
  try {
    const count = await prisma.checkIn.count({ where: { eventId } });
    const totalBookings = await prisma.booking.count({ where: { eventId } });
    const totalAttendees = (await prisma.booking.findMany({ where: { eventId }, select: { attendees: true } }))
      .reduce((acc, b) => acc + (Array.isArray(b.attendees) ? b.attendees.length : 0), 0);
    return { success: true, stats: { checkedIn: count, totalBookings, totalAttendees } };
  } catch (error) {
    console.error("Error fetching check-in stats:", error);
    return { success: false, error: "Failed to fetch stats." };
  }
}

export type CheckInRecord = {
  id: string;
  seatId: string;
  attendeeName: string;
  checkedInAt: string;
  checkedBy: string | null;
  bookingId: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  eventVenue: string | null;
  eventCategory: string | null;
  bookingUser: string | null;
  bookingEmail: string | null;
  totalAttendeesInBooking: number;
};

export async function getCheckInRecords(eventId?: string) {
  try {
    const whereClause: any = {};
    if (eventId && eventId !== "all") {
      whereClause.eventId = eventId;
    }

    const checkIns = await prisma.checkIn.findMany({
      where: whereClause,
      orderBy: { checkedInAt: "desc" },
    });

    if (checkIns.length === 0) {
      return { success: true, records: [], summary: { totalCheckedIn: 0, totalEvents: 0, totalUniqueBookings: 0 } };
    }

    // Gather unique event IDs and booking IDs
    const eventIds = [...new Set(checkIns.map((c) => c.eventId))];
    const bookingIds = [...new Set(checkIns.map((c) => c.bookingId))];

    // Fetch events
    const events = await prisma.event.findMany({
      where: { id: { in: eventIds } },
      select: { id: true, name: true, date: true, venue: true, category: true },
    });
    const eventMap = new Map(events.map((e) => [e.id, e]));

    // Fetch bookings (for user info and total attendees)
    const bookings = await prisma.booking.findMany({
      where: { id: { in: bookingIds } },
      select: { id: true, userId: true, attendees: true },
    });
    const bookingMap = new Map(bookings.map((b) => [b.id, b]));

    // Fetch users from bookings
    const userIds = [...new Set(bookings.map((b) => b.userId).filter(Boolean))];
    const users = userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, email: true },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const records: CheckInRecord[] = checkIns.map((ci) => {
      const event = eventMap.get(ci.eventId);
      const booking = bookingMap.get(ci.bookingId);
      const user = booking ? userMap.get(booking.userId) : null;
      const totalAttendees = booking && Array.isArray(booking.attendees) ? booking.attendees.length : 1;

      return {
        id: ci.id,
        seatId: ci.seatId,
        attendeeName: ci.attendeeName,
        checkedInAt: ci.checkedInAt.toISOString(),
        checkedBy: ci.checkedBy,
        bookingId: ci.bookingId,
        eventId: ci.eventId,
        eventName: event?.name || ci.eventId,
        eventDate: event?.date.toISOString() || "",
        eventVenue: event?.venue || null,
        eventCategory: event?.category || null,
        bookingUser: user?.name || null,
        bookingEmail: user?.email || null,
        totalAttendeesInBooking: totalAttendees,
      };
    });

    const uniqueBookings = new Set(checkIns.map((c) => c.bookingId));

    return {
      success: true,
      records,
      summary: {
        totalCheckedIn: checkIns.length,
        totalEvents: eventIds.length,
        totalUniqueBookings: uniqueBookings.size,
      },
    };
  } catch (error) {
    console.error("Error fetching check-in records:", error);
    return { success: false, error: "Failed to fetch check-in records." };
  }
}

export async function getEventCheckInSummary() {
  try {
    const events = await prisma.event.findMany({
      select: { id: true, name: true, date: true, venue: true, category: true },
      orderBy: { date: "desc" },
    });

    if (events.length === 0) {
      return { success: true, events: [] };
    }

    const eventIds = events.map((e) => e.id);

    // Batch: count check-ins per event using grouped query
    const checkInCounts = await prisma.checkIn.groupBy({
      by: ["eventId"],
      where: { eventId: { in: eventIds } },
      _count: { id: true },
    });
    const checkInMap = new Map(checkInCounts.map((c) => [c.eventId, c._count.id]));

    // Batch: fetch all bookings for these events at once
    const allBookings = await prisma.booking.findMany({
      where: { eventId: { in: eventIds } },
      select: { eventId: true, attendees: true },
    });

    // Compute total attendees per event
    const attendeesPerEvent = new Map<string, number>();
    for (const b of allBookings) {
      const count = Array.isArray(b.attendees) ? b.attendees.length : 0;
      attendeesPerEvent.set(b.eventId, (attendeesPerEvent.get(b.eventId) || 0) + count);
    }

    const summary = events.map((event) => {
      const checkedIn = checkInMap.get(event.id) || 0;
      const totalAttendees = attendeesPerEvent.get(event.id) || 0;
      return {
        eventId: event.id,
        eventName: event.name,
        eventDate: event.date.toISOString(),
        eventVenue: event.venue,
        eventCategory: event.category,
        checkedIn,
        totalAttendees,
        percentage: totalAttendees > 0 ? Math.round((checkedIn / totalAttendees) * 100) : 0,
      };
    });

    return { success: true, events: summary };
  } catch (error) {
    console.error("Error fetching event check-in summary:", error);
    return { success: false, error: "Failed to fetch summary." };
  }
}
