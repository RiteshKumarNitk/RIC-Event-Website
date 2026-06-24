"use server";

import { prisma } from "@/lib/prisma";
import { getCurrentMemberSession } from "@/lib/member-session";

/**
 * Auto-verifies a member from their JWT session (member-token cookie).
 * The member is already authenticated via the external Membership API.
 * 
 * Use this in the booking flow to verify the member's session without
 * requiring them to re-enter their Member ID.
 */
export async function autoVerifyMemberAction(
  eventId: string
): Promise<{
  isValid: boolean;
  message: string;
  memberName?: string;
  memberId?: string;
  alreadyUsed?: boolean;
}> {
  try {
    // 1. Get the member from their JWT session cookie
    const session = await getCurrentMemberSession();
    if (!session) {
      return { isValid: false, message: "No active member session found." };
    }

    // 2. Check if this member already has a booking for this event
    const bookings = await prisma.booking.findMany({
      where: { eventId },
      select: { attendees: true },
    });

    const alreadyUsed = bookings.some((booking) => {
      const attendees = booking.attendees as any[];
      return attendees.some(
        (attendee) =>
          attendee.isMember &&
          String(attendee.memberId) === session.memberId
      );
    });

    return {
      isValid: true,
      message: alreadyUsed
        ? "You've already used your member booking for this event."
        : "Member verified via session!",
      memberName: session.memberName,
      memberId: session.memberId,
      alreadyUsed,
    };
  } catch (error) {
    console.error("Error auto-verifying member:", error);
    return { isValid: false, message: "An unexpected error occurred." };
  }
}
