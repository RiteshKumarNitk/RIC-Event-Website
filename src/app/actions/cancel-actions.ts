"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { auth } from "@/auth";

export async function cancelBooking(bookingId: string, _userId?: string) {
  try {
    if (!bookingId) {
      return { success: false, error: "Missing booking ID." };
    }

    // ALWAYS get the authenticated user from the server session — never trust client params
    const session = await auth();
    const sessionUserId = session?.user?.id;

    if (!sessionUserId) {
      return { success: false, error: "You must be logged in to cancel bookings." };
    }

    // If the caller passed a userId, verify it matches the session (backward compat)
    if (_userId && _userId !== sessionUserId) {
      return { success: false, error: "Unauthorized: you can only cancel your own bookings." };
    }

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) return { success: false, error: "Booking not found." };

    // Verify ownership — server-side, cannot be bypassed
    if (booking.userId !== sessionUserId) {
      return { success: false, error: "Unauthorized: you can only cancel your own bookings." };
    }

    // Delete check-ins first, then the booking
    await prisma.checkIn.deleteMany({ where: { bookingId } });
    await prisma.booking.delete({ where: { id: bookingId } });

    revalidatePath(`/events/${booking.eventId}/seats`);
    return { success: true, message: "Booking cancelled successfully." };
  } catch (error) {
    console.error("Error cancelling booking:", error);
    return { success: false, error: "Failed to cancel booking." };
  }
}
