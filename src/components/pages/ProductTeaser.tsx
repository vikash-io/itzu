"use client";

import React, { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";

interface ProductTeaserProps {
  name: string;
  slug: string;
  priceDisplay?: string;
  status?: string;
}

/** Homepage "Our products" card: a short tease that links to the product page. */
export function ProductTeaser({ name, slug, priceDisplay, status }: ProductTeaserProps) {
  const reduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLAnchorElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [5, -5]), { stiffness: 180, damping: 22 });
  const rotateY = useSpring(useTransform(px, [0, 1], [-6, 6]), { stiffness: 180, damping: 22 });
  const glowX = useTransform(px, (v) => `${v * 100}%`);
  const glowY = useTransform(py, (v) => `${v * 100}%`);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${glowX} ${glowY}, rgba(232,117,69,0.22), transparent 60%)`;

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (reduceMotion || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <section
      id="our-products"
      aria-labelledby="our-products-heading"
      className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <p className="text-sm font-semibold text-[#B84A1E]">Our products</p>
        <h2
          id="our-products-heading"
          className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
        >
          Meet the first one.
        </h2>

        <div className="mt-10" style={{ perspective: "1200px" }}>
          <motion.div style={reduceMotion ? undefined : { rotateX, rotateY }}>
            <Link
              ref={cardRef}
              href={`/products/${slug}`}
              onPointerMove={onMove}
              onPointerLeave={onLeave}
              className="group relative grid overflow-hidden rounded-[2rem] bg-[#17212B] text-[#F5F1E9] sm:grid-cols-2"
            >
              {!reduceMotion && (
                <motion.span
                  aria-hidden="true"
                  style={{ background: glow }}
                  className="pointer-events-none absolute inset-0 z-10"
                />
              )}
              <div className="relative aspect-[4/3] overflow-hidden sm:aspect-auto sm:min-h-[22rem]">
                {reduceMotion ? (
                  <Image
                    src="/products/goofy/goofy-eyes-loop-poster.jpg"
                    alt={`${name}, an orange cat keychain with animated eyes.`}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover"
                  />
                ) : (
                  <video
                    src="/products/goofy/goofy-eyes-loop.mp4"
                    poster="/products/goofy/goofy-eyes-loop-poster.jpg"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-label={`${name}'s eyes moving on its screen.`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                )}
              </div>
              <div className="navy-grid relative flex flex-col justify-center gap-4 p-7 sm:p-10">
                <span className="w-fit rounded-full border border-[#E87545]/40 px-3 py-1 text-xs font-semibold text-[#E87545]">
                  Product 01{status ? ` · ${status}` : ""}
                </span>
                <h3 className="font-editorial text-4xl font-bold tracking-tight sm:text-5xl">
                  {name}
                </h3>
                <p className="max-w-sm text-base text-[#E8D9C5]/85">
                  A tiny cat keychain with animated eyes that shows the music you&apos;re
                  playing.
                </p>
                {priceDisplay && (
                  <p className="text-lg font-semibold text-[#F5F1E9]">{priceDisplay}</p>
                )}
                <span className="mt-2 inline-flex min-h-12 w-fit items-center gap-2 rounded-full bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-transform duration-300 group-hover:translate-x-1">
                  Explore {name}
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M5 10h10M11 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
