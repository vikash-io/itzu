import type { Metadata } from "next";
import Link from "next/link";
import { ItzuBrandLogo } from "@/components/ui/BloopBrandLogo";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The requested ITZU page could not be found.",
};

export default function NotFound() {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex min-h-[75vh] items-center bg-[#0B0D10] py-20 text-[#F5F1E9]"
    >
      <div className="mx-auto w-full max-w-3xl px-5 text-center sm:px-8">
        <div className="mb-8 flex justify-center">
          <ItzuBrandLogo surface="navy" showSubtitle />
        </div>

        <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.2em] text-[#E87545] uppercase">
          Error 404
        </p>

        <h1
          id="not-found-heading"
          className="font-editorial mt-3 text-4xl font-bold tracking-[-0.035em] text-[#FFFFFF] sm:text-6xl"
        >
          Page not found
        </h1>

        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#E8D9C5]/80 sm:text-base">
          The page you are looking for does not exist or may have been moved.
        </p>

        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90"
          >
            Return to ITZU Home
          </Link>
          <Link
            href="/support"
            className="inline-flex min-h-12 items-center justify-center border border-[#F5F1E9]/30 px-7 text-sm font-semibold text-[#F5F1E9] transition-colors hover:border-[#F5F1E9] hover:bg-[#F5F1E9] hover:text-[#17212B]"
          >
            Visit Support
          </Link>
        </div>
      </div>
    </section>
  );
}
