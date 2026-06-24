"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server-auth";

const createHallSchema = z.object({
  name: z.string().min(2, "Name is required."),
  description: z.string().min(5, "Description must be at least 5 characters."),
  totalSeats: z.coerce.number().min(0),
  supportsSeatSelection: z.boolean().default(true),
  image: z.string().optional(),
  capacity: z.coerce.number().min(0).optional(),
  amenities: z.string().optional(), // comma-separated
});

export async function getHallForEvent(hallId: string) {
  try {
    const hall = await prisma.hall.findUnique({
      where: { id: hallId },
      select: { id: true, name: true, sections: true, totalSeats: true }
    });
    if (!hall) return { success: false, error: "Hall not found" };
    return { success: true, hall };
  } catch (error) {
    console.error("Error fetching hall:", error);
    return { success: false, error: "Failed to fetch hall" };
  }
}

export async function getAllHalls() {
  try {
    const halls = await prisma.hall.findMany({
      select: { id: true, name: true, description: true, totalSeats: true, capacity: true, image: true, supportsSeatSelection: true }
    });
    return { success: true, halls };
  } catch (error) {
    console.error("Error fetching halls:", error);
    return { success: false, error: "Failed to fetch halls" };
  }
}

export async function createHall(data: z.infer<typeof createHallSchema>) {
  try {
    await requireAdminSession();
    const parsed = createHallSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.errors[0].message };

    const amenities = parsed.data.amenities ? parsed.data.amenities.split(",").map(a => a.trim()).filter(Boolean) : [];

    const hall = await prisma.hall.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        totalSeats: parsed.data.totalSeats,
        supportsSeatSelection: parsed.data.supportsSeatSelection,
        image: parsed.data.image || null,
        capacity: parsed.data.capacity || null,
        amenities: amenities.length > 0 ? amenities : undefined,
        sections: [],
      },
    });
    revalidatePath("/admin/venues");
    return { success: true, hall };
  } catch (error: any) {
    console.error("Error creating hall:", error);
    if (error?.code === "P2002") return { success: false, error: "A venue with this name already exists." };
    return { success: false, error: "Failed to create venue." };
  }
}

export async function updateHall(id: string, data: Partial<z.infer<typeof createHallSchema>>) {
  try {
    await requireAdminSession();
    const updateData: any = { ...data };
    if (data.amenities !== undefined) {
      updateData.amenities = data.amenities ? data.amenities.split(",").map(a => a.trim()).filter(Boolean) : [];
    }
    const hall = await prisma.hall.update({ where: { id }, data: updateData });
    revalidatePath("/admin/venues");
    return { success: true, hall };
  } catch (error: any) {
    console.error("Error updating hall:", error);
    if (error?.code === "P2002") return { success: false, error: "A venue with this name already exists." };
    return { success: false, error: "Failed to update venue." };
  }
}

export async function deleteHall(id: string) {
  try {
    await requireAdminSession();
    await prisma.hall.delete({ where: { id } });
    revalidatePath("/admin/venues");
    return { success: true };
  } catch (error) {
    console.error("Error deleting hall:", error);
    return { success: false, error: "Failed to delete venue." };
  }
}

export async function getHallStats() {
  try {
    await requireAdminSession();
    const [halls, totalSeats] = await Promise.all([
      prisma.hall.findMany({ select: { id: true, name: true, totalSeats: true, capacity: true, _count: { select: { resources: true } } } }),
      prisma.hall.aggregate({ _sum: { totalSeats: true } }),
    ]);

    const resourcesPerHall = halls.map(h => ({ name: h.name, resources: h._count.resources }));
    const totalVenues = halls.length;
    const totalCapacity = halls.reduce((acc, h) => acc + (h.capacity || h.totalSeats), 0);

    return { success: true, stats: { totalVenues, totalSeats: totalSeats._sum.totalSeats || 0, totalCapacity, halls: halls.map(h => ({ id: h.id, name: h.name, totalSeats: h.totalSeats, capacity: h.capacity })), resourcesPerHall } };
  } catch (error) {
    console.error("Error fetching hall stats:", error);
    return { success: false, error: "Failed to fetch stats." };
  }
}
