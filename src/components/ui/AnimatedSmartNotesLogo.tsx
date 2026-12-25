"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

export default function AnimatedSmartNotesLogo() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center">
      {/* Flanking hairline rule reveal */}
      <div className="mb-3 flex w-full items-center gap-3 px-4" aria-hidden="true">
        <motion.div
          className="bg-foreground/20 h-px flex-1 origin-right"
          initial={prefersReducedMotion ? undefined : { scaleX: 0, opacity: 0 }}
          animate={prefersReducedMotion ? undefined : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.div
          className="bg-foreground/20 h-px flex-1 origin-left"
          initial={prefersReducedMotion ? undefined : { scaleX: 0, opacity: 0 }}
          animate={prefersReducedMotion ? undefined : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      {/* Zero-gravity floating original logo with kinetic reveal */}
      <motion.div
        className="w-full"
        initial={
          prefersReducedMotion
            ? undefined
            : {
                clipPath: "inset(0 50% 0 50%)",
                opacity: 0,
                scale: 0.96,
              }
        }
        animate={
          prefersReducedMotion
            ? undefined
            : {
                clipPath: "inset(0 0% 0 0%)",
                opacity: 1,
                scale: 1,
              }
        }
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          className="relative mx-auto aspect-[2.6/1] w-full max-w-xl overflow-hidden sm:max-w-2xl"
          animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 5.5,
                  ease: "easeInOut",
                  repeat: Infinity,
                }
          }
          whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
        >
          <Image
            src="/Smart Notes.png"
            alt="Smart Notes"
            fill
            priority
            sizes="(max-width: 640px) 100vw, 672px"
            className="select-none object-cover object-center invert mix-blend-multiply dark:invert-0 dark:mix-blend-screen"
          />
        </motion.div>
      </motion.div>

      <div className="mt-3 flex w-full items-center gap-3 px-4" aria-hidden="true">
        <motion.div
          className="bg-foreground/15 h-px flex-1 origin-left"
          initial={prefersReducedMotion ? undefined : { scaleX: 0, opacity: 0 }}
          animate={prefersReducedMotion ? undefined : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.div
          className="bg-foreground/15 h-px flex-1 origin-right"
          initial={prefersReducedMotion ? undefined : { scaleX: 0, opacity: 0 }}
          animate={prefersReducedMotion ? undefined : { scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
