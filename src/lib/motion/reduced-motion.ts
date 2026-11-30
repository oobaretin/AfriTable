"use client";

import { useReducedMotion } from "framer-motion";
import { MOTION_MS, resolveDuration } from "@/lib/motion/durations";
import type { Transition, Variants } from "framer-motion";

/** WCAG / system setting — also drives Framer `transition` overrides. */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() ?? false;
}

export function transitionOrNone(
  transition: Transition,
  prefersReducedMotion: boolean,
): Transition {
  if (!prefersReducedMotion) return transition;
  return { duration: 0 };
}

export function variantDuration(
  key: keyof typeof MOTION_MS,
  prefersReducedMotion: boolean,
): number {
  return resolveDuration(MOTION_MS[key], prefersReducedMotion);
}

/** Strip motion from variants when reduced motion is on. */
export function freezeVariants(variants: Variants, prefersReducedMotion: boolean): Variants {
  if (!prefersReducedMotion) return variants;
  const frozen: Variants = {};
  for (const [name, v] of Object.entries(variants)) {
    frozen[name] = { ...v, transition: { duration: 0 } };
  }
  return frozen;
}