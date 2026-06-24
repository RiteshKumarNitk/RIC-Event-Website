/**
 * BookMyShow Integration Abstraction Layer
 *
 * This module provides the abstraction layer for BookMyShow integration.
 * APIs are not yet available but the architecture is designed to support:
 * - Seat Sync API: Push/pull seat availability between RIC and BookMyShow
 * - Booking Sync API: Receive bookings made on BookMyShow
 * - Cancellation Sync API: Handle cancellations from BookMyShow
 *
 * All external seats are tracked via the ExternalSeatLock model with source="BOOKMYSHOW".
 */

export type ExternalSource = "BOOKMYSHOW" | "OTHER";

export type ExternalSeatStatus = "LOCKED" | "BOOKED" | "RELEASED";

/**
 * Configuration for a BookMyShow integration endpoint.
 */
export interface BookMyShowConfig {
  apiUrl: string;
  apiKey: string;
  venueId: string; // BookMyShow venue identifier
}

/**
 * Payload for syncing seat availability to BookMyShow.
 */
export interface SeatSyncPayload {
  eventId: string;
  seats: {
    seatId: string;
    status: "available" | "locked" | "booked";
  }[];
}

/**
 * Incoming webhook payload from BookMyShow for a new booking.
 */
export interface BookMyShowBookingPayload {
  bookingId: string;       // BookMyShow booking reference
  eventId: string;         // RIC event ID
  seats: string[];         // Array of seat IDs
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  bookedAt: string;        // ISO date string
}

/**
 * Incoming webhook payload from BookMyShow for a cancellation.
 */
export interface BookMyShowCancellationPayload {
  bookingId: string;       // BookMyShow booking reference
  eventId: string;
  seats: string[];         // Array of seat IDs being cancelled
  cancelledAt: string;
}

// ============================================================
// Service Layer (Designed for future implementation)
// ============================================================

let _config: BookMyShowConfig | null = null;

/**
 * Initialize the BookMyShow integration with configuration.
 * This will be called when the integration is fully set up.
 */
export function initBookMyShow(config: BookMyShowConfig) {
  _config = config;
}

/**
 * Sync seat availability to BookMyShow.
 *
 * Expected future workflow:
 * When RIC admin blocks/releases seats, this pushes the update to BookMyShow
 * so their system reflects real-time availability.
 */
export async function syncSeatsToExternal(payload: SeatSyncPayload): Promise<{ success: boolean; error?: string }> {
  if (!_config) {
    console.warn("[BookMyShow] Not configured. Seat sync skipped.");
    return { success: false, error: "BookMyShow integration not configured." };
  }

  try {
    const response = await fetch(`${_config.apiUrl}/api/v1/seats/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${_config.apiKey}`,
      },
      body: JSON.stringify({
        venueId: _config.venueId,
        ...payload,
      }),
    });

    if (!response.ok) {
      return { success: false, error: `Seat sync failed: ${response.status}` };
    }

    return { success: true };
  } catch (error) {
    console.error("[BookMyShow] Seat sync error:", error);
    return { success: false, error: "Failed to sync seats to BookMyShow." };
  }
}

/**
 * Sync external seats (pull from BookMyShow to update local state).
 *
 * Expected future workflow:
 * BookMyShow calls our webhook → RIC system → seats marked BOOKED_EXTERNAL
 */
export async function syncExternalSeats(eventId?: string): Promise<{ success: boolean; count?: number; error?: string }> {
  if (!_config) {
    return { success: false, error: "BookMyShow integration not configured." };
  }

  try {
    const url = eventId
      ? `${_config.apiUrl}/api/v1/seats?eventId=${eventId}`
      : `${_config.apiUrl}/api/v1/seats`;

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${_config.apiKey}`,
      },
    });

    if (!response.ok) {
      return { success: false, error: `Failed to fetch external seats: ${response.status}` };
    }

    const data: { seats: { seatId: string; status: string }[] } = await response.json();
    return { success: true, count: data.seats.length };
  } catch (error) {
    console.error("[BookMyShow] External seat sync error:", error);
    return { success: false, error: "Failed to sync external seats." };
  }
}

/**
 * Process an incoming booking from BookMyShow webhook.
 *
 * Expected future workflow:
 * BookMyShow Booking → Webhook/API → RIC System → Seat marked BOOKED_EXTERNAL
 */
export async function processExternalBooking(
  payload: BookMyShowBookingPayload
): Promise<{ success: boolean; bookingId?: string; error?: string }> {
  try {
    const { prisma } = await import("@/lib/prisma");

    // Create ExternalSeatLocks for each seat
    await prisma.externalSeatLock.createMany({
      data: payload.seats.map((seatId) => ({
        eventId: payload.eventId,
        seatId,
        source: "BOOKMYSHOW",
        status: "BOOKED",
        externalReference: payload.bookingId,
      })),
      skipDuplicates: true,
    });

    return { success: true, bookingId: payload.bookingId };
  } catch (error) {
    console.error("[BookMyShow] Error processing external booking:", error);
    return { success: false, error: "Failed to process external booking." };
  }
}

/**
 * Process an incoming cancellation from BookMyShow webhook.
 *
 * Expected future workflow:
 * BookMyShow Cancellation → RIC System → Seat released
 */
export async function processExternalCancellation(
  payload: BookMyShowCancellationPayload
): Promise<{ success: boolean; error?: string }> {
  try {
    const { prisma } = await import("@/lib/prisma");

    // Release the external seat locks
    await prisma.externalSeatLock.updateMany({
      where: {
        eventId: payload.eventId,
        seatId: { in: payload.seats },
        source: "BOOKMYSHOW",
        externalReference: payload.bookingId,
      },
      data: {
        status: "RELEASED",
        releasedAt: new Date(),
      },
    });

    return { success: true };
  } catch (error) {
    console.error("[BookMyShow] Error processing external cancellation:", error);
    return { success: false, error: "Failed to process external cancellation." };
  }
}
