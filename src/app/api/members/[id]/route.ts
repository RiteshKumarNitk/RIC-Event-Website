import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/server-auth";

// Helper to get memberId from params
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const member = await prisma.member.findUnique({
      where: { memberId: id },
    });

    if (!member) {
      return NextResponse.json({ success: false, error: "Member not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: member });
  } catch (error) {
    console.error("Error fetching member:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch member" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdminSession();
    const { id } = params;
    const body = await request.json();

    const member = await prisma.member.update({
      where: { memberId: id },
      data: {
        name: body.name,
        membershipType: body.membershipType,
        email: body.email,
        phone: body.phone,
        active: body.active,
        categoryAcronym: body.categoryAcronym,
      },
    });

    return NextResponse.json({ success: true, member });
  } catch (error: any) {
    console.error("Error updating member:", error);
    if (error.code === 'P2025') {
      return NextResponse.json({ success: false, error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json({ success: false, error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdminSession();
    const { id } = params;

    await prisma.member.delete({
      where: { memberId: id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting member:", error);
    if (error.code === 'P2025') {
      return NextResponse.json({ success: false, error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json({ success: false, error: "Failed to delete member" }, { status: 500 });
  }
}
