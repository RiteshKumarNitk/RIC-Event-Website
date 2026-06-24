"use server";

import { getCurrentMemberSession } from "@/lib/member-session";

/**
 * Members are now authenticated via the external Membership API.
 * No local User account creation needed for members.
 * This file is kept as a placeholder for any future member-to-user mapping needs.
 */
export async function getCurrentMemberSessionInfo() {
  try {
    const session = await getCurrentMemberSession();
    if (!session) {
      return { success: false, error: "No active member session found." };
    }
    return { success: true, member: session };
  } catch (error) {
    console.error("Error fetching member session:", error);
    return { success: false, error: "Failed to fetch member session." };
  }
}
