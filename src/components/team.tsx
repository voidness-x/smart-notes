"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";

function AntigravityMark() {
  return (
    <div className="relative flex size-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0c4a6e]">
      <svg
        viewBox="0 0 200 200"
        className="size-full p-7"
        role="img"
        aria-label="Antigravity logo"
      >
        <defs>
          <linearGradient id="ag-ring" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#c084fc" />
          </linearGradient>
          <linearGradient id="ag-core" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
          <radialGradient id="ag-glow" cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="100" cy="96" r="78" fill="url(#ag-glow)" />

        {/* Orbital ellipse */}
        <ellipse
          cx="100"
          cy="112"
          rx="68"
          ry="22"
          fill="none"
          stroke="url(#ag-ring)"
          strokeWidth="4"
          strokeLinecap="round"
          transform="rotate(-18 100 112)"
          opacity="0.92"
        />

        {/* Levitating Antigravity delta chevron */}
        <path
          d="M100 32 L144 134 L120 134 L100 84 L80 134 L56 134 Z"
          fill="url(#ag-core)"
        />

        {/* Inner floating diamond */}
        <path
          d="M100 112 L111 130 L100 148 L89 130 Z"
          fill="#38bdf8"
          opacity="0.9"
        />

        {/* Accent stars */}
        <circle cx="152" cy="54" r="3.5" fill="#e0f2fe" />
        <circle cx="48" cy="64" r="2.5" fill="#c084fc" />
        <circle cx="144" cy="148" r="2.5" fill="#38bdf8" />
      </svg>
    </div>
  );
}

export default function TeamSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="built-with" className="bg-background border-t py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-6">
        <div className="mx-auto max-w-2xl space-y-4 text-center">
          <p className="text-muted-foreground font-mono text-xs uppercase tracking-widest">
            Built By
          </p>
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Human craft meets AI engineering
          </h2>
          <p className="text-muted-foreground text-base">
            Hover over either emblem to reveal its color — designed and rebuilt in
            partnership with Antigravity.
          </p>
        </div>

        <div className="bg-card mt-14 rounded-3xl border px-6 py-12 sm:px-12 sm:py-16">
          <div className="flex flex-col items-center justify-center gap-8 md:flex-row md:gap-12">
            {/* Creator Card */}
            <Link
              href="https://github.com/voidness-x"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-4 text-center focus-visible:outline-none"
            >
              <div className="relative size-44 overflow-hidden rounded-2xl border transition-all duration-500 ease-out group-hover:scale-[1.03] group-hover:shadow-lg sm:size-52">
                <Image
                  src="https://avatars.githubusercontent.com/u/141596698?v=4"
                  alt="Ella - T (voidness-x)"
                  fill
                  sizes="(max-width: 640px) 176px, 208px"
                  className="object-cover grayscale transition-all duration-500 ease-out group-hover:grayscale-0"
                />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1 text-base font-semibold tracking-tight">
                  Ella - T
                  <ArrowUpRight className="text-muted-foreground size-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <p className="text-muted-foreground font-mono text-xs">@voidness-x</p>
                <p className="text-muted-foreground text-xs">Creator &amp; Maintainer</p>
              </div>
            </Link>

            {/* Animated X Connector */}
            <div className="flex items-center justify-center md:mb-16">
              <motion.div
                className="bg-background relative flex size-16 items-center justify-center rounded-full border shadow-sm sm:size-20"
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        scale: [1, 1.08, 1],
                        rotate: [0, 90, 90, 180, 180],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : {
                        duration: 8,
                        ease: "easeInOut",
                        repeat: Infinity,
                      }
                }
                whileHover={prefersReducedMotion ? undefined : { scale: 1.15, rotate: 90 }}
                aria-hidden="true"
              >
                <X className="text-foreground size-7 sm:size-8" strokeWidth={1.75} />
              </motion.div>
            </div>

            {/* Antigravity Card */}
            <div className="group flex flex-col items-center gap-4 text-center">
              <div className="relative size-44 overflow-hidden rounded-2xl border grayscale transition-all duration-500 ease-out group-hover:scale-[1.03] group-hover:shadow-lg group-hover:grayscale-0 sm:size-52">
                <AntigravityMark />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold tracking-tight">Antigravity</p>
                <p className="text-muted-foreground font-mono text-xs">by Google DeepMind</p>
                <p className="text-muted-foreground text-xs">AI Engineering Partner</p>
              </div>
            </div>
          </div>

          <p className="text-muted-foreground mx-auto mt-10 max-w-lg text-center text-xs leading-relaxed">
            Re-architected for speed, strict security, and monochrome clarity — from
            CI/CD pipelines and Supabase Row Level Security to the editor you write in.
          </p>
        </div>
      </div>
    </section>
  );
}
