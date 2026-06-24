"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server-auth";
import { rateLimitServerAction } from "@/lib/rate-limit";

// ─── Zod Schemas ───

const submitInquirySchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().min(10, "Phone must be at least 10 digits."),
  organization: z.string().optional(),
  venueType: z.enum(["auditorium", "convention-hall", "exhibition-hall", "conference-rooms", "vip-lounges", "other"]),
  eventType: z.enum(["conference", "exhibition", "cultural", "corporate", "government", "wedding", "other"]),
  expectedAudience: z.coerce.number().min(1).optional(),
  preferredDate: z.string().optional(),
  budget: z.string().optional(),
  message: z.string().min(10, "Message must be at least 10 characters."),
});

const updateInquirySchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "UNDER_REVIEW", "QUOTED", "APPROVED", "REJECTED", "CANCELLED"]),
  adminNotes: z.string().optional(),
  adminReply: z.string().optional(),
  quotedAmount: z.coerce.number().min(0).optional(),
});

// ─── Public: Submit a Venue Inquiry ───

export async function submitVenueInquiry(data: z.infer<typeof submitInquirySchema>) {
  try {
    rateLimitServerAction("venue-inquiry", 5, 300_000); // 5 per 5 minutes

    const parsed = submitInquirySchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.errors[0].message };
    }

    const inquiry = await prisma.venueInquiry.create({
      data: {
        ...parsed.data,
        expectedAudience: parsed.data.expectedAudience || null,
        preferredDate: parsed.data.preferredDate || null,
        budget: parsed.data.budget || null,
        organization: parsed.data.organization || null,
      },
    });

    return { success: true, inquiryId: inquiry.id };
  } catch (error: any) {
    console.error("Error submitting venue inquiry:", error);
    if (error?.message?.includes("Rate limit")) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "Failed to submit inquiry. Please try again." };
  }
}

// ─── Admin: Get All Inquiries ───

export async function getVenueInquiries(filters?: {
  status?: string;
  venueType?: string;
}) {
  try {
    await requireAdminSession();

    const where: any = {};
    if (filters?.status && filters.status !== "all") where.status = filters.status;
    if (filters?.venueType && filters.venueType !== "all") where.venueType = filters.venueType;

    const inquiries = await prisma.venueInquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const counts = await prisma.venueInquiry.groupBy({
      by: ["status"],
      _count: { id: true },
    });

    const statusCounts: Record<string, number> = {};
    for (const c of counts) {
      statusCounts[c.status] = c._count.id;
    }

    return {
      success: true,
      inquiries,
      stats: {
        total: await prisma.venueInquiry.count(),
        pending: statusCounts["PENDING"] || 0,
        underReview: statusCounts["UNDER_REVIEW"] || 0,
        approved: statusCounts["APPROVED"] || 0,
        rejected: statusCounts["REJECTED"] || 0,
        quoted: statusCounts["QUOTED"] || 0,
      },
    };
  } catch (error) {
    console.error("Error fetching inquiries:", error);
    return { success: false, error: "Failed to fetch inquiries." };
  }
}

// ─── Admin: Update Inquiry Status ───

export async function updateVenueInquiry(data: z.infer<typeof updateInquirySchema>) {
  try {
    await requireAdminSession();

    const parsed = updateInquirySchema.safeParse(data);
    if (!parsed.success) {
      return { success: false, error: parsed.error.errors[0].message };
    }

    const { id, status, adminNotes, adminReply, quotedAmount } = parsed.data;

    const updateData: any = { status };
    if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
    if (adminReply !== undefined) updateData.adminReply = adminReply;
    if (quotedAmount !== undefined) updateData.quotedAmount = quotedAmount;

    await prisma.venueInquiry.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/admin/venue-inquiries");
    return { success: true };
  } catch (error) {
    console.error("Error updating inquiry:", error);
    return { success: false, error: "Failed to update inquiry." };
  }
}

// ─── Admin: Get Single Inquiry ───

export async function getVenueInquiry(id: string) {
  try {
    await requireAdminSession();

    const inquiry = await prisma.venueInquiry.findUnique({ where: { id } });
    if (!inquiry) return { success: false, error: "Inquiry not found." };

    return { success: true, inquiry };
  } catch (error) {
    console.error("Error fetching inquiry:", error);
    return { success: false, error: "Failed to fetch inquiry." };
  }
}

// ─── Public: Venue Availability Check ───

export type VenueAvailability = {
  venueType: string;
  venueName: string;
  date: string;
  available: boolean;
  reason?: string;
};

const VENUE_INFO: Record<string, { name: string; maxCapacity: number }> = {
  "auditorium": { name: "Main Auditorium", maxCapacity: 1200 },
  "convention-hall": { name: "Convention Hall", maxCapacity: 800 },
  "exhibition-hall": { name: "Exhibition Hall", maxCapacity: 1000 },
  "conference-rooms": { name: "Conference Rooms", maxCapacity: 100 },
  "vip-lounges": { name: "VIP Lounges", maxCapacity: 60 },
};

export async function checkVenueAvailability(venueType: string, date: string) {
  try {
    const venue = VENUE_INFO[venueType];
    if (!venue) {
      return { success: false, error: "Invalid venue type." };
    }

    // Check if there are any events scheduled at this venue on this date
    const eventsOnDate = await prisma.event.findMany({
      where: {
        venue: { contains: venue.name, mode: "insensitive" },
        date: {
          gte: new Date(date + "T00:00:00.000Z"),
          lte: new Date(date + "T23:59:59.999Z"),
        },
      },
      select: { id: true, name: true, date: true },
    });

    // Check for approved venue inquiries on this date
    const inquiriesOnDate = await prisma.venueInquiry.findMany({
      where: {
        venueType,
        preferredDate: date,
        status: { in: ["APPROVED", "QUOTED", "UNDER_REVIEW"] },
      },
      select: { id: true, name: true },
    });

    return {
      success: true,
      availability: {
        venueType,
        venueName: venue.name,
        date,
        available: eventsOnDate.length === 0 && inquiriesOnDate.length === 0,
        reason: eventsOnDate.length > 0
          ? `An event is already scheduled: ${eventsOnDate[0].name}`
          : inquiriesOnDate.length > 0
            ? "A booking inquiry is already in progress for this date."
            : undefined,
        maxCapacity: venue.maxCapacity,
      },
    };
  } catch (error) {
    console.error("Error checking availability:", error);
    return { success: false, error: "Failed to check availability." };
  }
}

// ─── Get Available Venues (for dropdowns) ───

export async function getVenueList() {
  return {
    success: true,
    venues: Object.entries(VENUE_INFO).map(([id, info]) => ({
      id,
      name: info.name,
      maxCapacity: info.maxCapacity,
    })),
  };
}
