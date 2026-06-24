import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

/**
 * Password management is now handled by the external Membership API.
 * This endpoint is kept only for admin reference — local password reset is no longer possible.
 */
export async function POST(req: Request) {
  try {
    const token = await requireAdmin(req as any);
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({
      success: false,
      message: "Password management is now handled by the external Membership API. Please direct members to the RIC Membership portal.",
    });
  } catch (error) {
    console.error("Error in member password reset:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
