"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/server-auth";

export async function getMembershipApiConfig() {
  try {
    const config = await prisma.membershipApiConfig.findFirst({
      where: { active: true },
    });
    return { success: true, config };
  } catch (error) {
    console.error("Error fetching membership API config:", error);
    return { success: false, error: "Failed to fetch config." };
  }
}

export async function saveMembershipApiConfig(data: {
  apiUrl: string;
  apiKey: string;
  authMethod: "API_KEY" | "BEARER_TOKEN" | "BASIC_AUTH";
}) {
  try {
    await requireAdminSession();

    // Deactivate any existing config
    await prisma.membershipApiConfig.updateMany({
      where: { active: true },
      data: { active: false },
    });

    // Create new config
    const config = await prisma.membershipApiConfig.create({
      data: {
        apiUrl: data.apiUrl,
        apiKey: data.apiKey,
        authMethod: data.authMethod,
        active: true,
      },
    });

    return { success: true, config };
  } catch (error) {
    console.error("Error saving membership API config:", error);
    return { success: false, error: "Failed to save config." };
  }
}

export async function testMembershipApiConnection() {
  try {
    await requireAdminSession();
    const config = await prisma.membershipApiConfig.findFirst({
      where: { active: true },
    });

    if (!config) {
      return { success: false, error: "No API configuration found." };
    }

    // Test the connection by calling the health endpoint
    const response = await fetch(`${config.apiUrl}/health`, {
      method: "GET",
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

    return {
      success: response.ok,
      message: response.ok
        ? "Connection successful!"
        : `API returned status ${response.status}`,
    };
  } catch (error) {
    console.error("Error testing API connection:", error);
    return { success: false, error: "Connection failed. Check the URL and try again." };
  }
}
