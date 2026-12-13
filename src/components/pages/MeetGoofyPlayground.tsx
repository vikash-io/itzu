"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { GoofyFace, usePointerLook, type GoofyMood } from "@/components/ui/GoofyFace";

const MOODS: { id: GoofyMood; label: string; line: string }[] = [
  { id: "awake", label: "Awake", line: "Hi! It's you." },
  { id: "happy", label: "Happy", line: "This is my favourite song." },
  { id: "love", label: "Love", line: "Missed you today." },
  { id: "surprised", label: "Surprised", line: "Whoa, a new photo?" },
  { id: "wink", label: "Wink", line: "Our little secret." },
  { id: "sleepy", label: "Sleepy", line: "Zzz… battery saver on." },
];

const BOOP_REACTIONS: GoofyMood[] = ["happy", "love", "surprised", "wink"];


/**
 * Homepage playground: a live GOOFY whose eyes follow the cursor or finger.
 * Pick a mood, or tap GOOFY to boop it and see a reaction.
 */
export function MeetGoofyPlayground() {
  const reduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const { x, y } = usePointerLook(stageRef, !reduceMotion);
  const [mood, setMood] = useState<GoofyMood>("awake");
  const [reaction, setReaction] = useState<GoofyMood | null>(null);
  const [boops, setBoops] = useState(0);
  const [bump, setBump] = useState(0);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (reactionTimer.current) clearTimeout(reactionTimer.current);
    },
    []
  );

  const shownMood = reaction ?? mood;
  const shownLine =
    reaction !== null
      ? ["Hehe, that tickles!", "Boop received.", "Again! Again!", "You found my button."][
          boops % 4
        ]
      : (MOODS.find((m) => m.id === mood)?.line ?? "");

  const boop = () => {
    const next = BOOP_REACTIONS[boops % BOOP_REACTIONS.length];
    setBoops((n) => n + 1);
    setBump((n) => n + 1);
    setReaction(next);
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    reactionTimer.current = setTimeout(() => setReaction(null), 1400);
  };

  return (
    <section
      id="say-hi"
      aria-labelledby="say-hi-heading"
      className="relative overflow-hidden border-t border-[#DDD4C6] bg-[#FFFFFF] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12">
        <div className="lg:col-span-5">
          <p className="text-sm font-semibold text-[#B84A1E]">Try it</p>
          <h2
            id="say-hi-heading"
            className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
          >
            Say hi to GOOFY.
          </h2>
          <p className="prose-pretty mt-4 max-w-md text-base leading-relaxed text-[#555E67] sm:text-lg">
            Move your cursor or drag your finger and GOOFY follows you. Pick a mood,
            or tap GOOFY to give it a boop.
          </p>

          <div
            role="radiogroup"
            aria-label="GOOFY's mood"
            className="mt-7 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap"
          >
            {MOODS.map((m) => {
              const active = m.id === mood;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setReaction(null);
                    setMood(m.id);
                  }}
                  className={`relative min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                    active
                      ? "border-[#17212B] text-[#FFFFFF]"
                      : "border-[#DDD4C6] bg-[#F5F1E9] text-[#17212B] hover:border-[#E87545]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="goofy-mood-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#17212B]"
                    />
                  )}
                  <span className="relative">{m.label}</span>
                </button>
              );
            })}
          </div>

          <p className="mt-6 text-sm text-[#68717A]" aria-live="polite">
            Boops so far:{" "}
            <motion.span
              key={boops}
              initial={reduceMotion ? false : { scale: 1.6, color: "#E87545" }}
              animate={{ scale: 1, color: "#17212B" }}
              className="inline-block font-semibold"
            >
              {boops}
            </motion.span>
          </p>
        </div>

        <div className="lg:col-span-7">
          <div
            ref={stageRef}
            className="navy-grid studio-spotlight-navy relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[2rem] bg-[#17212B] sm:aspect-[16/10]"
          >
            {/* Speech bubble */}
            <AnimatePresence mode="wait">
              <motion.p
                key={shownLine}
                initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 380, damping: 26 }}
                className="absolute top-[8%] left-1/2 max-w-[80%] -translate-x-1/2 rounded-2xl rounded-bl-sm bg-[#F5F1E9] px-4 py-2 text-center text-sm font-semibold text-[#17212B] shadow-lg sm:text-base"
                aria-live="polite"
              >
                {shownLine}
              </motion.p>
            </AnimatePresence>

            {/* Sleepy Zzz */}
            <AnimatePresence>
              {shownMood === "sleepy" && !reduceMotion && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="pointer-events-none absolute top-[28%] right-[20%]"
                >
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0, y: 0, x: 0 }}
                      animate={{ opacity: [0, 1, 0], y: -50, x: 18 }}
                      transition={{ duration: 2.2, delay: i * 0.6, repeat: Infinity }}
                      className="font-editorial absolute text-2xl font-bold text-[#E8D9C5]"
                    >
                      z
                    </motion.span>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              key={bump}
              type="button"
              onClick={boop}
              aria-label="Boop GOOFY"
              initial={reduceMotion || bump === 0 ? false : { scale: 0.9, rotate: -4 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 12 }}
              whileHover={reduceMotion ? undefined : { scale: 1.03 }}
              className="relative mt-14 w-[min(80%,26rem)] sm:mt-10 rounded-[3rem] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)] focus-visible:outline-offset-8"
            >
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
                transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <GoofyFace
                  mood={shownMood}
                  lookX={x}
                  lookY={y}
                  className="h-auto w-full"
                />
              </motion.div>
            </motion.button>

            <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.2em] whitespace-nowrap text-[#F5F1E9]/50 uppercase">
              Tap GOOFY
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
