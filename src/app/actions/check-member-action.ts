'use server';

import { prisma } from '@/lib/prisma';
import { authenticateMember } from '@/lib/membership-api';

/**
 * Check if a member ID is valid via the external Membership API
 * and hasn't already been used for this event.
 */
export async function checkMemberIdAction(
  memberId: string,
  eventId: string
): Promise<{ isValid: boolean; message: string; memberName?: string }> {
  if (!memberId || !eventId) {
    return { isValid: false, message: 'Member ID and Event ID are required.' };
  }

  try {
    // 1. Verify against the external Membership API
    const result = await authenticateMember(memberId);
    if (!result.success || !result.data) {
      return { isValid: false, message: result.error || 'Invalid Member ID.' };
    }

    // 2. Check if the member ID has already been used for this event
    const bookings = await prisma.booking.findMany({
      where: { eventId }
    });
    
    const isMemberIdUsed = bookings.some(booking => {
      const attendees = booking.attendees as any[];
      return attendees.some(attendee => 
        attendee.isMember && String(attendee.memberId) === String(memberId)
      );
    });

    if (isMemberIdUsed) {
      return { isValid: false, message: 'This Member ID has already been used for a booking at this event.' };
    }

    return { isValid: true, message: 'Member ID verified successfully!', memberName: result.data.memberName };

  } catch (error) {
    console.error("Error verifying member ID:", error);
    return { isValid: false, message: 'An unexpected error occurred during verification.' };
  }
}
