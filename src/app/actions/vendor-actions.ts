"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/server-auth";

const createVendorSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  type: z.enum(["catering", "decorator", "event_partner", "security", "transport", "photography", "other"]),
  contactName: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "BLACKLISTED"]).default("ACTIVE"),
  notes: z.string().optional(),
});

export async function getVendors(filters?: { type?: string; status?: string }) {
  try {
    await requireAdminSession();
    const where: any = {};
    if (filters?.type && filters.type !== "all") where.type = filters.type;
    if (filters?.status && filters.status !== "all") where.status = filters.status;

    const vendors = await prisma.vendor.findMany({ where, orderBy: { createdAt: "desc" } });
    return { success: true, vendors };
  } catch (error) {
    console.error("Error fetching vendors:", error);
    return { success: false, error: "Failed to fetch vendors." };
  }
}

export async function createVendor(data: z.infer<typeof createVendorSchema>) {
  try {
    await requireAdminSession();
    const parsed = createVendorSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: parsed.error.errors[0].message };

    const vendor = await prisma.vendor.create({ data: { ...parsed.data, email: parsed.data.email || null } });
    revalidatePath("/admin/vendors");
    return { success: true, vendor };
  } catch (error) {
    console.error("Error creating vendor:", error);
    return { success: false, error: "Failed to create vendor." };
  }
}

export async function updateVendor(id: string, data: Partial<z.infer<typeof createVendorSchema>>) {
  try {
    await requireAdminSession();
    const vendor = await prisma.vendor.update({ where: { id }, data });
    revalidatePath("/admin/vendors");
    return { success: true, vendor };
  } catch (error) {
    console.error("Error updating vendor:", error);
    return { success: false, error: "Failed to update vendor." };
  }
}

export async function deleteVendor(id: string) {
  try {
    await requireAdminSession();
    await prisma.vendor.delete({ where: { id } });
    revalidatePath("/admin/vendors");
    return { success: true };
  } catch (error) {
    console.error("Error deleting vendor:", error);
    return { success: false, error: "Failed to delete vendor." };
  }
}

export async function getVendorStats() {
  try {
    await requireAdminSession();
    const [total, byType, byStatus] = await Promise.all([
      prisma.vendor.count(),
      prisma.vendor.groupBy({ by: ["type"], _count: { id: true } }),
      prisma.vendor.groupBy({ by: ["status"], _count: { id: true } }),
    ]);

    const typeMap: Record<string, number> = {};
    for (const t of byType) typeMap[t.type] = t._count.id;
    const statusMap: Record<string, number> = {};
    for (const s of byStatus) statusMap[s.status] = s._count.id;

    return { success: true, stats: { total, byType: typeMap, byStatus: statusMap } };
  } catch (error) {
    console.error("Error fetching vendor stats:", error);
    return { success: false, error: "Failed to fetch stats." };
  }
}
