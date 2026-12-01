#!/usr/bin/env node
/**
 * Build data/backfill-hasdata-batch-patch.json from HasData request snapshot JSON URLs
 * (returned in place-photos scrape metadata).
 */
import fs from "node:fs";
import path from "node:path";

const BASE = "https://files.hasdata.com/R1wIKfjMG6Xq38q2ZToKihgYFiQ2";
const BATCH = [
  { id: "kendejah-restaurant-san-leandro", snap: "9000ba91-5dab-4ce2-bb29-b486e3297cb1" },
  { id: "mimi-s-nook-nigerian-cuisine-livonia", snap: "c192609f-6a08-41f1-a018-14bb4387291b" },
  { id: "fly-chef-restaurant-peachtree-corners", snap: "fd60c08b-a024-48d2-8ca2-b22b4c30a72e" },
  { id: "mama-j-nigerian-restaurant-marietta", snap: "49ac3785-6d87-4f8b-92d4-ccb634066f0b" },
  { id: "pleroma-cuisine-laurel", snap: "5fa2c16d-34c3-409d-b6a5-2b2006376a7c" },
  { id: "d-nd-new-york", snap: "79255974-2326-4d4a-b6bc-33ad570e48e0" },
  { id: "olaides-kitchen-jersey-city-jersey-city", snap: "2f3af79b-7146-4704-890c-ba4d6e66977d" },
  { id: "d-salam-african-cuisine-new-york", snap: "cabbf7c2-2cb5-44eb-ae25-df8d69e73fb6" },
];

function pickPhotoUrls(photos, max = 3) {
  const out = [];
  const seen = new Set();
  for (const p of photos ?? []) {
    let url = String(p.image || p.thumbnail || "").trim();
    if (!url || p.video) continue;
    if (url.startsWith("//")) url = `https:${url}`;
    if (!/^https?:\/\//i.test(url)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    out.push(url);
    if (out.length >= max) break;
  }
  return out;
}

async function main() {
  const updates = [];
  for (const row of BATCH) {
    const res = await fetch(`${BASE}/${row.snap}.json`);
    if (!res.ok) throw new Error(`${row.id}: snapshot ${res.status}`);
    const body = await res.json();
    const images = pickPhotoUrls(body.photos, 3);
    updates.push({ id: row.id, images });
    console.log(`${row.id}: ${images.length} urls`);
  }
  const out = path.join(process.cwd(), "data", "backfill-hasdata-batch-patch.json");
  fs.writeFileSync(out, `${JSON.stringify({ updates }, null, 2)}\n`);
  console.log(`Wrote ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});