"use client";

type RestaurantDetailTitleProps = {
  name: string;
  catalogSlug: string;
  className?: string;
};

/** Detail h1 — static (no cross-route layoutId; shared morph broke hero/title placement on navigation). */
export function RestaurantDetailTitle({
  name,
  className = "page-title page-title--lg mb-2 text-balance",
}: RestaurantDetailTitleProps) {
  return <h1 className={className}>{name}</h1>;
}