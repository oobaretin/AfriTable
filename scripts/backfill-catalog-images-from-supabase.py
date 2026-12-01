#!/usr/bin/env python3
"""
Backfill data/restaurants.json images from Supabase restaurants.images.

Use when the public site (JSON) is missing photos but Supabase still has URL arrays
from an earlier sync. Does not overwrite listings that already have real catalog images.

Usage:
  python3 scripts/backfill-catalog-images-from-supabase.py --dry-run
  python3 scripts/backfill-catalog-images-from-supabase.py
"""
from __future__ import annotations

import argparse
import json
import os
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = ROOT / "data" / "restaurants.json"
ENV_PATH = ROOT / ".env.local"

BRAND_PLACEHOLDER = "/restaurant-card-placeholder.svg"
STOCK_PREFIX = "https://images.unsplash.com/"

STREET_VIEW_RE = (
    r"streetviewpixels-pa\.googleapis\.com",
    r"maps\.googleapis\.com/maps/api/streetview",
    r"googlestreetview",
)
STALE_GOOGLE_RE = (
    r"googleusercontent\.com/gps-cs-s/AHRPT",
    r"googleusercontent\.com/grass-cs/",
)


def load_env(path: Path) -> dict[str, str]:
    env: dict[str, str] = {}
    if not path.exists():
        return env
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        env[key.strip()] = value.strip()
    return env


def has_real_images(images: list | None) -> bool:
    if not images:
        return False
    for raw in images:
        url = str(raw or "").strip()
        if not url:
            continue
        if url == BRAND_PLACEHOLDER or url.endswith("/restaurant-card-placeholder.svg"):
            continue
        if url.startswith(STOCK_PREFIX):
            continue
        return True
    return False


def _matches(url: str, patterns: tuple[str, ...]) -> bool:
    import re

    return any(re.search(p, url, re.I) for p in patterns)


def is_stale_google_venue(url: str) -> bool:
    return _matches(url, STALE_GOOGLE_RE)


def is_workable_catalog_url(url: str) -> bool:
    """Skip brand/stock and dead Google hotlinks; keep Street View + site CDNs + fresh Maps."""
    if not url or len(url) < 12:
        return False
    if url == BRAND_PLACEHOLDER or url.endswith("/restaurant-card-placeholder.svg"):
        return False
    if url.startswith(STOCK_PREFIX):
        return False
    if is_stale_google_venue(url):
        return False
    return url.startswith("http://") or url.startswith("https://")


def normalize_urls(images: list | None) -> list[str]:
    if not images:
        return []
    out: list[str] = []
    seen: set[str] = set()
    for raw in images:
        url = str(raw or "").strip()
        if not url or url in seen or not is_workable_catalog_url(url):
            continue
        seen.add(url)
        out.append(url)
    return out


def fetch_supabase_images(url: str, key: str) -> dict[str, list[str]]:
    by_slug: dict[str, list[str]] = {}
    offset = 0
    page = 1000
    while True:
        path = (
            f"/rest/v1/restaurants?select=slug,images"
            f"&order=slug&offset={offset}&limit={page}"
        )
        req = urllib.request.Request(
            f"{url.rstrip('/')}{path}",
            headers={"apikey": key, "Authorization": f"Bearer {key}"},
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            chunk = json.loads(resp.read().decode("utf-8"))
        if not chunk:
            break
        for row in chunk:
            slug = row.get("slug")
            if not slug:
                continue
            imgs = normalize_urls(row.get("images"))
            if imgs:
                by_slug[str(slug)] = imgs
        if len(chunk) < page:
            break
        offset += page
    return by_slug


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    env = load_env(ENV_PATH)
    supabase_url = env.get("NEXT_PUBLIC_SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    service_key = env.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not supabase_url or not service_key:
        print("ERROR: Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local")
        return 1

    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    db_images = fetch_supabase_images(supabase_url, service_key)

    updated = 0
    skipped_has_catalog = 0
    skipped_no_db = 0

    for entry in catalog:
        slug = entry.get("id")
        if not slug:
            continue
        if has_real_images(entry.get("images")):
            skipped_has_catalog += 1
            continue
        db = db_images.get(slug)
        if not db:
            skipped_no_db += 1
            continue
        if not args.dry_run:
            entry["images"] = db
        updated += 1
        print(f"  {'[dry-run] ' if args.dry_run else ''}{slug} ← {len(db)} from Supabase")

    print("\nSummary")
    print(f"  Backfilled:           {updated}")
    print(f"  Already had catalog:  {skipped_has_catalog}")
    print(f"  No Supabase images:   {skipped_no_db}")

    if updated and not args.dry_run:
        CATALOG_PATH.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
        print(f"\nWrote {CATALOG_PATH}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())