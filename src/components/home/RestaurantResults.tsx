"use client";

import * as React from "react";
import Link from "next/link";
import { RestaurantCard } from "@/components/restaurant/RestaurantCard";
import { transformJSONRestaurantToDetail } from "@/lib/restaurant-json-loader";
import { useLivePartnerSlugs, isLivePartnerSlug } from "@/contexts/live-partner-slugs-context";
import { resolveBookingAction } from "@/lib/booking-action";
import type { CatalogListItem } from "@/lib/catalog-list-item";
import { RevealMask } from "@/components/motion/RevealMask";
import { StageFocus } from "@/components/motion/StageFocus";

type RestaurantWithDistance = {
  restaurant: CatalogListItem;
  distance: number | null;
};

type RestaurantResultsProps = {
  restaurants: RestaurantWithDistance[];
};

export function RestaurantResults({ restaurants }: RestaurantResultsProps) {
  const livePartnerSlugs = useLivePartnerSlugs();
  const isSearchMode = restaurants.length > 0 && restaurants[0].distance !== null;

  const displayedRestaurants = React.useMemo(() => {
    if (isSearchMode) {
      return restaurants;
    }

    const FULL_DATASET_SIZE = 50;
    if (restaurants.length < FULL_DATASET_SIZE && restaurants.length > 0) {
      return restaurants;
    }

    const featured = restaurants.filter((r) => r.restaurant.price_range === "$$$");
    return featured.slice(0, 4);
  }, [restaurants, isSearchMode]);

  if (displayedRestaurants.length === 0) {
    return (
      <section className="pt-24 pb-0 bg-[#000814] px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-20">
            <h2 className="text-[#C69C2B] mb-4">
              {isSearchMode ? "No spots found" : "Coming soon to your area"}
            </h2>
            <p className="lede mx-auto text-center">
              {isSearchMode
                ? "Expanding our reach soon! No spots found within this distance."
                : "We're working on expanding our network of authentic African and Caribbean restaurants. Join our waitlist to be notified when we add restaurants near you."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="pt-12 pb-24 bg-[#000814] px-6">
      <div className="max-w-7xl mx-auto">
        {isSearchMode ? (
          <div className="mb-8">
            <h2 className="text-[#C69C2B] mb-2">Restaurants near you</h2>
            <p className="metadata text-white/60">
              {displayedRestaurants.length}{" "}
              {displayedRestaurants.length === 1 ? "restaurant" : "restaurants"} found
            </p>
          </div>
        ) : (
          <RevealMask className="mb-16 border-l-4 border-[#A33B32] pl-8">
            <p className="eyebrow mb-2">Nationwide spotlight</p>
            <h2 className="text-white">Across the country</h2>
            <p className="lede mt-3">
              A rotating slice of highly rated spots from different states—explore every city on AfriTable.
            </p>
          </RevealMask>
        )}

        <StageFocus
          className={`grid gap-6 [&:has([data-spotlight-card]:hover)_[data-spotlight-card]:not(:hover)]:opacity-[var(--motion-focus-dim)] ${
            isSearchMode || displayedRestaurants.length > 4
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {displayedRestaurants.map((item, index) => {
            const restaurant = {
              ...transformJSONRestaurantToDetail(item.restaurant),
              distance_miles: item.distance,
            };
            const slug = restaurant.slug || restaurant.id;
            return (
              <StageFocus.Item
                key={item.restaurant.id}
                className="transition-opacity duration-[var(--motion-duration-base)]"
              >
                <div data-spotlight-card>
                  <RestaurantCard
                    restaurant={restaurant}
                    href={`/restaurants/${encodeURIComponent(slug)}`}
                    index={index}
                    isFeatured={Boolean(item.restaurant.featured)}
                    bookingAction={resolveBookingAction(
                      isLivePartnerSlug(slug, livePartnerSlugs)
                        ? {
                            isLivePartner: true,
                            isClaimed: true,
                            onlineReservationsEnabled: true,
                          }
                        : { isLivePartner: false, isClaimed: false, onlineReservationsEnabled: false },
                      { phone: item.restaurant.phone },
                    )}
                  />
                </div>
              </StageFocus.Item>
            );
          })}
        </StageFocus>

        {!isSearchMode && (
          <div className="mt-16 flex justify-center">
            <Link
              href="/restaurants"
              className="btn group relative inline-flex min-h-[var(--motion-touch-min)] cursor-pointer items-center gap-3 rounded-full border border-[#C69C2B] bg-transparent px-8 py-4 text-[#C69C2B] transition-all duration-500 hover:bg-[#C69C2B]/10 hover:shadow-[0_0_15px_rgba(198,156,43,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]/50"
              prefetch={false}
            >
              <span>See all destinations</span>
              <span className="transition-transform duration-500 group-hover:translate-x-1" aria-hidden>
                →
              </span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
