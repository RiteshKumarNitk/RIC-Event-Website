import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";

/**
 * Get the JWT secret from environment variables.
 * Throws if not configured.
 */
export function getJwtSecret(): Uint8Array {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error(
      "JWT secret not configured. Set NEXTAUTH_SECRET or AUTH_SECRET environment variable."
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Require admin role from NextAuth session token.
 * Returns the token if admin, or null if not authorized.
 */
export async function requireAdmin(req: NextRequest) {
  const secretStr = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (!secretStr) {
    throw new Error("JWT secret not configured. Set NEXTAUTH_SECRET or AUTH_SECRET environment variable.");
  }

  const isProduction = process.env.NODE_ENV === 'production';
  const cookieName = isProduction ? '__Secure-authjs.session-token' : 'authjs.session-token';

  const token = await getToken({
    req: req as any,
    secret: secretStr,
    cookieName: cookieName,
    salt: cookieName,
  });

  if (!token || token.role !== "ADMIN") {
    return null;
  }

  return token;
}
