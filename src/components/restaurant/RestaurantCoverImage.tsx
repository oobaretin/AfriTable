"use client";

import * as React from "react";
import Image from "next/image";
import {
  isAfriTableBrandImage,
  isPlausibleRestaurantImageUrl,
  isStaleGoogleVenuePhoto,
  RESTAURANT_BRAND_PLACEHOLDER,
} from "@/lib/restaurant-image";

const BLUR_DATA_URL =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q==";

type RestaurantCoverImageProps = {
  src: string;
  /** Additional URLs to try when the primary src fails (e.g. Street View after expired venue photo). */
  fallbacks?: string[];
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  loading?: "lazy" | "eager";
  fill?: boolean;
  width?: number;
  height?: number;
};

function buildCandidateList(src: string, fallbacks: string[] | undefined): string[] {
  const seen = new Set<string>();
  const remote: string[] = [];
  const stale: string[] = [];
  for (const raw of [src, ...(fallbacks ?? [])]) {
    const url = String(raw ?? "").trim();
    if (!url || seen.has(url)) continue;
    if (!isPlausibleRestaurantImageUrl(url)) continue;
    seen.add(url);
    if (isStaleGoogleVenuePhoto(url)) stale.push(url);
    else remote.push(url);
  }
  return [...remote, ...stale, RESTAURANT_BRAND_PLACEHOLDER];
}

/** Cover image for cards/galleries; local brand SVGs use unoptimized to avoid Next optimizer errors. */
export function RestaurantCoverImage({
  src,
  fallbacks,
  alt,
  className = "object-cover",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
  loading,
  fill = true,
  width,
  height,
}: RestaurantCoverImageProps) {
  const candidates = React.useMemo(() => buildCandidateList(src, fallbacks), [src, fallbacks]);
  const candidateKey = React.useMemo(() => candidates.join("\0"), [candidates]);
  const [index, setIndex] = React.useState(0);
  /** Last photo that successfully decoded — kept visible while probing fallbacks. */
  const [settledSrc, setSettledSrc] = React.useState<string | null>(null);
  const currentSrc = candidates[Math.min(index, candidates.length - 1)] ?? RESTAURANT_BRAND_PLACEHOLDER;
  const currentReady = settledSrc === currentSrc;

  React.useEffect(() => {
    setIndex(0);
    setSettledSrc(null);
  }, [candidateKey]);

  const brand = isAfriTableBrandImage(currentSrc);
  /** All remote http(s) photos use native img + no-referrer (Maps, CDN, restaurant sites). */
  const useNativeImg =
    !brand && (currentSrc.startsWith("http://") || currentSrc.startsWith("https://"));

  const markSettled = React.useCallback((url: string) => {
    setSettledSrc(url);
  }, []);

  const tryNextCandidate = React.useCallback(() => {
    setIndex((current) => (current + 1 < candidates.length ? current + 1 : current));
  }, [candidates.length]);

  // Probe off-DOM: Google 403 often skips img onError/onLoad in the document.
  React.useEffect(() => {
    if (brand || !useNativeImg) return;
    let cancelled = false;
    const probe = new window.Image();
    probe.referrerPolicy = "no-referrer";
    const timeoutId = window.setTimeout(() => {
      if (cancelled) return;
      tryNextCandidate();
    }, 10_000);
    probe.onload = () => {
      if (cancelled) return;
      window.clearTimeout(timeoutId);
      const ok = probe.naturalWidth >= 2;
      if (!ok) tryNextCandidate();
      else markSettled(currentSrc);
    };
    probe.onerror = () => {
      if (cancelled) return;
      window.clearTimeout(timeoutId);
      tryNextCandidate();
    };
    probe.src = currentSrc;
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      probe.onload = null;
      probe.onerror = null;
    };
  }, [brand, useNativeImg, currentSrc, tryNextCandidate, markSettled, index, candidates.length]);

  const handleRemoteLoad = React.useCallback(
    (e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      if (img.naturalWidth < 2) {
        tryNextCandidate();
        return;
      }
      markSettled(currentSrc);
    },
    [tryNextCandidate, markSettled, currentSrc],
  );

  if (useNativeImg) {
    const imgClass = fill
      ? `absolute inset-0 h-full w-full ${className}`
      : className;
    const underlayClass = fill
      ? `absolute inset-0 h-full w-full object-cover ${className}`
      : `${className} object-cover`;
    return (
      <div className={fill ? "absolute inset-0" : "relative"}>
        <img
          src={RESTAURANT_BRAND_PLACEHOLDER}
          alt=""
          aria-hidden
          className={underlayClass}
          decoding="async"
        />
        {settledSrc && settledSrc !== currentSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element -- keep last-good frame during fallback probe */
          <img
            key={`settled-${settledSrc}`}
            src={settledSrc}
            alt=""
            aria-hidden
            className={`${imgClass} pointer-events-none`}
            decoding="async"
            referrerPolicy="no-referrer"
          />
        ) : null}
        {/* eslint-disable-next-line @next/next/no-img-element -- Maps + arbitrary website hosts */}
        <img
          key={currentSrc}
          src={currentSrc}
          alt={alt}
          className={`${imgClass} transition-opacity duration-200 ${
            currentReady ? "opacity-100" : "opacity-0"
          }`}
          loading={priority ? "eager" : loading ?? "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleRemoteLoad}
          onError={tryNextCandidate}
          width={fill ? undefined : width ?? 128}
          height={fill ? undefined : height ?? 128}
        />
      </div>
    );
  }

  const shared = {
    src: currentSrc,
    alt,
    unoptimized: brand,
    priority,
    loading,
    className,
    onError: tryNextCandidate,
    ...(brand || !priority ? {} : { placeholder: "blur" as const, blurDataURL: BLUR_DATA_URL }),
  };

  if (fill) {
    return <Image {...shared} fill sizes={sizes} />;
  }

  return <Image {...shared} width={width ?? 128} height={height ?? 128} sizes={sizes} />;
}
