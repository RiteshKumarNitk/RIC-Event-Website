"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/server-auth";

export interface ExternalSeatLockRecord {
  id: string;
  eventId: string;
  seatId: string;
  source: string;
  status: string;
  externalReference: string | null;
  lockedAt: Date;
  releasedAt: Date | null;
}

/**
 * Get all external seat locks for an event (BookMyShow locked/booked seats).
 */
export async function getExternalSeatLocks(eventId: string) {
  try {
    const locks = await prisma.externalSeatLock.findMany({
      where: { eventId },
      orderBy: { lockedAt: "desc" },
    });
    return { success: true, locks: locks as ExternalSeatLockRecord[] };
  } catch (error) {
    console.error("Error fetching external seat locks:", error);
    return { success: false, error: "Failed to fetch external seat locks" };
  }
}

/**
 * Manually add an external seat lock (for admin to mark seats as BookMyShow-sold).
 */
export async function addExternalSeatLock(data: {
  eventId: string;
  seatId: string;
  source: string;
  externalReference?: string;
}) {
  try {
    await requireAdminSession();
    const lock = await prisma.externalSeatLock.create({
      data: {
        eventId: data.eventId,
        seatId: data.seatId,
        source: data.source || "BOOKMYSHOW",
        status: "LOCKED",
        externalReference: data.externalReference || null,
      },
    });
    revalidatePath(`/events/${data.eventId}/seats`);
    return { success: true, lock };
  } catch (error) {
    console.error("Error adding external seat lock:", error);
    return { success: false, error: "Failed to add external seat lock" };
  }
}

/**
 * Release an external seat lock (e.g., BookMyShow cancellation).
 */
export async function releaseExternalSeatLock(eventId: string, lockId: string) {
  try {
    await requireAdminSession();
    const lock = await prisma.externalSeatLock.update({
      where: { id: lockId },
      data: {
        status: "RELEASED",
        releasedAt: new Date(),
      },
    });
    revalidatePath(`/events/${eventId}/seats`);
    return { success: true, lock };
  } catch (error) {
    console.error("Error releasing external seat lock:", error);
    return { success: false, error: "Failed to release external seat lock" };
  }
}

/**
 * Bulk add external seat locks (useful when syncing from BookMyShow).
 */
export async function bulkAddExternalSeatLocks(data: {
  eventId: string;
  seatIds: string[];
  source?: string;
}) {
  try {
    await requireAdminSession();
    const { count } = await prisma.externalSeatLock.createMany({
      data: data.seatIds.map((seatId) => ({
        eventId: data.eventId,
        seatId,
        source: data.source || "BOOKMYSHOW",
        status: "LOCKED",
      })),
      skipDuplicates: true,
    });
    revalidatePath(`/events/${data.eventId}/seats`);
    return { success: true, count };
  } catch (error) {
    console.error("Error bulk adding external seat locks:", error);
    return { success: false, error: "Failed to bulk add external seat locks" };
  }
}
