import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { inactiveOsmKinds } from './lib/osm-lifecycle.mjs';
import { roadWidth } from '../src/core/road-profile.js';

/**
 * Compile untouched raw sources in data/raw/ (HDX/BPS/Kemendagri admin GeoJSONs,
 * Overpass OSM data, Overture Maps Foundation buildings, Copernicus DEM) into
 * compact metric assets in public/data/.
 *
 * AGENTS.md Rule 3: READ-ONLY access to data/raw/. Never mutates raw sources.
 * AGENTS.md Rule 7: Zero Math.random; deterministic ID-seeded heights only.
 */

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const BOUND_DIR = path.join(RAW_DIR, 'boundaries');
const OSM_DIR = path.join(RAW_DIR, 'osm');
const OVERTURE_RAW_PATH = path.join(RAW_DIR, 'overture', 'buildings-banyumas.raw.geojson');
const MANIFEST_PATH = path.join(RAW_DIR, 'manifest.json');
const OUT_DIR = path.join(ROOT, 'public', 'data');
const DISTRICTS_OUT = path.join(OUT_DIR, 'districts');

fs.mkdirSync(DISTRICTS_OUT, { recursive: true });

const REGIONS = [
  { slug: 'purwokerto-utara', name: 'Purwokerto Utara', kind: 'kecamatan', urbanCore: true, boundaryFile: 'id3302740_purwokerto_utara.geojson', adminLevel: '6/7' },
  { slug: 'purwokerto-barat', name: 'Purwokerto Barat', kind: 'kecamatan', urbanCore: true, boundaryFile: 'id3302720_purwokerto_barat.geojson', adminLevel: '6/7' },
  { slug: 'purwokerto-selatan', name: 'Purwokerto Selatan', kind: 'kecamatan', urbanCore: true, boundaryFile: 'id3302710_purwokerto_selatan.geojson', adminLevel: '6/7' },
  { slug: 'purwokerto-timur', name: 'Purwokerto Timur', kind: 'kecamatan', urbanCore: true, boundaryFile: 'id3302730_purwokerto_timur.geojson', adminLevel: '6/7' },
  { slug: 'dukuhwaluh', name: 'Dukuhwaluh', kind: 'desa', urbanCore: false, boundaryFile: 'id3302220_kembaran.geojson', filterVillage: 'Dukuhwaluh', adminLevel: '8' },
  { slug: 'baturraden', name: 'Baturraden', kind: 'kecamatan', urbanCore: false, boundaryFile: 'id3302200_baturraden.geojson', adminLevel: '6/7' },
];

const BESPOKE_IDS = [
  'w774902102',  // Alun-alun Purwokerto
  'w190870205',  // Pendopo Si Panji & Kompleks Bupati
  'w193845415',  // Masjid Agung Baitussalam
  'w196614979',  // Rita SuperMall
  'w190400100',  // Stasiun Purwokerto main building
  'w867542859',  // Stasiun Purwokerto Hall / Canopy
  'w874773228',  // Stasiun Purwokerto Hall / Wing
  'w1573340770', // Stasiun Purwokerto Pintu / Hall
  'w194870438',  // GOR Satria Purwokerto
  'w211424676',  // Masjid K.H. Ahmad Dahlan (UMP Dukuhwaluh)
  'w1320772638', // Kampus I UMP Dukuhwaluh
  'w863181568',  // UMP Tower A.R. Fachruddin
  'w190030574',  // Rektorat Unsoed
  'w988461595',  // Lokawisata Baturraden
  'w916796106',  // Kebun Raya Baturraden
];
const BESPOKE_SET = new Set(BESPOKE_IDS);

// Deterministic FNV-1a 32-bit hash -> unsigned uint32
function hashInt(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// Deterministic FNV-1a 32-bit hash -> [0, 1)
function hashUnit(seedStr) {
  return hashInt(seedStr) / 4294967296;
}

const samePt = (a, b, eps = 1e-6) =>
  Math.abs(a[0] - b[0]) < eps && Math.abs(a[1] - b[1]) < eps;

function geojsonFeatureRings(feat) {
  const g = feat.geometry;
  if (!g) return [];
  if (g.type === 'Polygon' && Array.isArray(g.coordinates?.[0])) {
    return [g.coordinates[0].map((c) => [c[0], c[1]])];
  }
  if (g.type === 'MultiPolygon' && Array.isArray(g.coordinates)) {
    return g.coordinates
      .map((poly) => (Array.isArray(poly?.[0]) ? poly[0].map((c) => [c[0], c[1]]) : null))
      .filter((r) => r && r.length >= 4);
  }
  return [];
}

/**
 * Extract clean exterior outline segments from a set of sub-village polygons by
 * cancelling shared interior edges (edges appearing twice in opposite/same direction).
 */
function dissolveOuterOutline(ringsLonLat) {
  const keyPt = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)}`;
  const edgeMap = new Map();

  for (const ring of ringsLonLat) {
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const ka = keyPt(a);
      const kb = keyPt(b);
      if (ka === kb) continue;
      const canon = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      const existing = edgeMap.get(canon);
      if (existing) {
        existing.count++;
      } else {
        edgeMap.set(canon, { a, b, ka, kb, count: 1 });
      }
    }
  }

  // Keep only boundary edges (count === 1) and stitch into closed outer ring(s)
  const adj = new Map();
  const boundaryEdges = [];
  for (const e of edgeMap.values()) {
    if (e.count !== 1) continue;
    const idx = boundaryEdges.length;
    boundaryEdges.push(e);
    if (!adj.has(e.ka)) adj.set(e.ka, []);
    if (!adj.has(e.kb)) adj.set(e.kb, []);
    adj.get(e.ka).push({ idx, nextKey: e.kb, nextPt: e.b });
    adj.get(e.kb).push({ idx, nextKey: e.ka, nextPt: e.a });
  }

  const used = new Array(boundaryEdges.length).fill(false);
  const outRings = [];

  for (let i = 0; i < boundaryEdges.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const startEdge = boundaryEdges[i];
    const startKey = startEdge.ka;
    const chain = [startEdge.a, startEdge.b];
    let curKey = startEdge.kb;
    let guard = 0;
    while (curKey !== startKey && guard < boundaryEdges.length + 5) {
      guard++;
      const neighbors = adj.get(curKey) || [];
      const next = neighbors.find((nb) => !used[nb.idx]);
      if (!next) break;
      used[next.idx] = true;
      chain.push(next.nextPt);
      curKey = next.nextKey;
    }
    if (chain.length >= 4) {
      if (!samePt(chain[0], chain[chain.length - 1])) chain.push([...chain[0]]);
      outRings.push(chain);
    }
  }

  return outRings.length > 0 ? outRings : ringsLonLat;
}

function ringCentroidAndArea(ring) {
  let area = 0;
  let cx = 0;
  let cz = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % n];
    const cross = x0 * z1 - x1 * z0;
    area += cross;
    cx += (x0 + x1) * cross;
    cz += (z0 + z1) * cross;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-9) {
    let sx = 0, sz = 0;
    for (const [x, z] of ring) { sx += x; sz += z; }
    return { area: 0, cx: sx / n, cz: sz / n };
  }
  return { area: Math.abs(area), cx: cx / (6 * area), cz: cz / (6 * area) };
}

function pointInRing(px, pz, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    const intersect = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointInRings(px, pz, rings) {
  for (const r of rings) {
    if (pointInRing(px, pz, r)) return true;
  }
  return false;
}

function roundPt(x, z, dec = 1) {
  const f = 10 ** dec;
  return [Math.round(x * f) / f, Math.round(z * f) / f];
}

function simplifyLine(pts, minDistM = 2.0) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    const p = pts[i];
    if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= minDistM) {
      out.push(p);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function signedArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % ring.length];
    s += x0 * z1 - x1 * z0;
  }
  return s * 0.5;
}

function ensureCCW(ring) {
  if (ring.length < 3) return ring;
  return signedArea(ring) < 0 ? ring.slice().reverse() : ring;
}

function ringPerimeter(ring) {
  let p = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i];
    const [x1, z1] = ring[(i + 1) % ring.length];
    p += Math.hypot(x1 - x0, z1 - z0);
  }
  return p;
}

function ringAABB(ring) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const x = ring[i][0];
    const z = ring[i][1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return [minX, minZ, maxX, maxZ];
}

function aabbOverlap(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

function isConvexCCW(ring) {
  const n = ring.length;
  if (n < 3) return false;
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % n];
    const [cx, cz] = ring[(i + 2) % n];
    const cross = (bx - ax) * (cz - bz) - (bz - az) * (cx - bx);
    if (cross < -1e-6) return false;
  }
  return true;
}

function clipPolyConvexCCW(subj, clip) {
  let output = subj;
  const cn = clip.length;
  for (let i = 0; i < cn; i++) {
    const input = output;
    if (input.length === 0) return [];
    output = [];
    const [ax, az] = clip[i];
    const [bx, bz] = clip[(i + 1) % cn];
    const ex = bx - ax;
    const ez = bz - az;
    const len = input.length;
    for (let j = 0; j < len; j++) {
      const p1 = input[j];
      const p2 = input[(j + 1) % len];
      const d1 = ex * (p1[1] - az) - ez * (p1[0] - ax);
      const d2 = ex * (p2[1] - az) - ez * (p2[0] - ax);
      if (d2 >= 0) {
        if (d1 < 0) {
          const t = d1 / (d1 - d2);
          output.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
        }
        output.push(p2);
      } else if (d1 >= 0) {
        const t = d1 / (d1 - d2);
        output.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
      }
    }
  }
  return output;
}

function pointInTriangleCCW(px, pz, a, b, c) {
  const c1 = (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]);
  const c2 = (c[0] - b[0]) * (pz - b[1]) - (c[1] - b[1]) * (px - b[0]);
  const c3 = (a[0] - c[0]) * (pz - c[1]) - (a[1] - c[1]) * (px - c[0]);
  return c1 >= -1e-7 && c2 >= -1e-7 && c3 >= -1e-7;
}

function earClipTriangulateCCW(ring) {
  const n = ring.length;
  if (n < 3) return [];
  if (n === 3) return [ring];
  const verts = ring.slice();
  const tris = [];
  let guard = n * n + 8;
  while (verts.length > 3 && guard-- > 0) {
    let clipped = false;
    const m = verts.length;
    for (let i = 0; i < m; i++) {
      const a = verts[(i + m - 1) % m];
      const b = verts[i];
      const c = verts[(i + 1) % m];
      const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (cross <= 1e-6) continue;
      let anyInside = false;
      for (let j = 0; j < m; j++) {
        if (j === i || j === (i + m - 1) % m || j === (i + 1) % m) continue;
        const p = verts[j];
        if (pointInTriangleCCW(p[0], p[1], a, b, c)) {
          anyInside = true;
          break;
        }
      }
      if (!anyInside) {
        tris.push([a, b, c]);
        verts.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (verts.length === 3) tris.push(verts);
  return tris;
}

function polyIntersectionArea(a, b) {
  if (!aabbOverlap(a.aabb, b.aabb)) return 0;
  if (b.convex) {
    const clipped = clipPolyConvexCCW(a.ring, b.ring);
    return clipped.length >= 3 ? Math.abs(signedArea(clipped)) : 0;
  }
  if (a.convex) {
    const clipped = clipPolyConvexCCW(b.ring, a.ring);
    return clipped.length >= 3 ? Math.abs(signedArea(clipped)) : 0;
  }
  const trisA = a.tris || (a.tris = earClipTriangulateCCW(a.ring));
  const trisB = b.tris || (b.tris = earClipTriangulateCCW(b.ring));
  let total = 0;
  for (let i = 0; i < trisA.length; i++) {
    const ta = trisA[i];
    for (let j = 0; j < trisB.length; j++) {
      const clipped = clipPolyConvexCCW(ta, trisB[j]);
      if (clipped.length >= 3) total += Math.abs(signedArea(clipped));
    }
  }
  return total;
}

function distPointToSegSq(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-9) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  const qx = ax + t * dx;
  const qz = az + t * dz;
  return (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
}

function segsIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const ccw = (p1x, p1z, p2x, p2z, p3x, p3z) =>
    (p3z - p1z) * (p2x - p1x) > (p2z - p1z) * (p3x - p1x);
  return (
    ccw(ax, az, cx, cz, dx, dz) !== ccw(bx, bz, cx, cz, dx, dz) &&
    ccw(ax, az, bx, bz, cx, cz) !== ccw(ax, az, bx, bz, dx, dz)
  );
}

function distPolyToSeg(ring, ax, az, bx, bz) {
  if (pointInRing(ax, az, ring) || pointInRing(bx, bz, ring) || pointInRing((ax + bx) * 0.5, (az + bz) * 0.5, ring)) {
    return 0;
  }
  let bestSq = Infinity;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const p1 = ring[i];
    const p2 = ring[(i + 1) % n];
    if (segsIntersect(p1[0], p1[1], p2[0], p2[1], ax, az, bx, bz)) return 0;
    const d1 = distPointToSegSq(p1[0], p1[1], ax, az, bx, bz);
    if (d1 < bestSq) bestSq = d1;
    const d2 = distPointToSegSq(ax, az, p1[0], p1[1], p2[0], p2[1]);
    if (d2 < bestSq) bestSq = d2;
    const d3 = distPointToSegSq(bx, bz, p1[0], p1[1], p2[0], p2[1]);
    if (d3 < bestSq) bestSq = d3;
  }
  return Math.sqrt(bestSq);
}

function flatToRing(flat) {
  const ring = [];
  for (let i = 0; i < flat.length; i += 2) ring.push([flat[i], flat[i + 1]]);
  return ring;
}

function makePolyEntry(ringCCW, extra = {}) {
  const ca = ringCentroidAndArea(ringCCW);
  const aabb = ringAABB(ringCCW);
  return {
    ring: ringCCW,
    aabb,
    area: ca.area,
    cx: ca.cx,
    cz: ca.cz,
    convex: isConvexCCW(ringCCW),
    tris: null,
    ...extra,
  };
}

function gridKey(gx, gz) {
  return (gx + 32768) * 65536 + (gz + 32768);
}

function createSpatialGrid(cellSize) {
  const map = new Map();
  return {
    cellSize,
    insert(aabb, item) {
      const gx0 = Math.floor(aabb[0] / cellSize);
      const gx1 = Math.floor(aabb[2] / cellSize);
      const gz0 = Math.floor(aabb[1] / cellSize);
      const gz1 = Math.floor(aabb[3] / cellSize);
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const k = gridKey(gx, gz);
          let arr = map.get(k);
          if (!arr) { arr = []; map.set(k, arr); }
          arr.push(item);
        }
      }
    },
    query(aabb, pad = 0) {
      const gx0 = Math.floor((aabb[0] - pad) / cellSize);
      const gx1 = Math.floor((aabb[2] + pad) / cellSize);
      const gz0 = Math.floor((aabb[1] - pad) / cellSize);
      const gz1 = Math.floor((aabb[3] + pad) / cellSize);
      const out = [];
      const seen = new Set();
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let gz = gz0; gz <= gz1; gz++) {
          const arr = map.get(gridKey(gx, gz));
          if (!arr) continue;
          for (let i = 0; i < arr.length; i++) {
            const it = arr[i];
            if (!seen.has(it)) {
              seen.add(it);
              out.push(it);
            }
          }
        }
      }
      return out;
    },
  };
}

function mapOvertureKind(ovClass, ovSubtype, districtSlug, name = '') {
  const c = `${ovClass || ''} ${ovSubtype || ''}`.toLowerCase();
  if (/commercial|retail|shop|supermarket|mall|office|hotel|bank/.test(c)) return 'commercial';
  if (/school|university|college|hospital|clinic|civic|public|government|stadium|grandstand|train_station|religious|mosque|church|temple/.test(c)) return 'civic';
  if (/industrial|warehouse|factory|hangar|barn|silo/.test(c)) return 'industrial';
  if (/dormitory|apartments/.test(c) || (districtSlug === 'dukuhwaluh' && /kos|kost/i.test(name))) return 'dormitory';
  if (districtSlug === 'baturraden' && /hotel|villa|resort|lokawisata/i.test(name)) return 'commercial';
  return 'residential';
}

function mapOvertureRoof(roofShape) {
  const r = String(roofShape || '').toLowerCase();
  if (!r) return null;
  if (/^(flat|skillion)$/.test(r)) return 'flat';
  if (/^(gabled|gable|sawtooth|gambrel)$/.test(r)) return 'gable';
  if (/^(hipped|hip|pyramidal|pitched|dome|mansard|round|half-hipped)$/.test(r)) return 'hip';
  return null;
}

function estimateHeightAndRoof(kind, idStr, districtSlug, area, rawH, numFloors, ovRoofShape = null) {
  const u = hashUnit(`bldg:${idStr}`);
  const uRoof = hashUnit(`roof:${idStr}`);
  const v = hashInt(idStr) % 7;

  let h;
  let heightSource = 'estimated';
  if (Number.isFinite(rawH) && rawH >= 2.2 && rawH <= 200) {
    h = rawH;
    heightSource = 'overture:height';
  } else if (Number.isFinite(numFloors) && numFloors >= 1 && numFloors <= 40) {
    h = numFloors * 3.25 + 0.8;
    heightSource = 'overture:floors';
  } else if (kind === 'commercial') {
    if (area >= 1200) h = 11.0 + u * 8.5;
    else if (area >= 400) h = 8.5 + u * 6.5;
    else if (area >= 140) h = 6.8 + u * 4.5;
    else h = 4.6 + u * 3.8;
  } else if (kind === 'civic') {
    if (area >= 1500) h = 9.5 + u * 7.5;
    else if (area >= 500) h = 7.4 + u * 6.0;
    else h = 5.2 + u * 4.4;
  } else if (kind === 'dormitory') {
    h = area >= 350 ? 7.8 + u * 5.8 : 5.6 + u * 4.0;
  } else if (kind === 'industrial') {
    h = area >= 600 ? 7.0 + u * 4.5 : 5.0 + u * 3.0;
  } else if (districtSlug === 'baturraden') {
    h = area >= 220 ? 4.4 + u * 3.6 : 3.4 + u * 2.4;
  } else {
    if (area >= 260) h = 5.2 + u * 4.0;
    else if (area >= 120) h = 4.0 + u * 3.4;
    else if (area >= 60) h = 3.5 + u * 2.4;
    else h = 3.0 + u * 1.8;
  }

  let rf = mapOvertureRoof(ovRoofShape);
  if (!rf) {
    rf = 'hip';
    if (kind === 'industrial') rf = 'gable';
    else if ((kind === 'commercial' && h >= 10.5) || h >= 13.5 || uRoof < 0.2) rf = 'flat';
  }
  return { h: +h.toFixed(1), heightSource, rf, v };
}

function parseOvertureSources(sources) {
  let osmSourceId = null;
  let ovSrc = 'unknown';
  if (Array.isArray(sources)) {
    for (const s of sources) {
      const ds = String(s?.dataset || '').toLowerCase();
      const rid = String(s?.record_id || '').trim();
      if (ds.includes('openstreetmap') || ds === 'osm') {
        if (ovSrc === 'unknown') ovSrc = 'osm';
        if (!osmSourceId && rid) {
          const clean = rid.split('@')[0].trim();
          let m;
          if ((m = clean.match(/^(?:way\/|w)(\d+)$/i))) osmSourceId = `w${m[1]}`;
          else if ((m = clean.match(/^(?:relation\/|r)(\d+)$/i))) osmSourceId = `r${m[1]}`;
        }
      } else if (ds.includes('microsoft') || ds.includes('msft')) {
        if (ovSrc === 'unknown') ovSrc = 'ms';
      } else if (ds.includes('google')) {
        if (ovSrc === 'unknown') ovSrc = 'gob';
      } else if (ds.includes('esri')) {
        if (ovSrc === 'unknown') ovSrc = 'esri';
      }
    }
  }
  return { osmSourceId, ovSrc };
}

function isHexColor(c) {
  return typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c.trim());
}

const SRC_RANK = { osm: 0, ms: 1, gob: 2, esri: 3, unknown: 4 };

// Tier A compound exclusion AABBs (matches landmark plazas in district-builder.js)
const TIER_A_AABBS = [
  [-248, 766, -156, 858], // Menara Teratai plaza
];

function classifyRoad(hw) {
  switch (hw) {
    case 'motorway':
    case 'motorway_link':
      return { cls: 'trunk', w: 18, priority: 6 };
    case 'trunk':
    case 'trunk_link':
      return { cls: 'trunk', w: 14, priority: 5 };
    case 'primary':
    case 'primary_link':
      return { cls: 'primary', w: 11.5, priority: 4 };
    case 'secondary':
    case 'secondary_link':
      return { cls: 'secondary', w: 8.5, priority: 3 };
    case 'tertiary':
    case 'tertiary_link':
      return { cls: 'tertiary', w: 6.5, priority: 2 };
    case 'unclassified':
    case 'residential':
    case 'living_street':
      return { cls: 'residential', w: 4.5, priority: 1 };
    case 'service':
    case 'track':
      return { cls: 'service', w: 3.0, priority: 0 };
    case 'footway':
    case 'cycleway':
    case 'path':
    case 'pedestrian':
    case 'steps':
      return { cls: 'path', w: 2.0, priority: 0 };
    default:
      return null;
  }
}

function classifyLand(tags) {
  const lu = tags.landuse || '';
  const nat = tags.natural || '';
  const lei = tags.leisure || '';
  if (nat === 'water' || lu === 'reservoir' || lu === 'basin' || lu === 'pond') return 'water';
  if (nat === 'wood' || nat === 'forest' || lu === 'forest' || lei === 'nature_reserve') return 'forest';
  if (nat === 'scrub' || nat === 'grassland' || nat === 'heath' || lu === 'meadow' || lu === 'grass') return 'green';
  if (lei === 'park' || lei === 'garden' || lei === 'pitch' || lei === 'stadium' || lu === 'recreation_ground') return 'park';
  if (lu === 'farmland' || lu === 'orchard' || lu === 'vineyard' || lu === 'plant_nursery' || lu === 'farmyard' || lu === 'allotments') return 'agricultural';
  if (lu === 'education' || lu === 'institutional') return 'campus';
  if (lu === 'commercial' || lu === 'retail') return 'commercial';
  if (lu === 'industrial') return 'industrial';
  if (lu === 'residential') return 'residential';
  if (lu === 'cemetery') return 'green';
  return null;
}

function lineTouchesDistrict(points, rings) {
  if (points.some(([x, z]) => pointInRings(x, z, rings))) return true;
  return points.slice(1).some(([bx, bz], i) => {
    const [ax, az] = points[i];
    return rings.some((ring) => ring.slice(1).some(([dx, dz], j) => {
      const [cx, cz] = ring[j];
      return Math.max(ax, bx) >= Math.min(cx, dx) && Math.max(cx, dx) >= Math.min(ax, bx)
        && Math.max(az, bz) >= Math.min(cz, dz) && Math.max(cz, dz) >= Math.min(az, bz)
        && segsIntersect(ax, az, bx, bz, cx, cz, dx, dz);
    }));
  });
}

function isTagged(tags, key) {
  return Boolean(tags[key] && tags[key] !== 'no');
}

function findRiverBridges(districts, waterways) {
  const grid = createSpatialGrid(32);
  for (const water of waterways) {
    for (let i = 2; i < water.p.length; i += 2) {
      const [ax, az, bx, bz] = water.p.slice(i - 2, i + 2);
      grid.insert([Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)],
        { ax, az, bx, bz, water });
    }
  }

  const bridges = new Map();
  for (const district of districts) {
    for (const way of [...district.roads, ...district.rails]) {
      if (way.underground || way.ford) continue;
      for (let i = 2; i < way.p.length; i += 2) {
        const [ax, az, bx, bz] = way.p.slice(i - 2, i + 2);
        const crossing = grid.query([Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)], 0)
          .find((s) => segsIntersect(ax, az, bx, bz, s.ax, s.az, s.bx, s.bz));
        if (!crossing) continue;
        if (!way.bridge) {
          district.unknownWaterCrossings.push(way.id);
          break;
        }
        if (!bridges.has(way.id)) {
          const bridge = { ...way, waterway: crossing.water.id, district: district.reg.slug };
          // DPU Banyumas KB.33.002.343.06, at the OSM crossing over Kali Kranji.
          if (way.id === 'w189172332') Object.assign(bridge, { deckWidth: 15.8, spans: 2 });
          bridges.set(way.id, bridge);
        }
        break;
      }
    }
  }
  return [...bridges.values()];
}

function classifyBuildingAndHeight(tags, osmId, districtSlug, area = 100) {
  const rawH = tags.height ? parseFloat(String(tags.height).replace(/[^\d.]/g, '')) : NaN;
  const levels = tags['building:levels'] ? parseInt(String(tags['building:levels']).replace(/[^\d]/g, ''), 10) : NaN;
  const b = (tags.building || '').toLowerCase();
  const amen = (tags.amenity || '').toLowerCase();
  const name = tags.name || '';
  const idStr = String(osmId);
  const u = hashUnit(`bldg:${idStr}`);
  const uRoof = hashUnit(`roof:${idStr}`);
  const v = hashInt(idStr) % 7;

  let kind = 'residential';
  if (/commercial|retail|shop|supermarket|mall|office|hotel|bank/.test(b) || /bank|marketplace/.test(amen)) {
    kind = 'commercial';
  } else if (/school|university|college|hospital|clinic|civic|public|government|stadium|grandstand|train_station/.test(b) || /school|university|college|hospital|townhall|place_of_worship/.test(amen) || b === 'mosque' || b === 'church') {
    kind = 'civic';
  } else if (/industrial|warehouse|factory/.test(b)) {
    kind = 'industrial';
  } else if (/dormitory|apartments/.test(b) || (districtSlug === 'dukuhwaluh' && /kos|kost/i.test(name))) {
    kind = 'dormitory';
  } else if (districtSlug === 'baturraden' && /hotel|villa|resort|lokawisata/i.test(name)) {
    kind = 'commercial';
  }

  let h;
  let heightSource = 'estimated';
  if (Number.isFinite(rawH) && rawH >= 2.2 && rawH <= 200) {
    h = rawH;
    heightSource = 'osm:height';
  } else if (Number.isFinite(levels) && levels >= 1 && levels <= 40) {
    h = levels * 3.25 + 0.8;
    heightSource = 'osm:levels';
  } else if (kind === 'commercial') {
    if (area >= 1200) h = 11.0 + u * 8.5;
    else if (area >= 400) h = 8.5 + u * 6.5;
    else if (area >= 140) h = 6.8 + u * 4.5;
    else h = 4.6 + u * 3.8;
  } else if (kind === 'civic') {
    if (area >= 1500) h = 9.5 + u * 7.5;
    else if (area >= 500) h = 7.4 + u * 6.0;
    else h = 5.2 + u * 4.4;
  } else if (kind === 'dormitory') {
    h = area >= 350 ? 7.8 + u * 5.8 : 5.6 + u * 4.0;
  } else if (kind === 'industrial') {
    h = area >= 600 ? 7.0 + u * 4.5 : 5.0 + u * 3.0;
  } else if (districtSlug === 'baturraden') {
    h = area >= 220 ? 4.4 + u * 3.6 : 3.4 + u * 2.4;
  } else {
    if (area >= 260) h = 5.2 + u * 4.0;
    else if (area >= 120) h = 4.0 + u * 3.4;
    else if (area >= 60) h = 3.5 + u * 2.4;
    else h = 3.0 + u * 1.8;
  }

  let rf = 'hip';
  if (kind === 'industrial') {
    rf = 'gable';
  } else if ((kind === 'commercial' && h >= 10.5) || h >= 13.5 || uRoof < 0.2) {
    rf = 'flat';
  }

  return { kind, h: +h.toFixed(1), heightSource, rf, v };
}

function buildOsmGapReport(reg, areaKm2, counts, heightCounts, elevation, ovStats) {
  const safeArea = areaKm2 > 0 ? areaKm2 : 0;
  const buildingsPerKm2 = safeArea > 0 ? +(counts.buildings / safeArea).toFixed(1) : 0;
  const estPct = counts.buildings > 0
    ? +((heightCounts.estimated / counts.buildings) * 100).toFixed(1)
    : 0;
  const notes = [];

  if (counts.landPolys === 0) {
    notes.push(`OSM landPolys=0 di ${reg.name}; tutupan lahan kosong, sawah, dan halaman kampus tidak terpetakan sebagai poligon landuse di sumber OSM mentah.`);
  } else if (safeArea > 0 && counts.landPolys / safeArea < 2.0) {
    notes.push(`Poligon landuse OSM jarang (${counts.landPolys} poligon pada ${areaKm2} km²).`);
  }

  if (reg.slug === 'dukuhwaluh') {
    notes.push('Sebagian kawasan timur Kampus I UMP (w1320772638) berada di batas timur desa Dukuhwaluh di sepanjang Jl. KH. Ahmad Dahlan.');
  }
  if (reg.slug === 'baturraden') {
    notes.push(`Area perbukitan utara & hutan pinus Baturraden (elev ${elevation.minM}..${elevation.maxM} m) memiliki kepadatan tapak bangunan OSM rendah di luar koridor desa dan wisata.`);
  }
  if (counts.waterways < 3) {
    notes.push(`Jaringan sungai/saluran OSM sedikit (${counts.waterways} segmen).`);
  }
  if (buildingsPerKm2 < 800 && reg.slug !== 'baturraden') {
    notes.push(`Kepadatan tapak bangunan OSM+Overture relatif rendah (${buildingsPerKm2} bangunan/km²); beberapa kavling mungkin belum terdigitasi.`);
  }
  if (ovStats.overtureAdded > 0 || ovStats.overtureEnriched > 0) {
    notes.push(`Penggabungan Overture Maps: +${ovStats.overtureAdded} tapak baru sesudah deduplikasi, ${ovStats.overtureEnriched} bangunan OSM diperkaya atributnya.`);
  }
  if (estPct >= 80) {
    notes.push(`${estPct}% tinggi bangunan menggunakan estimasi deterministik berbasis tipe & luas tapak karena tag height/building:levels OSM+Overture kosong.`);
  }
  if (notes.length === 0) {
    notes.push('Cakupan jalan, tapak bangunan, dan landuse OSM tersedia lengkap untuk skala distrik.');
  }

  return {
    areaKm2,
    buildings: counts.buildings,
    osmBuildings: ovStats.osmBuildings,
    overtureEnriched: ovStats.overtureEnriched,
    overtureAdded: ovStats.overtureAdded,
    totalAfterDedup: ovStats.totalAfterDedup,
    overtureRejected: ovStats.overtureRejected,
    buildingsPerKm2,
    roads: counts.roads,
    landPolys: counts.landPolys,
    waterways: counts.waterways,
    osmHeightCount: heightCounts.osmHeight,
    osmLevelsCount: heightCounts.osmLevels,
    overtureHeightCount: heightCounts.overtureHeight,
    overtureLevelsCount: heightCounts.overtureFloors,
    estimatedHeightCount: heightCounts.estimated,
    notes,
  };
}

function sampleDemBilinear(dem, lon, lat) {
  const { minLon, maxLon, minLat, maxLat } = dem.bounds;
  const { width: gw, height: gh } = dem.grid;
  const u = Math.max(0, Math.min(gw - 1, ((lon - minLon) / (maxLon - minLon)) * (gw - 1)));
  const v = Math.max(0, Math.min(gh - 1, ((maxLat - lat) / (maxLat - minLat)) * (gh - 1)));
  const i0 = Math.floor(u), j0 = Math.floor(v);
  const i1 = Math.min(gw - 1, i0 + 1), j1 = Math.min(gh - 1, j0 + 1);
  const fx = u - i0, fy = v - j0;
  const e00 = dem.elevations[j0 * gw + i0];
  const e10 = dem.elevations[j0 * gw + i1];
  const e01 = dem.elevations[j1 * gw + i0];
  const e11 = dem.elevations[j1 * gw + i1];
  const top = e00 * (1 - fx) + e10 * fx;
  const bot = e01 * (1 - fx) + e11 * fx;
  return top * (1 - fy) + bot * fy;
}

function main() {
  const landmarksPath = path.join(OSM_DIR, 'landmarks.raw.json');
  const demPath = path.join(RAW_DIR, 'copernicus-dem.raw.json');
  if (!fs.existsSync(landmarksPath)) throw new Error('Missing data/raw/osm/landmarks.raw.json');
  if (!fs.existsSync(demPath)) throw new Error('Missing data/raw/copernicus-dem.raw.json');

  const landmarksRaw = JSON.parse(fs.readFileSync(landmarksPath, 'utf8'));
  const demRaw = JSON.parse(fs.readFileSync(demPath, 'utf8'));

  // 1. Load authentic HDX/BPS/Kemendagri boundary rings for all 6 regions
  const regionLonLat = [];
  for (const reg of REGIONS) {
    const bPath = path.join(BOUND_DIR, reg.boundaryFile);
    if (!fs.existsSync(bPath)) throw new Error(`Missing boundary file: ${bPath}`);
    const gj = JSON.parse(fs.readFileSync(bPath, 'utf8'));
    const feats = reg.filterVillage
      ? gj.features.filter((f) => new RegExp(`^${reg.filterVillage}$`, 'i').test((f.properties?.village || '').trim()))
      : gj.features;
    if (feats.length === 0) throw new Error(`No boundary features for ${reg.name}`);

    const villageRings = [];
    const villageNames = [];
    for (const f of feats) {
      if (f.properties?.village) villageNames.push(f.properties.village);
      for (const r of geojsonFeatureRings(f)) villageRings.push(r);
    }
    const outerRings = dissolveOuterOutline(villageRings);
    regionLonLat.push({
      ...reg,
      villageCount: feats.length,
      villageNames,
      villageRings,
      outerRings,
      boundarySource: `HDX/BPS/Kemendagri (${reg.boundaryFile}, CC BY-IGO)`,
    });
  }

  // 2. Anchor metric projection at centroid of the 4 Purwokerto urban kecamatans
  let sumLon = 0, sumLat = 0, cnt = 0;
  for (const r of regionLonLat.filter((x) => x.urbanCore)) {
    for (const ring of r.outerRings) {
      for (const [lon, lat] of ring) {
        sumLon += lon;
        sumLat += lat;
        cnt++;
      }
    }
  }
  const LON0 = +(sumLon / cnt).toFixed(6);
  const LAT0 = +(sumLat / cnt).toFixed(6);
  const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
  const KZ = 110574;
  const toXZ = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

  // 3. Compile terrain-dem.json
  const [demX0, demZ0] = toXZ(demRaw.bounds.minLon, demRaw.bounds.maxLat);
  const [demX1, demZ1] = toXZ(demRaw.bounds.maxLon, demRaw.bounds.minLat);

  const osmSlametNode = (landmarksRaw.elements || []).find(
    (e) => e.type === 'node' && /slamet/i.test(e.tags?.name || '') && /^(volcano|peak)$/.test(e.tags?.natural || '')
  );
  const peakLon = osmSlametNode ? osmSlametNode.lon : demRaw.stats.maxPoint.lon;
  const peakLat = osmSlametNode ? osmSlametNode.lat : demRaw.stats.maxPoint.lat;
  const [slametX, slametZ] = toXZ(peakLon, peakLat);
  const slametEle = osmSlametNode?.tags?.ele
    ? parseFloat(String(osmSlametNode.tags.ele).replace(/[^\d.]/g, ''))
    : demRaw.stats.maxElevationM;

  const terrainOut = {
    schema: 'purwokertosim.terrain-dem.v1',
    source: demRaw.source,
    attribution: demRaw.attribution,
    projection: { lon0: LON0, lat0: LAT0, kx: +KX.toFixed(4), kz: KZ },
    grid: demRaw.grid,
    bounds: [+demX0.toFixed(1), +demZ0.toFixed(1), +demX1.toFixed(1), +demZ1.toFixed(1)],
    geoBounds: demRaw.bounds,
    baseDatumM: +demRaw.stats.minElevationM.toFixed(2),
    minElevationM: demRaw.stats.minElevationM,
    maxElevationM: demRaw.stats.maxElevationM,
    slametSummit: {
      name: 'Gunung Slamet',
      osmId: osmSlametNode ? `n${osmSlametNode.id}` : null,
      lon: peakLon,
      lat: peakLat,
      x: +slametX.toFixed(1),
      z: +slametZ.toFixed(1),
      demElevationM: +demRaw.stats.maxElevationM.toFixed(1),
      elevationM: Number.isFinite(slametEle) ? slametEle : demRaw.stats.maxElevationM,
      provenance: osmSlametNode ? 'verified' : 'named',
    },
    elevations: demRaw.elevations,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'terrain-dem.json'), JSON.stringify(terrainOut), 'utf8');
  console.log(`[compile] terrain-dem.json: ${demRaw.grid.width}x${demRaw.grid.height}, elev=${demRaw.stats.minElevationM}..${demRaw.stats.maxElevationM}m, Slamet XZ=[${terrainOut.slametSummit.x}, ${terrainOut.slametSummit.z}]`);

  // 4. Verified named landmarks
  const verifiedLandmarks = [];
  const seenLm = new Set();
  for (const el of landmarksRaw.elements || []) {
    const name = el.tags?.name;
    if (!name) continue;
    let lon = null, lat = null;
    if (el.type === 'node') { lon = el.lon; lat = el.lat; }
    else if (el.center) { lon = el.center.lon; lat = el.center.lat; }
    if (lon == null || lat == null) continue;
    const key = name.toLowerCase();
    if (seenLm.has(key)) continue;
    seenLm.add(key);
    const [x, z] = toXZ(lon, lat);
    verifiedLandmarks.push({
      id: `${el.type[0]}${el.id}`,
      name,
      x: +x.toFixed(1),
      z: +z.toFixed(1),
      lon: +lon.toFixed(5),
      lat: +lat.toFixed(5),
      elevationM: +sampleDemBilinear(demRaw, lon, lat).toFixed(1),
      provenance: 'verified',
    });
  }

  // 5. Compile all 6 districts into memory first (for global OSM + Overture dedup)
  const spineRoads = [];
  const spineRails = [];
  const spineWaterways = [];
  const spineRiverAreas = new Map();
  const seenRoadIds = new Set();
  const seenRailIds = new Set();
  const seenWaterIds = new Set();
  const globalAssignedBuildings = new Set();
  const bespokeShapes = {};
  const districtDataList = [];
  const osmById = new Map();
  const osmBldgGrid = createSpatialGrid(32);
  const inactiveBldgGrid = createSpatialGrid(32);
  const inactiveBuildingIds = new Set();
  const infraSegGrid = createSpatialGrid(32);
  const waterPolyGrid = createSpatialGrid(64);
  const bespokeGrid = createSpatialGrid(64);

  for (const reg of regionLonLat) {
    const rawFile = path.join(OSM_DIR, `${reg.slug}.raw.json`);
    if (!fs.existsSync(rawFile)) throw new Error(`Missing ${rawFile}`);
    const rawData = JSON.parse(fs.readFileSync(rawFile, 'utf8'));

    // Use village polygons for exact point-in-polygon membership (handles concave borders cleanly)
    const villageRingsXZ = reg.villageRings.map((ring) => ring.map(([lon, lat]) => roundPt(...toXZ(lon, lat), 1)));
    const outerRingsXZ = reg.outerRings.map((ring) => ring.map(([lon, lat]) => roundPt(...toXZ(lon, lat), 1)));

    let totalAreaM2 = 0;
    let sumCx = 0, sumCz = 0;
    for (const r of villageRingsXZ) {
      const ca = ringCentroidAndArea(r);
      totalAreaM2 += ca.area;
      sumCx += ca.cx * ca.area;
      sumCz += ca.cz * ca.area;
    }
    const cx = totalAreaM2 > 0 ? sumCx / totalAreaM2 : 0;
    const cz = totalAreaM2 > 0 ? sumCz / totalAreaM2 : 0;

    // Sample DEM elevations across all village polygon points
    let eleMin = Infinity, eleMax = -Infinity, eleSum = 0, eleCnt = 0;
    for (const ring of reg.villageRings) {
      const step = Math.max(1, Math.floor(ring.length / 24));
      for (let i = 0; i < ring.length; i += step) {
        const e = sampleDemBilinear(demRaw, ring[i][0], ring[i][1]);
        eleMin = Math.min(eleMin, e);
        eleMax = Math.max(eleMax, e);
        eleSum += e;
        eleCnt++;
      }
    }

    const roads = [];
    const rails = [];
    const waterways = [];
    const landPolys = [];
    const buildings = [];
    const namedPoints = [];
    const unknownWaterCrossings = [];
    const lifecycleFiltered = { buildings: 0, roads: 0, rails: 0, stations: 0, overture: 0 };
    const heightCounts = { osmHeight: 0, osmLevels: 0, overtureHeight: 0, overtureFloors: 0, estimated: 0 };

    for (const el of rawData.elements || []) {
      const tags = el.tags || {};
      const inactive = inactiveOsmKinds(tags);
      if (el.type === 'node' && tags.railway === 'station' && tags.name) {
        const [x, z] = toXZ(el.lon, el.lat);
        if (pointInRings(x, z, villageRingsXZ)) {
          if (inactive.has('rails')) { lifecycleFiltered.stations++; continue; }
          namedPoints.push({ id: `n${el.id}`, name: tags.name, kind: 'station', x: +x.toFixed(1), z: +z.toFixed(1), provenance: 'verified' });
        }
        continue;
      }

      if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
      const wid = `w${el.id}`;
      const ptsXZ = el.geometry.map((p) => roundPt(...toXZ(p.lon, p.lat), 1));
      const isClosed = ptsXZ.length >= 4 && samePt(ptsXZ[0], ptsXZ[ptsXZ.length - 1], 0.5);
      const mid = ptsXZ[Math.floor(ptsXZ.length / 2)];
      const inside = pointInRings(mid[0], mid[1], villageRingsXZ);
      if (inactive.size) {
        for (const kind of inactive) {
          if (kind === 'buildings') {
            if (isClosed && inside) lifecycleFiltered.buildings++;
          } else if (tags.railway === 'station' || /^(station|halt)$/.test(tags['disused:railway'] || '')) {
            if (inside && !isClosed) lifecycleFiltered.stations++;
          } else if (inside || lineTouchesDistrict(ptsXZ, outerRingsXZ)) {
            lifecycleFiltered[kind]++;
          }
        }
        if (inactive.has('buildings') && isClosed && !inactiveBuildingIds.has(wid)) {
          inactiveBuildingIds.add(wid);
          const poly = makePolyEntry(ensureCCW(ptsXZ.slice(0, -1)));
          inactiveBldgGrid.insert(poly.aabb, poly);
        }
      }

      // Capture exact projected polygon for every Tier A bespoke ID regardless of district clip
      if (!inactive.has('buildings') && BESPOKE_SET.has(wid) && ptsXZ.length >= 3) {
        const ring = isClosed ? ptsXZ.slice(0, -1) : ptsXZ;
        const ca = ringCentroidAndArea(ring);
        const existing = bespokeShapes[wid];
        if (!existing || ca.area > existing.area) {
          bespokeShapes[wid] = {
            id: wid,
            name: tags.name || '',
            cx: +ca.cx.toFixed(1),
            cz: +ca.cz.toFixed(1),
            area: Math.round(ca.area),
            r: ring.flat(),
          };
        }
      }

      if (tags.highway && !inactive.has('roads')) {
        const info = classifyRoad(tags.highway);
        if (!info) continue;
        if (!inside && info.priority < 3) continue;
        const bridge = isTagged(tags, 'bridge');
        const simp = simplifyLine(ptsXZ, bridge ? 0.4 : info.priority >= 3 ? 4.0 : 2.5);
        if (simp.length >= 2) {
          const roadRec = { id: wid, c: info.cls, w: roadWidth({ id: wid, c: info.cls, w: info.w }), n: tags.name || '', p: simp.flat() };
          if (bridge) roadRec.bridge = tags.bridge;
          if (isTagged(tags, 'tunnel')) roadRec.underground = true;
          if (isTagged(tags, 'ford')) roadRec.ford = true;
          if (inside) {
            roads.push(roadRec);
            if (info.priority >= 2) {
              const isMajor = info.priority >= 4;
              for (let i = 0; i < simp.length - 1; i++) {
                const a = simp[i];
                const b = simp[i + 1];
                const clearance = info.w * 0.5 + 0.5;
                const seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], clearance, isMajor };
                const pad = isMajor ? clearance + 1.5 : clearance;
                infraSegGrid.insert([
                  Math.min(a[0], b[0]) - pad,
                  Math.min(a[1], b[1]) - pad,
                  Math.max(a[0], b[0]) + pad,
                  Math.max(a[1], b[1]) + pad,
                ], seg);
              }
            }
          }
          if (info.priority >= 3 && !seenRoadIds.has(roadRec.id)) {
            seenRoadIds.add(roadRec.id);
            spineRoads.push({ ...roadRec, district: reg.slug });
          }
        }
        continue;
      }

      if (!inactive.has('rails') && /^(rail|narrow_gauge|light_rail)$/.test(tags.railway || '')) {
        const bridge = isTagged(tags, 'bridge');
        const simp = simplifyLine(ptsXZ, bridge ? 0.4 : 4.0);
        if (simp.length >= 2) {
          const railRec = { id: wid, n: tags.name || '', p: simp.flat() };
          if (bridge) railRec.bridge = tags.bridge;
          if (isTagged(tags, 'tunnel')) railRec.underground = true;
          if (inside) {
            rails.push(railRec);
            for (let i = 0; i < simp.length - 1; i++) {
              const a = simp[i];
              const b = simp[i + 1];
              const clearance = 3.4;
              const seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], clearance, isMajor: false };
              infraSegGrid.insert([
                Math.min(a[0], b[0]) - clearance,
                Math.min(a[1], b[1]) - clearance,
                Math.max(a[0], b[0]) + clearance,
                Math.max(a[1], b[1]) + clearance,
              ], seg);
            }
          }
          if (!seenRailIds.has(railRec.id)) {
            seenRailIds.add(railRec.id);
            spineRails.push(railRec);
          }
        }
        continue;
      }

      if (/^(river|stream|canal|drain|ditch)$/.test(tags.waterway || '')) {
        if (isTagged(tags, 'tunnel') || isTagged(tags, 'covered') || isTagged(tags, 'bridge')) continue;
        if (!inside && !lineTouchesDistrict(ptsXZ, outerRingsXZ)) continue;
        const taggedWidth = /^\d+(?:\.\d+)?(?:\s*m)?$/.test(tags.width || '') ? parseFloat(tags.width) : 0;
        const w = taggedWidth || (tags.waterway === 'river' ? 10.0 : tags.waterway === 'canal' ? 6.0 : 3.5);
        const simp = simplifyLine(ptsXZ, Math.min(0.8, w * 0.15));
        if (simp.length >= 2) {
          const wRec = { id: wid, k: tags.waterway, w, n: tags.name || '', p: simp.flat() };
          waterways.push(wRec);
          if (tags.waterway === 'river' || tags.waterway === 'canal') {
              const clearance = w * 0.5 + 1.0;
              for (let i = 0; i < simp.length - 1; i++) {
                const a = simp[i];
                const b = simp[i + 1];
                const seg = { ax: a[0], az: a[1], bx: b[0], bz: b[1], clearance, isMajor: false };
                infraSegGrid.insert([
                  Math.min(a[0], b[0]) - clearance,
                  Math.min(a[1], b[1]) - clearance,
                  Math.max(a[0], b[0]) + clearance,
                  Math.max(a[1], b[1]) + clearance,
                ], seg);
              }
          }
          if (!seenWaterIds.has(wRec.id)) {
            seenWaterIds.add(wRec.id);
            spineWaterways.push(wRec);
          }
        }
        continue;
      }

      if (isClosed && !tags.building) {
        const landCls = classifyLand(tags);
        if (landCls && inside) {
          const simp = simplifyLine(ptsXZ, landCls === 'forest' ? 14.0 : 7.0);
          if (simp.length >= 4) {
            const area = ringCentroidAndArea(simp).area;
            if (area >= 400) {
              const land = { id: wid, t: landCls, n: tags.name || '', r: simp.flat(), a: Math.round(area) };
              if (landCls === 'water' && tags.water === 'river') {
                land.openRiver = true;
                spineRiverAreas.set(wid, land);
              }
              landPolys.push(land);
              if (landCls === 'water') {
                const wp = makePolyEntry(ensureCCW(simp.slice(0, -1)));
                waterPolyGrid.insert(wp.aabb, wp);
              }
            }
          }
        }
        continue;
      }

      if (!inactive.has('buildings') && tags.building && isClosed && ptsXZ.length >= 4) {
        if (!inside) continue;
        if (BESPOKE_SET.has(wid)) continue;
        if (globalAssignedBuildings.has(wid)) continue;
        globalAssignedBuildings.add(wid);

        const ring = ptsXZ.slice(0, -1);
        const ca = ringCentroidAndArea(ring);
        if (ca.area < 12) continue;

        const { kind, h, heightSource, rf, v } = classifyBuildingAndHeight(tags, el.id, reg.slug, ca.area);
        if (heightSource === 'osm:height') heightCounts.osmHeight++;
        else if (heightSource === 'osm:levels') heightCounts.osmLevels++;
        else heightCounts.estimated++;

        const bTag = (tags.building || '').toLowerCase();
        const bRec = {
          id: wid,
          src: 'osm',
          k: kind,
          h,
          hs: heightSource,
          rf,
          v,
          n: tags.name || '',
          cx: +ca.cx.toFixed(1),
          cz: +ca.cz.toFixed(1),
          r: ring.flat(),
          _genericKind: bTag === 'yes' || bTag === '',
          _hasOsmRoof: Boolean(tags['roof:shape']),
          _enriched: false,
          _districtIdx: districtDataList.length,
        };
        buildings.push(bRec);
        osmById.set(wid, bRec);
        const polyEntry = makePolyEntry(ensureCCW(ring), { bRec });
        osmBldgGrid.insert(polyEntry.aabb, polyEntry);
      }
    }

    districtDataList.push({
      reg,
      villageRingsXZ,
      outerRingsXZ,
      cx,
      cz,
      areaKm2: +(totalAreaM2 / 1e6).toFixed(2),
      elevation: {
        minM: +eleMin.toFixed(1),
        maxM: +eleMax.toFixed(1),
        meanM: +(eleSum / Math.max(1, eleCnt)).toFixed(1),
      },
      roads,
      rails,
      waterways,
      landPolys,
      buildings,
      namedPoints,
      unknownWaterCrossings,
      lifecycleFiltered,
      heightCounts,
      osmBuildings: buildings.length,
      overtureEnriched: 0,
      overtureAdded: 0,
      overtureRejected: { bespoke: 0, roadRailWater: 0, selfDup: 0, sliverOrSmall: 0 },
    });
  }

  const bridges = findRiverBridges(districtDataList, spineWaterways);

  // Insert bespoke landmark polygons into bespokeGrid
  for (const sh of Object.values(bespokeShapes)) {
    const pe = makePolyEntry(ensureCCW(flatToRing(sh.r)), { id: sh.id });
    bespokeGrid.insert(pe.aabb, pe);
  }

  // 6. Merge Overture Maps Foundation buildings (dedup + non-destructive enrich + gap-fill)
  let overtureMeta = {
    release: null,
    license: 'ODbL (Overture Maps Foundation Buildings theme; GERS IDs CDLA-Permissive-2.0)',
    rawFile: 'data/raw/overture/buildings-banyumas.raw.geojson',
    rawSha256: null,
    rawFeatureCount: 0,
    rejectedOutside6Regions: 0,
    rejectedSliverOrSmall: 0,
    rejectedBespokeGlobal: 0,
    totals: { osmBuildings: 0, overtureEnriched: 0, overtureAdded: 0, totalAfterDedup: 0 },
  };

  if (fs.existsSync(OVERTURE_RAW_PATH)) {
    const manifest = fs.existsSync(MANIFEST_PATH) ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) : { files: {} };
    const mEntry = manifest.files?.[overtureMeta.rawFile];
    overtureMeta.release = mEntry?.release || null;
    overtureMeta.rawSha256 = mEntry?.sha256 || null;

    console.log(`[compile] Reading Overture raw buildings: ${OVERTURE_RAW_PATH}`);
    const ovRaw = JSON.parse(fs.readFileSync(OVERTURE_RAW_PATH, 'utf8'));
    overtureMeta.release = overtureMeta.release || ovRaw.metadata?.release || null;
    overtureMeta.rawFeatureCount = (ovRaw.features || []).length;

    const candidates = [];
    for (let fi = 0; fi < (ovRaw.features || []).length; fi++) {
      const f = ovRaw.features[fi];
      const g = f.geometry;
      if (!g) continue;
      const props = f.properties || {};
      const ovId = String(props.id || f.id || `ov_${fi}`);
      const { osmSourceId, ovSrc } = parseOvertureSources(props.sources);

      const polys =
        g.type === 'Polygon' && Array.isArray(g.coordinates?.[0])
          ? [g.coordinates[0]]
          : g.type === 'MultiPolygon' && Array.isArray(g.coordinates)
            ? g.coordinates.map((p) => p?.[0]).filter((r) => Array.isArray(r) && r.length >= 4)
            : [];

      for (let pi = 0; pi < polys.length; pi++) {
        const rawRing = polys[pi];
        const ptsXZ = rawRing.map((c) => roundPt(...toXZ(c[0], c[1]), 1));
        if (ptsXZ.length >= 2 && samePt(ptsXZ[0], ptsXZ[ptsXZ.length - 1], 0.5)) ptsXZ.pop();
        if (ptsXZ.length < 3) {
          overtureMeta.rejectedSliverOrSmall++;
          continue;
        }
        const ccw = ensureCCW(ptsXZ);
        const pe = makePolyEntry(ccw);
        const perim = ringPerimeter(ccw);
        const effW = perim > 0 ? (2 * pe.area) / perim : 0;
        const effL = perim * 0.5 - effW;
        if (
          pe.area < 12 ||
          (effW < 2.2 && effL / Math.max(0.2, effW) > 4.5) ||
          (effW < 1.8 && perim > 28)
        ) {
          overtureMeta.rejectedSliverOrSmall++;
          continue;
        }
        candidates.push({
          ...pe,
          ovId,
          pieceIdx: pi,
          ovSrc,
          osmSourceId,
          props,
        });
      }
    }

    // Deterministic sort: higher-trust source first, larger footprint first, then id
    candidates.sort((a, b) => {
      const ra = SRC_RANK[a.ovSrc] ?? 4;
      const rb = SRC_RANK[b.ovSrc] ?? 4;
      if (ra !== rb) return ra - rb;
      if (b.area !== a.area) return b.area - a.area;
      const cmp = a.ovId.localeCompare(b.ovId);
      return cmp !== 0 ? cmp : a.pieceIdx - b.pieceIdx;
    });

    const acceptedOvGrid = createSpatialGrid(32);

    const findOwningDistrictIdx = (cx, cz) => {
      for (let i = 0; i < districtDataList.length; i++) {
        if (pointInRings(cx, cz, districtDataList[i].villageRingsXZ)) return i;
      }
      return -1;
    };

    const applyEnrichment = (osm, props, dObj) => {
      let changed = false;
      const rawH = Number(props.height);
      const floors = Number(props.num_floors);
      if (osm.hs === 'estimated') {
        if (Number.isFinite(rawH) && rawH >= 2.2 && rawH <= 200) {
          osm.h = +rawH.toFixed(1);
          osm.hs = 'overture:height';
          dObj.heightCounts.estimated--;
          dObj.heightCounts.overtureHeight++;
          changed = true;
        } else if (Number.isFinite(floors) && floors >= 1 && floors <= 40) {
          osm.h = +(floors * 3.25 + 0.8).toFixed(1);
          osm.hs = 'overture:floors';
          dObj.heightCounts.estimated--;
          dObj.heightCounts.overtureFloors++;
          changed = true;
        }
      }
      if (osm._genericKind && (props.class || props.subtype)) {
        const mapped = mapOvertureKind(props.class, props.subtype, dObj.reg.slug, props.names?.primary || osm.n);
        if (mapped !== 'residential' && mapped !== osm.k) {
          osm.k = mapped;
          osm._genericKind = false;
          changed = true;
        }
      }
      if (!osm._hasOsmRoof && props.roof_shape) {
        const mr = mapOvertureRoof(props.roof_shape);
        if (mr && mr !== osm.rf) {
          osm.rf = mr;
          osm._hasOsmRoof = true;
          changed = true;
        }
      }
      if (!osm.n && props.names?.primary) {
        osm.n = String(props.names.primary).trim();
        changed = true;
      }
      if (!osm.rc && isHexColor(props.roof_color)) {
        osm.rc = props.roof_color.trim().toLowerCase();
        changed = true;
      }
      if (!osm.fc && isHexColor(props.facade_color)) {
        osm.fc = props.facade_color.trim().toLowerCase();
        changed = true;
      }
      if (changed && !osm._enriched) {
        osm._enriched = true;
        dObj.overtureEnriched++;
      }
    };

    for (let ci = 0; ci < candidates.length; ci++) {
      const ov = candidates[ci];

      // Rule 1: Exact OSM source ID match
      if (ov.osmSourceId && BESPOKE_SET.has(ov.osmSourceId)) {
        const dIdx = findOwningDistrictIdx(ov.cx, ov.cz);
        if (dIdx >= 0) districtDataList[dIdx].overtureRejected.bespoke++;
        overtureMeta.rejectedBespokeGlobal++;
        continue;
      }
      if (ov.osmSourceId && osmById.has(ov.osmSourceId)) {
        const osm = osmById.get(ov.osmSourceId);
        applyEnrichment(osm, ov.props, districtDataList[osm._districtIdx]);
        continue;
      }

      // Rule 2: Spatial polygon overlap vs all compiled OSM buildings
      const nearbyOsm = osmBldgGrid.query(ov.aabb, 0);
      let bestOsm = null;
      let bestIou = 0;
      let bestMinOv = 0;
      for (let i = 0; i < nearbyOsm.length; i++) {
        const om = nearbyOsm[i];
        const inter = polyIntersectionArea(ov, om);
        if (inter <= 0) continue;
        const union = ov.area + om.area - inter;
        const iou = union > 0 ? inter / union : 0;
        const minOv = inter / Math.min(ov.area, om.area);
        const centroidHit =
          iou >= 0.2 ||
          minOv >= 0.4 ||
          (minOv >= 0.25 && (pointInRing(ov.cx, ov.cz, om.ring) || pointInRing(om.cx, om.cz, ov.ring)));
        if (!centroidHit) continue;
        if (
          iou > bestIou ||
          (Math.abs(iou - bestIou) < 1e-6 && minOv > bestMinOv) ||
          (Math.abs(iou - bestIou) < 1e-6 && Math.abs(minOv - bestMinOv) < 1e-6 && bestOsm && om.bRec.id < bestOsm.bRec.id)
        ) {
          bestOsm = om;
          bestIou = iou;
          bestMinOv = minOv;
        }
      }
      if (bestOsm) {
        applyEnrichment(bestOsm.bRec, ov.props, districtDataList[bestOsm.bRec._districtIdx]);
        continue;
      }

      // Rule 3: Gap-fill eligibility — district membership
      const dIdx = findOwningDistrictIdx(ov.cx, ov.cz);
      if (dIdx < 0) {
        overtureMeta.rejectedOutside6Regions++;
        continue;
      }
      const dObj = districtDataList[dIdx];
      const inactiveMatches = inactiveBldgGrid.query(ov.aabb, 0);
      if (inactiveMatches.some((polygon) => polyIntersectionArea(ov, polygon) >= Math.min(ov.area, polygon.area) * 0.7)) {
        dObj.lifecycleFiltered.overture++;
        continue;
      }

      // Bespoke landmark compound guard
      let hitsBespoke = false;
      for (let i = 0; i < TIER_A_AABBS.length; i++) {
        const bx = TIER_A_AABBS[i];
        if (ov.cx >= bx[0] && ov.cx <= bx[2] && ov.cz >= bx[1] && ov.cz <= bx[3]) {
          hitsBespoke = true;
          break;
        }
      }
      if (!hitsBespoke) {
        const bMatches = bespokeGrid.query(ov.aabb, 0);
        for (let i = 0; i < bMatches.length; i++) {
          if (polyIntersectionArea(ov, bMatches[i]) > 0.5) {
            hitsBespoke = true;
            break;
          }
        }
      }
      if (hitsBespoke) {
        dObj.overtureRejected.bespoke++;
        overtureMeta.rejectedBespokeGlobal++;
        continue;
      }

      // Road / rail / waterway / water polygon clearance guard
      let hitsInfra = false;
      const waterMatches = waterPolyGrid.query(ov.aabb, 0);
      for (let i = 0; i < waterMatches.length; i++) {
        if (polyIntersectionArea(ov, waterMatches[i]) > 1.0) {
          hitsInfra = true;
          break;
        }
      }
      if (!hitsInfra) {
        const segMatches = infraSegGrid.query(ov.aabb, 0);
        for (let i = 0; i < segMatches.length; i++) {
          const seg = segMatches[i];
          const need = seg.isMajor && ov.area < 70 ? seg.clearance + 1.5 : seg.clearance;
          if (distPolyToSeg(ov.ring, seg.ax, seg.az, seg.bx, seg.bz) < need) {
            hitsInfra = true;
            break;
          }
        }
      }
      if (hitsInfra) {
        dObj.overtureRejected.roadRailWater++;
        continue;
      }

      // Overture-vs-Overture self-deduplication
      const ovMatches = acceptedOvGrid.query(ov.aabb, 0);
      let isSelfDup = false;
      for (let i = 0; i < ovMatches.length; i++) {
        const other = ovMatches[i];
        const inter = polyIntersectionArea(ov, other);
        if (inter <= 0) continue;
        const union = ov.area + other.area - inter;
        const iou = union > 0 ? inter / union : 0;
        const minOv = inter / Math.min(ov.area, other.area);
        if (iou >= 0.2 || minOv >= 0.4) {
          isSelfDup = true;
          break;
        }
      }
      if (isSelfDup) {
        dObj.overtureRejected.selfDup++;
        continue;
      }

      // Accept verified Overture building!
      const idSeed = ov.pieceIdx ? `${ov.ovId}:${ov.pieceIdx}` : ov.ovId;
      const detId = `ov_${crypto.createHash('sha1').update(idSeed).digest('hex').slice(0, 10)}`;
      const ovName = ov.props.names?.primary ? String(ov.props.names.primary).trim() : '';
      const kind = mapOvertureKind(ov.props.class, ov.props.subtype, dObj.reg.slug, ovName);
      const rawH = ov.props.height != null ? Number(ov.props.height) : NaN;
      const numFloors = ov.props.num_floors != null ? Number(ov.props.num_floors) : NaN;
      const { h, heightSource, rf, v } = estimateHeightAndRoof(
        kind,
        detId,
        dObj.reg.slug,
        ov.area,
        rawH,
        numFloors,
        ov.props.roof_shape || null
      );
      if (heightSource === 'overture:height') dObj.heightCounts.overtureHeight++;
      else if (heightSource === 'overture:floors') dObj.heightCounts.overtureFloors++;
      else dObj.heightCounts.estimated++;

      const bOut = {
        id: detId,
        src: 'overture',
        ovSrc: ov.ovSrc,
        k: kind,
        h,
        hs: heightSource,
        rf,
        v,
        n: ovName,
        cx: +ov.cx.toFixed(1),
        cz: +ov.cz.toFixed(1),
        r: ov.ring.flat(),
      };
      if (isHexColor(ov.props.roof_color)) bOut.rc = ov.props.roof_color.trim().toLowerCase();
      if (isHexColor(ov.props.facade_color)) bOut.fc = ov.props.facade_color.trim().toLowerCase();

      dObj.buildings.push(bOut);
      dObj.overtureAdded++;
      acceptedOvGrid.insert(ov.aabb, ov);
    }

    console.log(
      `[compile] Overture merge complete: raw=${overtureMeta.rawFeatureCount}, candidates=${candidates.length}, outside6=${overtureMeta.rejectedOutside6Regions}, sliver=${overtureMeta.rejectedSliverOrSmall}, bespoke=${overtureMeta.rejectedBespokeGlobal}`
    );
  } else {
    console.warn(`[compile] No raw Overture file found at ${OVERTURE_RAW_PATH}; compiling OSM-only.`);
  }

  // 7. Write per-district payloads & world-index.json
  const districtSummaries = [];
  for (const d of districtDataList) {
    // Strip internal temporary fields before serialization
    const cleanBuildings = d.buildings.map((b) => {
      if (b._genericKind === undefined && b._hasOsmRoof === undefined && b._enriched === undefined && b._districtIdx === undefined) {
        return b;
      }
      const { _genericKind, _hasOsmRoof, _enriched, _districtIdx, ...clean } = b;
      return clean;
    });

    const districtPayload = {
      schema: 'purwokertosim.district.v1',
      slug: d.reg.slug,
      name: d.reg.name,
      kind: d.reg.kind,
      adminLevel: d.reg.adminLevel,
      boundarySource: d.reg.boundarySource,
      villageCount: d.reg.villageCount,
      boundary: d.outerRingsXZ.map((r) => simplifyLine(r, 12.0).flat()),
      centroid: roundPt(d.cx, d.cz, 1),
      areaKm2: d.areaKm2,
      elevation: d.elevation,
      roads: d.roads,
      rails: d.rails,
      waterways: d.waterways,
      landPolys: d.landPolys,
      buildings: cleanBuildings,
      namedPoints: d.namedPoints,
    };

    const distPath = path.join(DISTRICTS_OUT, `${d.reg.slug}.json`);
    const distText = JSON.stringify(districtPayload);
    fs.writeFileSync(distPath, distText, 'utf8');

    const totalAfterDedup = cleanBuildings.length;
    const ovStats = {
      osmBuildings: d.osmBuildings,
      overtureEnriched: d.overtureEnriched,
      overtureAdded: d.overtureAdded,
      totalAfterDedup,
      overtureRejected: d.overtureRejected,
    };
    const counts = {
      roads: d.roads.length,
      rails: d.rails.length,
      waterways: d.waterways.length,
      landPolys: d.landPolys.length,
      buildings: totalAfterDedup,
      osmBuildings: d.osmBuildings,
      overtureEnriched: d.overtureEnriched,
      overtureAdded: d.overtureAdded,
      totalAfterDedup,
      namedPoints: d.namedPoints.length,
      waterBridges: bridges.filter((bridge) => bridge.district === d.reg.slug).length,
      unknownWaterCrossings: d.unknownWaterCrossings.length,
    };
    const osmGapReport = buildOsmGapReport(d.reg, d.areaKm2, counts, d.heightCounts, d.elevation, ovStats);

    overtureMeta.totals.osmBuildings += d.osmBuildings;
    overtureMeta.totals.overtureEnriched += d.overtureEnriched;
    overtureMeta.totals.overtureAdded += d.overtureAdded;
    overtureMeta.totals.totalAfterDedup += totalAfterDedup;

    districtSummaries.push({
      slug: d.reg.slug,
      name: d.reg.name,
      kind: d.reg.kind,
      urbanCore: d.reg.urbanCore,
      adminLevel: d.reg.adminLevel,
      boundarySource: d.reg.boundarySource,
      villageCount: d.reg.villageCount,
      boundary: d.outerRingsXZ.map((r) => simplifyLine(r, 16.0).flat()),
      centroid: roundPt(d.cx, d.cz, 1),
      areaKm2: d.areaKm2,
      elevation: d.elevation,
      counts,
      unknownWaterCrossings: d.unknownWaterCrossings,
      lifecycleFiltered: d.lifecycleFiltered,
      osmGapReport,
      file: `/data/districts/${d.reg.slug}.json`,
      sizeKB: +(Buffer.byteLength(distText, 'utf8') / 1024).toFixed(1),
    });

    console.log(
      `[compile] ${d.reg.slug}: area=${d.areaKm2} km², ele=${d.elevation.minM}..${d.elevation.maxM}m, OSM=${d.osmBuildings}, enriched=${d.overtureEnriched}, +Overture=${d.overtureAdded}, total=${totalAfterDedup} (${osmGapReport.buildingsPerKm2}/km²), rej={besp:${d.overtureRejected.bespoke},infra:${d.overtureRejected.roadRailWater},dup:${d.overtureRejected.selfDup}}, size=${(Buffer.byteLength(distText, 'utf8') / 1024).toFixed(0)} KB`
    );
  }
  console.log(
    `[compile] TOTAL: OSM=${overtureMeta.totals.osmBuildings}, enriched=${overtureMeta.totals.overtureEnriched}, +Overture=${overtureMeta.totals.overtureAdded}, totalAfterDedup=${overtureMeta.totals.totalAfterDedup}`
  );

  const bespokePayload = {
    schema: 'purwokertosim.bespoke.v1',
    bespokeIds: BESPOKE_IDS,
    shapes: bespokeShapes,
  };
  fs.writeFileSync(path.join(OUT_DIR, 'bespoke-shapes.json'), JSON.stringify(bespokePayload), 'utf8');
  const foundBespoke = BESPOKE_IDS.filter((id) => Boolean(bespokeShapes[id]));
  const missingBespoke = BESPOKE_IDS.filter((id) => !bespokeShapes[id]);
  console.log(
    `[compile] bespoke-shapes.json written (${foundBespoke.length}/${BESPOKE_IDS.length} shapes found${missingBespoke.length ? `; missing: ${missingBespoke.join(', ')}` : ''}).`
  );

  const worldIndex = {
    schema: 'purwokertosim.world-index.v1',
    version: '0.1.0',
    compiledAt: new Date().toISOString(),
    projection: terrainOut.projection,
    attribution: {
      osm: '© OpenStreetMap contributors (ODbL)',
      overture: 'Overture Maps Foundation (Buildings theme: ODbL; GERS/metadata: CDLA-Permissive-2.0; sources: OSM, Microsoft, Google Open Buildings)',
      boundaries: 'BPS / Kemendagri via HDX cod-ab-idn (CC BY-IGO)',
      dem: 'Copernicus DEM GLO-30 (EU Copernicus AWS Open Data)',
      reference: 'Struktur terinspirasi JakSim (MIT, Alexsys / alexandephilia)',
    },
    overture: overtureMeta,
    slametSummit: terrainOut.slametSummit,
    districts: districtSummaries,
    verifiedLandmarks,
    spine: {
      roads: spineRoads,
      rails: spineRails,
      waterways: spineWaterways,
      riverAreas: [...spineRiverAreas.values()],
      bridges,
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'world-index.json'), JSON.stringify(worldIndex), 'utf8');
  console.log(`[compile] world-index.json written (${districtSummaries.length} districts, ${spineRoads.length} spine roads, ${spineRails.length} rail segs, ${spineWaterways.length} rivers, ${verifiedLandmarks.length} verified landmarks).`);
}

main();
