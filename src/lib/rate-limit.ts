// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

/**
 * Check rate limit for a given key (e.g., IP address).
 * Returns { allowed: boolean, retryAfterMs?: number }.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number = 10,
  windowMs: number = 60_000
): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, retryAfterMs: entry.resetTime - now };
  }

  entry.count++;
  return { allowed: true };
}

/**
 * Rate limit decorator for server actions.
 * Throws if rate limited, so it can be used at the top of any server action.
 * 
 * @param keyPrefix - A namespace for this action type (e.g. "booking", "checkin")
 * @param maxRequests - Max requests in the window
 * @param windowMs - Time window in milliseconds
 * @returns void — throws on rate limit
 */
export function rateLimitServerAction(
  keyPrefix: string,
  maxRequests: number = 10,
  windowMs: number = 60_000
): void {
  // Use a per-request key since we can't get IP from server actions directly
  // This provides a global rate limit across all users for sensitive operations
  const key = `sa:${keyPrefix}`;
  const { allowed, retryAfterMs } = checkRateLimit(key, maxRequests, windowMs);
  if (!allowed) {
    const retryAfter = Math.ceil((retryAfterMs || windowMs) / 1000);
    throw new Error(`Rate limit exceeded. Please try again in ${retryAfter} seconds.`);
  }
}

// Clean up old entries periodically (every 5 minutes)
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitMap.entries()) {
      if (now > entry.resetTime) {
        rateLimitMap.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}
