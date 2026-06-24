"use server";

import { authenticateMember } from "@/lib/membership-api";

/**
 * Verify a member ID via the external Membership API and return their details.
 * No local member linking needed — members are authenticated on-the-fly via the API.
 */
export async function verifyExternalMember(memberId: string) {
  try {
    const result = await authenticateMember(memberId);
    if (!result.success || !result.data) {
      return { success: false, error: result.error || "Invalid Member ID." };
    }

    return {
      success: true,
      member: {
        memberId: result.data.memberId,
        name: result.data.memberName,
        membershipType: result.data.membershipType,
        email: result.data.email,
      },
    };
  } catch (error) {
    console.error("Error verifying external member:", error);
    return { success: false, error: "Failed to verify member." };
  }
}

/**
 * This was previously used to link a local Member to a User account.
 * With the external Membership API, no linking is necessary.
 */
export async function getExternalMemberInfo(memberId: string) {
  try {
    const result = await authenticateMember(memberId);
    if (!result.success || !result.data) {
      return { success: true, member: null };
    }

    return {
      success: true,
      member: {
        memberId: result.data.memberId,
        name: result.data.memberName,
        membershipType: result.data.membershipType,
      },
    };
  } catch (error) {
    console.error("Error fetching external member info:", error);
    return { success: false, error: "Failed to fetch member." };
  }
}
