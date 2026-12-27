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

const wiPath = path.join(ROOT, 'public', 'data', 'world-index.json');
const worldIndexPath = wiPath;

const BESPOKE_OWNERS = [
  { match: /alun/, name: 'Alun-alun Purwokerto', id: 'w774902102', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/alun-alun-purwokerto.md' },
  { match: /pendopo|si panji|bupati/, name: 'Pendopo Si Panji & Kantor Bupati', id: 'w190870205', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/alun-alun-purwokerto.md' },
  { match: /baitussalam|masjid agung/, name: 'Masjid Agung Baitussalam', id: 'w193845415', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/alun-alun-purwokerto.md' },
  { match: /rita|supermall|swiss/, name: 'Rita SuperMall', id: 'w196614979', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/rita-supermall.md' },
  { match: /teratai/, name: 'Menara Pandang Teratai', id: 'coord:-7.43145,109.23261', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/menara-teratai.md' },
  { match: /ragasemangsang|raga semangsang/, name: 'Makam Ragasemangsang', id: 'junction:w189170975,w189196128', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/alun-alun-purwokerto.md' },
  { match: /stasiun|skybridge|hall timur|pintu barat|gerbang timur|masjid al ikhlas|w190400100|w867542859|w874773228|w1573340770|w1573340746|w1573340747|w255666186/, name: 'Stasiun Purwokerto (Operating Complex, Overcapping, Skybridge, Gerbang Timur & Pintu Barat)', id: 'w190400100,w867542859,w874773228,w1573340770,w1573340746,w1573340747,w255666186', owner: 'src/world/landmarks/purwokerto-barat-landmarks.js', research: 'docs/research/stasiun-purwokerto.md' },
  { match: /tugu|gada|rujak polo|bundaran|w779485041/, name: 'Tugu Gada Rujak Polo', id: 'w779485041', owner: 'src/world/landmarks/purwokerto-barat-landmarks.js', research: 'docs/research/stasiun-purwokerto.md' },
  { match: /banjaran|w189171478/, name: 'Jembatan Kali Banjaran', id: 'w189171478', owner: 'src/world/landmarks/purwokerto-barat-landmarks.js', research: 'docs/research/stasiun-purwokerto.md' },
  { match: /sorjem|w190006884/, name: 'Jembatan Sorjem (Jl. Pemuda x Kali Banjaran)', id: 'w190006884', owner: 'src/world/landmarks/purwokerto-barat-landmarks.js', research: 'docs/research/jembatan-sorjem.md' },
  { match: /underpass|soedirman|w749670387|w749670388/, name: 'Underpass Jenderal Soedirman', id: 'w749670387,w749670388', owner: 'src/world/landmarks/purwokerto-barat-landmarks.js', research: 'docs/research/underpass-jenderal-soedirman.md' },
  { match: /satria|gor|stadion|sasana krida/, name: 'GOR Satria Purwokerto & Gedung Sasana Krida Raga', id: 'w194870438,w850612421', owner: 'src/world/landmarks/alun-alun-landmarks.js', research: 'docs/research/gor-satria.md' },
  { match: /\bump\b|dukuhwaluh|ahmad dahlan|fachruddin|ukhuwah/, name: 'Kampus I UMP Dukuhwaluh & Masjid K.H. Ahmad Dahlan', id: 'w1320772638,w211424676,w863181568', owner: 'src/world/landmarks/outer-landmarks.js', research: 'docs/research/ump-dukuhwaluh.md' },
  { match: /unsoed|rektorat|graha widyatama|soesilo soedarman|w190030574|w190031944/, name: 'Unsoed Grendeng, Rektorat, Graha Widyatama dan stadion', id: 'w190030574,w190031944,w191195967,w1312239169', owner: 'src/world/landmarks/outer-landmarks.js', research: 'docs/research/unsoed.md' },
  { match: /uin saizu|saifuddin zuhri|darunnajah|w903201648|w211665653/, name: 'UIN Saizu Purwokerto (Kampus 1, Jl. A. Yani No. 40A) & Masjid Darunnajah', id: 'w903201648,w850898782,w851169988,w870957478,w944496543,w211665653', owner: 'src/world/landmarks/outer-landmarks.js', research: 'docs/research/uin-saizu.md' },
  { match: /lokawisata|kebun raya|pancuran|baturraden|gumawang|teratai baturraden/, name: 'Lokawisata & Kebun Raya Baturraden', id: 'w988461595,w916796106', owner: 'src/world/landmarks/outer-landmarks.js', research: 'docs/research/lokawisata-baturraden.md' },
  { match: /gatot subroto|tugu pembangunan|gki gatot|katedral kristus raja|susteran|bruderan|sman 1|sman 2|w1146029535|w868733420/, name: 'Koridor Jl. Jenderal Gatot Subroto, Tugu Pembangunan, Gereja & Sekolah', id: 'w1146029535,w868733420,w1081304008,w851198687,w851282136,w189646092,w189646767', owner: 'src/world/landmarks/civic-corridor-landmarks.js', research: 'docs/research/koridor-gatot-subroto-berkoh-pn.md' },
  { match: /berkoh|gatot soebroto|pengadilan negeri|gerilya|w181772829|w850938460/, name: 'Monumen Jenderal Gatot Soebroto (Berkoh) & Pengadilan Negeri Purwokerto', id: 'w181772829,w850938460', owner: 'src/world/landmarks/civic-corridor-landmarks.js', research: 'docs/research/koridor-gatot-subroto-berkoh-pn.md' },
];
for (const b of BESPOKE_OWNERS) {
  if (b.match.test(q)) {
    matches.push({
      type: 'tier-a-landmark',
      id: b.id,
      name: b.name,
      owner: b.owner,
      research: b.research,
    });
  }
}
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
