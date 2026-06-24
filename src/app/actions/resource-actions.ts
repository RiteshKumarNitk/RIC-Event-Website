"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server-auth";

const createResourceSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  type: z.enum(["projector", "led_screen", "audio_system", "furniture", "lighting", "other"]),
  description: z.string().optional(),
  quantity: z.coerce.number().min(1).default(1),
  status: z.enum(["AVAILABLE", "IN_USE", "MAINTENANCE", "RETIRED"]).default("AVAILABLE"),
  hallId: z.string().optional(),
  image: z.string().optional(),
});

export async function getResources(filters?: { type?: string; status?: string; hallId?: string }) {
  try {
    await requireAdminSession();
    const where: any = {};
    if (filters?.type && filters.type !== "all") where.type = filters.type;
    if (filters?.status && filters.status !== "all") where.status = filters.status;
    if (filters?.hallId) where.hallId = filters.hallId;

    const resources = await prisma.resource.findMany({
      where,
      include: { hall: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, resources };
  } catch (error) {
    console.error("Error fetching resources:", error);
    return { success: false, error: "Failed to fetch resources." };
  }
}

export async function createResource(data: z.infer<typeof createResourceSchema>) {
  try {
    await requireAdminSession();
    const parsed = createResourceSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.errors[0].message };

    const resource = await prisma.resource.create({
      data: { ...parsed.data, hallId: parsed.data.hallId || null, image: parsed.data.image || null, description: parsed.data.description || null },
    });
    revalidatePath("/admin/resources");
    return { success: true, resource };
  } catch (error) {
    console.error("Error creating resource:", error);
    return { success: false, error: "Failed to create resource." };
  }
}

export async function updateResource(id: string, data: Partial<z.infer<typeof createResourceSchema>>) {
  try {
    await requireAdminSession();
    const resource = await prisma.resource.update({ where: { id }, data });
    revalidatePath("/admin/resources");
    return { success: true, resource };
  } catch (error) {
    console.error("Error updating resource:", error);
    return { success: false, error: "Failed to update resource." };
  }
}

export async function deleteResource(id: string) {
  try {
    await requireAdminSession();
    await prisma.resource.delete({ where: { id } });
    revalidatePath("/admin/resources");
    return { success: true };
  } catch (error) {
    console.error("Error deleting resource:", error);
    return { success: false, error: "Failed to delete resource." };
  }
}

export async function getResourceStats() {
  try {
    await requireAdminSession();
    const [total, byType, byStatus] = await Promise.all([
      prisma.resource.count(),
      prisma.resource.groupBy({ by: ["type"], _count: { id: true } }),
      prisma.resource.groupBy({ by: ["status"], _count: { id: true } }),
    ]);

    const typeMap: Record<string, number> = {};
    for (const t of byType) typeMap[t.type] = t._count.id;
    const statusMap: Record<string, number> = {};
    for (const s of byStatus) statusMap[s.status] = s._count.id;

    return { success: true, stats: { total, byType: typeMap, byStatus: statusMap } };
  } catch (error) {
    console.error("Error fetching resource stats:", error);
    return { success: false, error: "Failed to fetch stats." };
  }
}
