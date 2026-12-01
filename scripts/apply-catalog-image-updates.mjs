#!/usr/bin/env node
/** Merge { updates: [{ id, images }] } into data/restaurants.json */
import fs from "node:fs";
import path from "node:path";

const catalogPath = path.join(process.cwd(), "data", "restaurants.json");
const patchPath = process.argv[2];
if (!patchPath) {
  console.error("Usage: node scripts/apply-catalog-image-updates.mjs <patch.json>");
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
const restaurants = Array.isArray(catalog) ? catalog : catalog.restaurants;
const patch = JSON.parse(fs.readFileSync(patchPath, "utf8"));
const byId = new Map(restaurants.map((r) => [r.id, r]));

for (const u of patch.updates ?? []) {
  const row = byId.get(u.id);
  if (!row || !Array.isArray(u.images) || !u.images.length) continue;
  row.images = u.images;
  console.log(`✓ ${u.id} (${u.images.length} images)`);
}

fs.writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Wrote ${catalogPath}`);