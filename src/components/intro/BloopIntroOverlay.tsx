"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { GoofyFace, type GoofyMood } from "@/components/ui/GoofyFace";

export const ITZU_INTRO_STORAGE_KEY = "bloop_intro_seen_v1";
export const BLOOP_INTRO_STORAGE_KEY = ITZU_INTRO_STORAGE_KEY;

type IntroPhase = "checking" | "playing" | "exiting" | "done";

// How long the intro plays before the "eyelids" open onto the homepage.
// Keep the prepaint fallback in src/app/layout.tsx longer than this.
const INTRO_HOLD_MS = 3300;
const EXIT_DURATION_S = 0.95;
const EXIT_SAFETY_MS = 1400;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN_OUT = [0.76, 0, 0.24, 1] as const;
const LETTERS = ["I", "T", "Z", "U"];

function markIntroSeen() {
  try {
    sessionStorage.setItem(ITZU_INTRO_STORAGE_KEY, "1");
  } catch {
    // Storage can be blocked (private mode); the intro simply replays next time.
  }
}

function setPrepaintFlag(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    document.documentElement.setAttribute("data-bloop-intro", "active");
  } else {
    document.documentElement.removeAttribute("data-bloop-intro");
  }
}

function setShellInert(isInert: boolean) {
  if (typeof document === "undefined") return;
  const shell = document.getElementById("bloop-app-shell");
  if (!shell) return;
  if (isInert) {
    shell.setAttribute("inert", "");
    shell.setAttribute("aria-hidden", "true");
  } else {
    shell.removeAttribute("inert");
    shell.removeAttribute("aria-hidden");
  }
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * First-visit intro. GOOFY powers on from a single scan line, opens its eyes,
 * looks around (then follows your cursor), the ITZU letters rise in, and the
 * screen splits open like eyelids to reveal the homepage.
 * Skippable by button, click/tap, or any key; skipped for reduced motion.
 */
export function BloopIntroOverlay() {
  const [phase, setPhase] = useState<IntroPhase>("checking");
  const [runId, setRunId] = useState(0);
  const [eyesOpen, setEyesOpen] = useState(false);
  const [mood, setMood] = useState<GoofyMood>("awake");
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const followPointerRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  const rawLookX = useMotionValue(0);
  const rawLookY = useMotionValue(0);
  const lookX = useSpring(rawLookX, { stiffness: 140, damping: 16 });
  const lookY = useSpring(rawLookY, { stiffness: 140, damping: 16 });

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const later = (fn: () => void, ms: number) => {
    timersRef.current.push(setTimeout(fn, ms));
  };

  const finish = useCallback(() => {
    clearTimers();
    followPointerRef.current = false;
    setShellInert(false);
    setPrepaintFlag(false);
    setPhase("done");
    window.dispatchEvent(new Event("itzu:intro-complete"));
  }, []);

  const startExit = useCallback(() => {
    clearTimers();
    followPointerRef.current = false;
    setShellInert(false);
    // Remove the prepaint curtain so the page shows through the opening lids.
    setPrepaintFlag(false);
    setMood("happy");
    setPhase((prev) => (prev === "playing" ? "exiting" : prev));
  }, []);

  const play = useCallback(() => {
    clearTimers();
    setEyesOpen(false);
    setMood("awake");
    rawLookX.set(0);
    rawLookY.set(0);
    followPointerRef.current = false;
    setRunId((id) => id + 1);
    setPhase("playing");

    // Scripted wake-up: open eyes, glance left/right, then follow the pointer.
    later(() => setEyesOpen(true), 950);
    later(() => rawLookX.set(-0.9), 1350);
    later(() => rawLookX.set(0.9), 1750);
    later(() => {
      rawLookX.set(0);
      followPointerRef.current = true;
    }, 2150);
    later(() => setMood("surprised"), 2350);
    later(() => setMood("awake"), 2650);
    later(startExit, INTRO_HOLD_MS);
  }, [rawLookX, rawLookY, startExit]);

  // Decide on mount whether the intro should run at all.
  useEffect(() => {
    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(ITZU_INTRO_STORAGE_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    const skip =
      window.location.pathname !== "/" || alreadySeen || prefersReducedMotion();

    const timer = setTimeout(() => {
      if (skip) {
        markIntroSeen();
        finish();
      } else {
        play();
      }
    }, 0);

    return () => {
      clearTimeout(timer);
      clearTimers();
      setShellInert(false);
    };
  }, [finish, play]);

  // Side effects while playing: lock the page, take focus, listen for skip
  // keys and let GOOFY's eyes follow the pointer.
  useEffect(() => {
    if (phase === "playing") {
      markIntroSeen();
      setShellInert(true);
      setPrepaintFlag(true);
      const raf = requestAnimationFrame(() =>
        dialogRef.current?.focus({ preventScroll: true })
      );

      const onKey = () => startExit();
      const onMove = (event: PointerEvent) => {
        if (!followPointerRef.current) return;
        rawLookX.set((event.clientX / window.innerWidth - 0.5) * 2);
        rawLookY.set((event.clientY / window.innerHeight - 0.5) * 2);
      };
      window.addEventListener("keydown", onKey);
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("pointermove", onMove);
      };
    }

    if (phase === "exiting") {
      // Fallback in case the exit animation's completion never fires
      // (e.g. the tab is hidden mid-animation).
      const safety = setTimeout(finish, EXIT_SAFETY_MS);
      return () => clearTimeout(safety);
    }
  }, [phase, startExit, finish, rawLookX, rawLookY]);

  // Footer "Replay intro" support.
  useEffect(() => {
    const handleReplay = () => {
      if (prefersReducedMotion()) return;
      window.scrollTo({ top: 0 });
      play();
    };
    window.addEventListener("bloop:replay-intro", handleReplay);
    window.addEventListener("itzu:replay-intro", handleReplay);
    return () => {
      window.removeEventListener("bloop:replay-intro", handleReplay);
      window.removeEventListener("itzu:replay-intro", handleReplay);
    };
  }, [play]);

  if (phase === "done" || phase === "checking") {
    return null;
  }

  const exiting = phase === "exiting";

  return (
    <div
      key={runId}
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="ITZU introduction"
      onClick={startExit}
      className={`fixed inset-0 z-[999] overflow-hidden text-[#F5F1E9] outline-none ${
        exiting ? "pointer-events-none" : "cursor-pointer"
      }`}
    >
      {/* Eyelids: two halves that part to reveal the homepage */}
      {(["top", "bottom"] as const).map((half) => (
        <motion.div
          key={half}
          aria-hidden="true"
          initial={false}
          animate={
            exiting ? { y: half === "top" ? "-100%" : "100%" } : { y: "0%" }
          }
          transition={{ duration: EXIT_DURATION_S, ease: EASE_IN_OUT }}
          onAnimationComplete={() => {
            if (exiting && half === "top") finish();
          }}
          className={`absolute inset-x-0 h-1/2 overflow-hidden bg-[#0C131A] ${
            half === "top" ? "top-0" : "bottom-0"
          }`}
        >
          <div
            className={`navy-grid absolute inset-x-0 h-[200%] opacity-60 ${
              half === "top" ? "top-0" : "bottom-0"
            }`}
          />
          {/* Glowing lid edge, visible as the halves part */}
          <motion.div
            initial={false}
            animate={{ opacity: exiting ? 1 : 0 }}
            transition={{ duration: 0.2 }}
            className={`absolute inset-x-0 h-[3px] bg-[#E87545] shadow-[0_0_24px_6px_rgba(232,117,69,0.65)] ${
              half === "top" ? "bottom-0" : "top-0"
            }`}
          />
        </motion.div>
      ))}

      {/* Stage */}
      <motion.div
        initial={false}
        animate={exiting ? { opacity: 0, scale: 1.25 } : { opacity: 1, scale: 1 }}
        transition={{ duration: exiting ? 0.45 : 0.3, ease: EASE_OUT }}
        className="absolute inset-0 flex flex-col items-center justify-center px-6"
      >
        {/* Warm pulsing glow */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0.75, 1], scale: [0.4, 1, 0.94, 1] }}
          transition={{ duration: 2.4, delay: 0.5, ease: "easeInOut" }}
          className="pointer-events-none absolute h-[min(120vw,46rem)] w-[min(120vw,46rem)] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(232,117,69,0.30) 0%, rgba(232,117,69,0.10) 38%, rgba(12,19,26,0) 68%)",
          }}
        />

        {/* Orbiting ring */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.6, rotate: -90 }}
          animate={{ opacity: 1, scale: 1, rotate: 270 }}
          transition={{
            opacity: { duration: 0.6, delay: 0.7 },
            scale: { duration: 0.9, delay: 0.7, ease: EASE_OUT },
            rotate: { duration: 6, delay: 0.7, ease: "linear" },
          }}
          className="pointer-events-none absolute h-[min(86vw,30rem)] w-[min(86vw,30rem)] rounded-full border border-dashed border-[#E87545]/25"
        >
          <span className="absolute top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E87545] shadow-[0_0_14px_4px_rgba(232,117,69,0.6)]" />
        </motion.div>

        <div className="relative flex flex-col items-center text-center">
          {/* Power-on scan line that becomes GOOFY */}
          <div className="relative flex h-[clamp(9rem,34vw,13rem)] w-[clamp(14rem,56vw,21rem)] items-center justify-center">
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 1 }}
              animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
              transition={{ duration: 0.85, times: [0, 0.55, 1], ease: EASE_OUT }}
              className="absolute h-[3px] w-full rounded-full bg-[#E87545] shadow-[0_0_20px_4px_rgba(232,117,69,0.7)]"
            />
            <motion.div
              initial={{ scaleY: 0.02, scaleX: 0.9, opacity: 0 }}
              animate={{ scaleY: 1, scaleX: 1, opacity: 1 }}
              transition={{
                scaleY: { type: "spring", stiffness: 260, damping: 18, delay: 0.45 },
                scaleX: { duration: 0.5, delay: 0.45, ease: EASE_OUT },
                opacity: { duration: 0.15, delay: 0.45 },
              }}
              className="h-full w-full drop-shadow-[0_30px_50px_rgba(0,0,0,0.55)]"
            >
              <GoofyFace
                mood={mood}
                eyesOpen={eyesOpen}
                lookX={lookX}
                lookY={lookY}
                className="h-full w-full"
              />
            </motion.div>
          </div>

          {/* ITZU letters */}
          <p
            aria-label="ITZU"
            className="font-editorial mt-6 flex overflow-hidden text-[clamp(3.25rem,13vw,6.5rem)] leading-none font-bold tracking-[0.18em] sm:mt-8"
          >
            {LETTERS.map((letter, i) => (
              <motion.span
                key={letter}
                aria-hidden="true"
                initial={{ y: "110%", opacity: 0, filter: "blur(10px)" }}
                animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                transition={{ duration: 0.7, delay: 1.05 + i * 0.09, ease: EASE_OUT }}
                className="inline-block"
              >
                {letter}
              </motion.span>
            ))}
          </p>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.6, ease: EASE_OUT }}
            className="mt-3 text-lg font-medium text-[#E8D9C5]/85 sm:text-2xl"
          >
            It&apos;s{" "}
            <span className="relative inline-block font-semibold text-[#E87545]">
              you.
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, delay: 2.0, ease: EASE_OUT }}
                className="absolute -bottom-1 left-0 h-[2px] w-full origin-left bg-[#E87545]"
              />
            </span>
          </motion.p>
        </div>

        {/* Progress bar */}
        <div className="absolute inset-x-6 bottom-8 mx-auto flex max-w-md flex-col items-center gap-3 sm:bottom-10">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#F5F1E9]/10">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: INTRO_HOLD_MS / 1000, ease: "linear" }}
              className="h-full w-full origin-left bg-[#E87545]"
            />
          </div>
          <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.3em] text-[#F5F1E9]/45 uppercase">
            Waking up GOOFY
          </p>
        </div>
      </motion.div>

      {!exiting && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            startExit();
          }}
          className="absolute top-5 right-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#F5F1E9]/20 bg-[#F5F1E9]/5 px-4 text-sm font-semibold text-[#F5F1E9] backdrop-blur-sm transition-colors hover:border-[#E87545] hover:bg-[#E87545] hover:text-[#17212B] sm:top-8 sm:right-8"
        >
          Skip
          <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor">
            <path d="M3 3.5v9l6-4.5-6-4.5zm6.5 0v9h2v-9h-2z" />
          </svg>
        </button>
      )}
    </div>
  );
}
