"use server";

/**
 * Members are now managed externally via the Membership API.
 * This file is kept as a placeholder — all member data comes from the external API.
 * See: src/lib/membership-api.ts, src/app/admin/membership-api-config/
 */

export async function getExternalMembers() {
  // Members are fetched from the external Membership API
  // See: membership-api.ts -> getMemberDetails()
  return [];
}
