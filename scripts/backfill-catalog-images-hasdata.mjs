#!/usr/bin/env node
/**
 * Backfill catalog photos via HasData Google Maps Photos API.
 * Targets listings with google_place_id and no workable images.
 *
 *   node scripts/backfill-catalog-images-hasdata.mjs --limit 70 --photos 3 --concurrency 5
 *   npm run backfill:images:hasdata -- --limit 70 --concurrency 5
 *
 * Credit budget: ~1 HasData Google Maps Photos call per listing (70 placeholders ≈ 70 credits).
 *
 * Requires HASDATA_API_KEY in .env.local (or env).
 */
import fs from "node:fs";
import path from "node:path";
import { config } from "dotenv";

config({ path: path.join(process.cwd(), ".env.local") });

const CATALOG = path.join(process.cwd(), "data", "restaurants.json");
const REPORT = path.join(process.cwd(), "data", "backfill-hasdata-images-report.json");
const BRAND = "/restaurant-card-placeholder.svg";
const LEGACY = "/og-image.svg";

function parseArgs(argv) {
  let limit = 10;
  let photos = 3;
  let concurrency = 5;
  let dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") dryRun = true;
    if (argv[i] === "--limit" && argv[i + 1]) limit = Math.max(1, parseInt(argv[i + 1], 10) || limit);
    if (argv[i] === "--photos" && argv[i + 1]) photos = Math.min(5, Math.max(1, parseInt(argv[i + 1], 10) || photos));
    if (argv[i] === "--concurrency" && argv[i + 1])
      concurrency = Math.min(5, Math.max(1, parseInt(argv[i + 1], 10) || concurrency));
  }
  return { limit, photos, concurrency, dryRun };
}

function isUnreliableGooglePhoto(url) {
  const u = String(url ?? "").trim();
  return /googleusercontent\.com\/gps-cs-s\/ANWiy/i.test(u) && !/=s1024-v1/i.test(u);
}

function hasRealImages(images) {
  if (!Array.isArray(images) || !images.length) return false;
  return images.some((u) => {
    const url = String(u ?? "").trim();
    if (!url || url === BRAND || url === LEGACY) return false;
    if (url.includes("unsplash.com")) return false;
    if (isUnreliableGooglePhoto(url)) return false;
    return true;
  });
}

function normalizeUrl(raw) {
  let url = String(raw ?? "").trim();
  if (!url) return null;
  if (url.startsWith("//")) url = `https:${url}`;
  if (!/^https?:\/\//i.test(url)) return null;
  if (/=m18$/i.test(url) || url.includes(".mp4")) return null;
  return url;
}

function photoScore(url) {
  if (/grass-cs\//i.test(url)) return 0;
  if (/=s1024-v1/i.test(url)) return 1;
  if (/gps-cs-s\/ANWiy/i.test(url)) return 9;
  return 3;
}

function pickPhotoUrls(photos, maxPhotos) {
  const ranked = [];
  const seen = new Set();
  for (const p of photos ?? []) {
    const url = normalizeUrl(p.image || p.thumbnail);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    ranked.push({ url, score: photoScore(url) });
  }
  ranked.sort((a, b) => a.score - b.score);
  return ranked
    .filter((x) => x.score < 9)
    .slice(0, maxPhotos)
    .map((x) => x.url);
}

async function fetchMapPhotos(placeId, apiKey) {
  const q = new URLSearchParams({ placeId, hl: "en" });
  const res = await fetch(`https://api.hasdata.com/scrape/google-maps/photos/?${q}`, {
    headers: { "x-api-key": apiKey, Accept: "application/json" },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  const body = await res.json();
  return body?.photos ?? [];
}

async function mapPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function main() {
  const { limit, photos, concurrency, dryRun } = parseArgs(process.argv.slice(2));
  const apiKey = (process.env.HASDATA_API_KEY || "").trim();
  if (!apiKey) {
    console.error("Missing HASDATA_API_KEY in .env.local");
    process.exit(1);
  }

  const catalog = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
  const restaurants = Array.isArray(catalog) ? catalog : catalog.restaurants;
  if (!Array.isArray(restaurants)) throw new Error("Invalid catalog");

  const candidates = restaurants.filter(
    (r) => r.google_place_id && !hasRealImages(r.images),
  );
  const batch = candidates.slice(0, limit);

  console.log(
    `HasData photo backfill\n  Eligible: ${candidates.length}\n  This run: ${batch.length}\n  Concurrency: ${concurrency}\n  Est. credits: ~${batch.length}\n  Dry run:  ${dryRun ? "yes" : "no"}\n`,
  );

  const report = { at: new Date().toISOString(), dryRun, concurrency, updated: [], skipped: [] };

  await mapPool(batch, concurrency, async (r) => {
    const placeId = String(r.google_place_id).trim();
    process.stdout.write(`• ${r.name} (${r.id}) … `);
    try {
      const rawPhotos = await fetchMapPhotos(placeId, apiKey);
      const urls = pickPhotoUrls(rawPhotos, photos);
      if (!urls.length) {
        console.log("no usable images");
        report.skipped.push({ id: r.id, reason: "empty" });
        return;
      }
      if (!dryRun) r.images = urls;
      console.log(`${urls.length} image(s)`);
      report.updated.push({ id: r.id, name: r.name, count: urls.length });
    } catch (e) {
      console.log(`failed (${e.message})`);
      report.skipped.push({ id: r.id, reason: String(e.message) });
    }
  });

  if (!dryRun && report.updated.length) {
    fs.writeFileSync(CATALOG, `${JSON.stringify(catalog, null, 2)}\n`);
  }
  fs.writeFileSync(REPORT, `${JSON.stringify(report, null, 2)}\n`);

  console.log(`\nSummary: ${report.updated.length} updated, ${report.skipped.length} skipped`);
  console.log(`Report: ${REPORT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});