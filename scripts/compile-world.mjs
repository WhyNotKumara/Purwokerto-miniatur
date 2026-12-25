import fs from 'node:fs';
import path from 'node:path';

/**
 * Compile untouched raw sources in data/raw/ (HDX/BPS/Kemendagri admin GeoJSONs,
 * Overpass OSM data, Copernicus DEM) into compact metric assets in public/data/.
 *
 * AGENTS.md Rule 3: READ-ONLY access to data/raw/. Never mutates raw sources.
 * AGENTS.md Rule 7: Zero Math.random; deterministic ID-seeded heights only.
 */

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, 'data', 'raw');
const BOUND_DIR = path.join(RAW_DIR, 'boundaries');
const OSM_DIR = path.join(RAW_DIR, 'osm');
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

function buildOsmGapReport(reg, areaKm2, counts, heightCounts, elevation) {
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
    notes.push(`Kepadatan tapak bangunan OSM relatif rendah (${buildingsPerKm2} bangunan/km²); beberapa kavling mungkin belum terdigitasi.`);
  }
  if (estPct >= 80) {
    notes.push(`${estPct}% tinggi bangunan menggunakan estimasi deterministik berbasis tipe & luas tapak karena tag height/building:levels OSM kosong.`);
  }
  if (notes.length === 0) {
    notes.push('Cakupan jalan, tapak bangunan, dan landuse OSM tersedia lengkap untuk skala distrik.');
  }

  return {
    areaKm2,
    buildings: counts.buildings,
    buildingsPerKm2,
    roads: counts.roads,
    landPolys: counts.landPolys,
    waterways: counts.waterways,
    osmHeightCount: heightCounts.osmHeight,
    osmLevelsCount: heightCounts.osmLevels,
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

  // 5. Compile all 6 districts
  const spineRoads = [];
  const spineRails = [];
  const spineWaterways = [];
  const seenRoadIds = new Set();
  const seenRailIds = new Set();
  const seenWaterIds = new Set();
  const globalAssignedBuildings = new Set();
  const bespokeShapes = {};
  const districtSummaries = [];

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
    const heightCounts = { osmHeight: 0, osmLevels: 0, estimated: 0 };

    for (const el of rawData.elements || []) {
      const tags = el.tags || {};
      if (el.type === 'node' && tags.railway === 'station' && tags.name) {
        const [x, z] = toXZ(el.lon, el.lat);
        if (pointInRings(x, z, villageRingsXZ)) {
          namedPoints.push({ id: `n${el.id}`, name: tags.name, kind: 'station', x: +x.toFixed(1), z: +z.toFixed(1), provenance: 'verified' });
        }
        continue;
      }

      if (el.type !== 'way' || !Array.isArray(el.geometry) || el.geometry.length < 2) continue;
      const wid = `w${el.id}`;
      const ptsXZ = el.geometry.map((p) => roundPt(...toXZ(p.lon, p.lat), 1));
      const isClosed = ptsXZ.length >= 4 && samePt(ptsXZ[0], ptsXZ[ptsXZ.length - 1], 0.5);

      // Capture exact projected polygon for every Tier A bespoke ID regardless of district clip
      if (BESPOKE_SET.has(wid) && ptsXZ.length >= 3) {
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

      const mid = ptsXZ[Math.floor(ptsXZ.length / 2)];
      const inside = pointInRings(mid[0], mid[1], villageRingsXZ);

      if (tags.highway) {
        const info = classifyRoad(tags.highway);
        if (!info) continue;
        if (!inside && info.priority < 3) continue;
        const simp = simplifyLine(ptsXZ, info.priority >= 3 ? 4.0 : 2.5);
        if (simp.length >= 2) {
          const roadRec = { id: wid, c: info.cls, w: info.w, n: tags.name || '', p: simp.flat() };
          if (inside) roads.push(roadRec);
          if (info.priority >= 3 && !seenRoadIds.has(roadRec.id)) {
            seenRoadIds.add(roadRec.id);
            spineRoads.push({ ...roadRec, district: reg.slug });
          }
        }
        continue;
      }

      if (tags.railway && /^(rail|narrow_gauge|light_rail|disused)$/.test(tags.railway)) {
        const simp = simplifyLine(ptsXZ, 4.0);
        if (simp.length >= 2) {
          const railRec = { id: wid, n: tags.name || '', p: simp.flat() };
          if (inside) rails.push(railRec);
          if (!seenRailIds.has(railRec.id)) {
            seenRailIds.add(railRec.id);
            spineRails.push(railRec);
          }
        }
        continue;
      }

      if (tags.waterway && /^(river|stream|canal|drain)$/.test(tags.waterway)) {
        if (!inside && tags.waterway !== 'river') continue;
        const w = tags.waterway === 'river' ? 10.0 : tags.waterway === 'canal' ? 6.0 : 3.5;
        const simp = simplifyLine(ptsXZ, 5.0);
        if (simp.length >= 2) {
          const wRec = { id: wid, k: tags.waterway, w, n: tags.name || '', p: simp.flat() };
          if (inside) waterways.push(wRec);
          if (tags.waterway === 'river' && !seenWaterIds.has(wRec.id)) {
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
              landPolys.push({ id: wid, t: landCls, n: tags.name || '', r: simp.flat(), a: Math.round(area) });
            }
          }
        }
        continue;
      }

      if (tags.building && isClosed && ptsXZ.length >= 4) {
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

        buildings.push({
          id: wid,
          k: kind,
          h,
          hs: heightSource,
          rf,
          v,
          n: tags.name || '',
          cx: +ca.cx.toFixed(1),
          cz: +ca.cz.toFixed(1),
          r: ring.flat(),
        });
      }
    }

    const districtPayload = {
      schema: 'purwokertosim.district.v1',
      slug: reg.slug,
      name: reg.name,
      kind: reg.kind,
      adminLevel: reg.adminLevel,
      boundarySource: reg.boundarySource,
      villageCount: reg.villageCount,
      boundary: outerRingsXZ.map((r) => simplifyLine(r, 12.0).flat()),
      centroid: roundPt(cx, cz, 1),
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
    };

    const distPath = path.join(DISTRICTS_OUT, `${reg.slug}.json`);
    const distText = JSON.stringify(districtPayload);
    fs.writeFileSync(distPath, distText, 'utf8');

    const counts = {
      roads: roads.length,
      rails: rails.length,
      waterways: waterways.length,
      landPolys: landPolys.length,
      buildings: buildings.length,
      namedPoints: namedPoints.length,
    };
    const osmGapReport = buildOsmGapReport(reg, districtPayload.areaKm2, counts, heightCounts, districtPayload.elevation);

    districtSummaries.push({
      slug: reg.slug,
      name: reg.name,
      kind: reg.kind,
      urbanCore: reg.urbanCore,
      adminLevel: reg.adminLevel,
      boundarySource: reg.boundarySource,
      villageCount: reg.villageCount,
      boundary: outerRingsXZ.map((r) => simplifyLine(r, 16.0).flat()),
      centroid: roundPt(cx, cz, 1),
      areaKm2: districtPayload.areaKm2,
      elevation: districtPayload.elevation,
      counts,
      osmGapReport,
      file: `/data/districts/${reg.slug}.json`,
      sizeKB: +(Buffer.byteLength(distText, 'utf8') / 1024).toFixed(1),
    });

    console.log(
      `[compile] ${reg.slug}: area=${districtPayload.areaKm2} km², ele=${districtPayload.elevation.minM}..${districtPayload.elevation.maxM}m, roads=${roads.length}, bldgs=${buildings.length} (${osmGapReport.buildingsPerKm2}/km²), land=${landPolys.length}, water=${waterways.length} (${(Buffer.byteLength(distText, 'utf8') / 1024).toFixed(0)} KB)`
    );
  }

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
      boundaries: 'BPS / Kemendagri via HDX cod-ab-idn (CC BY-IGO)',
      dem: 'Copernicus DEM (EU Copernicus via Open-Meteo)',
      reference: 'Struktur terinspirasi JakSim (MIT, Alexsys / alexandephilia)',
    },
    slametSummit: terrainOut.slametSummit,
    districts: districtSummaries,
    verifiedLandmarks,
    spine: {
      roads: spineRoads,
      rails: spineRails,
      waterways: spineWaterways,
    },
  };

  fs.writeFileSync(path.join(OUT_DIR, 'world-index.json'), JSON.stringify(worldIndex), 'utf8');
  console.log(`[compile] world-index.json written (${districtSummaries.length} districts, ${spineRoads.length} spine roads, ${spineRails.length} rail segs, ${spineWaterways.length} rivers, ${verifiedLandmarks.length} verified landmarks).`);
}

main();
