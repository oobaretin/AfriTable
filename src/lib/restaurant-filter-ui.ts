import type { RestaurantFilterState } from "@/lib/restaurant-filter-url";

/** Count secondary filters shown under “Refine search” (not name/cuisine). */
export function countAdvancedDirectoryFilters(filters: RestaurantFilterState): number {
  let n = 0;
  if (filters.city) n += 1;
  if (filters.zip.length === 5) n += 1;
  if (filters.vibe !== "All") n += 1;
  if (filters.price != null) n += 1;
  if (filters.sort !== "default") n += 1;
  return n;
}