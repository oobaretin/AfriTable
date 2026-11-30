"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { MOTION_MS } from "@/lib/motion/durations";
import { usePrefersReducedMotion, transitionOrNone } from "@/lib/motion/reduced-motion";

type IconCrossfadeProps = {
  /** Stable key per icon state (e.g. "copy" | "check"). */
  iconKey: string;
  className?: string;
  children: React.ReactNode;
};

/** Icon state changes: crossfade + slight blur/scale (principle 3). */
export function IconCrossfade({ iconKey, className, children }: IconCrossfadeProps) {
  const reduced = usePrefersReducedMotion();

  return (
    <span className={cn("relative inline-flex size-[1em] items-center justify-center", className)}>
      <AnimatePresence mode="sync" initial={false}>
        <motion.span
          key={iconKey}
          className="absolute inset-0 inline-flex items-center justify-center"
          initial={reduced ? false : { opacity: 0, scale: 0.88, filter: "blur(4px)" }}
          animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
          exit={reduced ? undefined : { opacity: 0, scale: 1.06, filter: "blur(4px)" }}
          transition={transitionOrNone(
            { duration: MOTION_MS.fast / 1000, ease: [0.22, 1, 0.36, 1] },
            reduced,
          )}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}