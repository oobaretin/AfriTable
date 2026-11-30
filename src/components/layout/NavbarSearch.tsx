"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, MapPin, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { filterCitySuggestions } from "@/lib/hero-city";
import {
  buildRestaurantsDirectoryHref,
  filtersFromHeroSearchInput,
} from "@/lib/restaurant-filter-url";
import { IconCrossfade } from "@/components/motion/IconCrossfade";
import { PulseSuccess } from "@/components/motion/PulseSuccess";
import { StageFocus } from "@/components/motion/StageFocus";
import { MOTION_MS } from "@/lib/motion/durations";
import { usePrefersReducedMotion, transitionOrNone } from "@/lib/motion/reduced-motion";
import { cn } from "@/lib/utils";

export function NavbarSearch() {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const [query, setQuery] = React.useState("");
  const [showSuggestions, setShowSuggestions] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<string[]>([]);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [actionPulse, setActionPulse] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const listId = React.useId();

  const trimmed = query.trim();
  const panelOpen = showSuggestions && (suggestions.length > 0 || (trimmed.length > 0 && !isPending));

  React.useEffect(() => {
    if (!trimmed) {
      setSuggestions([]);
      setShowSuggestions(false);
      setActiveIndex(-1);
      return;
    }
    const filtered = filterCitySuggestions(trimmed);
    setSuggestions(filtered);
    setShowSuggestions(true);
    setActiveIndex(filtered.length > 0 ? 0 : -1);
  }, [trimmed]);

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navigate = React.useCallback(
    (raw: string) => {
      const partial = filtersFromHeroSearchInput(raw);
      setActionPulse(true);
      setShowSuggestions(false);
      setActiveIndex(-1);
      startTransition(() => {
        router.push(buildRestaurantsDirectoryHref(partial));
        setQuery("");
      });
    },
    [router],
  );

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (isPending) return;
    if (!trimmed) {
      startTransition(() => router.push("/restaurants"));
      setActionPulse(true);
      return;
    }
    if (activeIndex >= 0 && suggestions[activeIndex]) {
      navigate(suggestions[activeIndex]);
      return;
    }
    if (suggestions.length === 1) {
      navigate(suggestions[0]);
      return;
    }
    navigate(trimmed);
  }

  function onInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!panelOpen && e.key !== "Escape") return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!suggestions.length) return;
      setShowSuggestions(true);
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!suggestions.length) return;
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setActiveIndex(-1);
    } else if (e.key === "Enter" && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      navigate(suggestions[activeIndex]);
    }
  }

  return (
    <div ref={containerRef} className="relative hidden min-h-[var(--motion-touch-min)] flex-1 max-w-md lg:block">
      <PulseSuccess
        success={actionPulse}
        onPulsed={() => setActionPulse(false)}
        className="w-full"
      >
        <form onSubmit={handleSubmit} className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            <IconCrossfade iconKey={isPending ? "loading" : "search"}>
              {isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <Search className="size-4" aria-hidden />
              )}
            </IconCrossfade>
          </span>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            onFocus={() => {
              if (trimmed) setShowSuggestions(true);
            }}
            disabled={isPending}
            placeholder="City or restaurant name"
            title="Search by metro or restaurant name — same as home"
            className={cn(
              "min-h-[var(--motion-touch-min)] w-full rounded-full border border-input bg-background py-2 pl-10 pr-4 text-sm",
              "placeholder:text-muted-foreground",
              "focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            )}
            aria-label="Search restaurants by city or name"
            aria-expanded={panelOpen}
            aria-controls={panelOpen ? listId : undefined}
            aria-autocomplete="list"
            role="combobox"
          />
        </form>
      </PulseSuccess>

      <AnimatePresence>
        {panelOpen && (
          <motion.div
            id={listId}
            role="listbox"
            aria-label="City suggestions"
            className="absolute top-full z-50 mt-1 w-full overflow-hidden rounded-xl border bg-white shadow-lg"
            initial={reduced ? false : { opacity: 0, clipPath: "inset(0 0 100% 0 0)" }}
            animate={{ opacity: 1, clipPath: "inset(0 0 0 0 0)" }}
            exit={reduced ? undefined : { opacity: 0, clipPath: "inset(0 0 100% 0 0)" }}
            transition={transitionOrNone(
              { duration: MOTION_MS.fast / 1000, ease: [0.22, 1, 0.36, 1] },
              reduced,
            )}
          >
            {suggestions.length > 0 ? (
              <StageFocus className="py-1">
                {suggestions.map((suggestion, index) => (
                  <StageFocus.Item key={suggestion}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => navigate(suggestion)}
                      disabled={isPending}
                      className={cn(
                        "flex min-h-[var(--motion-touch-min)] w-full items-center gap-2 px-4 text-left text-sm",
                        "transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30",
                        index === activeIndex && "bg-accent/80",
                      )}
                    >
                      <MapPin className="size-4 shrink-0 text-brand-mutedRed" aria-hidden />
                      <span className="font-medium">{suggestion}</span>
                    </button>
                  </StageFocus.Item>
                ))}
              </StageFocus>
            ) : (
              <button
                type="button"
                onClick={() => navigate(trimmed)}
                disabled={isPending}
                className="flex min-h-[var(--motion-touch-min)] w-full items-center gap-2 px-4 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30"
              >
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span>
                  Search directory for <span className="font-medium">&ldquo;{trimmed}&rdquo;</span>
                </span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}