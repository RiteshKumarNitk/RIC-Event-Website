"use server";

import { authenticateMember } from "@/lib/membership-api";
import { createMemberSession } from "@/lib/member-session";
import { prisma } from "@/lib/prisma";

/**
 * Authenticate a member using the external Membership API
 * and validate their eligibility for booking at a specific event.
 */
export async function authenticateMemberAction(
  memberId: string,
  eventId: string
): Promise<{
  isValid: boolean;
  message: string;
  memberName?: string;
  memberData?: { memberId: string; name: string; membershipType: string; email: string };
}> {
  if (!memberId || !eventId) {
    return { isValid: false, message: "Member ID and Event ID are required." };
  }

  try {
    // 1. Call the external Membership API
    const result = await authenticateMember(memberId);
    if (!result.success || !result.data) {
      return { isValid: false, message: result.error || "Invalid Member ID." };
    }

    const memberData = result.data;

    // 2. Check if this member has already used their entitlement for this event
    const bookings = await prisma.booking.findMany({
      where: { eventId },
      select: { attendees: true },
    });

    const isMemberIdUsed = bookings.some((booking) => {
      const attendees = booking.attendees as any[];
      return attendees.some(
        (attendee) =>
          attendee.isMember && String(attendee.memberId) === String(memberData.memberId)
      );
    });

    if (isMemberIdUsed) {
      return {
        isValid: false,
        message: "This Member ID has already been used for a booking at this event.",
      };
    }

    // 3. Create a session for the member
    await createMemberSession({
      memberId: memberData.memberId,
      memberName: memberData.memberName,
      membershipType: memberData.membershipType,
      email: memberData.email,
      phone: memberData.phone,
    });

    // All checks passed — member is authenticated and eligible
    return {
      isValid: true,
      message: "Member verified! You can now book up to 3 seats (self + 1 family + 1 guest).",
      memberName: memberData.memberName,
      memberData: {
        memberId: memberData.memberId,
        name: memberData.memberName,
        membershipType: memberData.membershipType,
        email: memberData.email,
      },
    };
  } catch (error) {
    console.error("Error authenticating member:", error);
    return { isValid: false, message: "An unexpected error occurred during verification." };
  }
}
