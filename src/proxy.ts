import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/env";
import { clearStaleSupabaseAuthCookies } from "@/lib/supabase/cookies";

const PROTECTED_ROUTE_PREFIXES = [
  "/products",
  "/product",
  "/features",
  "/shop",
  "/cart",
  "/checkout",
  "/orders",
  "/account",
  "/admin",
] as const;

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const config = getSupabaseConfig();
  if (!config) {
    return supabaseResponse;
  }

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        if (headers) {
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          );
        }
      },
    },
  });

  // Verify JWT claims and refresh session cookies before protected route checks
  const { data } = await supabase.auth.getClaims();
  const hasSession = Boolean(data?.claims);
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  if (!hasSession) {
    // Clean up stale/invalid session tokens without touching active PKCE verifiers
    clearStaleSupabaseAuthCookies(request.cookies.getAll(), supabaseResponse, {
      includeCodeVerifier: false,
      isHttps,
    });
  }

  const { pathname, search } = request.nextUrl;
  const requiresAuth = PROTECTED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!hasSession && requiresAuth) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set("next", search ? `${pathname}${search}` : pathname);
    const redirectResponse = NextResponse.redirect(loginUrl);
    clearStaleSupabaseAuthCookies(request.cookies.getAll(), redirectResponse, {
      includeCodeVerifier: false,
      isHttps,
    });
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|webm)$).*)",
  ],
};
