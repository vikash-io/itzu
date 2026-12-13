import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { clearStaleSupabaseAuthCookies } from "@/lib/supabase/cookies";

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut().catch(() => undefined);
  }

  const response = NextResponse.json({ ok: true });
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  clearStaleSupabaseAuthCookies(request.cookies.getAll(), response, {
    includeCodeVerifier: true,
    isHttps,
  });

  return response;
}
