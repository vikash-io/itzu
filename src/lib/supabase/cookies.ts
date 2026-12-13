import type { NextResponse } from "next/server";

export const PRODUCTION_SITE_URL = "https://itzuu.vercel.app";

const SUPABASE_AUTH_TOKEN_COOKIE_RE = /^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/i;
const SUPABASE_VERIFIER_COOKIE_RE =
  /^sb-[a-z0-9-]+-auth-token-code-verifier(?:\.\d+)?$/i;

export function isLocalHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "[::1]"
  );
}

/**
 * Resolves the canonical origin for OAuth redirects and auth callbacks.
 * Preserves localhost/127.0.0.1 for local development, and canonicalizes
 * Vercel production/preview hosts to https://itzuu.vercel.app.
 */
export function resolveCanonicalOrigin(
  requestOrigin: string,
  forwardedHost?: string | null,
  forwardedProto?: string | null
): string {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const rawHost = forwardedHost?.split(",")[0]?.trim();
  const rawProto = forwardedProto?.split(",")[0]?.trim() || "https";

  let candidateOrigin = requestOrigin;
  if (rawHost) {
    candidateOrigin = `${rawProto}://${rawHost}`;
  }

  try {
    const parsed = new URL(candidateOrigin);
    if (isLocalHostname(parsed.hostname)) {
      return parsed.origin;
    }

    if (configuredSiteUrl) {
      const configured = new URL(configuredSiteUrl);
      return configured.origin;
    }

    if (parsed.hostname.endsWith(".vercel.app")) {
      return PRODUCTION_SITE_URL;
    }

    return parsed.origin;
  } catch {
    return PRODUCTION_SITE_URL;
  }
}

/**
 * Clears invalid or leftover Supabase auth cookies without touching unrelated cookies.
 */
export function clearStaleSupabaseAuthCookies(
  cookies: ReadonlyArray<{ name: string; value?: string }>,
  response: NextResponse,
  options?: {
    includeCodeVerifier?: boolean;
    isHttps?: boolean;
  }
): number {
  const includeVerifier = Boolean(options?.includeCodeVerifier);
  const secure = Boolean(options?.isHttps);
  let cleared = 0;

  for (const cookie of cookies) {
    const isAuthToken = SUPABASE_AUTH_TOKEN_COOKIE_RE.test(cookie.name);
    const isVerifier =
      includeVerifier && SUPABASE_VERIFIER_COOKIE_RE.test(cookie.name);

    if (isAuthToken || isVerifier) {
      response.cookies.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
        sameSite: "lax",
        secure,
      });
      cleared += 1;
    }
  }

  return cleared;
}
