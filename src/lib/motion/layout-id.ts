/** Shared layoutId namespaces for card → detail morph (step 4). */

export function restaurantCoverLayoutId(slug: string): string {
  return `restaurant-cover-${slug}`;
}

export function restaurantTitleLayoutId(slug: string): string {
  return `restaurant-title-${slug}`;
}