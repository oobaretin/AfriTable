"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { filterCitySuggestions } from "@/lib/hero-city";
import {
  buildRestaurantsDirectoryHref,
  filtersFromHeroSearchInput,
} from "@/lib/restaurant-filter-url";
import { useHeroSearchCity } from "@/components/restaurant/HeroSearchCityContext";
import { HERO_CUISINE_LABELS } from "@/lib/hero-cuisines";
import { IconCrossfade } from "@/components/motion/IconCrossfade";
import { PulseSuccess } from "@/components/motion/PulseSuccess";
import { StageFocus } from "@/components/motion/StageFocus";
import { MOTION_MS } from "@/lib/motion/durations";
import { usePrefersReducedMotion, transitionOrNone } from "@/lib/motion/reduced-motion";
import { cn } from "@/lib/utils";

const CUISINES = [...HERO_CUISINE_LABELS];
const TYPING_SPEED = 100;
const PAUSE_TIME = 2000;

type HeroSearchProps = {
  /** When provided, used as the section id (e.g. "hero-search" for scroll detection). Omit when rendering a second instance (e.g. sticky bar) to avoid duplicate ids. */
  sectionId?: string;
  /** "full" = full hero section (default). "sticky" = search pill only for the sticky bar. */
  variant?: "full" | "sticky";
};

export function HeroSearch({ sectionId, variant = "full" }: HeroSearchProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = usePrefersReducedMotion();
  const sharedCity = useHeroSearchCity();
  const instanceId = React.useId();
  const sectionIdValue = sectionId ?? `${instanceId}-hero-search`;
  const cityInputId = `${instanceId}-hero-city-search`;

  const [index, setIndex] = React.useState(0);
  const [displayText, setDisplayText] = React.useState(reduced ? HERO_CUISINE_LABELS[0] : "");
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [actionPulse, setActionPulse] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const [localCity, setLocalCity] = React.useState(searchParams.get("city") || "");
  const city = sharedCity?.city ?? localCity;
  const setCity = sharedCity?.setCity ?? setLocalCity;
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const suggestionsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (city.trim()) {
      const filtered = filterCitySuggestions(city);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0 && city.trim().length > 0);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [city]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  React.useEffect(() => {
    if (reduced) {
      setDisplayText(CUISINES[index] ?? CUISINES[0]);
      return;
    }

    const currentWord = CUISINES[index];

    const handleType = () => {
      if (!isDeleting) {
        setDisplayText(currentWord.substring(0, displayText.length + 1));
        if (displayText === currentWord) {
          setTimeout(() => setIsDeleting(true), PAUSE_TIME);
        }
      } else {
        setDisplayText(currentWord.substring(0, displayText.length - 1));
        if (displayText === "") {
          setIsDeleting(false);
          setIndex((prev) => (prev + 1) % CUISINES.length);
        }
      }
    };

    const timer = setTimeout(handleType, isDeleting ? 50 : TYPING_SPEED);
    return () => clearTimeout(timer);
  }, [displayText, isDeleting, index, reduced]);

  function handleSearch(cityOverride?: string) {
    if (isPending) return;
    const raw = (cityOverride ?? city).trim();
    const partial = filtersFromHeroSearchInput(raw);
    setActionPulse(true);

    const run = () => {
      if (partial.city) {
        setCity(partial.city);
        router.push(buildRestaurantsDirectoryHref(partial));
        return;
      }

      if (partial.q) {
        router.push(buildRestaurantsDirectoryHref(partial));
        return;
      }

      if (typeof window !== "undefined" && window.location.pathname === "/") {
        const restaurantsSection = document.getElementById("restaurants-section");
        if (restaurantsSection) {
          restaurantsSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
          return;
        }
      }
      router.push(buildRestaurantsDirectoryHref());
    };

    startTransition(run);
  }

  function onEnterKey() {
    if (showSuggestions && suggestions.length === 1) {
      const pick = suggestions[0];
      setCity(pick);
      setShowSuggestions(false);
      handleSearch(pick);
      return;
    }
    handleSearch();
  }

  function onSuggestionClick(suggestion: string) {
    setCity(suggestion);
    setShowSuggestions(false);
    handleSearch(suggestion);
  }

  const pillTheme = variant === "full" ? "dark" : "light";

  const searchPill = (
    <PulseSuccess success={actionPulse} onPulsed={() => setActionPulse(false)} className="relative w-full">
      <div
        className={
          pillTheme === "dark"
            ? "bg-white rounded-full p-1.5 shadow-2xl flex items-center border border-white/10"
            : "bg-white rounded-full p-1.5 shadow-md flex items-center border border-slate-200 min-w-0"
        }
      >
        <div
          className={
            pillTheme === "dark"
              ? "flex-1 flex items-center px-5 gap-3"
              : "flex-1 flex items-center px-4 md:px-5 gap-2 md:gap-3 min-w-0"
          }
        >
          <span className="text-slate-400 text-sm shrink-0" role="img" aria-label="Location">
            📍
          </span>
          <input
            id={cityInputId}
            name="city"
            ref={inputRef}
            type="text"
            placeholder={pillTheme === "dark" ? "City or restaurant name" : "City or restaurant name"}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onFocus={() => {
              if (suggestions.length > 0 && city.trim().length > 0) {
                setShowSuggestions(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onEnterKey();
              } else if (e.key === "Escape") {
                setShowSuggestions(false);
              }
            }}
            className={
              pillTheme === "dark"
                ? "min-h-[var(--motion-touch-min)] w-full rounded-md bg-transparent py-2.5 outline-none text-slate-800 placeholder:text-slate-300 focus-visible:ring-2 focus-visible:ring-brand-mutedRed/30"
                : "min-h-[var(--motion-touch-min)] w-full min-w-0 rounded-md bg-transparent py-2 md:py-2.5 outline-none text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-brand-mutedRed/30"
            }
            aria-label="Search by city or restaurant name"
            disabled={isPending}
          />
        </div>
        <button
          type="button"
          onClick={() => handleSearch()}
          disabled={isPending}
          className={cn(
            "btn flex min-h-[var(--motion-touch-min)] items-center justify-center gap-2 rounded-full bg-[#111] text-white",
            "transition-all hover:bg-[#A33B32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mutedRed/50",
            pillTheme === "dark"
              ? "relative z-30 cursor-pointer px-6 py-3 pointer-events-auto"
              : "shrink-0 cursor-pointer px-4 py-2.5 md:px-6 md:py-3 pointer-events-auto",
          )}
          aria-label="Find restaurants for the location or name you entered"
        >
          {isPending ? (
            <IconCrossfade iconKey="loading">
              <Loader2 className="size-4 animate-spin" aria-hidden />
            </IconCrossfade>
          ) : null}
          <span>Find table</span>
        </button>
      </div>
      <AnimatePresence>
        {showSuggestions && suggestions.length > 0 && (
          <motion.div
            ref={suggestionsRef}
            className={
              pillTheme === "dark"
                ? "absolute top-full z-50 mt-2 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0A1120] shadow-2xl"
                : "absolute top-full z-50 mt-2 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
            }
            initial={reduced ? false : { opacity: 0, clipPath: "inset(0 0 100% 0 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0 0 0)" }}
            exit={reduced ? undefined : { opacity: 0, clipPath: "inset(0 0 100% 0 0)" }}
            transition={transitionOrNone(
              { duration: MOTION_MS.fast / 1000, ease: [0.22, 1, 0.36, 1] },
              reduced,
            )}
          >
            <StageFocus>
              {suggestions.map((suggestion) => (
                <StageFocus.Item key={suggestion}>
                  <button
                    type="button"
                    onClick={() => onSuggestionClick(suggestion)}
                    disabled={isPending}
                    className={
                      pillTheme === "dark"
                        ? "flex min-h-[var(--motion-touch-min)] w-full items-center border-b border-white/5 px-6 py-4 text-left text-white transition-colors last:border-b-0 hover:bg-[#C69C2B]/10 hover:text-[#C69C2B] focus-visible:bg-[#C69C2B]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C69C2B]/40"
                        : "flex min-h-[var(--motion-touch-min)] w-full items-center border-b border-slate-100 px-4 py-3 text-left text-slate-800 transition-colors last:border-b-0 hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-mutedRed/30"
                    }
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-[#A33B32]">📍</span>
                      <span className="text-sm">{suggestion}</span>
                    </div>
                  </button>
                </StageFocus.Item>
              ))}
            </StageFocus>
          </motion.div>
        )}
      </AnimatePresence>
    </PulseSuccess>
  );

  if (variant === "sticky") {
    return (
      <div className="sticky-hero-search w-full max-w-3xl mx-auto">{searchPill}</div>
    );
  }

  return (
    <section
      className="relative z-0 min-h-[80vh] w-full bg-[#000814] flex flex-col items-center justify-center px-4"
      id={sectionIdValue}
      style={{ transform: "translateZ(0)" }}
    >
      <div
        className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-[#000814]"
        style={{ willChange: "auto" }}
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: `
              linear-gradient(30deg, #001d3d 12%, transparent 12.5%, transparent 87%, #001d3d 87.5%, #001d3d),
              linear-gradient(150deg, #001d3d 12%, transparent 12.5%, transparent 87%, #001d3d 87.5%, #001d3d),
              linear-gradient(30deg, #001d3d 12%, transparent 12.5%, transparent 87%, #001d3d 87.5%, #001d3d),
              linear-gradient(150deg, #001d3d 12%, transparent 12.5%, transparent 87%, #001d3d 87.5%, #001d3d),
              linear-gradient(60deg, #003566 25%, transparent 25.5%, transparent 75%, #003566 75%, #003566),
              linear-gradient(60deg, #003566 25%, transparent 25.5%, transparent 75%, #003566 75%, #003566)
            `,
            backgroundSize: "40px 70px",
            backgroundPosition: "0 0, 0 0, 20px 35px, 20px 35px, 0 0, 20px 35px",
            transform: "translateZ(0)",
            backfaceVisibility: "hidden",
          }}
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-transparent via-[#000814]/50 to-[#000814]"
          style={{ transform: "translateZ(0)" }}
        />
      </div>

      <StageFocus className="relative z-10 flex w-full max-w-7xl flex-col items-center">
        <StageFocus.Item>
          <p className="eyebrow mb-6 text-center text-white/40">AfriTable</p>
        </StageFocus.Item>

        <StageFocus.Item className="flex w-full items-center justify-center">
          <div className="flex flex-1 justify-end pr-6 md:pr-10">
            <h2>
              {displayText}
              {!reduced ? (
                <span className="ml-1 inline-block h-[0.8em] animate-pulse border-r-2 border-[#C69C2B] md:ml-2 md:border-r-4" />
              ) : null}
            </h2>
          </div>
          <div className="h-[12vw] w-2 rounded-full bg-[#A33B32] shadow-[0_0_30px_rgba(163,59,50,0.4)] md:h-[10vw] md:w-3" />
          <div className="flex flex-1 pl-6 md:pl-10">
            <h1>
              Find a <br />
              <em>table</em>
            </h1>
          </div>
        </StageFocus.Item>

        <StageFocus.Item>
          <p className="lede mx-auto mt-6 text-center">
            Sit-down African &amp; Caribbean dining — book online, request a table, or call.
          </p>
        </StageFocus.Item>

        <StageFocus.Item className="mt-10 w-full max-w-lg">
          {searchPill}
          <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-4">
            <Link
              href={buildRestaurantsDirectoryHref()}
              className="inline-flex min-h-[var(--motion-touch-min)] items-center text-white/90 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              Browse all restaurants
            </Link>
            <span className="hidden text-white/35 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="metadata text-white/55">Vetted dine-in only.</span>
          </div>
        </StageFocus.Item>
      </StageFocus>
    </section>
  );
}
