"use client";

import React, { useEffect, useId, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

export type GoofyMood =
  | "awake"
  | "happy"
  | "sleepy"
  | "love"
  | "surprised"
  | "wink";

interface GoofyFaceProps {
  mood?: GoofyMood;
  /** Eyes closed to a thin line when false (used by the intro's wake-up). */
  eyesOpen?: boolean;
  /** Where the eyes look, each from -1 to 1. Pass springs for smooth motion. */
  lookX?: MotionValue<number>;
  lookY?: MotionValue<number>;
  /** Blink on its own every few seconds. */
  autoBlink?: boolean;
  /** Case colour. Defaults to GOOFY orange. */
  caseColor?: string;
  className?: string;
  title?: string;
}

export const GOOFY_ORANGE = "#F26A1B";
const CREAM = "#F6E7D2";
const SCREEN = "#06080B";
const EYE_YELLOW = "#F3EE79";
const EYE_LEFT_X = 120;
const EYE_RIGHT_X = 200;
const EYE_Y = 142;

function Eye({
  mood,
  side,
  pupilX,
  pupilY,
  clipId,
}: {
  mood: GoofyMood;
  side: "left" | "right";
  pupilX: MotionValue<number>;
  pupilY: MotionValue<number>;
  clipId: string;
}) {
  const effective =
    mood === "wink" ? (side === "left" ? "awake" : "happy") : mood;
  // Grumpy lids tilt down towards the middle, like the real GOOFY.
  const lidTilt = side === "left" ? 7 : -7;

  if (effective === "happy") {
    return (
      <path
        d="M-22 10 Q0 -22 22 10"
        fill="none"
        stroke={EYE_YELLOW}
        strokeWidth="10"
        strokeLinecap="round"
      />
    );
  }

  if (effective === "love") {
    return (
      <path
        d="M0 22 C-34 0 -24 -26 0 -11 C24 -26 34 0 0 22 Z"
        fill="#FF6F91"
      />
    );
  }

  const radius = effective === "surprised" ? 28 : 25;
  const pupilR = effective === "surprised" ? 8 : 10;
  const lidCover =
    effective === "sleepy" ? 0.82 : effective === "surprised" ? 0 : 0.34;

  return (
    <g clipPath={`url(#${clipId})`}>
      <circle r={radius} fill={EYE_YELLOW} />
      <motion.g style={{ x: pupilX, y: pupilY }}>
        <circle r={pupilR} fill="#0B0B0B" />
        <circle cx={-3} cy={-3} r={2.6} fill="#FFFFFF" />
      </motion.g>
      {lidCover > 0 && (
        <motion.rect
          x={-radius - 6}
          width={radius * 2 + 12}
          height={radius * 2}
          fill={SCREEN}
          initial={false}
          animate={{ y: -radius * 3 + radius * 2 * lidCover, rotate: lidTilt }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
        />
      )}
    </g>
  );
}

/**
 * GOOFY drawn as scalable SVG: the cat-ear keychain case, the screen and two
 * cartoon eyes that look around, blink and change mood.
 */
export function GoofyFace({
  mood = "awake",
  eyesOpen = true,
  lookX,
  lookY,
  autoBlink = true,
  caseColor = GOOFY_ORANGE,
  className,
  title,
}: GoofyFaceProps) {
  const uid = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const fallbackX = useMotionValue(0);
  const fallbackY = useMotionValue(0);
  const lx = lookX ?? fallbackX;
  const ly = lookY ?? fallbackY;
  const eyesX = useTransform(lx, (v) => v * 10);
  const eyesY = useTransform(ly, (v) => v * 6);
  const pupilX = useTransform(lx, (v) => v * 9);
  const pupilY = useTransform(ly, (v) => v * 7);
  const glare = useSpring(useTransform(lx, (v) => v * -12), {
    stiffness: 120,
    damping: 20,
  });

  const [blinking, setBlinking] = useState(false);
  const canBlink =
    autoBlink && eyesOpen && !reduceMotion && mood !== "sleepy" && mood !== "happy";

  useEffect(() => {
    if (!canBlink) return;
    let closeTimer: ReturnType<typeof setTimeout>;
    let nextTimer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      nextTimer = setTimeout(() => {
        setBlinking(true);
        closeTimer = setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 140);
      }, 2200 + Math.random() * 2600);
    };
    schedule();
    return () => {
      clearTimeout(closeTimer);
      clearTimeout(nextTimer);
    };
  }, [canBlink]);

  const eyeScaleY = !eyesOpen ? 0.06 : blinking ? 0.1 : 1;

  return (
    <svg
      viewBox="0 0 320 240"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <defs>
        <linearGradient id={`shade-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
        <filter id={`glow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`screen-clip-${uid}`}>
          <rect x="46" y="84" width="228" height="116" rx="22" />
        </clipPath>
        <clipPath id={`eye-clip-${uid}`}>
          <circle r="29" />
        </clipPath>
      </defs>

      {/* Keyring */}
      <circle cx="160" cy="16" r="13" fill="none" stroke="#C3C8CE" strokeWidth="4.5" />
      <rect x="156" y="27" width="8" height="14" rx="3" fill="#AEB4BA" />

      {/* Case: body, cat ears and hanging tab */}
      <g fill={caseColor}>
        <path d="M40 78 L60 16 Q65 4 76 12 L124 60 Z" strokeLinejoin="round" />
        <path d="M280 78 L260 16 Q255 4 244 12 L196 60 Z" strokeLinejoin="round" />
        <rect x="134" y="36" width="52" height="34" rx="12" />
        <rect x="20" y="54" width="280" height="172" rx="36" />
      </g>
      <g opacity="1">
        <path d="M40 78 L60 16 Q65 4 76 12 L124 60 Z" fill={`url(#shade-${uid})`} />
        <path d="M280 78 L260 16 Q255 4 244 12 L196 60 Z" fill={`url(#shade-${uid})`} />
        <rect x="20" y="54" width="280" height="172" rx="36" fill={`url(#shade-${uid})`} />
      </g>
      <circle cx="160" cy="49" r="6.5" fill="rgba(0,0,0,0.35)" />

      {/* Cream ear tips */}
      <path d="M58 46 L66 22 L84 40 Z" fill={CREAM} />
      <path d="M262 46 L254 22 L236 40 Z" fill={CREAM} />

      {/* Heart detail */}
      <path
        d="M276 214 C266 207 268 199 276 203 C284 199 286 207 276 214 Z"
        fill={CREAM}
      />

      {/* Screen */}
      <rect x="44" y="82" width="232" height="120" rx="24" fill="rgba(0,0,0,0.28)" />
      <rect x="46" y="84" width="228" height="116" rx="22" fill={SCREEN} />

      <g clipPath={`url(#screen-clip-${uid})`}>
        <motion.g style={{ x: eyesX, y: eyesY }}>
          <motion.g
            animate={{ scaleY: eyeScaleY }}
            transition={{ duration: blinking ? 0.07 : 0.28, ease: "easeInOut" }}
            filter={`url(#glow-${uid})`}
          >
            {(["left", "right"] as const).map((side) => (
              <g
                key={side}
                transform={`translate(${side === "left" ? EYE_LEFT_X : EYE_RIGHT_X} ${EYE_Y})`}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.g
                    key={mood}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.4, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  >
                    <Eye
                      mood={mood}
                      side={side}
                      pupilX={pupilX}
                      pupilY={pupilY}
                      clipId={`eye-clip-${uid}`}
                    />
                  </motion.g>
                </AnimatePresence>
              </g>
            ))}
          </motion.g>
        </motion.g>

        {/* Glass glare that drifts against the eyes */}
        <motion.path
          d="M66 98 C110 90 170 89 222 95"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="8"
          strokeLinecap="round"
          style={{ x: glare }}
        />
      </g>
    </svg>
  );
}

/**
 * Returns smoothed look values (-1..1) that follow the pointer or finger
 * anywhere on the page, relative to the given element's centre.
 */
export function usePointerLook(
  targetRef: React.RefObject<HTMLElement | null>,
  enabled = true
) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 170, damping: 18, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 170, damping: 18, mass: 0.6 });

  useEffect(() => {
    if (!enabled) return;
    const onMove = (event: PointerEvent) => {
      const el = targetRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      rawX.set(clamp((event.clientX - cx) / (window.innerWidth / 2)));
      rawY.set(clamp((event.clientY - cy) / (window.innerHeight / 2)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
    };
  }, [enabled, rawX, rawY, targetRef]);

  return { x, y, rawX, rawY };
}
