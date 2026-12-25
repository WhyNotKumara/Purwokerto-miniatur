#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

/**
 * PurwokertoSim world geometry & elevation audit.
 * Validates compiled assets in public/data/:
 *   - All 6 required regions present with non-empty boundaries, roads, and buildings
 *   - No NaN / Infinity coordinates
 *   - Authentic Copernicus elevation gradient (Baturraden > Purwokerto urban core)
 *   - Gunung Slamet summit > 3000m and located north (-Z) of Baturraden
 */

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'data');
const REQUIRED = [
  'purwokerto-utara',
  'purwokerto-barat',
  'purwokerto-selatan',
  'purwokerto-timur',
  'dukuhwaluh',
  'baturraden',
];

const errors = [];

const wiPath = path.join(OUT_DIR, 'world-index.json');
const demPath = path.join(OUT_DIR, 'terrain-dem.json');
if (!fs.existsSync(wiPath)) errors.push('Missing public/data/world-index.json');
if (!fs.existsSync(demPath)) errors.push('Missing public/data/terrain-dem.json');

if (errors.length) {
  console.error('[audit:geo] FAILED:', errors.join('; '));
  process.exit(1);
}

const wi = JSON.parse(fs.readFileSync(wiPath, 'utf8'));
const dem = JSON.parse(fs.readFileSync(demPath, 'utf8'));

if (!Array.isArray(dem.elevations) || dem.elevations.length !== dem.grid.width * dem.grid.height) {
  errors.push('Invalid DEM elevation array length');
}
for (const e of dem.elevations) {
  if (!Number.isFinite(e)) {
    errors.push('Non-finite elevation value in terrain-dem.json');
    break;
  }
}

if (!dem.slametSummit || dem.slametSummit.elevationM < 3000) {
  errors.push(`Gunung Slamet summit elevation unexpectedly low: ${dem.slametSummit?.elevationM}`);
}
if (dem.maxElevationM < 2800) {
  errors.push(`Copernicus DEM maxElevationM unexpectedly low (${dem.maxElevationM}m) — missing Gunung Slamet?`);
}

const bySlug = new Map((wi.districts || []).map((d) => [d.slug, d]));
for (const slug of REQUIRED) {
  const d = bySlug.get(slug);
  if (!d) {
    errors.push(`Missing required district: ${slug}`);
    continue;
  }
  const distFile = path.join(ROOT, 'public', d.file.replace(/^\//, ''));
  if (!fs.existsSync(distFile)) {
    errors.push(`Missing district payload file: ${distFile}`);
    continue;
  }
  const dd = JSON.parse(fs.readFileSync(distFile, 'utf8'));
  if (!dd.boundary?.length) errors.push(`${slug}: empty boundary`);
  if (!dd.roads?.length) errors.push(`${slug}: empty roads`);
  if (!dd.buildings?.length) errors.push(`${slug}: empty buildings`);
  if (!Number.isFinite(dd.centroid?.[0]) || !Number.isFinite(dd.centroid?.[1])) {
    errors.push(`${slug}: invalid centroid`);
  }
}

const pwtSel = bySlug.get('purwokerto-selatan');
const btr = bySlug.get('baturraden');
if (pwtSel && btr) {
  if (btr.elevation.maxM <= pwtSel.elevation.meanM + 100) {
    errors.push(`Baturraden elevation (${btr.elevation.maxM}m) not authentically higher than Purwokerto Selatan (${pwtSel.elevation.meanM}m)`);
  }
  if (btr.centroid[1] >= pwtSel.centroid[1]) {
    errors.push('Baturraden must lie north (-Z) of Purwokerto Selatan');
  }
  if (dem.slametSummit.z >= btr.centroid[1]) {
    errors.push('Gunung Slamet summit must lie north (-Z) of Baturraden centroid');
  }
}

const pilotPath = path.join(OUT_DIR, 'pilot-alun-alun.json');
if (!fs.existsSync(pilotPath)) {
  errors.push('Missing public/data/pilot-alun-alun.json');
} else {
  const pilot = JSON.parse(fs.readFileSync(pilotPath, 'utf8'));
  const bespokeSet = new Set(pilot.bespokeIds || []);
  const dupBespoke = (pilot.buildings || []).filter((b) => bespokeSet.has(b.id));
  if (dupBespoke.length > 0) {
    errors.push(`pilot-alun-alun.json has ${dupBespoke.length} bespoke building IDs duplicated in generic buildings`);
  }
  if ((pilot.buildings?.length || 0) < 5000) {
    errors.push(`pilot-alun-alun.json building count too low (${pilot.buildings?.length})`);
  }
}

if (errors.length > 0) {
  console.error('[audit:geo] FAILED:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(`[audit:geo] OK — 6/6 districts verified, DEM ${dem.minElevationM}..${dem.maxElevationM}m, Gunung Slamet ${dem.slametSummit.elevationM} mdpl north of Baturraden.`);
