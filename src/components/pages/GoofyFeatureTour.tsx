"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RevealSection } from "@/components/ui/MotionPrimitives";


interface InspectionChapter {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  specsHighlight: string[];
  image: string;
  alt: string;
  hotspotLabel: string;
  hotspotCoords: { x: string; y: string };
}

const INSPECTION_CHAPTERS: InspectionChapter[] = [
  {
    id: "visor-display",
    code: "01",
    title: "Animated eyes that react to you",
    subtitle: "Touch screen",
    description:
      "GOOFY's touch screen shows big cartoon eyes. They look around, blink and react when you tap them.",
    specsHighlight: [
      "Looks around and blinks",
      "Reacts when you tap the screen",
      "1.47-inch colour touch screen",
    ],
    image: "/products/goofy/goofy-eyes-in-hand.jpg",
    alt: "GOOFY held between two fingers, showing big yellow cartoon eyes.",
    hotspotLabel: "Touch screen",
    hotspotCoords: { x: "58%", y: "44%" },
  },
  {
    id: "now-playing",
    code: "02",
    title: "See what's playing",
    subtitle: "Now playing",
    description:
      "When music is playing, GOOFY shows the song, the artist and the album art, with a progress bar.",
    specsHighlight: ["Song and artist name", "Album art", "Progress bar"],
    image: "/products/goofy/goofy-now-playing.jpg",
    alt: "GOOFY showing the song currently playing, with album art.",
    hotspotLabel: "Now playing",
    hotspotCoords: { x: "52%", y: "52%" },
  },
  {
    id: "up-next",
    code: "03",
    title: "Know what's up next",
    subtitle: "Up next",
    description:
      "Peek at the next few songs in your queue, right from your keys.",
    specsHighlight: [
      "Next songs in your queue",
      "Easy-to-read list",
      "Album art for each song",
    ],
    image: "/products/goofy/goofy-up-next.jpg",
    alt: "Close-up of GOOFY's screen listing the next songs in the queue.",
    hotspotLabel: "Up next",
    hotspotCoords: { x: "52%", y: "56%" },
  },
  {
    id: "everyday-carry",
    code: "04",
    title: "Clips onto your keys",
    subtitle: "Keyring & chain",
    description:
      "A metal keyring and chain keep GOOFY on your keys, in your pocket or on your bag.",
    specsHighlight: [
      "Metal keyring and chain",
      "Small enough for a pocket",
      "Bright orange cat-ear case",
    ],
    image: "/products/goofy/goofy-hero-keychain.jpg",
    alt: "GOOFY hanging from a metal keyring and chain.",
    hotspotLabel: "Keyring",
    hotspotCoords: { x: "56%", y: "12%" },
  },
];


/** Tap-through tour of GOOFY's features, shown on the GOOFY product page. */
export function GoofyFeatureTour() {
  const shouldReduceMotion = useReducedMotion();
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const activeChapter =
    INSPECTION_CHAPTERS[activeChapterIdx] ?? INSPECTION_CHAPTERS[0];

  return (
    <>
      {/* =================================================================
          FEATURE TOUR — SCROLL-TRIGGERED INSPECTION
         ================================================================= */}
      <section
        id="hardware-study"
        className="border-t border-[#DDD4C6] bg-[#F5F1E9] py-12 sm:py-20 lg:py-26"
        aria-labelledby="hardware-study-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-[#B84A1E]">
                Features
              </p>
              <h2
                id="hardware-study-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
              >
                What GOOFY can do
              </h2>
              <p className="prose-pretty mt-3 text-base text-[#555E67] sm:text-lg">
                Four everyday things GOOFY does. Tap one to see it up close.
              </p>
            </div>
          </RevealSection>

          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
            {/* Sticky Left Inspection Stage (desktop only; phones get an image inside each card) */}
            <div className="hidden lg:sticky lg:top-24 lg:col-span-6 lg:block">
              <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#FFFFFF]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeChapter.image}
                    initial={
                      shouldReduceMotion ? false : { opacity: 0.55, scale: 1.04 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      shouldReduceMotion ? undefined : { opacity: 0.55, scale: 0.98 }
                    }
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={activeChapter.image}
                      alt={activeChapter.alt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Animated Industrial Callout Reticle */}
                <motion.div
                  key={activeChapter.id}
                  initial={shouldReduceMotion ? false : { scale: 0.88, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    left: activeChapter.hotspotCoords.x,
                    top: activeChapter.hotspotCoords.y,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="flex items-center gap-2 border border-[#17212B]/25 bg-[#F5F1E9]/92 px-2.5 py-1 shadow-sm backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-[#E87545]" />
                    <span className="text-xs font-semibold text-[#17212B]">
                      {activeChapter.hotspotLabel}
                    </span>
                  </div>
                </motion.div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-[#68717A]">
                <span>{activeChapter.subtitle}</span>
                <Link
                  href="/products/goofy#expressions"
                  className="font-semibold text-[#B84A1E] underline hover:text-[#17212B]"
                >
                  Try the eye animations →
                </Link>
              </div>
            </div>

            {/* Scroll-Triggered Chapter Steps */}
            <div className="space-y-5 lg:col-span-6">
              {INSPECTION_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <motion.div
                    key={chapter.id}
                    viewport={{ amount: 0.45, margin: "-80px 0px -80px 0px" }}
                    onViewportEnter={() => setActiveChapterIdx(idx)}
                  >
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveChapterIdx(idx)}
                      className={`w-full border p-6 text-left transition-all duration-300 sm:p-7 ${
                        isActive
                          ? "border-[#17212B] bg-[#FFFFFF] shadow-[0_14px_34px_-18px_rgba(23,33,43,0.22)]"
                          : "border-[#DDD4C6] bg-[#FFFFFF]/65 hover:border-[#E87545] hover:bg-[#FFFFFF]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm">
                        <span
                          className={
                            isActive
                              ? "font-semibold text-[#B84A1E]"
                              : "text-[#68717A]"
                          }
                        >
                          {chapter.code} · {chapter.subtitle}
                        </span>
                        <span className="hidden text-xs text-[#68717A] lg:inline">
                          {isActive ? "Showing" : "View"}
                        </span>
                      </div>

                      <h3 className="font-editorial mt-3 text-xl font-bold text-[#17212B] sm:text-2xl">
                        {chapter.title}
                      </h3>

                      {/* Inline mobile/tablet visual preview when sticky desktop stage sits above viewport */}
                      <div className="mt-4 overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9] lg:hidden">
                        <div className="relative aspect-[16/10] w-full">
                          <Image
                            src={chapter.image}
                            alt={chapter.alt}
                            fill
                            sizes="(max-width: 1024px) 100vw, 48vw"
                            className="object-cover"
                          />
                        </div>
                      </div>

                      <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67] sm:mt-2 sm:text-base">
                        {chapter.description}
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-[#DDD4C6]/80 pt-3.5 text-sm text-[#17212B]">
                        {chapter.specsHighlight.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E87545]"
                            />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
