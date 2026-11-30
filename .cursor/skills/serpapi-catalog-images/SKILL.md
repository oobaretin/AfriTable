---
name: serpapi-catalog-images
description: Backfill and scrape restaurant photos via SerpAPI into data/restaurants.json. Use when the user mentions SerpAPI, catalog images, photo backfill, google_place_id, stale Google photos, or npm run backfill:images.
---

# SerpAPI catalog images (AfriTable)

## Goal

Improve `data/restaurants.json` `images[]` with 1–3 **durable, diverse** URLs per listing: prefer owner/venue food and interior over Street View–only heroes.

## Prerequisites

- `SERPAPI_KEY` in `.env.local` (see `env.example`).
- Optional quota savers: `SERPAPI_FREE_TIER=1`, `SERPAPI_SKIP_PLACE_DETAILS=1`, `SERPAPI_MAX_PLACE_DETAILS`.

## Prefer existing tooling (do not reinvent)

| Task | Command |
|------|---------|
| Image backfill (TS) | `npm run backfill:images -- --limit N --photos 3` |
| Image backfill (Python, category slots) | `python3 scripts/backfill-catalog-images-serpapi.py --mode place-id --upgrade-venue-photos --limit N --photos 3` |
| Search mode (no place_id) | `python3 scripts/backfill-catalog-images-serpapi.py --mode search --limit N` |
| Website fallback (no SerpAPI) | `npm run backfill:images:website:needs` |
| Validate URLs | `npm run validate:images` |
| Metro scrape plan | `npm run serpapi:plan` |
| City batch scrape | `python3 scripts/scrape-cities-serpapi.py scrape <City> ...` |

Docs: `docs/SERPAPI_SCRAPING.md`. Implementation: `scripts/backfill-catalog-images-serpapi.py`, `scripts/lib/catalog_photo_selection.py`, `lib/scrape-with-serpapi.ts`.

## SerpAPI engines (per listing)

1. **Resolve place** (if missing `google_place_id`):
   - `engine=google_maps`, `type=search`, `q="{name} {address}"`
   - Pick best result via name match; store `place_id` and `data_id` when confident.

2. **Place photos (1 search)**:
   - `engine=google_maps`, `type=place`, `place_id={place_id}`
   - From `place_results.images` / `photos`: use `image` or `thumbnail`; skip `"All"` bucket.

3. **Quality pass** (extra searches; Python quality / category fetches):
   - `engine=google_maps_photos`, `data_id={data_id}`, `hl=en`, `category_id` as needed
   - Slot order: **By owner / Exterior** → **Menu** → **Vibe / Interior**
   - Skip `gstatic.com/images` placeholders.

### Category IDs (fallback)

Defined in `scripts/backfill-catalog-images-serpapi.py` as `FALLBACK_CATEGORY_IDS`:

- By owner: `CgIgARICEAE`
- Menu: `CgIYIQ`
- Vibe: `CgIYIg`
- Street View & 360°: `CgIgARICCAI`

## Do NOT store

- Brand placeholders (`/restaurant-card-placeholder.svg`, `/og-image.svg`)
- Unsplash stock (`images.unsplash.com`)
- Stale browser-hotlinks: `googleusercontent.com/gps-cs-s/AHRPT` (see `isStaleGoogleVenuePhoto` in `src/lib/restaurant-image.ts`)
- Duplicate URLs after normalization

## Candidate selection (Python flags)

- Default: no real images → backfill
- `--upgrade-venue-photos` → has `google_place_id` but no good venue photo
- `--refresh-duplicates` → same image repeated
- `--refresh-partial` → fewer than `--photos` real images

## Search query templates (`type=search` `q=`)

```
"{name}" {street address} {city} {state}
"{name}" African restaurant "{city}" "{state}"
```

Metro discovery batch:

```
African restaurants in {City}, {State}
Caribbean restaurants in {City}, {State}
```

## After every batch

1. `npm run validate:images`
2. Review `data/backfill-images-report.json` (may be gitignored)
3. Spot-check UI: `/restaurants` cards and `/restaurants/{slug}` gallery
4. If quota exhausted: stop SerpAPI; run `npm run backfill:images:website:needs`

## Quota discipline

- Start with `--limit 10`; use `--dry-run` when available (TS script)
- Back off on HTTP 429; avoid parallel place lookups
- Prefer **place-id mode** when `google_place_id` exists (fewer searches)

## Success

- More listings with ≥1 non-stale venue or website CDN URL
- Fewer entries ending on Street View only or placeholder
- `validate:images` stale/dead counts trending down