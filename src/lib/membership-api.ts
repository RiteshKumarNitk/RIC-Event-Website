import { prisma } from "@/lib/prisma";

/**
 * External Membership API response shape
 */
export interface MemberApiResponse {
  memberId: string;       // e.g. "RIC12345"
  memberName: string;     // e.g. "John Doe"
  membershipType: string; // e.g. "Premium", "General"
  email: string;
  phone: string;
  active: boolean;
}

/**
 * Get the active Membership API configuration from the database.
 * Returns null if no configuration is set up.
 */
async function getApiConfig() {
  const config = await prisma.membershipApiConfig.findFirst({
    where: { active: true },
  });
  return config;
}

/**
 * Authenticate a member using the external Membership API.
 *
 * Calls the configured external API endpoint to validate a member ID.
 * Expected response from the external API:
 * {
 *   memberId: "RIC12345",
 *   memberName: "John Doe",
 *   membershipType: "Premium",
 *   email: "john@example.com",
 *   phone: "+919876543210",
 *   active: true
 * }
 */
export async function authenticateMember(
  memberId: string
): Promise<{ success: boolean; data?: MemberApiResponse; error?: string }> {
  try {
    const config = await getApiConfig();

    if (!config) {
      // Fallback for development/testing — validate basic format
      if (!memberId || memberId.length < 3) {
        return { success: false, error: "Invalid Member ID format." };
      }
      // In dev mode without config, accept any well-formed ID
      return {
        success: true,
        data: {
          memberId,
          memberName: `Member ${memberId}`,
          membershipType: "General",
          email: `member_${memberId.toLowerCase()}@ric.in`,
          phone: "",
          active: true,
        },
      };
    }

    // Make the external API call
    const response = await fetch(`${config.apiUrl}/members/verify`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization:
          config.authMethod === "BEARER_TOKEN"
            ? `Bearer ${config.apiKey}`
            : config.authMethod === "BASIC_AUTH"
              ? `Basic ${Buffer.from(`${config.apiKey}:`).toString("base64")}`
              : `ApiKey ${config.apiKey}`,
      },
      body: JSON.stringify({ memberId }),
      cache: "no-store",
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        error: `Membership API returned ${response.status}: ${errorText}`,
      };
    }

    const data: MemberApiResponse = await response.json();

    if (!data.active) {
      return { success: false, error: "Membership is not active." };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error calling Membership API:", error);
    return { success: false, error: "Failed to verify member. Please try again later." };
  }
}

/**
 * Get member details from the external API (for admin display).
 */
export async function getMemberDetails(
  memberId: string
): Promise<{ success: boolean; data?: MemberApiResponse; error?: string }> {
  try {
    const config = await getApiConfig();

    if (!config) {
      return { success: false, error: "Membership API is not configured." };
    }

    const response = await fetch(`${config.apiUrl}/members/${memberId}`, {
      headers: {
        Authorization:
          config.authMethod === "BEARER_TOKEN"
            ? `Bearer ${config.apiKey}`
            : config.authMethod === "BASIC_AUTH"
              ? `Basic ${Buffer.from(`${config.apiKey}:`).toString("base64")}`
              : `ApiKey ${config.apiKey}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return { success: false, error: "Member not found." };
    }

    const data: MemberApiResponse = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error("Error fetching member details:", error);
    return { success: false, error: "Failed to fetch member details." };
  }
}
