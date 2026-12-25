import fs from 'node:fs';
import path from 'node:path';
import { inactiveOsmKinds } from './lib/osm-lifecycle.mjs';

/**
 * Compile high-detail, strictly deduplicated pilot dataset for Kawasan
 * Alun-alun Purwokerto (plus Menara Teratai, Stasiun Purwokerto & GOR Satria)
 * from untouched raw OSM extracts in data/raw/osm/.
 *
 * AGENTS.md Rule 3: READ-ONLY access to data/raw/. Never mutates raw sources.
 * AGENTS.md Rule 7: Zero Math.random; deterministic FNV-1a ID hashing only.
 */

const ROOT = process.cwd();
const OSM_DIR = path.join(ROOT, 'data', 'raw', 'osm');
const WI_PATH = path.join(ROOT, 'public', 'data', 'world-index.json');
const OUT_PATH = path.join(ROOT, 'public', 'data', 'pilot-alun-alun.json');

const ALUN_CENTER = [-478.0, 43.0];
const ALUN_RADIUS = 1350;
const GOR_CENTER = [1792.3, -898.2];
const GOR_RADIUS = 380;

// Bespoke Tier A OSM IDs handled by src/world/landmarks/alun-alun-landmarks.js
const BESPOKE_IDS = [
  'w774902102',  // Alun Alun Purwokerto (park)
  'w190870205',  // Kantor Bupati Banyumas / Pendopo Si Panji
  'w193845415',  // Masjid Agung Baitussalam
  'w196614979',  // Rita Supermall & Swiss-Belhotel
  'w190400100',  // Bangunan Utama Stasiun Purwokerto
  'w867542859',  // Hall Timur Stasiun Purwokerto
  'w874773228',  // Skybridge Stasiun Purwokerto
  'w1573340770', // Pintu Barat Stasiun Purwokerto
  'w194870438',  // Satria Stadium (GOR Satria)
];
const BESPOKE_SET = new Set(BESPOKE_IDS);

function hashUnit(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return (h >>> 0) / 4294967296;
}

const samePt = (a, b, eps = 0.25) => Math.abs(a[0] - b[0]) < eps && Math.abs(a[1] - b[1]) < eps;

function inPilot(x, z) {
  const dAlun = Math.hypot(x - ALUN_CENTER[0], z - ALUN_CENTER[1]);
  if (dAlun <= ALUN_RADIUS) return true;
  const dGor = Math.hypot(x - GOR_CENTER[0], z - GOR_CENTER[1]);
  return dGor <= GOR_RADIUS;
}

function ringCentroidAndArea(ring) {
  let area = 0, cx = 0, cz = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % n];
    const c = x0 * z1 - x1 * z0;
    area += c;
    cx += (x0 + x1) * c;
    cz += (z0 + z1) * c;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-6) {
    let sx = 0, sz = 0;
    for (const [x, z] of ring) { sx += x; sz += z; }
    return { area: 0, cx: sx / n, cz: sz / n };
  }
  return { area: Math.abs(area), cx: cx / (6 * area), cz: cz / (6 * area) };
}

function roundPt(x, z) {
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}

function simplifyLine(pts, minDist = 1.5) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    if (Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]) >= minDist) out.push(pts[i]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function classifyRoad(hw) {
  switch (hw) {
    case 'trunk':
    case 'trunk_link':
      return { cls: 'trunk', w: 13.5, priority: 5 };
    case 'primary':
    case 'primary_link':
      return { cls: 'primary', w: 11.5, priority: 4 };
    case 'secondary':
    case 'secondary_link':
      return { cls: 'secondary', w: 9.0, priority: 3 };
    case 'tertiary':
    case 'tertiary_link':
      return { cls: 'tertiary', w: 6.8, priority: 2 };
    case 'residential':
    case 'unclassified':
    case 'living_street':
      return { cls: 'residential', w: 4.8, priority: 1 };
    case 'service':
      return { cls: 'service', w: 3.4, priority: 0 };
    default:
      return null;
  }
}

function classifyBuilding(tags, idStr, area) {
  const b = (tags.building || '').toLowerCase();
  const amen = (tags.amenity || '').toLowerCase();
  const office = (tags.office || '').toLowerCase();
  const shop = (tags.shop || '').toLowerCase();
  const u1 = hashUnit(`h:${idStr}`);
  const u2 = hashUnit(`v:${idStr}`);
  const rawH = tags.height ? parseFloat(String(tags.height).replace(/[^\d.]/g, '')) : NaN;
  const levels = tags['building:levels'] ? parseInt(String(tags['building:levels']).replace(/[^\d]/g, ''), 10) : NaN;

  let kind = 'residential';
  if (/commercial|retail|shop|supermarket|mall|office|hotel|bank/.test(b) || shop || /bank|marketplace|restaurant|cafe/.test(amen) || office) {
    kind = 'commercial';
  } else if (/school|university|college|hospital|clinic|civic|public|government|mosque|church|train_station/.test(b) || /school|university|college|hospital|townhall|place_of_worship|police/.test(amen)) {
    kind = 'civic';
  } else if (/industrial|warehouse|factory/.test(b)) {
    kind = 'industrial';
  }

  let h;
  let hs = 'estimated';
  if (Number.isFinite(rawH) && rawH >= 2.8 && rawH <= 180) {
    h = rawH;
    hs = 'osm:height';
  } else if (Number.isFinite(levels) && levels >= 1 && levels <= 36) {
    h = levels * 3.35 + 0.8;
    hs = 'osm:levels';
  } else if (kind === 'commercial') {
    h = area > 450 ? 11.5 + u1 * 12.0 : 7.2 + u1 * 7.5;
  } else if (kind === 'civic') {
    h = area > 350 ? 8.5 + u1 * 6.5 : 6.0 + u1 * 4.5;
  } else if (kind === 'industrial') {
    h = 6.2 + u1 * 3.4;
  } else {
    h = area > 180 ? 5.6 + u1 * 3.8 : 3.8 + u1 * 3.2;
  }

  let roof = 'hip';
  if (kind === 'industrial') roof = 'gable';
  else if ((kind === 'commercial' && h >= 10.5) || h >= 13.5) roof = 'flat';
  else if (u2 > 0.72) roof = 'flat';

  const variant = Math.floor(hashUnit(`pal:${idStr}`) * 3); // 0, 1, 2
  return { kind, h: +h.toFixed(1), hs, roof, v: variant };
}

function main() {
  const wi = JSON.parse(fs.readFileSync(WI_PATH, 'utf8'));
  const { lon0, lat0, kx, kz } = wi.projection;
  const toXZ = (lon, lat) => roundPt((lon - lon0) * kx, -(lat - lat0) * kz);

  const slugs = ['purwokerto-timur', 'purwokerto-barat', 'purwokerto-selatan', 'purwokerto-utara'];
  const seen = new Set();

  const buildings = [];
  const bespokeShapes = {};
  const roads = [];
  const rails = [];
  const waterways = [];
  const landPolys = [];

  for (const slug of slugs) {
    const raw = JSON.parse(fs.readFileSync(path.join(OSM_DIR, `${slug}.raw.json`), 'utf8'));
    for (const el of raw.elements || []) {
      if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
      const wid = `w${el.id}`;
      if (seen.has(wid)) continue;

      const pts = el.geometry.map((p) => toXZ(p.lon, p.lat));
      const mid = pts[Math.floor(pts.length / 2)];
      const tags = el.tags || {};
      const inactive = inactiveOsmKinds(tags);

      if (BESPOKE_SET.has(wid)) {
        seen.add(wid);
        const isClosed = pts.length >= 4 && samePt(pts[0], pts[pts.length - 1], 0.6);
        const ring = isClosed ? pts.slice(0, -1) : pts;
        const ca = ringCentroidAndArea(ring);
        bespokeShapes[wid] = {
          id: wid,
          name: tags.name || wid,
          cx: +ca.cx.toFixed(1),
          cz: +ca.cz.toFixed(1),
          area: Math.round(ca.area),
          r: ring.flat(),
        };
        continue;
      }

      if (!inPilot(mid[0], mid[1])) continue;
      seen.add(wid);

      if (tags.highway && !inactive.has('roads')) {
        const info = classifyRoad(tags.highway);
        if (!info) continue;
        const simp = simplifyLine(pts, 1.8);
        if (simp.length >= 2) {
          roads.push({ id: wid, c: info.cls, w: info.w, n: tags.name || '', p: simp.flat() });
        }
        continue;
      }

      if (!inactive.has('rails') && /^(rail|narrow_gauge|light_rail)$/.test(tags.railway || '')) {
        const simp = simplifyLine(pts, 2.5);
        if (simp.length >= 2) {
          rails.push({ id: wid, n: tags.name || '', p: simp.flat() });
        }
        continue;
      }

      if (tags.waterway && /^(river|stream|canal|drain)$/.test(tags.waterway)) {
        const w = tags.waterway === 'river' ? 10.5 : tags.waterway === 'canal' ? 5.5 : 3.0;
        const simp = simplifyLine(pts, 2.5);
        if (simp.length >= 2) {
          waterways.push({ id: wid, k: tags.waterway, w, n: tags.name || '', p: simp.flat() });
        }
        continue;
      }

      const isClosed = pts.length >= 4 && samePt(pts[0], pts[pts.length - 1], 0.6);
      if (!inactive.has('buildings') && tags.building && isClosed) {
        const ring = pts.slice(0, -1);
        const ca = ringCentroidAndArea(ring);
        if (ca.area < 14) continue;
        const meta = classifyBuilding(tags, wid, ca.area);
        buildings.push({
          id: wid,
          k: meta.kind,
          h: meta.h,
          hs: meta.hs,
          rf: meta.roof,
          v: meta.v,
          n: tags.name || '',
          cx: +ca.cx.toFixed(1),
          cz: +ca.cz.toFixed(1),
          r: ring.flat(),
        });
        continue;
      }

      if (isClosed && (tags.leisure || tags.landuse || tags.natural === 'water' || tags.natural === 'wood' || tags.natural === 'grassland')) {
        const lu = tags.landuse || '';
        const lei = tags.leisure || '';
        const nat = tags.natural || '';
        let t = null;
        if (nat === 'water' || lu === 'reservoir' || lu === 'pond') t = 'water';
        else if (lei === 'park' || lei === 'garden' || lei === 'pitch' || lu === 'recreation_ground') t = 'park';
        else if (nat === 'wood' || lu === 'forest' || nat === 'grassland' || lu === 'grass' || lu === 'meadow') t = 'green';
        else if (lu === 'cemetery') t = 'green';
        else if (lu === 'commercial' || lu === 'retail') t = 'commercial';
        else if (lu === 'education' || lu === 'institutional') t = 'campus';
        if (t) {
          const simp = simplifyLine(pts.slice(0, -1), 3.0);
          const ca = ringCentroidAndArea(simp);
          if (simp.length >= 3 && ca.area >= 120) {
            landPolys.push({ id: wid, t, n: tags.name || '', r: simp.flat(), a: Math.round(ca.area) });
          }
        }
      }
    }
  }

  const out = {
    schema: 'purwokertosim.pilot.v1',
    name: 'Kawasan Percontohan Alun-alun Purwokerto',
    center: ALUN_CENTER,
    radiusM: ALUN_RADIUS,
    gorCenter: GOR_CENTER,
    gorRadiusM: GOR_RADIUS,
    menaraTerataiPos: [-202.4, 812.7],
    bespokeIds: BESPOKE_IDS,
    bespokeShapes,
    counts: {
      buildings: buildings.length,
      roads: roads.length,
      rails: rails.length,
      waterways: waterways.length,
      landPolys: landPolys.length,
    },
    buildings,
    roads,
    rails,
    waterways,
    landPolys,
  };

  const text = JSON.stringify(out);
  fs.writeFileSync(OUT_PATH, text, 'utf8');
  console.log(`[compile-pilot] Saved public/data/pilot-alun-alun.json (${(Buffer.byteLength(text, 'utf8') / 1024).toFixed(1)} KB)`);
  console.log(`[compile-pilot] Counts:`, out.counts);
  console.log(`[compile-pilot] Bespoke shapes resolved:`, Object.keys(bespokeShapes).length, '/', BESPOKE_IDS.length);
}

main();
