"use server";

/**
 * Member import from Excel has been removed.
 * Members are now managed externally via the Membership API.
 * See: src/lib/membership-api.ts, src/app/admin/membership-api-config/
 */
export async function importMembersFromExcel() {
  return { success: false, error: "Members are managed externally via the Membership API. Import is not available." };
}
