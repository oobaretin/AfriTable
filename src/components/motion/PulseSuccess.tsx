"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { MOTION_MS } from "@/lib/motion/durations";
import { usePrefersReducedMotion, transitionOrNone } from "@/lib/motion/reduced-motion";

type PulseSuccessProps = {
  /** Flip true after a successful action to play the pulse once. */
  success: boolean;
  onPulsed?: () => void;
  className?: string;
  children: React.ReactNode;
};

/** Brief scale + glow when an action succeeds (principle 1). */
export function PulseSuccess({ success, onPulsed, className, children }: PulseSuccessProps) {
  const reduced = usePrefersReducedMotion();
  const [pulseKey, setPulseKey] = React.useState(0);

  React.useEffect(() => {
    if (!success) return;
    setPulseKey((k) => k + 1);
    onPulsed?.();
  }, [success, onPulsed]);

  return (
    <motion.div
      key={pulseKey}
      className={cn("relative", className)}
      initial={false}
      animate={
        success && !reduced
          ? {
              scale: [1, 1.03, 1],
              boxShadow: [
                "0 0 0 0 transparent",
                "0 0 0 4px var(--motion-pulse-glow)",
                "0 0 0 0 transparent",
              ],
            }
          : { scale: 1 }
      }
      transition={transitionOrNone(
        { duration: MOTION_MS.base / 1000, ease: [0.34, 1.56, 0.64, 1] },
        reduced,
      )}
    >
      {children}
    </motion.div>
  );
}