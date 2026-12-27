import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Download genuine, unmodified source data for PurwokertoSim v0.1:
 *   1. Official HDX/BPS/Kemendagri administrative boundary GeoJSONs (CC BY-IGO)
 *      via JfrAziz/indonesia-district for Kabupaten Banyumas (3302), because
 *      OpenStreetMap only maps Kabupaten Banyumas (rel/9686820, admin_level=5)
 *      and has no kecamatan/desa admin_level relations inside Banyumas.
 *      Saved verbatim to data/raw/boundaries/.
 *   2. Overpass API raw OSM landmark/peak nodes (incl. Gunung Slamet node/5963919037)
 *      and per-region OSM features (roads, rail, water, landuse, natural, leisure,
 *      buildings) saved verbatim to data/raw/osm/<slug>.raw.json.
 *
 * AGENTS.md Rule 3: NEVER modify files inside data/raw/ after download.
 * All files are SHA-256 hashed in data/raw/manifest.json.
 */

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const BOUND_DIR = path.join(RAW_DIR, 'boundaries');
const OSM_DIR = path.join(RAW_DIR, 'osm');
const MANIFEST_PATH = path.join(RAW_DIR, 'manifest.json');

fs.mkdirSync(BOUND_DIR, { recursive: true });
fs.mkdirSync(OSM_DIR, { recursive: true });

const BOUNDARY_BASE_URL =
  'https://raw.githubusercontent.com/JfrAziz/indonesia-district/master/id33_jawa_tengah/id3302_banyumas';

const BOUNDARY_FILES = [
  { file: 'id3302740_purwokerto_utara.geojson', regions: ['purwokerto-utara'] },
  { file: 'id3302720_purwokerto_barat.geojson', regions: ['purwokerto-barat'] },
  { file: 'id3302710_purwokerto_selatan.geojson', regions: ['purwokerto-selatan'] },
  { file: 'id3302730_purwokerto_timur.geojson', regions: ['purwokerto-timur'] },
  { file: 'id3302220_kembaran.geojson', regions: ['dukuhwaluh'], filterVillage: 'Dukuhwaluh' },
  { file: 'id3302200_baturraden.geojson', regions: ['baturraden'] },
];

const REGIONS = [
  { slug: 'purwokerto-utara', name: 'Purwokerto Utara', kind: 'kecamatan', boundaryFile: 'id3302740_purwokerto_utara.geojson' },
  { slug: 'purwokerto-barat', name: 'Purwokerto Barat', kind: 'kecamatan', boundaryFile: 'id3302720_purwokerto_barat.geojson' },
  { slug: 'purwokerto-selatan', name: 'Purwokerto Selatan', kind: 'kecamatan', boundaryFile: 'id3302710_purwokerto_selatan.geojson' },
  { slug: 'purwokerto-timur', name: 'Purwokerto Timur', kind: 'kecamatan', boundaryFile: 'id3302730_purwokerto_timur.geojson' },
  { slug: 'dukuhwaluh', name: 'Dukuhwaluh', kind: 'desa', boundaryFile: 'id3302220_kembaran.geojson', filterVillage: 'Dukuhwaluh' },
  { slug: 'baturraden', name: 'Baturraden', kind: 'kecamatan', boundaryFile: 'id3302200_baturraden.geojson' },
];

const OVERPASS_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const USER_AGENT = 'PurwokertoSim/0.1 (MIT educational diorama; JakSim structure reference)';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function loadManifest() {
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    } catch {
      // start fresh
    }
  }
  return {
    schema: 'purwokertosim.raw-manifest.v1',
    note: 'Do NOT edit any file listed here. Raw OSM, HDX boundaries, and Copernicus DEM are immutable sources.',
    files: {},
  };
}

function recordRawFile(manifest, relPath, sourceUrl, kind, extra = {}) {
  const fullPath = path.join(ROOT, relPath);
  const buf = fs.readFileSync(fullPath);
  manifest.files[relPath.replace(/\\/g, '/')] = {
    kind,
    sourceUrl,
    bytes: buf.length,
    sha256: sha256(buf),
    downloadedAt: new Date().toISOString(),
    ...extra,
  };
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

function geojsonBbox(features) {
  let minlat = Infinity, minlon = Infinity, maxlat = -Infinity, maxlon = -Infinity;
  const walk = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const [lon, lat] = coords;
      if (lat < minlat) minlat = lat;
      if (lat > maxlat) maxlat = lat;
      if (lon < minlon) minlon = lon;
      if (lon > maxlon) maxlon = lon;
      return;
    }
    for (const c of coords) walk(c);
  };
  for (const f of features) walk(f.geometry?.coordinates);
  return { minlat, minlon, maxlat, maxlon };
}

async function fetchOverpass(query, label) {
  let lastErr = null;
  for (let round = 0; round < 2; round++) {
    for (const mirror of OVERPASS_MIRRORS) {
      try {
        console.log(`[osm] ${label} -> ${mirror} (round ${round + 1})`);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 140000);
        const res = await fetch(mirror, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': USER_AGENT,
          },
          body: new URLSearchParams({ data: query }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
        const text = await res.text();
        if (!text.trim().startsWith('{')) {
          throw new Error(`Non-JSON response: ${text.slice(0, 90).replace(/\s+/g, ' ')}`);
        }
        const parsed = JSON.parse(text);
        if (parsed.remark && /timed out|out of memory/i.test(parsed.remark)) {
          throw new Error(`Overpass incomplete: ${parsed.remark}`);
        }
        return { text, parsed, mirror };
      } catch (err) {
        lastErr = err;
        console.warn(`[osm] ${label} failed on ${mirror}: ${err.message}`);
        await sleep(2500);
      }
    }
    await sleep(4000);
  }
  throw new Error(`All Overpass mirrors failed for ${label}: ${lastErr?.message || 'unknown'}`);
}

async function main() {
  const manifest = loadManifest();

  // 1. Download official HDX/BPS/Kemendagri boundary GeoJSON files verbatim
  for (const item of BOUNDARY_FILES) {
    const outPath = path.join(BOUND_DIR, item.file);
    const relPath = `data/raw/boundaries/${item.file}`;
    const url = `${BOUNDARY_BASE_URL}/${item.file}`;
    if (!fs.existsSync(outPath)) {
      console.log(`[boundary] Fetching ${item.file}...`);
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
      if (!res.ok) throw new Error(`Failed downloading ${url}: HTTP ${res.status}`);
      const text = await res.text();
      fs.writeFileSync(outPath, text, 'utf8');
      const gj = JSON.parse(text);
      recordRawFile(manifest, relPath, url, 'hdx-admin-boundary', {
        license: 'CC BY-IGO (HDX cod-ab-idn via JfrAziz/indonesia-district)',
        featureCount: gj.features?.length ?? 0,
      });
      console.log(`[boundary] Saved ${relPath} (${gj.features?.length ?? 0} village features)`);
      await sleep(300);
    } else {
      console.log(`[boundary] ${item.file} already exists (leaving untouched).`);
    }
  }

  // 2. Download Gunung Slamet peak + verified named reference nodes (untouched)
  const landmarksFile = path.join(OSM_DIR, 'landmarks.raw.json');
  if (!fs.existsSync(landmarksFile)) {
    const lmQuery = `
[out:json][timeout:60];
(
  node(5963919037);
  node["natural"~"^(volcano|peak)$"]["name"~"Slamet"](-7.35,109.10,-7.15,109.35);
  node["railway"="station"]["name"~"Purwokerto"](-7.48,109.18,-7.38,109.30);
  way["leisure"="park"]["name"~"Alun.?[Aa]lun Purwokerto|Lokawisata Baturr?aden"](-7.46,109.20,-7.29,109.28);
  way["leisure"="garden"]["name"~"Kebun Raya Baturr?aden"](-7.33,109.20,-7.28,109.26);
  nwr["name"~"Menara Teratai|GOR Satria|Rita Super ?Mall|Universitas Muhammadiyah Purwokerto"](-7.48,109.18,-7.36,109.35);
);
out center;
`.trim();
    const { text, parsed, mirror } = await fetchOverpass(lmQuery, 'landmarks+slamet');
    fs.writeFileSync(landmarksFile, text, 'utf8');
    recordRawFile(manifest, 'data/raw/osm/landmarks.raw.json', mirror, 'osm-landmarks', {
      elementCount: parsed.elements?.length ?? 0,
    });
    console.log(`[osm] Saved landmarks.raw.json (${parsed.elements?.length ?? 0} elements)`);
    await sleep(2500);
  } else {
    console.log('[osm] landmarks.raw.json already exists (leaving untouched).');
  }

  // 3. Download per-region OSM raw features using each region's exact boundary bbox
  for (const reg of REGIONS) {
    const outPath = path.join(OSM_DIR, `${reg.slug}.raw.json`);
    const relPath = `data/raw/osm/${reg.slug}.raw.json`;
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) {
      console.log(`[osm] ${reg.slug}.raw.json already exists (leaving untouched).`);
      continue;
    }

    const bRaw = JSON.parse(fs.readFileSync(path.join(BOUND_DIR, reg.boundaryFile), 'utf8'));
    const feats = reg.filterVillage
      ? bRaw.features.filter((f) => new RegExp(`^${reg.filterVillage}$`, 'i').test((f.properties?.village || '').trim()))
      : bRaw.features;
    if (feats.length === 0) throw new Error(`No boundary feature matched for ${reg.name}`);

    const bb = geojsonBbox(feats);
    const pad = 0.0012;
    const s = (bb.minlat - pad).toFixed(5);
    const w = (bb.minlon - pad).toFixed(5);
    const n = (bb.maxlat + pad).toFixed(5);
    const e = (bb.maxlon + pad).toFixed(5);

    const query = `
[out:json][timeout:120];
(
  way["highway"](${s},${w},${n},${e});
  way["railway"](${s},${w},${n},${e});
  node["railway"="station"](${s},${w},${n},${e});
  way["waterway"](${s},${w},${n},${e});
  way["natural"="water"](${s},${w},${n},${e});
  way["landuse"](${s},${w},${n},${e});
  way["natural"~"^(wood|forest|scrub|grassland|heath|peak|volcano)$"](${s},${w},${n},${e});
  way["leisure"~"^(park|pitch|stadium|garden|nature_reserve)$"](${s},${w},${n},${e});
  way["building"](${s},${w},${n},${e});
);
out body geom;
`.trim();

    const { text, parsed, mirror } = await fetchOverpass(query, `${reg.slug} bbox(${s},${w},${n},${e})`);
    fs.writeFileSync(outPath, text, 'utf8');
    recordRawFile(manifest, relPath, mirror, 'osm-region', {
      region: reg.slug,
      bbox: { s: +s, w: +w, n: +n, e: +e },
      elementCount: parsed.elements?.length ?? 0,
      bytesMB: +(Buffer.byteLength(text, 'utf8') / 1048576).toFixed(2),
    });
    console.log(
      `[osm] Saved ${relPath}: ${parsed.elements?.length ?? 0} elements (${(Buffer.byteLength(text, 'utf8') / 1048576).toFixed(2)} MB)`
    );
    await sleep(3000);
  }

  console.log('[osm] Done. All raw boundaries & OSM files saved untouched and hashed in data/raw/manifest.json.');
}

main().catch((err) => {
  console.error('[osm] FATAL:', err);
  process.exit(1);
});
