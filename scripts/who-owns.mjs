#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

/**
 * Ownership lookup CLI following JakSim's scripts/who-owns.mjs pattern.
 * Usage:
 *   node scripts/who-owns.mjs <query>
 */

const query = process.argv.slice(2).join(' ').trim();
if (!query || query === '--help' || query === '-h') {
  console.log('Usage: node scripts/who-owns.mjs <district|landmark|module-query>');
  process.exit(query ? 0 : 1);
}

const ROOT = process.cwd();
const q = query.toLowerCase();
const matches = [];

const worldIndexPath = path.join(ROOT, 'public', 'data', 'world-index.json');
if (fs.existsSync(worldIndexPath)) {
  const wi = JSON.parse(fs.readFileSync(worldIndexPath, 'utf8'));
  for (const d of wi.districts || []) {
    if (d.slug.includes(q) || d.name.toLowerCase().includes(q)) {
      matches.push({
        type: 'district',
        id: d.slug,
        name: d.name,
        owner: 'src/world/district-builder.js',
        data: d.file,
        provenance: d.boundarySource,
      });
    }
  }
  for (const lm of wi.verifiedLandmarks || []) {
    if (lm.name.toLowerCase().includes(q) || lm.id.toLowerCase().includes(q)) {
      matches.push({
        type: 'landmark',
        id: lm.id,
        name: lm.name,
        owner: 'public/data/world-index.json (Tier A candidate; dedicated module pending)',
        coords: `[${lm.x}, ${lm.z}] (${lm.elevationM} m)`,
        provenance: lm.provenance,
      });
    }
  }
}

function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scanDir(full);
    else if (/\.(js|mjs|css|html)$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      if (text.toLowerCase().includes(q) || entry.name.toLowerCase().includes(q)) {
        matches.push({
          type: 'module',
          owner: path.relative(ROOT, full).replace(/\\/g, '/'),
        });
      }
    }
  }
}
scanDir(path.join(ROOT, 'src'));
scanDir(path.join(ROOT, 'sites'));

if (matches.length === 0) {
  console.log(`No owners found for "${query}".`);
  process.exit(1);
}

console.log(`Ownership lookup for "${query}" (${matches.length} matches):`);
for (const m of matches) {
  console.log(' ', JSON.stringify(m));
}
