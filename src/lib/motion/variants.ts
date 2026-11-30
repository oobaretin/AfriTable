import type { Variants } from "framer-motion";
import { MOTION_EASE, MOTION_MS } from "@/lib/motion/durations";

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_MS.base / 1000, ease: MOTION_EASE.out },
  },
};

export const maskReveal: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  show: {
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: MOTION_MS.slow / 1000, ease: MOTION_EASE.inOut },
  },
};