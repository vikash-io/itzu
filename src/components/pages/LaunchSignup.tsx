"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GoofyFace, usePointerLook } from "@/components/ui/GoofyFace";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Homepage closing section: email signup for launch news. */
export function LaunchSignup() {
  const reduceMotion = useReducedMotion();
  const faceRef = React.useRef<HTMLDivElement>(null);
  const { x, y } = usePointerLook(faceRef, !reduceMotion);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setStatus("sending");
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed.split("@")[0].slice(0, 120),
          email: trimmed,
          productSlug: "goofy",
          topic: "Launch notification",
          message: "Please email me when GOOFY launches.",
          website,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !result.ok) {
        setError(result.error ?? "Something went wrong. Please try again.");
        setStatus("idle");
        return;
      }
      setStatus("sent");
    } catch {
      setError("Network error. Please check your connection and try again.");
      setStatus("idle");
    }
  };

  const sent = status === "sent";

  return (
    <section
      id="launch"
      aria-labelledby="launch-heading"
      className="navy-grid relative overflow-hidden bg-[#0C131A] py-16 text-[#F5F1E9] sm:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-[#E87545]/20 blur-3xl"
      />
      <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-5 sm:px-8 md:grid-cols-[1fr_1.2fr]">
        <div ref={faceRef} className="mx-auto w-full max-w-[18rem]">
          <GoofyFace mood={sent ? "love" : "awake"} lookX={x} lookY={y} className="h-auto w-full" />
        </div>

        <div className="text-center md:text-left">
          <p className="text-sm font-semibold text-[#E87545]">Coming soon</p>
          <h2
            id="launch-heading"
            className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] sm:text-5xl"
          >
            Be first to meet GOOFY.
          </h2>
          <p className="mt-3 text-base text-[#E8D9C5]/85">
            Leave your email and we&apos;ll tell you the moment GOOFY is ready to order.
          </p>

          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.p
                key="sent"
                role="status"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 inline-flex min-h-12 items-center rounded-full bg-[#15803D]/25 px-5 text-sm font-semibold text-[#86EFAC]"
              >
                You&apos;re on the list. GOOFY can&apos;t wait to meet you.
              </motion.p>
            ) : (
              <motion.form
                key="form"
                onSubmit={submit}
                noValidate
                exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                className="mt-6"
              >
                <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
                  <label>
                    Leave this field empty
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </label>
                </div>
                <div className="flex flex-col gap-2 rounded-full sm:flex-row sm:border sm:border-[#F5F1E9]/15 sm:bg-[#101820] sm:p-1.5">
                  <label className="flex-1">
                    <span className="visually-hidden">Email address</span>
                    <input
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="min-h-12 w-full rounded-full border border-[#F5F1E9]/15 bg-[#101820] px-5 text-sm text-[#F5F1E9] outline-none placeholder:text-[#E8D9C5]/40 focus:border-[#E87545] sm:border-0 sm:bg-transparent"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={status === "sending"}
                    className="min-h-12 rounded-full bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    {status === "sending" ? "Sending…" : "Notify me"}
                  </button>
                </div>
                {error && (
                  <p role="alert" className="mt-2 text-sm text-[#FCA5A5]">
                    {error}
                  </p>
                )}
                <p className="mt-3 text-xs text-[#E8D9C5]/55">
                  One email when GOOFY launches. No spam.
                </p>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
