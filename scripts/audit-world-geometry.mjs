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

const BESPOKE_IDS = [
  'w774902102',
  'w190870205',
  'w193845415',
  'w196614979',
  'w190400100',
  'w867542859',
  'w874773228',
  'w1573340770',
  'w194870438',
  'w211424676',
  'w1320772638',
  'w988461595',
  'w916796106',
];
const BESPOKE_SET = new Set(BESPOKE_IDS);
const REQUIRED_BESPOKE_SHAPES = [
  'w196614979', // Rita SuperMall
  'w774902102', // Alun-alun Purwokerto
  'w193845415', // Masjid Agung Baitussalam
  'w190870205', // Pendopo Si Panji
  'w211424676', // Masjid K.H. Ahmad Dahlan (UMP)
];
const RESEARCH_DOSSIERS = [
  'alun-alun-purwokerto.md',
  'menara-teratai.md',
  'stasiun-purwokerto.md',
  'rita-supermall.md',
  'gor-satria.md',
  'ump-dukuhwaluh.md',
  'lokawisata-baturraden.md',
];
const VALID_ROOFS = new Set(['flat', 'gable', 'hip']);

const bySlug = new Map((wi.districts || []).map((d) => [d.slug, d]));
let totalBuildings = 0;

for (const slug of REQUIRED) {
  const d = bySlug.get(slug);
  if (!d) {
    errors.push(`Missing required district: ${slug}`);
    continue;
  }
  const gap = d.osmGapReport;
  if (!gap || typeof gap !== 'object') {
    errors.push(`${slug}: missing osmGapReport in world-index.json`);
  } else {
    for (const k of ['areaKm2', 'buildings', 'buildingsPerKm2', 'roads', 'landPolys', 'waterways']) {
      if (!Number.isFinite(gap[k])) {
        errors.push(`${slug}: invalid osmGapReport.${k} (${gap[k]})`);
      }
    }
    if (!Array.isArray(gap.notes) || gap.notes.length === 0) {
      errors.push(`${slug}: osmGapReport.notes must be a non-empty array`);
    }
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

  const dupIds = [];
  const uniqueHeights = new Set();
  for (const b of dd.buildings || []) {
    if (BESPOKE_SET.has(b.id)) dupIds.push(b.id);
    if (!Number.isFinite(b.h) || b.h <= 0) errors.push(`${slug}: invalid building height for ${b.id}`);
    else uniqueHeights.add(b.h);
    if (!VALID_ROOFS.has(b.rf)) errors.push(`${slug}: invalid roof type "${b.rf}" for ${b.id}`);
    if (!Number.isInteger(b.v) || b.v < 0 || b.v > 6) errors.push(`${slug}: invalid variation v=${b.v} for ${b.id}`);
  }
  if (dupIds.length > 0) {
    errors.push(`${slug}: ${dupIds.length} bespoke ID(s) leaked into generic buildings (${dupIds.join(', ')})`);
  }
  if (uniqueHeights.size < 10) {
    errors.push(`${slug}: building heights appear uniform (only ${uniqueHeights.size} distinct values)`);
  }
  totalBuildings += (dd.buildings || []).length;
}

if (totalBuildings < 80000) {
  errors.push(`Total compiled buildings unexpectedly low (${totalBuildings}, expected >= 80000)`);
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

const bespokePath = path.join(OUT_DIR, 'bespoke-shapes.json');
if (!fs.existsSync(bespokePath)) {
  errors.push('Missing public/data/bespoke-shapes.json');
} else {
  const bespoke = JSON.parse(fs.readFileSync(bespokePath, 'utf8'));
  if (bespoke.schema !== 'purwokertosim.bespoke.v1') {
    errors.push(`Unexpected bespoke-shapes schema: ${bespoke.schema}`);
  }
  const shapes = bespoke.shapes || {};
  for (const wid of REQUIRED_BESPOKE_SHAPES) {
    const sh = shapes[wid];
    if (!sh) {
      errors.push(`bespoke-shapes.json missing required shape: ${wid}`);
    } else if (!Array.isArray(sh.r) || sh.r.length < 6 || !Number.isFinite(sh.cx) || !Number.isFinite(sh.cz)) {
      errors.push(`bespoke-shapes.json has malformed geometry for ${wid}`);
    }
  }
}

for (const docFile of RESEARCH_DOSSIERS) {
  const docPath = path.join(ROOT, 'docs', 'research', docFile);
  if (!fs.existsSync(docPath)) {
    errors.push(`Missing research dossier: docs/research/${docFile}`);
  } else {
    const txt = fs.readFileSync(docPath, 'utf8');
    if (!/UNKNOWN/.test(txt)) {
      errors.push(`Research dossier docs/research/${docFile} must explicitly mark unverified details UNKNOWN`);
    }
  }
}

const pilotPath = path.join(OUT_DIR, 'pilot-alun-alun.json');
if (fs.existsSync(pilotPath)) {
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

console.log(`[audit:geo] OK — 6/6 districts (${totalBuildings} buildings, osmGapReport + bespoke-shapes + 7 dossiers verified), DEM ${dem.minElevationM}..${dem.maxElevationM}m, Gunung Slamet ${dem.slametSummit.elevationM} mdpl north of Baturraden.`);
