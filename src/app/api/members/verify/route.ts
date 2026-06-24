import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { memberId } = body;

    if (!memberId) {
      return NextResponse.json({ success: false, error: "memberId is required" }, { status: 400 });
    }

    const member = await prisma.member.findUnique({
      where: { memberId },
    });

    if (!member) {
      return NextResponse.json({ success: false, error: "Member not found" }, { status: 404 });
    }

    if (!member.active) {
      return NextResponse.json({ success: false, error: "Membership is not active." }, { status: 403 });
    }

    // Return the specific shape expected by the Membership API client
    return NextResponse.json({
      memberId: member.memberId,
      memberName: member.name,
      membershipType: member.membershipType,
      email: member.email || "",
      phone: member.phone || "",
      active: member.active,
      categoryAcronym: member.categoryAcronym || "",
    });
  } catch (error) {
    console.error("Error verifying member:", error);
    return NextResponse.json({ success: false, error: "Failed to verify member" }, { status: 500 });
  }
}
