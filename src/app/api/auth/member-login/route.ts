import { NextResponse } from "next/server";
import { authenticateMember } from "@/lib/membership-api";
import { createMemberSession } from "@/lib/member-session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { memberId } = await req.json();
    if (!memberId) {
      return NextResponse.json({ error: "Member ID is required" }, { status: 400 });
    }

    // Call the external Membership API to authenticate
    const result = await authenticateMember(memberId);
    if (!result.success || !result.data) {
      return NextResponse.json({ error: result.error || "Invalid Member ID" }, { status: 401 });
    }

    // Create member session (JWT cookie)
    const session = result.data;
    await createMemberSession({
      memberId: session.memberId,
      memberName: session.memberName,
      membershipType: session.membershipType,
      email: session.email,
      phone: session.phone,
    });

    return NextResponse.json({
      member: {
        memberId: session.memberId,
        name: session.memberName,
        phone: session.phone,
        email: session.email,
        membershipType: session.membershipType,
      },
    });
  } catch (error) {
    console.error("Member login error:", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
