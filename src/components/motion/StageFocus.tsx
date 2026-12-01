"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { staggerContainer, staggerItem } from "@/lib/motion/variants";
import { freezeVariants, usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

type StageFocusProps = HTMLMotionProps<"div"> & {
  /** Dims non-primary siblings via opacity on the container context (use data-stage-dim on children). */
  dimSiblings?: boolean;
  /** Directory grids should not wait for scroll — avoids empty dark page above the fold. */
  reveal?: "inView" | "immediate";
};

/**
 * Staggered entrance (principle 6). Child items should be `motion` elements with variant `item`
 * or wrapped in `StageFocus.Item`.
 */
export function StageFocus({ className, children, dimSiblings, reveal = "inView", ...rest }: StageFocusProps) {
  const reduced = usePrefersReducedMotion();
  const container = freezeVariants(staggerContainer, reduced);

  return (
    <motion.div
      className={cn(dimSiblings && "group/stage", className)}
      variants={container}
      initial="hidden"
      {...(reveal === "immediate"
        ? { animate: "show" as const }
        : {
            whileInView: "show" as const,
            viewport: { once: true, amount: 0.15 },
          })}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

function StageFocusItem({ className, children, ...rest }: HTMLMotionProps<"div">) {
  const reduced = usePrefersReducedMotion();
  const item = freezeVariants(staggerItem, reduced);

  return (
    <motion.div
      className={cn(
        "transition-opacity duration-[var(--motion-duration-base)]",
        "group-data-[dim=true]/stage:opacity-[var(--motion-focus-dim)]",
        className,
      )}
      variants={item}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

StageFocus.Item = StageFocusItem;