#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

/**
 * Zone inspector CLI following JakSim's scripts/inspect-zone.mjs pattern.
 * Usage:
 *   node scripts/inspect-zone.mjs --district <slug>
 *   node scripts/inspect-zone.mjs --list
 */

const ROOT = process.cwd();
const wiPath = path.join(ROOT, 'public', 'data', 'world-index.json');
if (!fs.existsSync(wiPath)) {
  console.error('Missing public/data/world-index.json. Run npm run compile:world first.');
  process.exit(1);
}
const wi = JSON.parse(fs.readFileSync(wiPath, 'utf8'));

const args = process.argv.slice(2);
if (args.includes('--list') || args.length === 0) {
  console.log(`PurwokertoSim v${wi.version} — ${wi.districts.length} regions:`);
  for (const d of wi.districts) {
    console.log(
      `  ${d.slug.padEnd(20)} area=${String(d.areaKm2).padStart(5)} km²  ele=${d.elevation.minM}..${d.elevation.maxM}m  roads=${d.counts.roads}  bldgs=${d.counts.buildings}  land=${d.counts.landPolys}`
    );
  }
  console.log(`  Gunung Slamet (north): ${wi.slametSummit.elevationM} mdpl at XZ=[${wi.slametSummit.x}, ${wi.slametSummit.z}]`);
  process.exit(0);
}

const idx = args.indexOf('--district');
const slug = idx >= 0 ? args[idx + 1] : args[0];
const hit = wi.districts.find((d) => d.slug === slug);
if (!hit) {
  console.error(`Unknown district "${slug}". Available: ${wi.districts.map((d) => d.slug).join(', ')}`);
  process.exit(1);
}

console.log(JSON.stringify({
  slug: hit.slug,
  name: hit.name,
  kind: hit.kind,
  areaKm2: hit.areaKm2,
  centroidXZ: hit.centroid,
  elevation: hit.elevation,
  counts: hit.counts,
  boundarySource: hit.boundarySource,
  file: hit.file,
  sizeKB: hit.sizeKB,
  inspectCall: `window.__inspectTarget(${hit.centroid[0]}, ${hit.centroid[1]}, 1800, 'obliqueSE')`,
}, null, 2));
