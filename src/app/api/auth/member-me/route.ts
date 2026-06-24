import { NextResponse } from "next/server";
import { getCurrentMemberSession } from "@/lib/member-session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getCurrentMemberSession();
    if (!session) {
      return NextResponse.json({ member: null });
    }

    return NextResponse.json({
      member: {
        memberId: session.memberId,
        name: session.memberName,
        phone: session.phone,
        email: session.email,
        membershipType: session.membershipType,
      },
    });
  } catch {
    return NextResponse.json({ member: null });
  }
}
