"use client";

import { LayoutGroup } from "framer-motion";

/** Enables shared `layoutId` morphs between listing cards and detail gallery. */
export function MotionLayoutGroup({ children }: { children: React.ReactNode }) {
  return <LayoutGroup id="afritable-restaurant-nav">{children}</LayoutGroup>;
}