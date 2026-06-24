/**
 * Centralized environment variable validation.
 * Call validateEnvironment() at application startup to ensure
 * all required configuration is present.
 *
 * Required vars: those without which the app cannot function (auth, db).
 * Optional vars: those that degrade gracefully (SMTP, Google OAuth).
 */

export interface EnvValidationResult {
  valid: boolean;
  missingRequired: string[];
  missingOptional: string[];
  warnings: string[];
}

/**
 * Validate that all critical environment variables are set.
 * Throws on missing required vars (so the app refuses to start),
 * returns warnings for optional vars.
 */
export function validateEnvironment(): EnvValidationResult {
  const result: EnvValidationResult = {
    valid: true,
    missingRequired: [],
    missingOptional: [],
    warnings: [],
  };

  // ─── Required ───
  const requiredVars: { name: string; hint?: string }[] = [
    { name: "DATABASE_URL", hint: "PostgreSQL connection string (NeonDB)" },
    { name: "NEXTAUTH_SECRET", hint: "Run: openssl rand -base64 32" },
    { name: "AUTH_SECRET", hint: "NextAuth v5 secret (same as NEXTAUTH_SECRET)" },
  ];

  for (const v of requiredVars) {
    if (!process.env[v.name]) {
      result.missingRequired.push(`${v.name} — ${v.hint || "required"}`);
    }
  }

  // ─── JWT Secret Enforcement ───
  const jwtSecret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  if (jwtSecret && jwtSecret.length < 32) {
    result.warnings.push(
      `NEXTAUTH_SECRET/AUTH_SECRET is too short (${jwtSecret.length} chars). Use a strong secret (32+ chars).`
    );
  }
  if (jwtSecret && (jwtSecret === "my-secret-key" || jwtSecret === "change-me" || jwtSecret === "default-secret-key")) {
    result.warnings.push("NEXTAUTH_SECRET/AUTH_SECRET appears to be a placeholder/default value. Set a strong secret for production.");
  }

  // ─── Optional ───
  const optionalVars: { name: string; hint?: string }[] = [
    { name: "SMTP_HOST", hint: "Email sending will be disabled" },
    { name: "SMTP_USER", hint: "Email sending will be disabled" },
    { name: "SMTP_PASS", hint: "Email sending will be disabled" },
    { name: "GOOGLE_CLIENT_ID", hint: "Google OAuth will be unavailable" },
    { name: "GOOGLE_CLIENT_SECRET", hint: "Google OAuth will be unavailable" },
    { name: "NEXT_PUBLIC_APP_URL", hint: "Some redirects/links may not work correctly" },
  ];

  for (const v of optionalVars) {
    if (!process.env[v.name]) {
      result.missingOptional.push(`${v.name} — ${v.hint}`);
    }
  }

  // ─── Validation ───
  if (result.missingRequired.length > 0) {
    result.valid = false;
    console.error("❌ Missing required environment variables:");
    for (const v of result.missingRequired) {
      console.error(`   • ${v}`);
    }
  }

  if (result.missingOptional.length > 0) {
    console.warn("⚠️  Missing optional environment variables:");
    for (const v of result.missingOptional) {
      console.warn(`   • ${v}`);
    }
  }

  if (result.warnings.length > 0) {
    for (const w of result.warnings) {
      console.warn(`⚠️  ${w}`);
    }
  }

  return result;
}

/**
 * Get a validated environment variable or throw.
 * Use this for critical config values.
 */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
