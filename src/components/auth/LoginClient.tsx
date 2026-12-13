"use client";

import React, { useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/env";
import {
  PRODUCTION_SITE_URL,
  isLocalHostname,
} from "@/lib/supabase/cookies";
import { ItzuBrandLogo } from "@/components/ui/BloopBrandLogo";

interface LoginClientProps {
  nextPath?: string;
  initialError?: string | null;
}

export function LoginClient({
  nextPath = "/products",
  initialError = null,
}: LoginClientProps) {
  const [oauthPending, setOauthPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/products";

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    const supabase = getSupabaseBrowserClient();
    const config = getSupabaseConfig();
    if (!supabase || !config) {
      setErrorMessage("Supabase configuration is unavailable.");
      return;
    }

    setOauthPending(true);
    try {
      try {
        const settingsRes = await fetch(`${config.url}/auth/v1/settings`, {
          headers: { apikey: config.publishableKey },
        });
        if (settingsRes.ok) {
          const settingsData = (await settingsRes.json()) as {
            external?: { google?: boolean };
          };
          if (settingsData.external && settingsData.external.google !== true) {
            setErrorMessage(
              "Google sign-in is currently unavailable. Please try again later."
            );
            setOauthPending(false);
            return;
          }
        }
      } catch {
        // Proceed cleanly to standard OAuth call if settings check is unreachable
      }

      const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
      const callbackOrigin = isLocalHostname(window.location.hostname)
        ? window.location.origin
        : configuredSiteUrl || PRODUCTION_SITE_URL;

      const callbackUrl = `${callbackOrigin}/auth/callback?next=${encodeURIComponent(
        safeNext
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setOauthPending(false);
      }
    } catch {
      setErrorMessage("Network error while connecting to Google sign-in.");
      setOauthPending(false);
    }
  };

  return (
    <div className="bg-[#F5F1E9] py-14 text-[#17212B] sm:py-24">
      <div className="mx-auto max-w-md px-5 sm:px-8">
        <div className="mb-5">
          <ItzuBrandLogo surface="light" showSubtitle />
        </div>

        <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.12em] text-[#B84A1E] uppercase">
          Welcome back
        </p>
        <h1
          id="main-heading"
          className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B]"
        >
          Sign in to ITZU
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#555E67]">
          Use your Google account to see our products, save a cart and place
          order requests.
        </p>

        <div className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
          {errorMessage && (
            <div
              role="alert"
              className="mb-6 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-xs leading-relaxed text-[#B91C1C]"
            >
              <p className="font-semibold">{errorMessage}</p>
            </div>
          )}

          {/* Primary Required Authentication: Google OAuth */}
          <button
            type="button"
            disabled={oauthPending}
            onClick={() => void handleGoogleSignIn()}
            className="inline-flex min-h-13 w-full items-center justify-center gap-3 border border-[#17212B] bg-[#17212B] px-6 text-sm font-bold text-[#FFFFFF] transition-colors hover:border-[#E87545] hover:bg-[#E87545] hover:text-[#17212B] disabled:opacity-60"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
              />
              <path
                fill="#34A853"
                d="M3.5 7.4l3.2 2.4C7.5 7.7 9.6 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"
              />
              <path
                fill="#FBBC05"
                d="M12 21.6c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.5-1.9.9-3.4.9-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.6 3.2 4.9 5.4 8.8 5.4z"
              />
              <path
                fill="#4285F4"
                d="M21.2 12.2c0-.7-.1-1.2-.2-1.8H12v3.8h5.2c-.3 1.4-1.1 2.4-2.2 3.1l2.9 2.4c1.7-1.6 3.3-4.1 3.3-7.5z"
              />
            </svg>
            <span>{oauthPending ? "Redirecting to Google..." : "Continue with Google"}</span>
          </button>

          <p className="mt-3 text-center font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
            New here? Signing in with Google creates your account.
          </p>

          <div className="mt-6 border-t border-[#DDD4C6] pt-4 text-center">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center font-[family-name:var(--font-mono)] text-xs text-[#68717A] hover:text-[#17212B]"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
