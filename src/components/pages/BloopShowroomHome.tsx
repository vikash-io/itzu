"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { COMPANY_PHILOSOPHY_PILLARS } from "@/data/bloop";
import { useCatalog } from "@/components/products/CatalogProvider";
import { ProductTeaser } from "@/components/pages/ProductTeaser";
import { LaunchSignup } from "@/components/pages/LaunchSignup";
import {
  KineticHeadingMask,
  RevealSection,
} from "@/components/ui/MotionPrimitives";
export function BloopShowroomHome() {
  const { products } = useCatalog();
  const featured =
    products.find((p) => p.slug === "goofy") ?? products[0] ?? null;
  const shouldReduceMotion = useReducedMotion();

  // Interactive showroom state
  const [heroShowcaseIdx, setHeroShowcaseIdx] = useState(0);

  const hasSupabaseGallery = Boolean(
    featured?.gallery.some((angle) => angle.image.startsWith("http"))
  );

  const heroAngles =
    hasSupabaseGallery && featured && featured.gallery.length > 0
      ? featured.gallery.slice(0, 3).map((angle) => ({
          label: angle.label,
          image: angle.image,
          alt: angle.alt,
          tag: `${featured.name} · ${angle.label}`,
        }))
      : [
          {
            label: "On your keys",
            image:
              featured?.variants[0]?.image ??
              featured?.heroImage ??
              "/products/goofy/goofy-hero-keychain.jpg",
            alt:
              featured?.variants[0]?.alt ??
              featured?.heroAlt ??
              "GOOFY hanging from a keyring, its yellow eyes glancing to the side.",
            tag: "GOOFY · On your keys",
          },
          {
            label: "Eyes",
            image: "/products/goofy/goofy-eyes-in-hand.jpg",
            alt: "GOOFY held between two fingers, showing big yellow cartoon eyes.",
            tag: "GOOFY · Animated eyes",
          },
          {
            label: "Now playing",
            image: "/products/goofy/goofy-now-playing.jpg",
            alt: "GOOFY showing the song currently playing, with album art.",
            tag: "GOOFY · Now playing",
          },
        ];
  const activeHeroStage = heroAngles[heroShowcaseIdx] ?? heroAngles[0];

  // Hero scroll & 3D pointer parallax
  const heroSectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroSectionRef,
    offset: ["start start", "end start"],
  });

  const heroImageY = useTransform(heroScrollProgress, [0, 1], [0, -48]);
  const heroImageScale = useTransform(heroScrollProgress, [0, 1], [1, 1.07]);
  const heroTextY = useTransform(heroScrollProgress, [0, 1], [0, 44]);
  const heroGridY = useTransform(heroScrollProgress, [0, 1], [0, 72]);

  const rawPointerX = useMotionValue(0);
  const rawPointerY = useMotionValue(0);
  const springRotateX = useSpring(
    useTransform(rawPointerY, [-0.5, 0.5], [6, -6]),
    { stiffness: 160, damping: 24 }
  );
  const springRotateY = useSpring(
    useTransform(rawPointerX, [-0.5, 0.5], [-7, 7]),
    { stiffness: 160, damping: 24 }
  );
  const sheenPercentX = useSpring(
    useTransform(rawPointerX, [-0.5, 0.5], [22, 78]),
    { stiffness: 140, damping: 26 }
  );
  const sheenPercentY = useSpring(
    useTransform(rawPointerY, [-0.5, 0.5], [22, 78]),
    { stiffness: 140, damping: 26 }
  );
  const studioSheenBg = useMotionTemplate`radial-gradient(circle at ${sheenPercentX}% ${sheenPercentY}%, rgba(255,255,255,0.22) 0%, rgba(232,117,69,0.08) 32%, rgba(255,255,255,0) 68%)`;

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawPointerX.set(nx);
    rawPointerY.set(ny);
  };

  const handleHeroPointerLeave = () => {
    rawPointerX.set(0);
    rawPointerY.set(0);
  };

  // Philosophy macro parallax
  const philosophyRef = useRef<HTMLElement>(null);
  const { scrollYProgress: philosophyProgress } = useScroll({
    target: philosophyRef,
    offset: ["start end", "end start"],
  });
  const philosophyImageY = useTransform(
    philosophyProgress,
    [0, 1],
    [22, -22]
  );

  return (
    <>
      {/* =================================================================
          OPENING HERO EXPERIENCE — FULL-VIEWPORT DIGITAL SHOWROOM STAGE
         ================================================================= */}
      <section
        ref={heroSectionRef}
        className="studio-spotlight-ivory relative flex flex-col justify-between overflow-hidden bg-[#F5F1E9] pt-5 pb-6 sm:pt-10 sm:pb-8 lg:min-h-[calc(100svh-4rem)]"
        aria-labelledby="main-heading"
      >
        <motion.div
          aria-hidden="true"
          style={shouldReduceMotion ? undefined : { y: heroGridY }}
          className="ivory-grid pointer-events-none absolute inset-0 opacity-75"
        />

        <div className="relative z-10 mx-auto my-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: ITZU Company Typography & Reveal */}
            <motion.div
              style={shouldReduceMotion ? undefined : { y: heroTextY }}
              className="flex flex-col items-start lg:col-span-6"
            >
              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0.7, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="text-sm font-semibold text-[#B84A1E]"
              >
                Small, personal tech from ITZU
              </motion.div>

              <h1
                id="main-heading"
                className="font-editorial mt-3 font-bold tracking-[-0.04em] text-[#17212B] sm:mt-5"
                style={{
                  fontSize: "clamp(2.4rem, 1.8rem + 4.1vw, 5.4rem)",
                  lineHeight: 0.94,
                }}
              >
                <KineticHeadingMask delay={0.05}>Personal tech.</KineticHeadingMask>
                <KineticHeadingMask delay={0.14} className="text-[#B84A1E]">
                  Built around
                </KineticHeadingMask>
                <KineticHeadingMask delay={0.22} className="text-[#B84A1E]">
                  It&apos;s you.
                </KineticHeadingMask>
              </h1>

              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0.85, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  delay: 0.25,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="prose-pretty mt-4 max-w-lg text-base leading-relaxed text-[#555E67] sm:mt-6 sm:text-lg"
              >
                Small, expressive gadgets that feel like yours. Meet our first:{" "}
                <strong className="font-semibold text-[#17212B]">GOOFY</strong>, a cat
                keychain with eyes.
              </motion.p>

              <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0.9, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.6,
                  delay: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-5 flex flex-wrap items-center gap-3 sm:mt-8 sm:gap-4"
              >
                <Link
                  href="/products/goofy"
                  className="inline-flex min-h-12 items-center justify-center gap-2.5 bg-[#17212B] px-7 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors duration-200 hover:bg-[#E87545] hover:text-[#17212B]"
                >
                  <span>Explore GOOFY</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <path
                      d="M5 10h10M11 6l4 4-4 4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Link>

                <Link
                  href="/shop"
                  className="inline-flex min-h-12 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-7 py-3 text-sm font-semibold text-[#17212B] transition-colors duration-200 hover:border-[#E87545] hover:bg-[#E87545]"
                >
                  Shop ITZU
                </Link>
              </motion.div>

              {/* Showroom Angle Switcher on Hero Stage */}
              <div
                role="group"
                aria-label="Hero showroom stage view"
                className="mt-9 hidden flex-wrap items-center gap-2 sm:flex"
              >
                {heroAngles.map((angle, idx) => {
                  const active = idx === heroShowcaseIdx;
                  return (
                    <button
                      key={angle.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setHeroShowcaseIdx(idx)}
                      className={`min-h-10 border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                        active
                          ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                          : "border-[#DDD4C6] bg-[#FFFFFF]/80 text-[#555E67] hover:border-[#E87545] hover:text-[#17212B]"
                      }`}
                    >
                      {angle.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>

            {/* Right: 3D Depth & Lighting Product Stage */}
            <div
              className="lg:col-span-6"
              style={{ perspective: "1200px" }}
              onPointerMove={handleHeroPointerMove}
              onPointerLeave={handleHeroPointerLeave}
            >
              <motion.figure
                initial={
                  shouldReduceMotion
                    ? false
                    : { scale: 0.93, rotateX: 8, rotateY: -6 }
                }
                animate={{ scale: 1, rotateX: 0, rotateY: 0 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                style={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: heroImageY,
                        scale: heroImageScale,
                        rotateX: springRotateX,
                        rotateY: springRotateY,
                        transformStyle: "preserve-3d",
                      }
                }
                className="relative"
              >
                <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#E8D9C5] shadow-[0_28px_60px_-24px_rgba(23,33,43,0.28)]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeHeroStage.image}
                      initial={
                        shouldReduceMotion ? false : { opacity: 0.65, scale: 1.04 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion ? undefined : { opacity: 0.65, scale: 0.98 }
                      }
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="relative h-full w-full"
                    >
                      <Image
                        src={activeHeroStage.image}
                        alt={activeHeroStage.alt}
                        fill
                        priority
                        quality={90}
                        fetchPriority="high"
                        sizes="(max-width: 1024px) 100vw, 720px"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Subtle pointer-tracking specular studio lighting layer */}
                  {!shouldReduceMotion && (
                    <motion.div
                      aria-hidden="true"
                      style={{ background: studioSheenBg }}
                      className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                    />
                  )}

                  {/* Minimal exhibition plaque */}
                  <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between text-xs font-semibold">
                    <span className="border border-[#17212B]/15 bg-[#F5F1E9]/90 px-2.5 py-1 text-[#17212B] backdrop-blur-sm">
                      GOOFY
                    </span>
                  </div>
                </div>

                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-[#68717A]">
                  <span>{activeHeroStage.tag}</span>
                  <span>Our first product</span>
                </figcaption>
              </motion.figure>
            </div>
          </div>
        </div>

        {/* Clear Scroll Indicator */}
        <div className="relative z-10 mx-auto mt-8 flex w-full max-w-7xl items-center justify-between border-t border-[#DDD4C6]/80 px-5 pt-4 sm:px-8 lg:px-12">
          <a
            href="#our-products"
            className="group inline-flex min-h-10 items-center gap-3 text-sm font-semibold text-[#17212B] hover:text-[#B84A1E]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center border border-[#17212B]/30 bg-[#FFFFFF] transition-colors group-hover:border-[#E87545] group-hover:bg-[#E87545]">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="animate-scroll-cue h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path
                  d="M8 3v10M4.5 9.5L8 13l3.5-3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span>See our products</span>
          </a>
        </div>
      </section>

      {/* =================================================================
          2. OUR PRODUCTS — SHORT TEASER (details live on the product page)
         ================================================================= */}
      <ProductTeaser
        name={featured?.name ?? "GOOFY"}
        slug={featured?.slug ?? "goofy"}
        priceDisplay={featured?.priceDisplay}
        status={featured?.availabilityStatus}
      />

      {/* =================================================================
          5. COMPANY PHILOSOPHY & DESIGN APPROACH (SOFT SAND CONTRAST BAND)
         ================================================================= */}
      <section
        ref={philosophyRef}
        id="bloop-philosophy"
        className="overflow-hidden border-t border-[#DDD4C6] bg-[#E8D9C5] py-12 sm:py-20 lg:py-26"
        aria-labelledby="bloop-philosophy-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <p className="text-sm font-semibold text-[#B84A1E]">
                  Why ITZU
                </p>
                <h2
                  id="bloop-philosophy-heading"
                  className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-5xl"
                >
                  Small tech that feels personal.
                </h2>

                <div className="mt-10 space-y-6 border-t border-[#17212B]/15 pt-8">
                  {COMPANY_PHILOSOPHY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.index}
                      className="border-l-2 border-[#E87545] pl-5"
                    >
                      <h3 className="font-editorial text-xl font-bold text-[#17212B]">
                        {pillar.title}
                      </h3>
                      <p className="prose-pretty mt-1.5 text-sm leading-relaxed text-[#17212B]/80 sm:text-base">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-9 flex flex-wrap gap-4">
                  <Link
                    href="/shop"
                    className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                  >
                    Shop ITZU
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF]"
                  >
                    About ITZU
                  </Link>
                </div>
              </div>

              {/* Desktop only: the same photo already appears in the hero on phones */}
              <div className="hidden lg:col-span-6 lg:block">
                <motion.figure
                  style={
                    shouldReduceMotion ? undefined : { y: philosophyImageY }
                  }
                >
                  <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#CDBEAA] bg-[#F5F1E9] shadow-lg">
                    <Image
                      src="/products/goofy/goofy-eyes-in-hand.jpg"
                      alt="GOOFY held between two fingers, showing big yellow cartoon eyes."
                      fill
                      sizes="(max-width: 1024px) 100vw, 48vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="mt-3 text-sm text-[#17212B]/75">
                    GOOFY, our first product
                  </figcaption>
                </motion.figure>
              </div>
            </div>
          </RevealSection>
        </div>
      </section>

      <LaunchSignup />
    </>
  );
}
