"use server";

import { prisma } from "@/lib/prisma";

export interface MemberBookingRecord {
  bookingId: string;
  eventName: string;
  eventDate: Date;
  memberId: string;       // External member ID (e.g. "RIC12345")
  memberName: string;
  seatCount: number;
  bookingDate: Date;
  bookingSource: string;  // MEMBER, PUBLIC, BOOKMYSHOW, ADMIN
  paymentStatus: string | null; // FREE_MEMBER_BOOKING or null
}

export interface FilterOptions {
  eventId?: string;
  category?: string;
  timeFilter?: "all" | "upcoming" | "past";
}

function buildWhereClause(options: FilterOptions) {
  const where: any = {};
  
  if (options.eventId && options.eventId !== "all") {
    where.eventId = options.eventId;
  }
  
  const eventWhere: any = {};
  if (options.category && options.category !== "all") {
    eventWhere.category = options.category;
  }
  
  if (options.timeFilter === "upcoming") {
    eventWhere.date = { gte: new Date() };
  } else if (options.timeFilter === "past") {
    eventWhere.date = { lt: new Date() };
  }
  
  if (Object.keys(eventWhere).length > 0) {
    where.event = eventWhere;
  }
  
  return where;
}

export async function getAdminMemberBookings(options: FilterOptions = {}) {
  try {
    const where = buildWhereClause(options);

    const allBookings = await prisma.booking.findMany({
      where,
      select: {
        id: true,
        eventId: true,
        eventName: true,
        eventDate: true,
        bookingDate: true,
        attendees: true,
        bookingSource: true,
        paymentStatus: true,
        paymentInfo: true,
      },
      orderBy: { bookingDate: "desc" },
    });

    const records: MemberBookingRecord[] = [];

    for (const b of allBookings) {
      // Include bookings from MEMBER source or with FREE_MEMBER_BOOKING payment status
      const isMemberBooking = b.bookingSource === "MEMBER" || b.paymentStatus === "FREE_MEMBER_BOOKING";
      if (!isMemberBooking) continue;

      const atts = b.attendees as any[];
      const members = Array.isArray(atts)
        ? atts.filter((a) => a.isMember && a.memberId)
        : [];

      if (members.length === 0) continue;

      const memberId = members[0].memberId;
      const memberName = members[0].attendeeName || "Member";

      records.push({
        bookingId: b.id,
        eventName: b.eventName,
        eventDate: b.eventDate,
        memberId: String(memberId),
        memberName,
        seatCount: atts.length,
        bookingDate: b.bookingDate,
        bookingSource: b.bookingSource,
        paymentStatus: b.paymentStatus,
      });
    }

    return { success: true, records };
  } catch (error) {
    console.error("Error fetching member bookings:", error);
    return { success: false, records: [], error: "Failed to fetch member bookings" };
  }
}

export async function getMemberBookingStats(options: FilterOptions = {}) {
  try {
    const where = buildWhereClause(options);

    const allBookings = await prisma.booking.findMany({
      where,
      select: {
        id: true,
        attendees: true,
        bookingSource: true,
        paymentStatus: true,
      },
    });

    const memberBookings = allBookings.filter((b) => {
      return b.bookingSource === "MEMBER" || b.paymentStatus === "FREE_MEMBER_BOOKING";
    });

    const totalFreeSeats = memberBookings.reduce((sum, b) => {
      const atts = b.attendees as any[];
      return sum + (Array.isArray(atts) ? atts.length : 0);
    }, 0);

    const uniqueMemberIds = new Set<string>();
    for (const b of memberBookings) {
      const atts = b.attendees as any[];
      if (Array.isArray(atts)) {
        for (const a of atts) {
          if (a.isMember && a.memberId) {
            uniqueMemberIds.add(String(a.memberId));
          }
        }
      }
    }

    return {
      success: true,
      stats: {
        totalBookings: memberBookings.length,
        totalFreeSeats,
        uniqueMembers: uniqueMemberIds.size,
      },
    };
  } catch (error) {
    console.error("Error fetching member booking stats:", error);
    return { success: false, error: "Failed to fetch stats" };
  }
}
