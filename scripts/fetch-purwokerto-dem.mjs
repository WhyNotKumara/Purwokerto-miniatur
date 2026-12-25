import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Download official EU Copernicus DEM GLO-30 (30m resolution) Cloud-Optimized
 * GeoTIFF from AWS Open Data (zero rate limits, no API key), store untouched in
 * data/raw/dem/, and extract a crisp 96x120 bare-earth elevation grid covering all
 * 6 PurwokertoSim regions plus Gunung Slamet peak into data/raw/copernicus-dem.raw.json.
 *
 * All raw files are SHA-256 hashed in data/raw/manifest.json (AGENTS.md Rule 3).
 */

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const BOUND_DIR = path.join(RAW_DIR, 'boundaries');
const OSM_DIR = path.join(RAW_DIR, 'osm');
const DEM_DIR = path.join(RAW_DIR, 'dem');
const MANIFEST_PATH = path.join(RAW_DIR, 'manifest.json');
const TIF_URL =
  'https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S08_00_E109_00_DEM/Copernicus_DSM_COG_10_S08_00_E109_00_DEM.tif';
const TIF_REL = 'data/raw/dem/Copernicus_DSM_COG_10_S08_00_E109_00_DEM.tif';
const TIF_PATH = path.join(ROOT, TIF_REL);
const OUT_REL = 'data/raw/copernicus-dem.raw.json';
const OUT_PATH = path.join(ROOT, OUT_REL);

fs.mkdirSync(DEM_DIR, { recursive: true });

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const BOUNDARY_SOURCES = [
  { file: 'id3302740_purwokerto_utara.geojson' },
  { file: 'id3302720_purwokerto_barat.geojson' },
  { file: 'id3302710_purwokerto_selatan.geojson' },
  { file: 'id3302730_purwokerto_timur.geojson' },
  { file: 'id3302220_kembaran.geojson', filterVillage: 'Dukuhwaluh' },
  { file: 'id3302200_baturraden.geojson' },
];

function getUnionBounds() {
  let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
  const walk = (coords) => {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === 'number' && typeof coords[1] === 'number') {
      const [lon, lat] = coords;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      return;
    }
    for (const c of coords) walk(c);
  };

  for (const src of BOUNDARY_SOURCES) {
    const p = path.join(BOUND_DIR, src.file);
    if (!fs.existsSync(p)) throw new Error(`Missing boundary file: ${p}`);
    const gj = JSON.parse(fs.readFileSync(p, 'utf8'));
    const feats = src.filterVillage
      ? gj.features.filter((f) => new RegExp(`^${src.filterVillage}$`, 'i').test((f.properties?.village || '').trim()))
      : gj.features;
    for (const f of feats) walk(f.geometry?.coordinates);
  }

  let slametPeak = null;
  const lmPath = path.join(OSM_DIR, 'landmarks.raw.json');
  if (fs.existsSync(lmPath)) {
    const lm = JSON.parse(fs.readFileSync(lmPath, 'utf8'));
    const hit = (lm.elements || []).find(
      (e) => e.type === 'node' && /slamet/i.test(e.tags?.name || '') && /^(volcano|peak)$/.test(e.tags?.natural || '')
    );
    if (hit) {
      slametPeak = { lat: hit.lat, lon: hit.lon, name: hit.tags.name, osmEle: hit.tags.ele || null, osmId: hit.id };
    }
  }
  if (!slametPeak) throw new Error('Gunung Slamet peak node missing from landmarks.raw.json');

  maxLat = Math.max(maxLat, slametPeak.lat);
  minLon = Math.min(minLon, slametPeak.lon - 0.025);
  maxLon = Math.max(maxLon, slametPeak.lon + 0.025);

  return {
    minLon: +(minLon - 0.015).toFixed(5),
    maxLon: +(maxLon + 0.015).toFixed(5),
    minLat: +(minLat - 0.013).toFixed(5),
    maxLat: +(maxLat + 0.027).toFixed(5),
    slametPeak,
  };
}

function loadManifest() {
  return fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { schema: 'purwokertosim.raw-manifest.v1', files: {} };
}

function saveManifest(manifest) {
  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

async function main() {
  const { minLon, maxLon, minLat, maxLat, slametPeak } = getUnionBounds();
  const manifest = loadManifest();

  if (!fs.existsSync(TIF_PATH) || fs.statSync(TIF_PATH).size < 10_000_000) {
    console.log(`[dem] Downloading official EU Copernicus GLO-30 GeoTIFF (35.6 MB)...`);
    const res = await fetch(TIF_URL, { headers: { 'User-Agent': 'PurwokertoSim/0.1' } });
    if (!res.ok) throw new Error(`HTTP ${res.status} downloading ${TIF_URL}`);
    const arrBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrBuf);
    fs.writeFileSync(TIF_PATH, buf);
    console.log(`[dem] Saved ${TIF_REL} (${(buf.length / 1048576).toFixed(2)} MB)`);
  } else {
    console.log(`[dem] ${TIF_REL} already exists (leaving untouched).`);
  }

  const tifBuf = fs.readFileSync(TIF_PATH);
  manifest.files[TIF_REL] = {
    kind: 'copernicus-dem-glo30-geotiff',
    sourceUrl: TIF_URL,
    bytes: tifBuf.length,
    sha256: sha256(tifBuf),
    downloadedAt: manifest.files[TIF_REL]?.downloadedAt || new Date().toISOString(),
  };
  saveManifest(manifest);

  const gw = 96;
  const gh = 120;
  console.log(`[dem] Extracting ${gw}x${gh} grid for lon [${minLon}, ${maxLon}], lat [${minLat}, ${maxLat}]...`);
  execFileSync(
    'python',
    [
      path.join(ROOT, 'scripts', 'extract-copernicus-dem.py'),
      TIF_PATH,
      OUT_PATH,
      String(minLon),
      String(maxLon),
      String(minLat),
      String(maxLat),
      String(gw),
      String(gh),
    ],
    { stdio: 'inherit' }
  );

  // Attach slametPeakReference without modifying elevation samples
  const payload = JSON.parse(fs.readFileSync(OUT_PATH, 'utf8'));
  payload.slametPeakReference = slametPeak;
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload), 'utf8');

  const outBuf = fs.readFileSync(OUT_PATH);
  manifest.files[OUT_REL] = {
    kind: 'copernicus-dem',
    sourceUrl: TIF_URL,
    bytes: outBuf.length,
    sha256: sha256(outBuf),
    downloadedAt: payload.downloadedAt,
    grid: `${gw}x${gh}`,
    minElevationM: payload.stats.minElevationM,
    maxElevationM: payload.stats.maxElevationM,
  };
  saveManifest(manifest);
  console.log(`[dem] Saved ${OUT_REL} (${(outBuf.length / 1024).toFixed(1)} KB), range ${payload.stats.minElevationM}..${payload.stats.maxElevationM}m`);
}

main().catch((err) => {
  console.error('[dem] FATAL:', err);
  process.exit(1);
});
