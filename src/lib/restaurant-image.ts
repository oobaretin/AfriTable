/**
 * Restaurant card/detail imagery. Catalog entries without real photos use the
 * AfriTable branded placeholder (4:3) until venue photos are added.
 * Heroes prefer venue photos over Street View.
 */

/** Card-sized AfriTable brand art (matches og-image palette, correct aspect ratio). */
export const RESTAURANT_BRAND_PLACEHOLDER = "/restaurant-card-placeholder.svg";

/** Legacy wide OG asset — still accepted if present in data. */
export const RESTAURANT_LEGACY_PLACEHOLDER = "/og-image.svg";

const BRAND_PATHS = new Set([RESTAURANT_BRAND_PLACEHOLDER, RESTAURANT_LEGACY_PLACEHOLDER]);

const STOCK_UNSPLASH_PREFIX = "https://images.unsplash.com/";

const STREET_VIEW_RE =
  /streetviewpixels-pa\.googleapis\.com|maps\.googleapis\.com\/maps\/api\/streetview|googlestreetview/i;

export type PhotoQuality = "venue" | "street_view" | "placeholder" | "stock" | "empty";

/** Local SVG placeholders must bypass `next/image` optimization (optimizer returns null/400). */
export function isAfriTableBrandImage(src: string): boolean {
  const s = src.trim();
  if (BRAND_PATHS.has(s)) return true;
  return s.endsWith("/restaurant-card-placeholder.svg") || s.endsWith("/og-image.svg");
}

export function isStreetViewImage(url: string): boolean {
  return STREET_VIEW_RE.test(url.trim());
}

/** Stale catalog batch: gps-cs-s/AHRPT hotlinks (403 in browser). */
export function isStaleGoogleVenuePhoto(url: string): boolean {
  const s = url.trim();
  return /googleusercontent\.com\/gps-cs-s\/AHRPT/i.test(s) || /googleusercontent\.com\/grass-cs\//i.test(s);
}

/**
 * HasData `gps-cs-s/ANWiy…` variants often 403 without Maps cookies (~85% in probes).
 * Prefer `=s1024-v1` / grass-cs URLs from a fresh Maps Photos fetch.
 */
export function isUnreliableGoogleVenuePhoto(url: string): boolean {
  const s = url.trim();
  if (!/googleusercontent\.com/i.test(s) || isStreetViewImage(s)) return false;
  if (isStaleGoogleVenuePhoto(s)) return true;
  if (/gps-cs-s\/ANWiy/i.test(s) && !/=s1024-v1/i.test(s)) return true;
  return false;
}

/** True when the listing has at least one non-stale Google venue, Street View, or site CDN photo. */
export function hasWorkableCoverImage(images: unknown): boolean {
  for (const raw of normalizeRestaurantImages(images)) {
    const url = String(raw ?? "").trim();
    if (!url || !isPlausibleRestaurantImageUrl(url)) continue;
    const quality = classifyPhotoUrl(url);
    if (quality === "street_view") return true;
    if (quality !== "venue") continue;
    if (!isGoogleMapsPhoto(url)) return true;
    if (!isUnreliableGoogleVenuePhoto(url)) return true;
  }
  return false;
}

/**
 * Card cover fallbacks: sibling photos; stale Google hotlinks trail working URLs.
 */
export function buildCardCoverFallbacks(images: unknown): string[] {
  const ranked = rankRestaurantImages(images);
  if (ranked.length <= 1) return [];

  const primary = ranked[0];
  const tail = ranked.slice(1);
  const stale = tail.filter((u) => isStaleGoogleVenuePhoto(u));
  const fresh = tail.filter((u) => !isStaleGoogleVenuePhoto(u));
  if (!stale.length) return tail;

  const seen = new Set<string>([primary]);
  const out: string[] = [];
  for (const u of [...fresh, ...stale]) {
    if (!u || seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

/** Google venue / Street View URLs (hotlinked from Maps). */
export function isGoogleMapsPhoto(url: string): boolean {
  const s = url.trim();
  return /googleusercontent\.com/i.test(s) || isStreetViewImage(s);
}

/** Restaurant website/CDN URLs use a native img tag (arbitrary hostnames). */
export function useNativeRestaurantImage(url: string): boolean {
  const s = url.trim();
  if (!s || isAfriTableBrandImage(s)) return false;
  if (s.startsWith("/") || s.startsWith("data:")) return false;
  if (!/^https?:\/\//i.test(s)) return false;
  if (s.startsWith(STOCK_UNSPLASH_PREFIX)) return false;
  if (/source\.unsplash\.com|via\.placeholder\.com/i.test(s)) return false;
  if (/\.supabase\.co/i.test(s)) return false;
  if (isGoogleMapsPhoto(s)) return false;
  return true;
}

export function classifyPhotoUrl(url: string | null | undefined): PhotoQuality {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "empty";
  if (isAfriTableBrandImage(trimmed) || trimmed === RESTAURANT_BRAND_PLACEHOLDER) return "placeholder";
  if (trimmed.startsWith(STOCK_UNSPLASH_PREFIX)) return "stock";
  if (isStreetViewImage(trimmed)) return "street_view";
  return "venue";
}

function photoRank(quality: PhotoQuality): number {
  switch (quality) {
    case "venue":
      return 0;
    case "street_view":
      return 1;
    case "stock":
      return 2;
    case "placeholder":
      return 3;
    default:
      return 4;
  }
}

/** Reject single-character / garbage values that become broken `<img src="h">` in the browser. */
export function isPlausibleRestaurantImageUrl(url: string): boolean {
  const s = String(url ?? "").trim();
  if (!s) return false;
  if (isAfriTableBrandImage(s)) return true;
  if (s.startsWith("/") && !s.startsWith("//")) return s.length > 1;
  if (s.startsWith("data:image")) return true;
  return /^https?:\/\/\S{10,}/i.test(s);
}

/** Coerce Supabase/JSON image fields to a string[] (avoids iterating URL strings char-by-char). */
export function normalizeRestaurantImages(images: unknown): string[] {
  if (images == null) return [];
  if (Array.isArray(images)) {
    return images.map((u) => String(u ?? "").trim()).filter(Boolean);
  }
  if (typeof images === "string") {
    const t = images.trim();
    if (!t) return [];
    if (t.startsWith("[")) {
      try {
        const parsed = JSON.parse(t) as unknown;
        if (Array.isArray(parsed)) return normalizeRestaurantImages(parsed);
      } catch {
        /* single URL below */
      }
    }
    if (t.startsWith("http") || t.startsWith("/") || t.startsWith("data:")) return [t];
  }
  return [];
}

/**
 * Order images for gallery/hero: venue photos first, Street View last.
 * Drops empty/stock/brand placeholders when venue or street photos exist.
 */
export function rankRestaurantImages(images: unknown): string[] {
  const normalized = normalizeRestaurantImages(images);
  const seen = new Set<string>();
  const scored: { url: string; rank: number }[] = [];

  for (const raw of normalized) {
    const url = String(raw ?? "").trim();
    if (!url || seen.has(url) || !isPlausibleRestaurantImageUrl(url)) continue;
    if (isUnreliableGoogleVenuePhoto(url)) continue;
    const quality = classifyPhotoUrl(url);
    if (quality === "empty" || quality === "stock" || quality === "placeholder") continue;
    seen.add(url);
    scored.push({ url, rank: photoRank(quality) });
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const aStale = isStaleGoogleVenuePhoto(a.url) ? 1 : 0;
    const bStale = isStaleGoogleVenuePhoto(b.url) ? 1 : 0;
    return aStale - bStale;
  });
  return scored.map((s) => s.url);
}

export function hasVenuePhoto(images: unknown): boolean {
  return normalizeRestaurantImages(images).some((u) => classifyPhotoUrl(u) === "venue");
}

export function photoOnlyStreetView(images: unknown): boolean {
  const list = normalizeRestaurantImages(images)
    .map((u) => classifyPhotoUrl(u))
    .filter((q) => q !== "empty" && q !== "placeholder" && q !== "stock");
  if (!list.length) return false;
  return list.every((q) => q === "street_view");
}

function normalizeImageUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(STOCK_UNSPLASH_PREFIX)) return null;
  if (isAfriTableBrandImage(trimmed)) return null;
  return trimmed;
}

type RestaurantImageInput = {
  images?: string[] | string | null;
  region?: string | null;
  cuisine_types?: string[] | null;
  cuisine?: string | null;
};

/**
 * Best cover image for cards/heroes: ranked venue photo first, then Street View,
 * else AfriTable branded placeholder.
 */
export function resolveRestaurantImageUrl(restaurant: RestaurantImageInput): string {
  const ranked = rankRestaurantImages(restaurant.images);
  if (ranked.length) return ranked[0];

  for (const raw of normalizeRestaurantImages(restaurant.images)) {
    const url = normalizeImageUrl(raw);
    if (url && !isUnreliableGoogleVenuePhoto(url)) return url;
  }
  return RESTAURANT_BRAND_PLACEHOLDER;
}

/** Ordered gallery URLs for ImmersiveGallery (venue before Street View). */
export function resolveRestaurantGalleryImages(restaurant: RestaurantImageInput): string[] {
  const ranked = rankRestaurantImages(restaurant.images);
  if (ranked.length) return ranked;

  const fallback: string[] = [];
  for (const raw of normalizeRestaurantImages(restaurant.images)) {
    const url = normalizeImageUrl(raw);
    if (url && !isUnreliableGoogleVenuePhoto(url)) fallback.push(url);
  }
  return fallback;
}

/** Fallback URLs for one gallery tile when its primary photo is dead (try siblings before brand placeholder). */
export function galleryCoverFallbacks(allImages: string[], primaryIndex: number): string[] {
  if (!allImages.length) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  const primary = allImages[primaryIndex];
  if (primary) seen.add(primary);
  for (let i = 0; i < allImages.length; i++) {
    if (i === primaryIndex) continue;
    const url = allImages[i];
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

/** First real venue photo for Open Graph — skip Street View when possible. */
export function resolveRestaurantOgImageUrl(restaurant: RestaurantImageInput): string | null {
  const ranked = rankRestaurantImages(restaurant.images);
  const venue = ranked.find((u) => classifyPhotoUrl(u) === "venue");
  if (venue) return venue;
  const url = resolveRestaurantImageUrl(restaurant);
  if (isAfriTableBrandImage(url)) return null;
  if (classifyPhotoUrl(url) === "street_view") return null;
  return url;
}
