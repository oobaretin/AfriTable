"use client";

import * as React from "react";
import type { Database } from "@db/database.types";
import {
  buildCardCoverFallbacks,
  normalizeRestaurantImages,
  rankRestaurantImages,
  resolveRestaurantImageUrl,
} from "@/lib/restaurant-image";
import { RestaurantCoverImage } from "@/components/restaurant/RestaurantCoverImage";
import { BookingStatusBadge } from "@/components/restaurant/BookingStatusBadge";
import { CatalogTrustBadge } from "@/components/restaurant/CatalogTrustBadge";
import {
  DEFAULT_CATALOG_BOOKING_ACTION,
  type BookingAction,
} from "@/lib/booking-action";
import {
  evaluateCatalogTrust,
  resolveGuestSpecialty,
  type CatalogTrustLevel,
} from "@/lib/catalog-trust";
import { useBookingDrawer } from "@/contexts/BookingDrawerContext";
import { formatRestaurantAddress } from "@/lib/booking-drawer-types";
import { motion } from "framer-motion";
import { restaurantCoverLayoutId, restaurantTitleLayoutId } from "@/lib/motion/layout-id";
import { usePrefersReducedMotion } from "@/lib/motion/reduced-motion";

export type RestaurantRow = Database["public"]["Tables"]["restaurants"]["Row"] & {
  // optional denormalized fields for UI
  distance_miles?: number | null;
  avg_rating?: number | null;
  review_count?: number | null;
  vibe_tags?: string[] | null; // Vibe tags like "Fine Dining", "Casual", etc.
  region?: string | null; // Region field from JSON data (e.g., "West African", "East African")
};

/** Minimal restaurant shape for listing cards (Supabase row, catalog JSON, or homepage browse). */
export type RestaurantCardRestaurant = {
  id: string;
  name: string;
  slug?: string | null;
  cuisine_types?: string[] | null;
  price_range?: number | null;
  address?: unknown;
  images?: string[] | string | null;
  avg_rating?: number | null;
  review_count?: number | null;
  distance_miles?: number | null;
  vibe_tags?: string[] | null;
  region?: string | null;
  neighborhood?: string | null;
  specialty?: string | null;
  menu_highlights?: string[] | null;
  awards?: string[] | null;
  phone?: string | null;
  website?: string | null;
  hours?: unknown;
  trust_level?: CatalogTrustLevel;
  lat?: number | null;
  lng?: number | null;
};

export function RestaurantCard({
  restaurant,
  href,
  onQuickReserve,
  city,
  index = 0,
  isFeatured = false,
  bookingAction = DEFAULT_CATALOG_BOOKING_ACTION,
  morphCover = true,
}: {
  restaurant: RestaurantCardRestaurant;
  href?: string;
  onQuickReserve?: () => void;
  city?: string;
  index?: number;
  isFeatured?: boolean;
  bookingAction?: BookingAction;
  /** Shared layoutId with detail gallery hero (card → detail morph). */
  morphCover?: boolean;
}) {
  const { openDrawer } = useBookingDrawer();
  const reduced = usePrefersReducedMotion();
  const cardSlug = restaurant.slug || restaurant.id;
  const coverLayoutId =
    morphCover && !reduced ? restaurantCoverLayoutId(String(cardSlug)) : undefined;
  const titleLayoutId =
    morphCover && !reduced ? restaurantTitleLayoutId(String(cardSlug)) : undefined;
  const trust = evaluateCatalogTrust({
    phone: restaurant.phone,
    website: restaurant.website,
    hours: restaurant.hours,
    images: normalizeRestaurantImages(restaurant.images),
    specialty: restaurant.specialty,
    menu_highlights: restaurant.menu_highlights,
    address: restaurant.address,
  });
  // Prefer explicit trust_level from list payload when present
  const trustSignals =
    restaurant.trust_level === "vetted" || restaurant.trust_level === "listed"
      ? { ...trust, level: restaurant.trust_level, label: restaurant.trust_level === "vetted" ? "Vetted dine-in" : "Directory listing", shortLabel: restaurant.trust_level === "vetted" ? "Vetted" : "Listed" }
      : trust;
  const safeHref = href ?? `/restaurants/${encodeURIComponent(restaurant.slug || restaurant.id)}`;
  const cuisines = Array.isArray(restaurant.cuisine_types) ? restaurant.cuisine_types : [];
  const price = "$".repeat(Math.max(1, Math.min(4, restaurant.price_range ?? 1)));
  const rankedImages = rankRestaurantImages(restaurant.images);
  const imgSrc =
    rankedImages[0] ??
    resolveRestaurantImageUrl({
      images: restaurant.images,
      region: (restaurant as { region?: string | null }).region,
      cuisine_types: cuisines,
    });
  const imageFallbacks = buildCardCoverFallbacks(restaurant.images);
  const cityFromAddress = (restaurant.address as any)?.city as string | undefined;
  const cityLabel = city ?? cityFromAddress;
  
  // Priority loading: featured items or first 6 images get priority
  const shouldPriorityLoad = isFeatured || index < 6;
  
  // Extract city from address if it's a string
  let displayCity = cityLabel;
  let displayStreet: string | undefined;
  if (!displayCity && typeof restaurant.address === "string") {
    const parts = restaurant.address.split(",").map((s) => s.trim());
    if (parts.length >= 2) {
      displayCity = parts[1];
    }
    displayStreet = parts[0];
  } else if (typeof restaurant.address === "string") {
    displayStreet = restaurant.address.split(",")[0]?.trim();
  } else if ((restaurant.address as { street?: string })?.street) {
    displayStreet = (restaurant.address as { street: string }).street;
  }

  // Get rating
  const rating = restaurant.avg_rating ?? null;
  const distanceMiles = restaurant.distance_miles ?? null;
  const distanceLabel =
    distanceMiles != null
      ? distanceMiles < 1
        ? `${(distanceMiles * 5280).toFixed(0)} ft away`
        : `${distanceMiles.toFixed(1)} mi away`
      : null;
  
  // Get cuisine and region (if available)
  const cuisine = cuisines.length > 0 ? cuisines[0] : "";
  // Try to get region from restaurant.region field first, then from cuisine_types array
  const regionFromData = (restaurant as any).region as string | undefined;
  const regionFromCuisines = cuisines.length > 1 ? cuisines.slice(1).join(", ") : "";
  const region = regionFromData || regionFromCuisines;
  
  // Determine region color based on cuisine or region field
  const getRegionColor = (cuisineName: string, regionName?: string): { text: string; bg: string } => {
    const cuisineLower = cuisineName.toLowerCase();
    const regionLower = (regionName || "").toLowerCase();
    
    // West African cuisines - using Forest green from Sankofa wings
    if (
      cuisineLower.includes("nigerian") ||
      cuisineLower.includes("ghanaian") ||
      cuisineLower.includes("senegalese") ||
      cuisineLower.includes("ivorian") ||
      cuisineLower.includes("cameroonian") ||
      regionLower.includes("west african")
    ) {
      return { text: "text-brand-forest", bg: "bg-brand-forest/10" };
    }
    
    // East African cuisines - using Ochre gold from Sankofa tail
    if (
      cuisineLower.includes("ethiopian") ||
      cuisineLower.includes("eritrean") ||
      cuisineLower.includes("somali") ||
      cuisineLower.includes("kenyan") ||
      regionLower.includes("east african")
    ) {
      return { text: "text-brand-ochre", bg: "bg-brand-ochre/10" };
    }
    
    // South African - using Ochre gold
    if (cuisineLower.includes("south african")) {
      return { text: "text-brand-ochre", bg: "bg-brand-ochre/10" };
    }
    
    // Caribbean - using Forest green (legacy support)
    if (
      cuisineLower.includes("jamaican") ||
      cuisineLower.includes("haitian") ||
      cuisineLower.includes("trinidadian") ||
      regionLower.includes("caribbean")
    ) {
      return { text: "text-brand-forest", bg: "bg-brand-forest/10" };
    }
    
    // Default
    return { text: "text-slate-500", bg: "bg-slate-100" };
  };
  
  const regionColor = getRegionColor(cuisine, region);

  const handleBookClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    openDrawer({
      restaurant: {
        id: restaurant.slug || restaurant.id,
        slug: restaurant.slug || restaurant.id,
        name: restaurant.name,
        address: formatRestaurantAddress(restaurant.address) || displayCity || undefined,
        phone: restaurant.phone,
        image: imgSrc,
      },
      initialStep: "details",
    });
  };

  return (
    <div className={`group cursor-pointer overflow-hidden rounded-xl bg-white transition-all hover:shadow-xl border relative z-10 pointer-events-auto ${
      isFeatured 
        ? "border-[#C69C2B]/40 shadow-[0_0_20px_rgba(198,156,43,0.15)] hover:shadow-[0_0_30px_rgba(198,156,43,0.25)]" 
        : "border-slate-100"
    }`}>
      {/* Image/content: use <a> for full navigation so restaurant page always matches URL (avoids RSC state showing wrong restaurant) */}
      <a
        href={safeHref}
        className="block relative z-10 pointer-events-auto touch-manipulation"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-white/5">
          {/* Base cover stays on the card when layoutId morphs to detail (Framer "teleports" the motion layer). */}
          <RestaurantCoverImage
            src={imgSrc}
            fallbacks={imageFallbacks}
            alt={restaurant.name}
            className="object-cover transition-transform duration-500 group-hover:scale-110"
            priority={shouldPriorityLoad}
            loading={shouldPriorityLoad ? undefined : "lazy"}
          />
          {coverLayoutId ? (
            <motion.div
              layoutId={coverLayoutId}
              className="absolute inset-0 overflow-hidden rounded-none"
              aria-hidden
            >
              <RestaurantCoverImage
                src={imgSrc}
                fallbacks={imageFallbacks}
                alt=""
                className="object-cover"
                priority={shouldPriorityLoad}
                loading={shouldPriorityLoad ? undefined : "lazy"}
              />
            </motion.div>
          ) : null}
          {/* Gold Star for Featured */}
          {isFeatured && (
            <div className="absolute top-4 left-4 z-10">
              <div className="bg-[#C69C2B] rounded-full p-1.5 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-[#050A18]">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
            </div>
          )}
          <div className="absolute top-4 right-4 flex flex-wrap items-center justify-end gap-2 max-w-[70%]">
            {trustSignals.level === "vetted" ? (
              <CatalogTrustBadge trust={trustSignals} size="sm" className="bg-white/95 backdrop-blur-sm" />
            ) : null}
            <BookingStatusBadge action={bookingAction} size="sm" className="bg-white/95 backdrop-blur-sm" />
            <div className="tag rounded-full bg-white/90 px-3 py-1 text-slate-900 backdrop-blur-sm">
              {price}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="truncate">
              {titleLayoutId ? (
                <motion.span layoutId={titleLayoutId} className="restaurant-title-morph block truncate">
                  {restaurant.name}
                </motion.span>
              ) : (
                restaurant.name
              )}
            </h3>
            {rating !== null && (
              <div className="flex items-center gap-1 text-brand-gold">
                <span className="rating-num text-sm">{rating.toFixed(1)}</span>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.007 5.404.433c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.433 2.082-5.006z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>

          {(() => {
            const specialty = resolveGuestSpecialty(restaurant.specialty, restaurant.menu_highlights);
            if (!specialty) return null;
            return (
              <p className="mb-2 text-slate-700">
                <span className="text-[#C69C2B]">Known for:</span> {specialty}
              </p>
            );
          })()}

          {distanceLabel && (
            <p className="mb-2 text-sm font-semibold text-[#A67C00]">{distanceLabel}</p>
          )}

          {cuisine && (
            <p className="mb-3 text-sm font-medium">
              <span className={`inline-block px-2.5 py-1 rounded-md ${regionColor.bg} ${regionColor.text} font-semibold`}>
                {cuisine}
              </span>
              {region && <span className="text-slate-500 ml-2">{region}</span>}
            </p>
          )}

          {(() => {
            const neighborhood = (restaurant as { neighborhood?: string }).neighborhood;
            const awards = (restaurant as { awards?: string[] }).awards;
            if (!neighborhood && !awards?.length) return null;
            return (
              <div className="mb-4 space-y-1">
                {neighborhood ? (
                  <p className="metadata text-slate-500">{neighborhood}</p>
                ) : null}
                {awards && awards.length > 0 ? (
                  <p className="metadata text-slate-600">
                    {awards.join(" • ")}
                  </p>
                ) : null}
              </div>
            );
          })()}

          {displayCity && (
            <div className="flex items-start gap-2 text-xs text-slate-400 mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 shrink-0 mt-0.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
              </svg>
              <div className="min-w-0">
                {displayStreet ? (
                  <p className="font-medium text-slate-500 truncate">{displayStreet}</p>
                ) : null}
                <p>{displayCity}</p>
              </div>
            </div>
          )}
        </div>
      </a>

      <div className="px-5 pb-5">
        {bookingAction.mode === "book" ? (
          <button
            type="button"
            onClick={handleBookClick}
            className="btn block w-full rounded-lg bg-brand-mutedRed py-3 text-center text-white transition-colors hover:bg-brand-mutedRed/90 active:bg-brand-mutedRed/80 relative z-20 pointer-events-auto touch-manipulation cursor-pointer"
          >
            {bookingAction.ctaLabel}
          </button>
        ) : (
          <a
            href={safeHref}
            className="btn block w-full rounded-lg bg-brand-mutedRed py-3 text-center text-white transition-colors hover:bg-brand-mutedRed/90 active:bg-brand-mutedRed/80 relative z-20 pointer-events-auto touch-manipulation cursor-pointer"
          >
            {bookingAction.ctaLabel}
          </a>
        )}
      </div>

      {onQuickReserve && (
        <div className="px-5 pb-5">
          <button
            type="button"
            onClick={onQuickReserve}
            className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 pointer-events-auto cursor-pointer relative z-10"
          >
            Quick Reserve
          </button>
        </div>
      )}
    </div>
  );
}
