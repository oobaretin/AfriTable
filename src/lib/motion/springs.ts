import type { Transition } from "framer-motion";

/** Rubber-band drag / overscroll snap-back (principle 4). */
export const SPRING_RUBBER = {
  type: "spring",
  stiffness: 380,
  damping: 28,
  mass: 0.8,
} satisfies Transition;

export const SPRING_SNAP = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.65,
} satisfies Transition;

export const SPRING_GENTLE = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 1,
} satisfies Transition;