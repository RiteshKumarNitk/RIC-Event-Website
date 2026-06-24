import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

/**
 * Member session data stored in the JWT.
 * No local Member model — all data comes from the external API.
 */
export interface MemberSessionData {
  memberId: string;       // e.g. "RIC12345"
  memberName: string;     // e.g. "John Doe"
  membershipType: string; // e.g. "Premium", "General"
  email: string;
  phone: string;
}

const SESSION_COOKIE = "member-token";
const SESSION_DURATION = 7 * 24 * 60 * 60; // 7 days in seconds

/**
 * Get the JWT secret for signing member tokens.
 */
function getJwtSecret(): Uint8Array {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "JWT secret not configured. Set NEXTAUTH_SECRET or AUTH_SECRET environment variable."
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Create a member session JWT and set it as an httpOnly cookie.
 */
export async function createMemberSession(data: MemberSessionData) {
  const token = await new SignJWT({
    memberId: data.memberId,
    memberName: data.memberName,
    membershipType: data.membershipType,
    email: data.email,
    phone: data.phone,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });

  return token;
}

/**
 * Get the current member session from the JWT cookie.
 * Returns null if not authenticated or token is invalid/expired.
 */
export async function getCurrentMemberSession(): Promise<MemberSessionData | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getJwtSecret());
    return {
      memberId: payload.memberId as string,
      memberName: payload.memberName as string,
      membershipType: payload.membershipType as string,
      email: payload.email as string,
      phone: payload.phone as string,
    };
  } catch {
    return null;
  }
}

/**
 * Destroy the member session by clearing the cookie.
 */
export async function destroyMemberSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
