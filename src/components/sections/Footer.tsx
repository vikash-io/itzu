"use client";

import React from "react";
import Link from "next/link";
import { BloopBrandLogo } from "@/components/ui/BloopBrandLogo";

export function Footer() {

  return (
    <footer className="surface-navy mt-auto border-t border-[#2A3746] bg-[#17212B] text-[#F5F1E9]">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
          <div className="md:col-span-4">
            <Link
              href="/"
              aria-label="ITZU Home"
              className="inline-flex min-h-11 items-center"
            >
              <BloopBrandLogo surface="navy" showSubtitle />
            </Link>
            <p className="prose-pretty mt-3 max-w-xs text-sm leading-relaxed text-[#E8D9C5]/85">
              ITZU (&ldquo;It&apos;s you&rdquo;) creates tactile, expressive companion
              hardware for everyday life—starting with Product 01, GOOFY.
            </p>
            <div className="mt-5 font-[family-name:var(--font-mono)] text-xs text-[#E8D9C5]/80">
              <p className="tracking-[0.1em] text-[#E87545] uppercase">
                Support &amp; Enquiries
              </p>
              <div className="mt-2 flex flex-col gap-1">
                <a
                  href="mailto:buildmybott@gmail.com"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[#F5F1E9] underline decoration-[#E87545]/60 underline-offset-4 hover:text-[#E87545]"
                >
                  buildmybott@gmail.com
                </a>
                <Link
                  href="/support#contact"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[#F5F1E9] underline decoration-[#E87545]/60 underline-offset-4 hover:text-[#E87545]"
                >
                  Contact &amp; Product Support Form →
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 md:col-span-8">
            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.1em] text-[#E87545] uppercase">
                Company
              </p>
              <ul className="mt-3 space-y-1 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link
                    href="/"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Home Showroom
                  </Link>
                </li>
                <li>
                  <Link
                    href="/about"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    About ITZU
                  </Link>
                </li>
                <li>
                  <Link
                    href="/support"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Support
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.1em] text-[#E87545] uppercase">
                Products
              </p>
              <ul className="mt-3 space-y-1 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link
                    href="/products"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    All Products
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/goofy"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    GOOFY (Product 01)
                  </Link>
                </li>
                <li>
                  <Link
                    href="/products/goofy#expressions"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Interactive Demos
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.1em] text-[#E87545] uppercase">
                Store
              </p>
              <ul className="mt-3 space-y-1 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <Link
                    href="/shop"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Shop ITZU
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cart"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Shopping Cart
                  </Link>
                </li>
                <li>
                  <Link
                    href="/orders"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    My Orders
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.1em] text-[#E87545] uppercase">
                Contact
              </p>
              <ul className="mt-3 space-y-1 text-sm font-medium text-[#F5F1E9]/90">
                <li>
                  <a
                    href="mailto:buildmybott@gmail.com"
                    className="inline-flex min-h-11 w-full items-center break-all py-1.5 hover:text-[#E87545]"
                  >
                    buildmybott@gmail.com
                  </a>
                </li>
                <li>
                  <Link
                    href="/support#contact"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    Support Form
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account"
                    className="inline-flex min-h-11 w-full items-center py-1.5 hover:text-[#E87545]"
                  >
                    My Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-[#2A3746] pt-6 font-[family-name:var(--font-mono)] text-xs tracking-[0.06em] text-[#E8D9C5]/75 sm:mt-14 sm:flex-row sm:items-center">
          <p>© 2026 ITZU. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("bloop:replay-intro"))}
              className="inline-flex min-h-11 items-center border border-[#F5F1E9]/25 px-4 text-xs text-[#E8D9C5]/90 transition-colors hover:border-[#E87545] hover:text-[#E87545]"
            >
              Replay Intro
            </button>
            <p>Consumer Technology &amp; Companion Hardware</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
