#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { readOvertureBuildingsFromParquet } from './lib/geoparquet-range-reader.mjs';

/**
 * Download raw Overture Maps Foundation Buildings (ODbL / CDLA-Permissive-2.0)
 * for the 6-region PurwokertoSim Banyumas bounding box via pure Node.js v24
 * HTTP-range GeoParquet reading (ZERO external tools / Python / DuckDB needed).
 *
 * Saves untouched GeoJSON FeatureCollection to:
 *   data/raw/overture/buildings-banyumas.raw.geojson
 * Records immutable SHA-256 checksum in data/raw/manifest.json without modifying
 * any existing OSM, boundary, or Copernicus DEM entry.
 */

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const BOUND_DIR = path.join(RAW_DIR, 'boundaries');
const OVERTURE_DIR = path.join(RAW_DIR, 'overture');
const MANIFEST_PATH = path.join(RAW_DIR, 'manifest.json');
const OUT_REL = 'data/raw/overture/buildings-banyumas.raw.geojson';
const OUT_PATH = path.join(ROOT, OUT_REL);

const BASE_BBOX = { west: 109.188, south: -7.482, east: 109.285, north: -7.240 };
const BOUNDARY_FILES = [
  'id3302740_purwokerto_utara.geojson',
  'id3302720_purwokerto_barat.geojson',
  'id3302710_purwokerto_selatan.geojson',
  'id3302730_purwokerto_timur.geojson',
  'id3302220_kembaran.geojson',
  'id3302200_baturraden.geojson',
];

const force = process.argv.includes('--force');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function deriveBbox() {
  let west = BASE_BBOX.west;
  let south = BASE_BBOX.south;
  let east = BASE_BBOX.east;
  let north = BASE_BBOX.north;
  const pad = 0.003;

  const walk = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const [lon, lat] = coords;
      if (lon - pad < west) west = lon - pad;
      if (lon + pad > east) east = lon + pad;
      if (lat - pad < south) south = lat - pad;
      if (lat + pad > north) north = lat + pad;
      return;
    }
    for (const c of coords) walk(c);
  };

  for (const file of BOUNDARY_FILES) {
    const p = path.join(BOUND_DIR, file);
    if (!fs.existsSync(p)) continue;
    const gj = JSON.parse(fs.readFileSync(p, 'utf8'));
    const feats = file.includes('kembaran')
      ? gj.features.filter((f) => /^Dukuhwaluh$/i.test((f.properties?.village || '').trim()))
      : gj.features;
    for (const f of feats) walk(f.geometry?.coordinates);
  }

  return {
    west: +west.toFixed(5),
    south: +south.toFixed(5),
    east: +east.toFixed(5),
    north: +north.toFixed(5),
  };
}

async function discoverLatestRelease() {
  if (process.env.OVERTURE_RELEASE) return process.env.OVERTURE_RELEASE;
  try {
    const res = await fetch('https://stac.overturemaps.org/catalog.json');
    if (res.ok) {
      const cat = await res.json();
      if (cat.latest) return cat.latest;
      const child = (cat.links || []).find((l) => l.rel === 'child' && l.latest);
      if (child?.latest) return child.latest;
    }
  } catch (e) {
    console.warn(`[overture] STAC catalog lookup failed (${e.message}), using fallback 2026-12-16.0`);
  }
  return '2026-12-16.0';
}

async function findMatchingPartitions(release, bbox) {
  const collUrl = `https://stac.overturemaps.org/${release}/buildings/building/collection.json`;
  const res = await fetch(collUrl);
  if (!res.ok) throw new Error(`Failed to fetch STAC collection ${collUrl}: HTTP ${res.status}`);
  const coll = await res.json();
  const itemLinks = (coll.links || []).filter((l) => l.rel === 'item');
  console.log(`[overture] STAC collection ${release} has ${itemLinks.length} parquet items`);

  const matches = [];
  const concurrency = 24;
  for (let i = 0; i < itemLinks.length; i += concurrency) {
    const batch = itemLinks.slice(i, i + concurrency);
    const items = await Promise.all(
      batch.map(async (l) => {
        const r = await fetch(l.href);
        if (!r.ok) throw new Error(`STAC item HTTP ${r.status}: ${l.href}`);
        return r.json();
      })
    );
    for (const it of items) {
      const b = it.bbox;
      if (!Array.isArray(b) || b.length < 4) continue;
      if (b[0] <= bbox.east && b[2] >= bbox.west && b[1] <= bbox.north && b[3] >= bbox.south) {
        const href = it.assets?.aws?.href || it.assets?.azure?.href;
        if (href) {
          matches.push({
            id: it.id,
            bbox: b,
            href,
            sizeMB: +(((it.assets?.aws?.['file:size'] || 0) / 1e6).toFixed(1)),
          });
        }
      }
    }
  }
  return matches;
}

async function main() {
  if (fs.existsSync(OUT_PATH) && !force) {
    const sizeMB = (fs.statSync(OUT_PATH).size / 1e6).toFixed(2);
    console.log(`[overture] ${OUT_REL} already exists (${sizeMB} MB). Pass --force to re-download.`);
    return;
  }

  fs.mkdirSync(OVERTURE_DIR, { recursive: true });
  const bbox = deriveBbox();
  const release = await discoverLatestRelease();
  console.log(`[overture] Release: ${release}`);
  console.log(`[overture] Target bbox: [${bbox.west}, ${bbox.south}, ${bbox.east}, ${bbox.north}]`);

  const partitions = await findMatchingPartitions(release, bbox);
  if (partitions.length === 0) {
    throw new Error('No Overture parquet partitions matched the Banyumas bbox');
  }
  console.log(`[overture] Matched ${partitions.length} partition(s):`, partitions.map((p) => `${p.id} (${p.sizeMB} MB)`).join(', '));

  const allFeatures = [];
  for (const part of partitions) {
    console.log(`[overture] Reading partition ${part.id}: ${part.href}`);
    const { features } = await readOvertureBuildingsFromParquet(part.href, bbox);
    for (const f of features) allFeatures.push(f);
  }

  // Deterministic order by Overture GERS id
  allFeatures.sort((a, b) => String(a.properties?.id || '').localeCompare(String(b.properties?.id || '')));

  // Sanity stats
  let withHeight = 0;
  let withFloors = 0;
  let withClass = 0;
  let withRoof = 0;
  let withName = 0;
  const srcCounts = {};
  for (const f of allFeatures) {
    const p = f.properties || {};
    if (Number.isFinite(p.height)) withHeight++;
    if (Number.isFinite(p.num_floors)) withFloors++;
    if (p.class) withClass++;
    if (p.roof_shape) withRoof++;
    if (p.names?.primary) withName++;
    const ds = p.sources?.[0]?.dataset || 'unknown';
    srcCounts[ds] = (srcCounts[ds] || 0) + 1;
  }

  const fc = {
    type: 'FeatureCollection',
    name: `overture_buildings_banyumas_${release}`,
    metadata: {
      source: 'Overture Maps Foundation',
      release,
      theme: 'buildings',
      type: 'building',
      bbox,
      license: 'ODbL (Overture Maps Foundation Buildings theme; GERS IDs CDLA-Permissive-2.0)',
      partitions: partitions.map((p) => p.href),
      featureCount: allFeatures.length,
    },
    features: allFeatures,
  };

  const rawText = JSON.stringify(fc);
  fs.writeFileSync(OUT_PATH, rawText, 'utf8');
  const buf = Buffer.from(rawText, 'utf8');
  const digest = sha256(buf);

  // Update manifest.json adding ONLY the Overture entry
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  manifest.files[OUT_REL] = {
    kind: 'overture-buildings',
    sourceUrl: partitions.map((p) => p.href).join(';'),
    release,
    bbox,
    license: 'ODbL (Overture Maps Foundation Buildings theme; GERS IDs CDLA-Permissive-2.0)',
    featureCount: allFeatures.length,
    bytes: buf.length,
    bytesMB: +(buf.length / 1e6).toFixed(2),
    sha256: digest,
    downloadedAt: new Date().toISOString(),
  };
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  console.log(`[overture] Saved ${OUT_REL}: ${allFeatures.length} features (${(buf.length / 1e6).toFixed(2)} MB, sha256=${digest.slice(0, 12)}…)`);
  console.log(`[overture] Enrichment stats: height=${withHeight}, num_floors=${withFloors}, class=${withClass}, roof_shape=${withRoof}, names=${withName}`);
  console.log(`[overture] Primary datasets:`, JSON.stringify(srcCounts));
  console.log(`[overture] Sample 0:`, JSON.stringify(allFeatures[0]).slice(0, 320));
  if (allFeatures.length > 1) {
    const mid = allFeatures[Math.floor(allFeatures.length / 2)];
    console.log(`[overture] Sample mid:`, JSON.stringify(mid).slice(0, 320));
  }
}

main().catch((err) => {
  console.error('[overture] FATAL:', err);
  process.exit(1);
});
