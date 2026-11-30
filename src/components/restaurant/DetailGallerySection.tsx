"use client";

import { RevealMask } from "@/components/motion/RevealMask";

/** Mask reveal for full-width gallery block (Step 4 — principle 5). */
export function DetailGallerySection({ children }: { children: React.ReactNode }) {
  return <RevealMask className="-mx-4 mb-12 sm:-mx-6">{children}</RevealMask>;
}