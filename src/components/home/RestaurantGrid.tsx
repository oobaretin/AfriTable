"use client";

import * as React from "react";
import Link from "next/link";
import { RestaurantCard } from "@/components/restaurant/RestaurantCard";
import { NoResultsFound } from "@/components/search/NoResultsFound";
import { transformJSONRestaurantToDetail } from "@/lib/restaurant-json-loader";
import type { FilteredRestaurantResult } from "@/hooks/use-restaurant-filters";
import { useRestaurantFiltersContext } from "@/contexts/restaurant-filters-context";
import { buildRestaurantsDirectoryHref } from "@/lib/restaurant-filter-url";
import { useLivePartnerSlugs, isLivePartnerSlug } from "@/contexts/live-partner-slugs-context";
import { resolveBookingAction } from "@/lib/booking-action";
import { StageFocus } from "@/components/motion/StageFocus";
import { RevealMask } from "@/components/motion/RevealMask";
import { RestaurantCardSkeleton } from "@/components/home/RestaurantCardSkeleton";
import { cn } from "@/lib/utils";

type RestaurantGridProps = {
  filteredResults: FilteredRestaurantResult[];
  onCountChange?: (count: number, total: number) => void;
};

const ITEMS_PER_PAGE = 36;

export function RestaurantGrid({ filteredResults, onCountChange }: RestaurantGridProps) {
  const { zipSearchActive, filters, isFilterPending } = useRestaurantFiltersContext();
  const livePartnerSlugs = useLivePartnerSlugs();
  const [displayCount, setDisplayCount] = React.useState<number>(ITEMS_PER_PAGE);
  const deferredResults = React.useDeferredValue(filteredResults);
  const resultsPending = isFilterPending || deferredResults !== filteredResults;

  React.useEffect(() => {
    // Zip-radius searches stay paginated; full directory shows every match without extra clicks.
    setDisplayCount(zipSearchActive ? ITEMS_PER_PAGE : deferredResults.length);
  }, [filteredResults.length, zipSearchActive, deferredResults.length]);

  const transformedRestaurants = React.useMemo(() => {
    return deferredResults.map((item) => ({
      ...transformJSONRestaurantToDetail(item.restaurant),
      distance_miles: item.distance,
    }));
  }, [deferredResults]);

  const displayedRestaurants = React.useMemo(() => {
    return transformedRestaurants.slice(0, displayCount);
  }, [transformedRestaurants, displayCount]);

  React.useEffect(() => {
    onCountChange?.(displayedRestaurants.length, transformedRestaurants.length);
  }, [displayedRestaurants.length, transformedRestaurants.length, onCountChange]);

  const handleLoadMore = () => {
    setDisplayCount((prev) => Math.min(prev + ITEMS_PER_PAGE, transformedRestaurants.length));
  };

  const hasMore = displayedRestaurants.length < transformedRestaurants.length;
  const hasResults = transformedRestaurants.length > 0;

  const emptyZipHint =
    zipSearchActive && !hasResults
      ? `No restaurants within ${filters.radius} mi of ${filters.zip}. Try a larger radius or clear zip.`
      : undefined;

  return (
    <div className="relative flex min-h-[100vh] w-full flex-col">
      {zipSearchActive && (
        <RevealMask className="mb-8 text-center">
          <h2 className="mb-1 font-serif text-xl font-normal text-[#C69C2B] md:text-2xl">Restaurants near you</h2>
          <p className="text-sm text-white/60">
            {transformedRestaurants.length}{" "}
            {transformedRestaurants.length === 1 ? "restaurant" : "restaurants"} sorted by distance
          </p>
        </RevealMask>
      )}

      {resultsPending && hasResults ? (
        <div
          className="pointer-events-none absolute inset-0 z-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          aria-hidden
        >
          {Array.from({ length: 3 }).map((_, i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      ) : null}

      <StageFocus
        className={cn(
          "grid flex-1 grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3",
          resultsPending && hasResults && "opacity-40",
        )}
      >
        {hasResults ? (
          displayedRestaurants.map((restaurant, index) => (
            <StageFocus.Item key={restaurant.id}>
              <RestaurantCard
                restaurant={restaurant}
                href={`/restaurants/${encodeURIComponent(restaurant.id || restaurant.slug)}`}
                index={index}
                bookingAction={resolveBookingAction(
                  isLivePartnerSlug(restaurant.slug || restaurant.id, livePartnerSlugs)
                    ? {
                        isLivePartner: true,
                        isClaimed: true,
                        onlineReservationsEnabled: true,
                      }
                    : { isLivePartner: false, isClaimed: false, onlineReservationsEnabled: false },
                  { phone: restaurant.phone },
                )}
              />
            </StageFocus.Item>
          ))
        ) : filters.city ? (
          <div className="col-span-full">
            <RevealMask>
              <NoResultsFound
                searchedCity={filters.city}
                searchedCuisine={filters.cuisine !== "All" ? filters.cuisine : undefined}
              />
            </RevealMask>
          </div>
        ) : (
          <div className="col-span-full">
            <RevealMask>
              <NoResultsFound
                searchedCuisine={filters.cuisine !== "All" ? filters.cuisine : undefined}
              />
              {emptyZipHint ? (
                <p className="mx-auto mt-4 max-w-md text-center text-sm text-white/60" role="status">
                  {emptyZipHint}
                </p>
              ) : null}
            </RevealMask>
            <div className="mt-6 text-center">
              <Link
                href={buildRestaurantsDirectoryHref()}
                className="inline-flex min-h-[var(--motion-touch-min)] items-center rounded-full border border-[#C69C2B] px-6 py-3 text-sm font-bold uppercase tracking-widest text-[#C69C2B] transition-colors hover:bg-[#C69C2B]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]/50"
              >
                Browse all restaurants
              </Link>
            </div>
          </div>
        )}
      </StageFocus>

      {hasResults && hasMore && (
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={handleLoadMore}
            className="group relative min-h-[var(--motion-touch-min)] rounded-full border border-[#C69C2B] bg-transparent px-8 py-4 text-sm font-bold uppercase tracking-widest text-[#C69C2B] transition-all duration-500 hover:bg-[#C69C2B]/10 hover:shadow-[0_0_15px_rgba(198,156,43,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]/50"
          >
            Load More
            <span className="ml-2 inline-block transition-transform duration-500 group-hover:translate-y-1">
              ↓
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
