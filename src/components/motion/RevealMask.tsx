"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { maskReveal } from "@/lib/motion/variants";
import { freezeVariants, usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

type RevealMaskProps = HTMLMotionProps<"div"> & {
  as?: "div" | "section";
};

/** Clip-path wipe reveal (principle 5). */
export function RevealMask({ className, children, ...rest }: RevealMaskProps) {
  const reduced = usePrefersReducedMotion();
  const variants = freezeVariants(maskReveal, reduced);

  return (
    <motion.div
      className={cn("overflow-hidden", className)}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.01, margin: "0px 0px -40px 0px" }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}