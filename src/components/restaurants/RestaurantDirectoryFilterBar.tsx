"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Search, X } from "lucide-react";
import { IconCrossfade } from "@/components/motion/IconCrossfade";
import { PulseSuccess } from "@/components/motion/PulseSuccess";
import { MOTION_MS } from "@/lib/motion/durations";
import { usePrefersReducedMotion, transitionOrNone } from "@/lib/motion/reduced-motion";
import { countAdvancedDirectoryFilters } from "@/lib/restaurant-filter-ui";
import { cn } from "@/lib/utils";
import { CategoryFilter } from "@/components/home/CategoryFilter";
import { CityFilter } from "@/components/home/CityFilter";
import { VibeFilter } from "@/components/home/VibeFilter";
import { ZipCodeSearch } from "@/components/home/ZipCodeSearch";
import { PriceFilter } from "@/components/home/PriceFilter";
import { SortFilter } from "@/components/home/SortFilter";
import { useRestaurantFiltersContext } from "@/contexts/restaurant-filters-context";

function DirectoryUnifiedSearch({
  value,
  onChange,
  onCommit,
}: {
  value: string;
  onChange: (value: string) => void;
  onCommit: () => void;
}) {
  const inputId = React.useId();

  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
      <input
        id={`${inputId}-directory-unified-search`}
        name="directorySearch"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onCommit();
          }
        }}
        placeholder="City or restaurant name"
        className="min-h-[var(--motion-touch-min)] w-full rounded-lg border border-white/10 bg-white/5 py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/40 focus:border-[#C69C2B]/50 focus:outline-none focus:ring-2 focus:ring-[#C69C2B]/20"
        aria-label="Search by city or restaurant name"
      />
    </div>
  );
}

function ActiveFilterSummary() {
  const {
    filters,
    setCity,
    setCuisine,
    setZip,
    setVibe,
    setQ,
    setPrice,
    setSort,
    clearFilters,
    hasActiveFilters,
  } = useRestaurantFiltersContext();
  const [pulse, setPulse] = React.useState(false);

  if (!hasActiveFilters) {
    return null;
  }

  const pills: { label: string; onClear: () => void }[] = [];

  if (filters.city) {
    pills.push({ label: filters.city, onClear: () => setCity("") });
  }
  if (filters.cuisine !== "All") {
    pills.push({ label: filters.cuisine, onClear: () => setCuisine("All") });
  }
  if (filters.zip.length === 5) {
    pills.push({
      label: `Zip ${filters.zip} · ${filters.radius} mi`,
      onClear: () => setZip(""),
    });
  }
  if (filters.vibe !== "All") {
    pills.push({ label: filters.vibe, onClear: () => setVibe("All") });
  }
  if (filters.price != null) {
    pills.push({
      label: "$".repeat(filters.price),
      onClear: () => setPrice(null),
    });
  }
  if (filters.sort !== "default") {
    pills.push({ label: `Sort: ${filters.sort}`, onClear: () => setSort("default") });
  }
  if (filters.q) {
    pills.push({ label: `"${filters.q}"`, onClear: () => setQ("") });
  }

  return (
    <PulseSuccess success={pulse} onPulsed={() => setPulse(false)} className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Active</span>
      {pills.map((pill) => (
        <button
          key={pill.label}
          type="button"
          onClick={pill.onClear}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#C69C2B]/40 bg-[#C69C2B]/10 px-3 py-1 text-xs font-semibold text-[#C69C2B] transition-colors hover:bg-[#C69C2B]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]/40"
        >
          {pill.label}
          <X className="h-3 w-3" aria-hidden />
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          clearFilters();
          setPulse(true);
        }}
        className="ml-auto min-h-9 text-xs font-semibold text-white/50 underline-offset-2 hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        Clear all
      </button>
    </PulseSuccess>
  );
}

export function RestaurantDirectoryFilterBar() {
  const {
    filters,
    setCity,
    setCuisine,
    setZip,
    setRadius,
    setVibe,
    setPrice,
    setSort,
    applyDirectorySearch,
    zipSearchActive,
    isFilterPending,
  } = useRestaurantFiltersContext();
  const reduced = usePrefersReducedMotion();
  const advancedCount = countAdvancedDirectoryFilters(filters);
  const [refineOpen, setRefineOpen] = React.useState(advancedCount > 0);

  const [searchDraft, setSearchDraft] = React.useState(filters.q || filters.city);

  React.useEffect(() => {
    setSearchDraft(filters.q || filters.city);
  }, [filters.q, filters.city]);

  React.useEffect(() => {
    if (advancedCount > 0) setRefineOpen(true);
  }, [advancedCount]);

  const commitUnifiedSearch = React.useCallback(() => {
    applyDirectorySearch(searchDraft);
  }, [applyDirectorySearch, searchDraft]);

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      const trimmed = searchDraft.trim();
      if (!trimmed) {
        if (filters.q || filters.city) {
          applyDirectorySearch("");
        }
        return;
      }
      if (filters.city && trimmed.toLowerCase() === filters.city.toLowerCase()) return;
      if (trimmed === filters.q) return;
      const typingAsName = trimmed.length > 0;
      if (typingAsName && trimmed !== filters.q) {
        applyDirectorySearch(trimmed);
      }
    }, 350);
    return () => window.clearTimeout(handle);
  }, [searchDraft, filters.q, filters.city, applyDirectorySearch]);

  const refinePanelId = React.useId();

  return (
    <section className="sticky top-0 z-30 border-b border-white/10 bg-[#050A18]/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl space-y-4 px-6 py-4">
        <DirectoryUnifiedSearch
          value={searchDraft}
          onChange={setSearchDraft}
          onCommit={commitUnifiedSearch}
        />

        <div className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <CategoryFilter activeCategory={filters.cuisine} setActiveCategory={setCuisine} />
        </div>

        <button
          type="button"
          aria-expanded={refineOpen}
          aria-controls={refinePanelId}
          onClick={() => setRefineOpen((open) => !open)}
          className={cn(
            "flex min-h-[var(--motion-touch-min)] w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 text-sm font-medium text-white/90",
            "transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C69C2B]/40",
            isFilterPending && "opacity-80",
          )}
        >
          <span className="flex items-center gap-2">
            Refine search
            {advancedCount > 0 ? (
              <span className="rounded-full bg-[#C69C2B]/20 px-2 py-0.5 text-xs font-semibold text-[#C69C2B]">
                {advancedCount}
              </span>
            ) : null}
          </span>
          <IconCrossfade iconKey={refineOpen ? "open" : "closed"}>
            <ChevronDown
              className={cn("size-4 text-white/70 transition-transform", refineOpen && "rotate-180")}
              aria-hidden
            />
          </IconCrossfade>
        </button>

        <AnimatePresence initial={false}>
          {refineOpen && (
            <motion.div
              id={refinePanelId}
              className="space-y-4 overflow-hidden"
              initial={reduced ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduced ? undefined : { height: 0, opacity: 0 }}
              transition={transitionOrNone(
                { duration: MOTION_MS.base / 1000, ease: [0.22, 1, 0.36, 1] },
                reduced,
              )}
            >
              <ZipCodeSearch
                zip={filters.zip}
                radius={filters.radius}
                onZipChange={setZip}
                onRadiusChange={setRadius}
                compact
              />
              {filters.zip.length > 0 && filters.zip.length < 5 ? (
                <p className="text-xs text-amber-400/90" role="status">
                  Enter all 5 digits for nearby results.
                </p>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CityFilter activeCity={filters.city} setActiveCity={setCity} />
              </div>

              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-white/40">Vibe</p>
                <VibeFilter selectedVibe={filters.vibe} onVibeChange={setVibe} />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <PriceFilter activePrice={filters.price} setActivePrice={setPrice} />
                <SortFilter
                  activeSort={filters.sort}
                  setActiveSort={setSort}
                  distanceAvailable={zipSearchActive}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ActiveFilterSummary />
      </div>
    </section>
  );
}
