import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  clearStaleSupabaseAuthCookies,
  resolveCanonicalOrigin,
} from "@/lib/supabase/cookies";

function sanitizeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/products";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = resolveCanonicalOrigin(
    request.nextUrl.origin,
    request.headers.get("x-forwarded-host"),
    request.headers.get("x-forwarded-proto")
  );
  const isHttps = origin.startsWith("https://");
  const code = searchParams.get("code");
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));
  const authError = searchParams.get("error_description") ?? searchParams.get("error");

  const redirectWithClearedCookies = (errorMsg: string) => {
    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set("error", errorMsg);
    const response = NextResponse.redirect(failUrl);
    clearStaleSupabaseAuthCookies(request.cookies.getAll(), response, {
      includeCodeVerifier: true,
      isHttps,
    });
    return response;
  };

  if (authError) {
    return redirectWithClearedCookies(authError);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return redirectWithClearedCookies("Supabase client is not configured.");
    }

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin));
    }

    return redirectWithClearedCookies(
      error.message || "Google sign-in session could not be verified. Please try again."
    );
  }

  return redirectWithClearedCookies("missing_auth_code");
}
