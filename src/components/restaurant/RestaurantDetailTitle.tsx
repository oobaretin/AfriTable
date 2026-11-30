"use client";

import { motion } from "framer-motion";
import { restaurantTitleLayoutId } from "@/lib/motion/layout-id";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

type RestaurantDetailTitleProps = {
  name: string;
  catalogSlug: string;
  className?: string;
};

/** Shared `layoutId` with listing card title (Step 4 — principle 2). */
export function RestaurantDetailTitle({
  name,
  catalogSlug,
  className = "page-title page-title--lg mb-2 text-balance",
}: RestaurantDetailTitleProps) {
  const reduced = usePrefersReducedMotion();
  const titleLayoutId = !reduced ? restaurantTitleLayoutId(catalogSlug) : undefined;

  if (titleLayoutId) {
    return (
      <motion.h1 layoutId={titleLayoutId} className={className}>
        {name}
      </motion.h1>
    );
  }

  return <h1 className={className}>{name}</h1>;
}