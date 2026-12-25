"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";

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

            {/* Official Google Antigravity Card */}
            <div className="group flex flex-col items-center gap-4 text-center">
              <div className="bg-muted/40 dark:bg-neutral-950 flex size-44 items-center justify-center rounded-2xl border transition-all duration-500 ease-out group-hover:scale-[1.03] group-hover:shadow-lg sm:size-52">
                <Image
                  src="/antigravity-logo.svg"
                  alt="Google Antigravity logo"
                  width={144}
                  height={144}
                  unoptimized
                  className="size-32 object-contain grayscale transition-all duration-500 ease-out group-hover:scale-105 group-hover:grayscale-0 sm:size-36"
                />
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
