import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/server-auth";

export async function GET(request: NextRequest) {
  try {
    const members = await prisma.member.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ success: true, members });
  } catch (error) {
    console.error("Error fetching members:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch members" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminSession(); // Ensure only admins can create members
    const body = await request.json();
    const { memberId, name, membershipType, email, phone, active, categoryAcronym } = body;

    if (!memberId || !name) {
      return NextResponse.json({ success: false, error: "memberId and name are required" }, { status: 400 });
    }

    const newMember = await prisma.member.create({
      data: {
        memberId,
        name,
        membershipType: membershipType || "General",
        email,
        phone,
        active: active !== undefined ? active : true,
        categoryAcronym,
      },
    });

    return NextResponse.json({ success: true, member: newMember }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating member:", error);
    if (error.code === 'P2002') {
      return NextResponse.json({ success: false, error: "Member ID already exists" }, { status: 409 });
    }
    return NextResponse.json({ success: false, error: "Failed to create member" }, { status: 500 });
  }
}
