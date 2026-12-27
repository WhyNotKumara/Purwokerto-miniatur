import * as THREE from 'three';
import { clamp, hashString, mulberry32 } from '../core/math.js';
import { getUnderpassTrenchDepth, UNDERPASS_ROAD_IDS, UNDERPASS_LEVELS } from '../core/underpass-jenderal-soedirman.js';
import { BRI_ROAD_ID, briRoadLaneOffset, isUpgradedBriRoad } from '../core/road-profile.js';

const TUGU_CENTER = Object.freeze([-1214.5, -22.3]);
const TUGU_ROUNDABOUT_ID = 'w779485041';

// Exact continuous OSM one-way Underpass Jenderal Soedirman through-loops
// (w749670389 -> w749670387 -> w749670395 and w749670393 -> w749670388 -> w749670390)
const UNDERPASS_LOOP_EW = Object.freeze([
  [-1198.0, -18.3], [-1214.0, 75.1], [-1223.0, 122.0], [-1226.8, 149.7],
  [-1229.7, 158.3], [-1234.3, 166.8], [-1241.8, 177.8], [-1250.3, 184.8],
  [-1263.8, 191.3], [-1279.4, 194.8], [-1307.8, 191.7], [-1319.2, 190.5],
  [-1327.9, 189.6], [-1337.8, 187.3], [-1346.8, 183.8], [-1356.7, 175.9],
  [-1364.3, 164.5], [-1367.6, 151.4], [-1368.2, 119.0], [-1367.4, 94.4],
  [-1367.2, 65.3], [-1366.1, 33.2], [-1366.3, 13.9], [-1367.7, -7.6],
  [-1372.1, -17.9], [-1378.5, -26.3], [-1381.8, -29.4],
]);
const UNDERPASS_LOOP_WE = Object.freeze([
  [-1404.2, -44.2], [-1392.0, -43.6], [-1381.6, -41.1], [-1377.2, -37.8],
  [-1369.5, -30.4], [-1362.7, -18.9], [-1358.6, -7.4], [-1357.0, 26.1],
  [-1357.2, 66.9], [-1357.7, 114.5], [-1358.4, 149.6], [-1355.1, 163.5],
  [-1343.6, 175.8], [-1328.3, 180.6], [-1306.5, 183.5], [-1283.0, 186.1],
  [-1267.2, 182.4], [-1257.1, 177.8], [-1247.4, 169.6], [-1241.1, 159.3],
  [-1236.1, 145.5], [-1232.3, 117.9], [-1224.1, 71.5], [-1216.8, 34.0],
  [-1216.9, 26.0], [-1217.1, 15.8], [-1218.8, 6.1], [-1223.1, -3.2],
  [-1228.6, -11.5], [-1231.0, -18.2],
]);


/**
 * Purwokerto civic streetscape accents, lighting & animated transit vehicles:
 *   1. Crisp anisotropic white zebra crosswalks & stop lines flush with asphalt
 *      around Alun-alun Purwokerto and Purwokerto Timur (yLift = 0.48 m + polygonOffset).
 *   2. Civic streetlamps (PJU) & intersection traffic signals with subtle selective
 *      HDR emissive luminance ONLY on lamp bulbs & active traffic-signal lenses.
 *   3. Authentic Purwokerto procedural miniature vehicles grounded cleanly at yLift = 0.38 m:
 *      - Bus Trans Banyumas (blue/white livery)
 *      - Angkot Purwokerto (turquoise/cream)
 *      - Miniature private cars
 *      - 5-car KAI passenger train along the active Stasiun Purwokerto rail line
 *
 * Does NOT duplicate roads, sidewalks, rivers, ballast, or trees (handled across all 6 districts
 * by district-builder.js). ZERO Math.random, ZERO external transit brands.
 */

function sanitizeAnisotropy(maxAnisotropy = 16) {
  const val = Number(maxAnisotropy);
  return Number.isFinite(val) ? Math.max(1, val) : 16;
}

function createCrosswalkMarkingTexture(maxAnisotropy = 16) {
  const rng = mulberry32(hashString('crosswalk-thermoplastic-v1'));
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Crisp matte thermoplastic road marking paint (strictly below 1.22 bloom threshold)
  ctx.fillStyle = '#f0eee7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt aggregate micro-grit showing through paint for HD architectural crispness
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rng() > 0.55 ? 'rgba(255,254,250,0.08)' : 'rgba(46,50,56,0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }
  // Fine brushed road-paint edge wear along perimeter
  ctx.fillStyle = 'rgba(40,44,50,0.18)';
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 506, 512, 6);
  ctx.fillRect(0, 0, 6, 512);
  ctx.fillRect(506, 0, 6, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = sanitizeAnisotropy(maxAnisotropy);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildStreetlampPoleGeo() {
  const pos = [], norm = [], col = [];
  // Concrete plinth collar + slim charcoal PJU steel post (height 6.4 m)
  pushColoredBox(pos, norm, col, 0, 0.24, 0, 0.34, 0.48, 0.34, '#6e7276');
  pushColoredBox(pos, norm, col, 0, 3.35, 0, 0.17, 6.10, 0.17, '#343a42');
  // Cantilevered horizontal mast arm extending over carriageway (+Z)
  pushColoredBox(pos, norm, col, 0, 6.26, 0.72, 0.12, 0.12, 1.48, '#383f48');
  // Cobra-head luminaire housing cap above emitter bulb
  pushColoredBox(pos, norm, col, 0, 6.32, 1.48, 0.34, 0.11, 0.54, '#2a3038');
  return finalizeColoredGeo(pos, norm, col);
}

function buildStreetlampBulbGeo() {
  const pos = [], norm = [], col = [];
  // Recessed LED luminaire diffuser lens directly beneath cobra-head housing
  pushColoredBox(pos, norm, col, 0, 6.23, 1.48, 0.24, 0.08, 0.40, '#fff4d8');
  return finalizeColoredGeo(pos, norm, col);
}

function buildTrafficSignalPoleGeo() {
  const pos = [], norm = [], col = [];
  // Plinth + slim steel mast + overhead cantilever arm extending along +Z over lane
  pushColoredBox(pos, norm, col, 0, 0.25, 0, 0.38, 0.50, 0.38, '#6a6e72');
  pushColoredBox(pos, norm, col, 0, 2.75, 0, 0.20, 4.90, 0.20, '#2e343b');
  pushColoredBox(pos, norm, col, 0, 5.10, 0.96, 0.14, 0.14, 1.98, '#323840');
  // Vertical traffic-signal housing box facing oncoming traffic along +X / -X
  pushColoredBox(pos, norm, col, 0, 4.62, 1.90, 0.28, 0.96, 0.36, '#1d2227');
  pushColoredBox(pos, norm, col, 0, 5.12, 1.90, 0.44, 0.06, 0.38, '#242930');
  // Unlit center amber lens backdrop on both traffic-facing sides (+X / -X)
  pushColoredBox(pos, norm, col, 0.15, 4.62, 1.90, 0.04, 0.18, 0.18, '#1a1d20');
  pushColoredBox(pos, norm, col, -0.15, 4.62, 1.90, 0.04, 0.18, 0.18, '#1a1d20');
  return finalizeColoredGeo(pos, norm, col);
}

function buildTrafficSignalLensGeo(yCenter) {
  const pos = [], norm = [], col = [];
  // Compact glowing LED signal lens facing oncoming traffic along +X / -X
  pushColoredBox(pos, norm, col, 0.16, yCenter, 1.90, 0.06, 0.18, 0.18, '#ffffff');
  pushColoredBox(pos, norm, col, -0.16, yCenter, 1.90, 0.06, 0.18, 0.18, '#ffffff');
  return finalizeColoredGeo(pos, norm, col);
}

function pushColoredBox(pos, norm, col, cx, cy, cz, w, h, d, hex) {
  const c = new THREE.Color(hex);
  const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
  const y0 = cy - h * 0.5, y1 = cy + h * 0.5;
  const z0 = cz - d * 0.5, z1 = cz + d * 0.5;
  const faces = [
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 0.96],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 0.88],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 1.05],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], 0.65],
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], 0.92],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], 0.92],
  ];
  for (const [a, b, p, e, n, shade] of faces) {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], p[0], p[1], p[2],
      a[0], a[1], a[2], p[0], p[1], p[2], e[0], e[1], e[2]
    );
    const cr = Math.min(1, c.r * shade);
    const cg = Math.min(1, c.g * shade);
    const cb = Math.min(1, c.b * shade);
    for (let k = 0; k < 6; k++) {
      norm.push(n[0], n[1], n[2]);
      col.push(cr, cg, cb);
    }
  }
}

function finalizeColoredGeo(pos, norm, col) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

function buildTransBanyumasBusGeo() {
  const pos = [], norm = [], col = [];
  // Dark undercarriage & wheel pods
  pushColoredBox(pos, norm, col, 0, 0.34, 0, 2.28, 0.44, 8.3, '#23282e');
  // Lower Trans Banyumas blue body
  pushColoredBox(pos, norm, col, 0, 1.05, 0, 2.42, 1.05, 8.8, '#1663a8');
  // Tinted panoramic window belt
  pushColoredBox(pos, norm, col, 0, 1.92, 0.06, 2.36, 0.72, 8.55, '#1d3242');
  // Crisp white upper fascia, roof & roof AC pod
  pushColoredBox(pos, norm, col, 0, 2.46, 0, 2.4, 0.42, 8.75, '#f2f4f6');
  pushColoredBox(pos, norm, col, 0, 2.8, -0.4, 1.55, 0.28, 3.6, '#dde3e8');
  return finalizeColoredGeo(pos, norm, col);
}

function buildAngkotGeo() {
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.28, 0, 1.62, 0.34, 3.7, '#252a30');
  // Purwokerto Angkot turquoise body
  pushColoredBox(pos, norm, col, 0, 0.85, 0, 1.72, 0.82, 3.95, '#16968e');
  // Windows & cream/yellow roof band
  pushColoredBox(pos, norm, col, 0, 1.48, 0.05, 1.66, 0.48, 3.65, '#1e303c');
  pushColoredBox(pos, norm, col, 0, 1.82, 0, 1.68, 0.22, 3.75, '#e8c448');
  return finalizeColoredGeo(pos, norm, col);
}

function buildCarGeo() {
  // Neutral white body multiplied by InstancedMesh.setColorAt for crisp multi-color cars
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.24, 0, 1.66, 0.28, 3.65, '#2b3036');
  pushColoredBox(pos, norm, col, 0, 0.66, 0, 1.78, 0.58, 4.05, '#ffffff');
  pushColoredBox(pos, norm, col, 0, 1.14, -0.18, 1.56, 0.44, 2.15, '#5b6c7a');
  return finalizeColoredGeo(pos, norm, col);
}

function buildKaiTrainCarGeo() {
  // Neutral white/silver coach tinted via setColorAt (locomotive orange-red vs coaches white)
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.48, 0, 2.65, 0.62, 16.4, '#2a2e33');
  pushColoredBox(pos, norm, col, 0, 1.45, 0, 2.92, 1.38, 17.4, '#ffffff');
  pushColoredBox(pos, norm, col, 0, 2.48, 0, 2.86, 0.74, 16.8, '#233544');
  pushColoredBox(pos, norm, col, 0, 3.12, 0, 2.88, 0.56, 17.2, '#e6ecf0');
  pushColoredBox(pos, norm, col, 0, 3.5, 0, 1.9, 0.26, 12.0, '#cfd7de');
  return finalizeColoredGeo(pos, norm, col);
}

function buildPedestrianGeo() {
  // Miniature-readable stylized pedestrian (~1.94 m tall); torso white multiplied by setColorAt
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, -0.14, 0.36, 0, 0.20, 0.72, 0.24, '#2a2f36'); // left leg/shoe
  pushColoredBox(pos, norm, col, 0.14, 0.36, 0, 0.20, 0.72, 0.24, '#2a2f36');  // right leg/shoe
  pushColoredBox(pos, norm, col, 0, 0.92, 0, 0.52, 0.40, 0.30, '#485362');    // trousers/skirt
  pushColoredBox(pos, norm, col, 0, 1.35, 0, 0.58, 0.46, 0.32, '#ffffff');    // shirt/tunic (tinted)
  pushColoredBox(pos, norm, col, 0, 1.75, 0, 0.36, 0.28, 0.34, '#d6a684');    // head
  pushColoredBox(pos, norm, col, 0, 1.87, -0.02, 0.39, 0.14, 0.38, '#2d2928');// hair/hijab crown
  return finalizeColoredGeo(pos, norm, col);
}

/**
 * Normalizes any road/rail entry ({ p: [x0,z0,...] }, { pts: [[x,z],...] }, flat numeric array,
 * or [[x,z],...] array) into an arc-length parameterized polyline for constant-speed motion.
 */
function compilePolyline(item, minLen = 35) {
  let pts = null;
  if (Array.isArray(item?.pts) && item.pts.length >= 2) {
    pts = item.pts;
  } else if (Array.isArray(item?.p) && item.p.length >= 4) {
    pts = [];
    for (let i = 0; i < item.p.length; i += 2) pts.push([item.p[i], item.p[i + 1]]);
  } else if (Array.isArray(item) && item.length >= 2) {
    if (Array.isArray(item[0])) {
      pts = item;
    } else if (typeof item[0] === 'number' && item.length >= 4) {
      pts = [];
      for (let i = 0; i < item.length; i += 2) pts.push([item[i], item[i + 1]]);
    }
  }
  if (!pts || pts.length < 2) return null;

  const cum = [0];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    totalLen += seg;
    cum.push(totalLen);
  }
  if (totalLen < minLen) return null;
  return { pts, cum, totalLen };
}

function samplePolylineDist(poly, dist) {
  const { pts, cum, totalLen } = poly;
  let d = dist % totalLen;
  if (d < 0) d += totalLen;

  // Binary search segment containing d
  let lo = 0;
  let hi = cum.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid + 1] < d) lo = mid + 1;
    else hi = mid;
  }
  const segStart = cum[lo];
  const segLen = Math.max(1e-5, cum[lo + 1] - segStart);
  const f = (d - segStart) / segLen;
  const a = pts[lo];
  const b = pts[lo + 1];
  const x = a[0] + (b[0] - a[0]) * f;
  const z = a[1] + (b[1] - a[1]) * f;
  const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return { x, z, ang };
}

function joinRailWays(ways) {
  const ends = new Map();
  const used = new Set();
  const key = (x, z) => `${x},${z}`;
  for (const way of ways) {
    for (const end of [key(way.p[0], way.p[1]), key(way.p.at(-2), way.p.at(-1))]) {
      if (!ends.has(end)) ends.set(end, new Set());
      ends.get(end).add(way);
    }
  }
  const extend = (route) => {
    while (true) {
      const end = key(...route.at(-1));
      const links = ends.get(end);
      if (links?.size !== 2) return;
      const next = [...links].find((way) => !used.has(way));
      if (!next) return;
      used.add(next);
      const points = compilePolyline(next, 0).pts;
      if (key(...points[0]) !== end) points.reverse();
      route.push(...points.slice(1));
    }
  };
  return ways.filter((way) => way.p?.length >= 4).flatMap((way) => {
    if (used.has(way)) return [];
    used.add(way);
    const route = compilePolyline(way, 0).pts;
    extend(route);
    route.reverse();
    extend(route);
    return [route.reverse()];
  });
}

/**
 * Builds crisp anisotropic zebra crosswalks (yLift = 0.48 m), civic streetlamps &
 * intersection traffic signals, plus deterministic animated Purwokerto vehicles
 * (Trans Banyumas, Angkot, Cars, 5-car KAI train) at yLift = 0.38 m.
 */
export function buildPilotStreetscape(arterialRoads = [], railLines = [], sampler, bridges = [], maxAnisotropy = 16) {
  const group = new THREE.Group();
  group.name = 'pilot-streetscape';
  const rng = mulberry32(hashString('purwokertosim-streetscape-v2'));
  const aniso = sanitizeAnisotropy(maxAnisotropy);
  const crosswalkTex = createCrosswalkMarkingTexture(aniso);

  // -------------------------------------------------------------------------
  // 1. Zebra Crosswalks around ALL 4 sides of Alun-alun Purwokerto (yLift = 0.48 m)
  //    Aligned to real OSM bounding streets:
  //    North: Jl. Kabupaten, South: Jl. Jend. Soedirman (-13° slant),
  //    West: Jl. Masjid (Masjid Baitussalam), East: Jl. Pengadilan
  // -------------------------------------------------------------------------
  const cwPos = [];
  const cwUv = [];
  const crosswalkDefs = [
    // [cx, cz, dirX, dirZ, stripeCount, stripeLen]
    // dir = axis along which stripes repeat (street direction); perp = crossing width
    [-477.0, -25.4, 1.0, 0.0, 7, 4.4],          // North (Jl. Kabupaten)
    [-476.5, 102.8, 0.974, -0.225, 9, 5.4],     // South (Jl. Jenderal Soedirman, slanted!)
    [-540.0, 42.0, 0.0, 1.0, 8, 5.2],           // West (Jl. Masjid)
    [-415.8, 42.0, 0.0, 1.0, 7, 4.4],           // East (Jl. Pengadilan)
  ];

  const stripePitch = 1.15;
  const stripeHalfW = 0.28;
  for (const [cx, cz, dx, dz, count, len] of crosswalkDefs) {
    const px = -dz;
    const pz = dx;
    const hl = len * 0.5;
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const off = (i - half) * stripePitch;
      const sx = cx + dx * off;
      const sz = cz + dz * off;
      const y = sampler.getTerrainHeight(sx, sz) + 0.48;
      const ax = sx - px * hl - dx * stripeHalfW;
      const az = sz - pz * hl - dz * stripeHalfW;
      const bx = sx + px * hl - dx * stripeHalfW;
      const bz = sz + pz * hl - dz * stripeHalfW;
      const cxp = sx + px * hl + dx * stripeHalfW;
      const czp = sz + pz * hl + dz * stripeHalfW;
      const dxp = sx - px * hl + dx * stripeHalfW;
      const dzp = sz - pz * hl + dz * stripeHalfW;
      cwPos.push(
        ax, y, az, bx, y, bz, cxp, y, czp,
        ax, y, az, cxp, y, czp, dxp, y, dzp
      );
      cwUv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
  }

  const cwGeo = new THREE.BufferGeometry();
  cwGeo.setAttribute('position', new THREE.Float32BufferAttribute(cwPos, 3));
  cwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cwUv, 2));
  cwGeo.computeVertexNormals();
  const cwMat = new THREE.MeshStandardMaterial({
    map: crosswalkTex,
    color: '#f5f3ec',
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -9,
  });
  const cwMesh = new THREE.Mesh(cwGeo, cwMat);
  cwMesh.name = 'alun-alun-zebra-crosswalks';
  cwMesh.receiveShadow = true;
  group.add(cwMesh);

  // -------------------------------------------------------------------------
  // 1b. Purwokerto Timur Zebra Crosswalks & Left-Hand Stop Lines (yLift = 0.48 m)
  //     Exact OSM road coordinates & unit tangents (tx, tz) along carriageway:
  //     - Stripes run parallel to traffic (length along tangent) and repeat
  //       across the asphalt width (normal = (-tz, tx)), keeping inside curbs.
  //     - Crisp stop lines on both incoming left-hand approach lanes.
  // -------------------------------------------------------------------------
  const pwtCwPos = [];
  const pwtCwUv = [];
  const pushOrientedQuad = (arr, uvArr, cx, cz, ux, uz, halfLenU, halfLenV, yLift) => {
    const vx = -uz;
    const vz = ux;
    const y = sampler.getTerrainHeight(cx, cz) + yLift;
    const ax = cx - ux * halfLenU - vx * halfLenV;
    const az = cz - uz * halfLenU - vz * halfLenV;
    const bx = cx + ux * halfLenU - vx * halfLenV;
    const bz = cz + uz * halfLenU - vz * halfLenV;
    const cxp = cx + ux * halfLenU + vx * halfLenV;
    const czp = cz + uz * halfLenU + vz * halfLenV;
    const dxp = cx - ux * halfLenU + vx * halfLenV;
    const dzp = cz - uz * halfLenU + vz * halfLenV;
    arr.push(
      ax, y, az, bx, y, bz, cxp, y, czp,
      ax, y, az, cxp, y, czp, dxp, y, dzp
    );
    uvArr.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };

  // [cx, cz, roadTangentX, roadTangentZ, roadWidthM, stripeCount, stripeLenM]
  const pwtTimurCrosswalks = [
    // Jl. Prof. Dr. Soeharso (w182797763, tertiary rw=6.6m) — GOR Satria SW gate & Stadium main entrance
    [1713.9, -754.7, 0.9970, 0.0774, 6.6, 6, 3.4],
    [1821.5, -744.1, 0.9941, 0.1086, 6.6, 6, 3.4],
    // Jl. Prof. Dr. Soeharso × Jl. Dr. Soeparno intersection ([2184.9, -711.2])
    [2172.9, -712.1, 0.9972, 0.0753, 6.6, 6, 3.4], // West leg (Jl. Soeharso)
    [2186.3, -699.3, 0.1204, 0.9927, 6.6, 6, 3.4], // South leg (Jl. Soeparno)
    // Jl. Jend. Sudirman timur near Pasar Wage (w190144901) & MT Haryono junction
    [1765.0, 393.8, 0.9998, -0.0193, 11.5, 9, 4.0], // Pasar Wage main south frontage
    [1835.1, 392.4, 0.9998, -0.0177, 11.5, 9, 4.0], // Sudirman × MT Haryono (West leg)
    [1848.0, 378.2, 0.0137, 0.9999, 11.5, 9, 4.0],  // Sudirman × MT Haryono (North leg)
    // Simpang Kebondalem ([1050.3, -95.2]) — Jl. Kombas / Jl. Overste Isdiman / Suprapto / Gatot Subroto
    [1064.0, -92.2, 0.9770, 0.2131, 11.5, 9, 4.0],  // East leg (Jl. Komisaris Bambang Suprapto)
    [1052.0, -109.1, 0.1246, -0.9922, 8.5, 7, 3.6], // North leg (Jl. Overste Isdiman)
    [1048.6, -81.3, 0.1184, -0.9930, 8.5, 7, 3.6],  // South leg (Jl. Letjend Suprapto)
    [1036.7, -98.5, 0.9711, 0.2385, 11.5, 9, 4.0],  // West leg (Jl. Gatot Subroto)
  ];

  for (const [cx, cz, tx, tz, rw, count, sLen] of pwtTimurCrosswalks) {
    // Unit left-hand normal relative to +tangent: (lx, lz) = (tz, -tx)
    const lx = tz;
    const lz = -tx;
    const usableSpan = Math.max(3.6, rw - 1.2);
    const pitch = usableSpan / Math.max(1, count - 1);
    const halfStripeW = Math.min(0.27, pitch * 0.26);
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const off = (i - half) * pitch;
      pushOrientedQuad(pwtCwPos, pwtCwUv, cx + lx * off, cz + lz * off, tx, tz, sLen * 0.5, halfStripeW, 0.48);
    }
    // Left-hand approach stop lines 2.1 m upstream of crosswalk on both travel directions
    const stopDist = sLen * 0.5 + 2.1;
    const laneHalfW = Math.max(1.2, (rw * 0.5 - 0.65) * 0.5);
    const laneCenterOff = laneHalfW + 0.22;
    // Direction +tangent stops at -stopDist on +left side
    pushOrientedQuad(
      pwtCwPos, pwtCwUv,
      cx - tx * stopDist + lx * laneCenterOff,
      cz - tz * stopDist + lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
    // Direction -tangent stops at +stopDist on -left side
    pushOrientedQuad(
      pwtCwPos, pwtCwUv,
      cx + tx * stopDist - lx * laneCenterOff,
      cz + tz * stopDist - lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
  }

  const pwtCwGeo = new THREE.BufferGeometry();
  pwtCwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwtCwPos, 3));
  pwtCwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pwtCwUv, 2));
  pwtCwGeo.computeVertexNormals();
  const pwtCwMesh = new THREE.Mesh(pwtCwGeo, cwMat);
  pwtCwMesh.name = 'purwokerto-timur-zebra-crosswalks';
  pwtCwMesh.receiveShadow = true;
  group.add(pwtCwMesh);

  // -------------------------------------------------------------------------
  // 1b2. Purwokerto Barat Zebra Crosswalks & Left-Hand Stop Lines (yLift = 0.48 m)
  //      Exact OSM road coordinates & unit tangents at Tugu Gada Rujak Polo /
  //      Jl. Sudirman / Jl. Stasiun, Jl. Pemuda × Jl. Kober (Stasiun Purwokerto),
  //      Pasar Pon, and Jl. Yos Sudarso commercial strip.
  // -------------------------------------------------------------------------
  const pwbCwPos = [];
  const pwbCwUv = [];
  const pwtBaratCrosswalks = [
    // Tugu Gada Rujak Polo east approach (w749670392 Jl. Jenderal Sudirman, west of Jembatan Kali Banjaran)
    [-1182.8, -34.6, 0.9919, 0.1268, 11.5, 9, 4.0],
    // Tugu Gada Rujak Polo NW leg (w188868280 Jl. Stasiun)
    [-1259.6, -42.6, -0.9979, -0.0645, 8.5, 7, 3.6],
    // Jl. Stasiun × Jl. Pemuda × Jl. Kober (south of Stasiun Purwokerto)
    [-1344.8, -387.7, -0.0878, -0.9961, 8.5, 7, 3.6], // Jl. Stasiun south leg
    [-1336.1, -479.9, -0.0366, -0.9993, 8.5, 7, 3.6], // Jl. Pemuda east side of Stasiun
    [-1295.3, -564.8, 0.9397, -0.3419, 8.5, 7, 3.6],  // Jl. Pemuda east curve
    // Jl. Kober Stasiun Purwokerto East Gate & 3D KAI Purwokerto sign frontage
    [-1314.9, -559.5, 0.0157, -0.9999, 6.6, 6, 3.4],  // Jl. Kober near 3D KAI Purwokerto sign
    [-1312.3, -621.3, 0.0490, -0.9988, 6.6, 6, 3.4],  // Jl. Kober East Gate crossing
    // Jl. Jenderal Sudirman Barat × Pasar Pon ([-1499.6, -45.5])
    [-1484.1, -45.2, 0.9998, 0.0174, 11.5, 9, 4.0],   // East leg (Pasar Pon frontage)
    [-1521.5, -47.0, 0.9977, 0.0678, 11.5, 9, 4.0],   // West leg (Sudirman Barat)
    // Jl. Yos Sudarso / Bantarsoka dual-carriageway commercial strip
    [-2705.1, -247.9, 0.9909, 0.1347, 13.5, 10, 4.0], // South carriageway
    [-2699.8, -239.5, -0.9887, -0.1501, 13.5, 10, 4.0], // North carriageway
  ];

  for (const [cx, cz, tx, tz, rw, count, sLen] of pwtBaratCrosswalks) {
    const lx = tz;
    const lz = -tx;
    const usableSpan = Math.max(3.6, rw - 1.2);
    const pitch = usableSpan / Math.max(1, count - 1);
    const halfStripeW = Math.min(0.27, pitch * 0.26);
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const off = (i - half) * pitch;
      pushOrientedQuad(pwbCwPos, pwbCwUv, cx + lx * off, cz + lz * off, tx, tz, sLen * 0.5, halfStripeW, 0.48);
    }
    const stopDist = sLen * 0.5 + 2.1;
    const laneHalfW = Math.max(1.2, (rw * 0.5 - 0.65) * 0.5);
    const laneCenterOff = laneHalfW + 0.22;
    pushOrientedQuad(
      pwbCwPos, pwbCwUv,
      cx - tx * stopDist + lx * laneCenterOff,
      cz - tz * stopDist + lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
    pushOrientedQuad(
      pwbCwPos, pwbCwUv,
      cx + tx * stopDist - lx * laneCenterOff,
      cz + tz * stopDist - lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
  }

  const pwbCwGeo = new THREE.BufferGeometry();
  pwbCwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwbCwPos, 3));
  pwbCwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pwbCwUv, 2));
  pwbCwGeo.computeVertexNormals();
  const pwbCwMesh = new THREE.Mesh(pwbCwGeo, cwMat);
  pwbCwMesh.name = 'purwokerto-barat-zebra-crosswalks';
  pwbCwMesh.receiveShadow = true;
  group.add(pwbCwMesh);

  // -------------------------------------------------------------------------
  // 1c. Civic Streetlamps (PJU) & Intersection Traffic Signals
  //     Selective HDR emissive luminance ONLY on lamp bulbs & active signal lenses
  //     (moderate warm bulbs by day -> >1.25 at dusk/night; crisp pinpoint LEDs on signals)
  // -------------------------------------------------------------------------
  const lampPlacements = []; // { x, z, rotY }
  const addLampLine = (pts, spacingM, armSideSign) => {
    const poly = compilePolyline(pts, 20);
    if (!poly) return;
    const count = Math.max(2, Math.floor(poly.totalLen / spacingM));
    for (let i = 0; i <= count; i++) {
      const d = (i + 0.5) * (poly.totalLen / (count + 1));
      const s = samplePolylineDist(poly, d);
      // armSideSign = +1 points +Z mast arm to left of travel; -1 to right
      const rotY = s.ang + armSideSign * (Math.PI * 0.5);
      lampPlacements.push({ x: s.x, z: s.z, rotY });
    }
  };
  // Alun-alun Purwokerto 4 sidewalk edges (mast arms reach outward over bounding streets)
  addLampLine([[-533, -20.5], [-421, -20.5]], 32, 1);  // North curb (Jl. Kabupaten)
  addLampLine([[-533, 98.5], [-421, 86.0]], 32, -1);  // South curb (Jl. Jend. Soedirman)
  addLampLine([[-535, -14], [-535, 94]], 34, -1);     // West curb (Jl. Masjid)
  addLampLine([[-420, -14], [-420, 82]], 34, 1);      // East curb (Jl. Pengadilan)
  // Jl. Jend. Soedirman (Alun-alun / Rita SuperMall corridor)
  addLampLine([[-645, 125.5], [-315, 66.5]], 38, -1);
  addLampLine([[-645, 144.5], [-315, 84.5]], 38, 1);
  // Purwokerto Timur — Jl. Prof. Dr. Soeharso (GOR Satria frontage)
  addLampLine([[1570, -769.2], [1778, -753.8], [2170, -716.4]], 38, -1);
  addLampLine([[1570, -759.2], [1778, -743.8], [2170, -706.4]], 38, 1);
  // Purwokerto Timur — Jl. Jend. Sudirman timur (Pasar Wage corridor) & Jl. Kombas
  addLampLine([[1340, 394.8], [1728, 387.2], [1995, 379.6]], 40, -1);
  addLampLine([[1340, 409.2], [1728, 401.8], [1995, 394.2]], 40, 1);
  addLampLine([[1085, -96.2], [1309, -84.2], [1535, -94.0]], 42, -1);
  // Purwokerto Barat — Jl. Panglima Besar Sudirman (east of Tugu), Jl. Stasiun,
  // Jl. Pemuda, Jl. Kober (Stasiun Purwokerto), Jl. Jenderal Sudirman (Pasar Pon) & Jl. Yos Sudarso
  addLampLine([[-1055, -22.2], [-951, -1.8], [-850, 20.5]], 40, -1);
  addLampLine([[-1055, -8.5], [-951, 12.0], [-850, 34.0]], 40, 1);
  addLampLine([[-1318, -56.0], [-1335, -217.0], [-1349, -395.0]], 42, -1);
  addLampLine([[-1330, -439.0], [-1332, -529.0], [-1252, -576.0]], 38, -1);
  addLampLine([[-1309, -547.0], [-1308, -650.0], [-1296, -825.0]], 40, -1);
  addLampLine([[-1625, -60.5], [-1499, -52.5], [-1410, -51.2]], 40, -1);
  addLampLine([[-1625, -45.5], [-1499, -38.5], [-1410, -37.2]], 40, 1);
  addLampLine([[-3180, -322.0], [-2755, -262.0], [-2430, -218.0]], 52, -1);

  // Jl. RA. Wiriatmaja (Jalan Bank, w188867662) between Museum BRI & BRI KC Purwokerto
  const briRoad = (arterialRoads || []).find((r) => isUpgradedBriRoad(r));
  if (briRoad?.p?.length >= 4) {
    const briPoly = compilePolyline(briRoad, 20);
    if (briPoly) {
      const count = Math.max(2, Math.floor(briPoly.totalLen / 44));
      for (let i = 0; i <= count; i++) {
        const d = (i + 0.5) * (briPoly.totalLen / (count + 1));
        const s = samplePolylineDist(briPoly, d);
        for (const sideSign of [-1, 1]) {
          const lx = s.x + Math.cos(s.ang) * (sideSign * 4.4);
          const lz = s.z - Math.sin(s.ang) * (sideSign * 4.4);
          lampPlacements.push({ x: lx, z: lz, rotY: s.ang + sideSign * (Math.PI * 0.5) });
        }
      }
    }
  }

  // Verified major urban intersections: [x, z, rotY (arm +Z over carriageway), isGreen]
  const signalPlacements = [
    // Alun-alun SW & SE corners (Jl. Jend. Soedirman)
    [-542.5, 114.0, 0.22, true],
    [-420.5, 83.5, 0.22, true],
    // Simpang Kebondalem (4-way junction)
    [1058.5, -104.5, -Math.PI * 0.5, false],
    [1057.2, -84.2, Math.PI, true],
    [1041.8, -86.2, Math.PI * 0.5, false],
    [1043.2, -106.2, 0, true],
    // Jl. Jend. Sudirman timur × Jl. MT Haryono
    [1839.2, 384.2, 0, true],
    [1856.2, 384.0, -Math.PI * 0.5, false],
    [1856.2, 400.2, Math.PI, true],
    // Jl. Prof. Dr. Soeharso × Jl. Dr. Soeparno
    [2178.2, -704.2, Math.PI * 0.5, false],
    [2178.8, -717.8, 0, true],
    [2192.2, -703.2, Math.PI, true],
    // Purwokerto Barat — Jl. Stasiun × Jl. Pemuda × Jl. Kober (south of Stasiun Purwokerto)
    [-1338.8, -396.5, Math.PI * 0.5, true],
    [-1351.2, -406.0, -Math.PI * 0.5, false],
    // Purwokerto Barat — Jl. Jenderal Sudirman × Pasar Pon
    [-1492.0, -52.5, 0, true],
    [-1507.5, -38.5, Math.PI, true],
  ];

  const fixturePoleMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.34,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: '#ffca72',
    emissiveIntensity: 0.58,
    roughness: 0.28,
    metalness: 0.02,
  });
  const signalGreenMat = new THREE.MeshStandardMaterial({
    color: '#d4ffe2',
    emissive: '#38e882',
    emissiveIntensity: 1.34,
    roughness: 0.22,
    metalness: 0.02,
  });
  const signalRedMat = new THREE.MeshStandardMaterial({
    color: '#ffd8d0',
    emissive: '#ff4f3b',
    emissiveIntensity: 1.34,
    roughness: 0.22,
    metalness: 0.02,
  });

  const fixtureDummy = new THREE.Object3D();
  if (lampPlacements.length > 0) {
    const lampPoleInst = new THREE.InstancedMesh(buildStreetlampPoleGeo(), fixturePoleMat, lampPlacements.length);
    const lampBulbInst = new THREE.InstancedMesh(buildStreetlampBulbGeo(), lampBulbMat, lampPlacements.length);
    lampPoleInst.name = 'streetscape-pju-poles';
    lampBulbInst.name = 'streetscape-pju-bulbs';
    lampPoleInst.castShadow = false;
    lampPoleInst.receiveShadow = true;
    lampBulbInst.castShadow = false;
    lampBulbInst.receiveShadow = false;
    for (let i = 0; i < lampPlacements.length; i++) {
      const lp = lampPlacements[i];
      const ly = sampler.getTerrainHeight(lp.x, lp.z) + 0.22;
      fixtureDummy.position.set(lp.x, ly, lp.z);
      fixtureDummy.rotation.set(0, lp.rotY, 0);
      fixtureDummy.scale.set(1, 1, 1);
      fixtureDummy.updateMatrix();
      lampPoleInst.setMatrixAt(i, fixtureDummy.matrix);
      lampBulbInst.setMatrixAt(i, fixtureDummy.matrix);
    }
    lampPoleInst.instanceMatrix.needsUpdate = true;
    lampBulbInst.instanceMatrix.needsUpdate = true;
    group.add(lampPoleInst, lampBulbInst);
  }

  const greenSignals = signalPlacements.filter((s) => s[3]);
  const redSignals = signalPlacements.filter((s) => !s[3]);
  if (signalPlacements.length > 0) {
    const sigPoleInst = new THREE.InstancedMesh(buildTrafficSignalPoleGeo(), fixturePoleMat, signalPlacements.length);
    sigPoleInst.name = 'streetscape-traffic-signal-poles';
    sigPoleInst.castShadow = false;
    sigPoleInst.receiveShadow = true;
    for (let i = 0; i < signalPlacements.length; i++) {
      const [sx, sz, sRot] = signalPlacements[i];
      const sy = sampler.getTerrainHeight(sx, sz) + 0.22;
      fixtureDummy.position.set(sx, sy, sz);
      fixtureDummy.rotation.set(0, sRot, 0);
      fixtureDummy.scale.set(1, 1, 1);
      fixtureDummy.updateMatrix();
      sigPoleInst.setMatrixAt(i, fixtureDummy.matrix);
    }
    sigPoleInst.instanceMatrix.needsUpdate = true;
    group.add(sigPoleInst);

    if (greenSignals.length > 0) {
      const sigGreenInst = new THREE.InstancedMesh(buildTrafficSignalLensGeo(4.32), signalGreenMat, greenSignals.length);
      sigGreenInst.name = 'streetscape-traffic-signal-green';
      for (let i = 0; i < greenSignals.length; i++) {
        const [sx, sz, sRot] = greenSignals[i];
        const sy = sampler.getTerrainHeight(sx, sz) + 0.22;
        fixtureDummy.position.set(sx, sy, sz);
        fixtureDummy.rotation.set(0, sRot, 0);
        fixtureDummy.scale.set(1, 1, 1);
        fixtureDummy.updateMatrix();
        sigGreenInst.setMatrixAt(i, fixtureDummy.matrix);
      }
      sigGreenInst.instanceMatrix.needsUpdate = true;
      group.add(sigGreenInst);
    }
    if (redSignals.length > 0) {
      const sigRedInst = new THREE.InstancedMesh(buildTrafficSignalLensGeo(4.92), signalRedMat, redSignals.length);
      sigRedInst.name = 'streetscape-traffic-signal-red';
      for (let i = 0; i < redSignals.length; i++) {
        const [sx, sz, sRot] = redSignals[i];
        const sy = sampler.getTerrainHeight(sx, sz) + 0.22;
        fixtureDummy.position.set(sx, sy, sz);
        fixtureDummy.rotation.set(0, sRot, 0);
        fixtureDummy.scale.set(1, 1, 1);
        fixtureDummy.updateMatrix();
        sigRedInst.setMatrixAt(i, fixtureDummy.matrix);
      }
      sigRedInst.instanceMatrix.needsUpdate = true;
      group.add(sigRedInst);
    }
  }

  function setDuskGlow(nightAmt = 0) {
    const n = Math.max(0, Math.min(1, Number(nightAmt) || 0));
    // Moderate warm PJU bulbs by day (0.58), climbing cleanly above bloom threshold (1.22) at dusk/night (1.68)
    lampBulbMat.emissiveIntensity = 0.58 + n * 1.10;
    // Active traffic-signal LEDs stay gently luminous by day (1.34) and softly brighter at dusk/night (1.70)
    signalGreenMat.emissiveIntensity = 1.34 + n * 0.36;
    signalRedMat.emissiveIntensity = 1.34 + n * 0.36;
  }

  // -------------------------------------------------------------------------
  // 2. Compile Arterial Road & Rail Polylines (constant-speed arc-length)
  // -------------------------------------------------------------------------
  const PWT_TIMUR_CORRIDOR_RE = /soeharso|suharso|soeparno|bambang\s+suprapto|kombas|overste\s+isdiman|d(?:r|okt(?:o|e)r)\.?\s*angka/i;
  const PWT_BARAT_CORRIDOR_RE = /pemuda|kober|stasiun|setasiun|yos\s+sudarso|patimura|wiriatmaja/i;
  const priorityRoads = [];
  const pwbPriorityRoads = [];
  const roadPolys = [];
  const seenRoadIds = new Set();
  const bridgeRoads = bridges.filter((b) => ['trunk', 'primary', 'secondary'].includes(b.c))
    .map((b) => compilePolyline(b, 18)).filter(Boolean);
  for (const r of arterialRoads || []) {
    if (r?.underground) continue;
    if (r?.id === TUGU_ROUNDABOUT_ID || UNDERPASS_ROAD_IDS.has(r?.id)) continue;
    if (r?.id) {
      if (seenRoadIds.has(r.id)) continue;
      seenRoadIds.add(r.id);
    }
    const poly = compilePolyline(r);
    if (!poly || poly.totalLen < 110) continue;
    const isEastSudirman = /sudirman|soedirman/i.test(r?.n || '') && poly.pts.some(([x]) => x > 250);
    const isWestSudirman = /sudirman|soedirman/i.test(r?.n || '') && poly.pts.some(([x]) => x < -650);
    if (PWT_TIMUR_CORRIDOR_RE.test(r?.n || '') || isEastSudirman) {
      priorityRoads.push(poly);
    } else if (PWT_BARAT_CORRIDOR_RE.test(r?.n || '') || isWestSudirman) {
      pwbPriorityRoads.push(poly);
    } else {
      roadPolys.push(poly);
    }
  }
  // Prefer longer urban arterial corridors deterministically while NEVER starving Purwokerto Timur or Barat
  priorityRoads.sort((a, b) => b.totalLen - a.totalLen);
  pwbPriorityRoads.sort((a, b) => b.totalLen - a.totalLen);
  roadPolys.sort((a, b) => b.totalLen - a.totalLen);
  const activeRoads = [...priorityRoads, ...pwbPriorityRoads, ...bridgeRoads, ...roadPolys].slice(0, 84);

  const underpassLoops = [
    compilePolyline(UNDERPASS_LOOP_EW, 100),
    compilePolyline(UNDERPASS_LOOP_WE, 100),
  ].filter(Boolean);

  // Stitch active Cirebon-Kroya double-track through-lines FIRST (excluding yard switches
  // so trains glide smoothly through Stasiun Purwokerto AND over Underpass Jenderal Soedirman!)
  const distinctRail = [...new Map(railLines.filter((r) => !r.underground && r.p?.length >= 4)
    .map((r) => [r.id, r])).values()];
  const activeMainlineWays = distinctRail.filter((r) => /cirebon.*kroya/i.test(r.n || ''));
  const mainlinePolys = [];
  for (const rl of joinRailWays(activeMainlineWays)) {
    const poly = compilePolyline(rl, 400);
    if (poly) mainlinePolys.push(poly);
  }
  const railPolys = mainlinePolys.length > 0 ? mainlinePolys : [];
  if (railPolys.length === 0) {
    for (const rl of joinRailWays(distinctRail)) {
      const poly = compilePolyline(rl);
      if (poly && poly.totalLen >= 220) railPolys.push(poly);
    }
  }
  const stationDistance = (poly) => Math.min(...poly.pts.map(([x, z]) => Math.hypot(x + 1377, z + 547)));
  railPolys.sort((a, b) => (stationDistance(a) > 120) - (stationDistance(b) > 120) || b.totalLen - a.totalLen);
  const mainRail = railPolys[0] || null;
  const secondRail = railPolys[1] || null;

  // -------------------------------------------------------------------------
  // 3. Deterministic Vehicle Fleet (Trans Banyumas, Angkot, Cars, KAI Train)
  // -------------------------------------------------------------------------
  const busItems = [];
  const angkotItems = [];
  const carItems = [];

  if (activeRoads.length > 0) {
    const totalRoadVehicles = Math.min(96, Math.max(36, activeRoads.length * 2));
    const carPalette = ['#ebeae2', '#353c44', '#b84239', '#386c9c', '#8b9299', '#d2a644', '#4e7e67'];
    for (let i = 0; i < totalRoadVehicles; i++) {
      const poly = activeRoads[i % activeRoads.length];
      const rec = {
        poly,
        dist0: rng() * poly.totalLen,
        dir: rng() > 0.5 ? 1 : -1,
        laneOff: 1.75,
      };
      if (i % 8 === 0) {
        busItems.push({ ...rec, speedMps: 8.0 + rng() * 3.5 });
      } else if (i % 4 === 0) {
        angkotItems.push({ ...rec, speedMps: 9.5 + rng() * 4.0 });
      } else {
        carItems.push({
          ...rec,
          speedMps: 11.0 + rng() * 5.5,
          color: carPalette[i % carPalette.length],
        });
      }
    }
    // Guarantee lively Trans Banyumas + Angkot + Cars on Purwokerto Timur priority corridors
    // (Jl. Prof. Dr. Soeharso, Jl. Dr. Soeparno, Jl. Jend. Sudirman timur, Jl. Kombas, Jl. Ovis)
    for (let pIdx = 0; pIdx < Math.min(priorityRoads.length, 10); pIdx++) {
      const poly = priorityRoads[pIdx];
      busItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? 1 : -1,
        laneOff: 1.65,
        speedMps: 8.2 + rng() * 2.8,
      });
      angkotItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? -1 : 1,
        laneOff: 1.65,
        speedMps: 9.6 + rng() * 3.2,
      });
      for (let c = 0; c < 2; c++) {
        carItems.push({
          poly,
          dist0: rng() * poly.totalLen,
          dir: c === 0 ? 1 : -1,
          laneOff: 1.65,
          speedMps: 11.2 + rng() * 4.8,
          color: carPalette[(pIdx * 3 + c) % carPalette.length],
        });
      }
    }
    // Guarantee lively Trans Banyumas + Angkot + Cars on Purwokerto Barat priority corridors
    // (Jl. Sudirman Barat, Jl. Yos Sudarso, Jl. Pemuda, Jl. Kober, Jl. Stasiun, Jl. Patimura)
    for (let pIdx = 0; pIdx < Math.min(pwbPriorityRoads.length, 10); pIdx++) {
      const poly = pwbPriorityRoads[pIdx];
      busItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? 1 : -1,
        laneOff: 1.65,
        speedMps: 8.4 + rng() * 2.6,
      });
      angkotItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? -1 : 1,
        laneOff: 1.65,
        speedMps: 9.8 + rng() * 3.0,
      });
      for (let c = 0; c < 2; c++) {
        carItems.push({
          poly,
          dist0: rng() * poly.totalLen,
          dir: c === 0 ? 1 : -1,
          laneOff: 1.65,
          speedMps: 11.4 + rng() * 4.6,
          color: carPalette[(pIdx * 5 + c + 1) % carPalette.length],
        });
      }
    }
    // Guarantee two-way left-hand-drive flow on Jalan RA. Wiriatmaja / Jalan Bank (w188867662)
    if (briRoad?.p?.length >= 4) {
      const briVehPoly = compilePolyline(briRoad, 20);
      if (briVehPoly) {
        angkotItems.push({ poly: briVehPoly, dist0: briVehPoly.totalLen * 0.25, dir: 1, laneOff: Math.abs(briRoadLaneOffset(1)), speedMps: 9.2 });
        angkotItems.push({ poly: briVehPoly, dist0: briVehPoly.totalLen * 0.72, dir: -1, laneOff: Math.abs(briRoadLaneOffset(-1)), speedMps: 9.0 });
        for (let c = 0; c < 4; c++) {
          const dir = c % 2 === 0 ? 1 : -1;
          carItems.push({
            poly: briVehPoly,
            dist0: briVehPoly.totalLen * ((c * 0.24 + 0.1) % 1),
            dir,
            laneOff: Math.abs(briRoadLaneOffset(dir)),
            speedMps: 10.6 + c * 0.8,
            color: carPalette[(c * 2) % carPalette.length],
          });
        }
      }
    }
    // Continuous one-way vehicles smoothly descending through Underpass Jenderal Soedirman
    for (let uIdx = 0; uIdx < underpassLoops.length; uIdx++) {
      const poly = underpassLoops[uIdx];
      busItems.push({
        poly,
        dist0: poly.totalLen * (0.34 + uIdx * 0.25),
        dir: 1,
        laneOff: 0,
        speedMps: 8.6,
      });
      angkotItems.push({
        poly,
        dist0: poly.totalLen * (0.62 + uIdx * 0.18),
        dir: 1,
        laneOff: 0,
        speedMps: 9.8,
      });
      for (let c = 0; c < 3; c++) {
        carItems.push({
          poly,
          dist0: poly.totalLen * ((c * 0.31 + uIdx * 0.14) % 1),
          dir: 1,
          laneOff: 0,
          speedMps: 11.5 + c * 1.4,
          color: carPalette[(uIdx * 3 + c + 2) % carPalette.length],
        });
      }
    }
  }

  const dummy = new THREE.Object3D();

  const busInst = busItems.length
    ? new THREE.InstancedMesh(
        buildTransBanyumasBusGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.54, metalness: 0.08 }),
        busItems.length
      )
    : null;
  if (busInst) {
    busInst.name = 'vehicles-trans-banyumas';
    busInst.castShadow = true;
    group.add(busInst);
  }

  const angkotInst = angkotItems.length
    ? new THREE.InstancedMesh(
        buildAngkotGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.56, metalness: 0.08 }),
        angkotItems.length
      )
    : null;
  if (angkotInst) {
    angkotInst.name = 'vehicles-angkot-purwokerto';
    angkotInst.castShadow = true;
    group.add(angkotInst);
  }

  const carInst = carItems.length
    ? new THREE.InstancedMesh(
        buildCarGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.52, metalness: 0.08 }),
        carItems.length
      )
    : null;
  if (carInst) {
    carInst.name = 'vehicles-cars';
    carInst.castShadow = true;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < carItems.length; i++) {
      tmpCol.set(carItems[i].color);
      carInst.setColorAt(i, tmpCol);
    }
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    group.add(carInst);
  }

  // Active 5-car KAI passenger train(s) along the double-track Cirebon-Kroya corridor
  // (up to 2 opposing trains = 10 coaches in 1 InstancedMesh; NEVER on disused rails!)
  const trainCarCount = 5;
  const activeTrainRoutes = [mainRail, secondRail].filter(Boolean);
  const totalTrainCars = activeTrainRoutes.length * trainCarCount;
  const trainInst = totalTrainCars > 0
    ? new THREE.InstancedMesh(
        buildKaiTrainCarGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.50, metalness: 0.10 }),
        totalTrainCars
      )
    : null;
  if (trainInst) {
    trainInst.name = 'vehicles-kai-train';
    trainInst.castShadow = true;
    const tCol = new THREE.Color();
    for (let tIdx = 0; tIdx < activeTrainRoutes.length; tIdx++) {
      for (let i = 0; i < trainCarCount; i++) {
        // Classic KAI orange-red locomotive leading 4 crisp silver-white coaches
        tCol.set(i === 0 ? '#d85a2b' : '#edf1f5');
        trainInst.setColorAt(tIdx * trainCarCount + i, tCol);
      }
    }
    if (trainInst.instanceColor) trainInst.instanceColor.needsUpdate = true;
    group.add(trainInst);
  }

  // -------------------------------------------------------------------------
  // 4. Living Animated Pedestrians (2 Draw Calls: figures + contact shadows)
  // -------------------------------------------------------------------------
  const PED_COLORS = [
    '#f2f2ee', '#2b5486', '#c87d2e', '#2e7d52', '#c74b44',
    '#4e8cc2', '#e8d7b4', '#7a2e42', '#d4a63c', '#3c4552',
  ];
  const pedRoutes = [
    // Hub 1: Alun-alun Purwokerto Malioboro perimeter loop & radial plaza walks (~85 peds)
    { count: 55, yLift: 0.56, pts: [[-528, -17], [-424, -17], [-424, 96], [-528, 102], [-528, -17]] },
    { count: 16, yLift: 0.56, pts: [[-528, 18], [-492, 18], [-424, 42]] },
    { count: 14, yLift: 0.56, pts: [[-478, -17], [-478, 66], [-478, 98]] },
    // Hub 2: Jl. Jend. Soedirman sidewalks & Rita SuperMall front drop-off plaza (~65 peds)
    { count: 24, yLift: 0.44, pts: [[-650, 126], [-310, 66]] },
    { count: 22, yLift: 0.44, pts: [[-650, 144], [-310, 84]] },
    { count: 19, yLift: 0.52, pts: [[-518, 130], [-388, 104], [-518, 130]] },
    // Hub 3: Masjid Agung Baitussalam east apron & Pendopo Si Panji forecourt (~30 peds)
    { count: 16, yLift: 0.50, pts: [[-544, -6], [-544, 92]] },
    { count: 14, yLift: 0.50, pts: [[-520, -30], [-430, -30]] },
    // Hub 4: Kampus I UMP Dukuhwaluh (Gate, Masjid, Tower 10F, Auditorium loop, ~60 peds)
    { count: 32, yLift: 0.52, pts: [[4145, -1295], [4280, -1295], [4280, -1195], [4145, -1195], [4145, -1295]] },
    { count: 14, yLift: 0.52, pts: [[4228, -1288], [4228, -1252], [4192, -1218]] },
    { count: 14, yLift: 0.52, pts: [[4165, -1245], [4268, -1245]] },
    // Hub 5: Purwokerto Timur — GOR Satria jogging perimeter & Jl. Prof. Dr. Soeharso sidewalks (~106 peds/joggers)
    {
      count: 26, yLift: 0.34, spread: 0.9,
      pts: [[1560, -768.6], [1686, -761.7], [1778, -753.2], [1883, -741.4], [2050, -725.8], [2180, -715.8]],
    },
    {
      count: 22, yLift: 0.34, spread: 0.9,
      pts: [[1560, -759.8], [1686, -752.9], [1778, -744.4], [1883, -732.6], [2050, -717.0], [2180, -707.0]],
    },
    {
      count: 34, yLift: 0.40, spread: 1.6, speedMin: 1.45, speedSpan: 0.85,
      pts: [[1836, -783], [1769, -788], [1706, -792], [1707, -847], [1723, -979], [1746, -1015], [1778, -1051]],
    },
    {
      count: 24, yLift: 0.40, spread: 1.4, speedMin: 1.35, speedSpan: 0.75,
      pts: [[1686, -758], [1687, -792], [1688, -824], [1708, -955], [1712, -981], [1699, -1021], [1677, -1063], [1676, -1125]],
    },
    // Hub 6: Purwokerto Timur — Jl. Jend. Sudirman timur / Pasar Wage & Simpang Kebondalem sidewalks (~74 peds)
    {
      count: 32, yLift: 0.34, spread: 0.95,
      pts: [[1326, 395.2], [1575, 391.4], [1728, 387.7], [1840, 385.5], [2007, 380.0]],
    },
    {
      count: 24, yLift: 0.34, spread: 0.95,
      pts: [[1326, 408.8], [1575, 405.0], [1728, 401.3], [1848, 399.0], [2007, 393.6]],
    },
    {
      count: 18, yLift: 0.34, spread: 0.9,
      pts: [[1080, -95.5], [1168, -80.1], [1309, -83.5], [1546, -93.3]],
    },
    // Hub 7: Purwokerto Barat — Stasiun Purwokerto (Jl. Kober & Jl. Pemuda east sidewalks + Jl. Stasiun exit) (~68 peds)
    {
      count: 24, yLift: 0.34, spread: 0.9,
      pts: [[-1310.5, -675.0], [-1311.5, -592.0], [-1312.5, -547.0], [-1315.5, -420.0]],
    },
    {
      count: 22, yLift: 0.34, spread: 0.9,
      pts: [[-1331.5, -428.0], [-1333.5, -529.0], [-1318.0, -552.0], [-1252.0, -576.0]],
    },
    {
      count: 22, yLift: 0.34, spread: 0.95,
      pts: [[-1340.5, -395.0], [-1334.5, -310.0], [-1324.0, -184.0], [-1306.5, -56.0]],
    },
    // Hub 8: Purwokerto Barat — Jl. Jenderal Sudirman Barat / Pasar Pon & Jl. Panglima Besar Sudirman (~48 peds)
    {
      count: 26, yLift: 0.34, spread: 0.95,
      pts: [[-1625.0, -60.2], [-1500.0, -52.8], [-1412.0, -51.4]],
    },
    {
      count: 22, yLift: 0.34, spread: 0.95,
      pts: [[-1058.0, -22.8], [-952.0, -2.0], [-850.0, 20.2]],
    },
  ];
  for (const bridge of bridges) {
    if (!bridge.c) continue;
    const main = ['trunk', 'primary', 'secondary', 'tertiary'].includes(bridge.c);
    pedRoutes.push({ path: bridge, count: main ? 3 : 1, yLift: main ? 0.25 : 0.32,
      offset: main ? bridge.w * 0.5 + 0.78 : 0 });
  }

  const pedItems = [];
  for (const rt of pedRoutes) {
    const poly = compilePolyline(rt.path || rt.pts, rt.path ? 2 : 15);
    if (!poly) continue;
    const spread = rt.spread ?? 2.4;
    const speedMin = rt.speedMin ?? 1.1;
    const speedSpan = rt.speedSpan ?? 0.45;
    for (let i = 0; i < rt.count; i++) {
      pedItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        speedMps: speedMin + rng() * speedSpan,
        dir: rng() > 0.5 ? 1 : -1,
        lateralOff: rt.path ? (i % 2 ? -rt.offset : rt.offset) : (rng() - 0.5) * spread,
        phase: rng() * Math.PI * 2,
        yLift: rt.yLift,
        scale: 0.94 + rng() * 0.18,
        color: PED_COLORS[Math.floor(rng() * PED_COLORS.length)],
      });
    }
  }

  const pedInst = pedItems.length
    ? new THREE.InstancedMesh(
        buildPedestrianGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.72 }),
        pedItems.length
      )
    : null;
  const pedShadowGeo = new THREE.CircleGeometry(0.46, 8);
  pedShadowGeo.rotateX(-Math.PI / 2);
  const pedShadowInst = pedItems.length
    ? new THREE.InstancedMesh(
        pedShadowGeo,
        new THREE.MeshBasicMaterial({
          color: '#141918',
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: 0,
          polygonOffsetUnits: -9,
        }),
        pedItems.length
      )
    : null;

  if (pedInst && pedShadowInst) {
    pedInst.name = 'pedestrians-figures';
    pedInst.castShadow = false;
    pedInst.receiveShadow = true;
    pedShadowInst.name = 'pedestrians-shadows';
    const pCol = new THREE.Color();
    for (let i = 0; i < pedItems.length; i++) {
      pCol.set(pedItems[i].color);
      pedInst.setColorAt(i, pCol);
    }
    if (pedInst.instanceColor) pedInst.instanceColor.needsUpdate = true;
    group.add(pedShadowInst);
    group.add(pedInst);
  }

  const VEHICLE_YLIFT = UNDERPASS_LEVELS.vehicleLift;

  function placeRoadFleet(inst, items, elapsedSec) {
    if (!inst) return;
    for (let i = 0; i < items.length; i++) {
      const v = items[i];
      const dist = v.dist0 + elapsedSec * v.speedMps * v.dir;
      const p = samplePolylineDist(v.poly, dist);
      // Left-hand traffic offset (Indonesia drives on the left!)
      const side = v.dir > 0 ? v.laneOff : -v.laneOff;
      let lx = p.x + Math.cos(p.ang) * side;
      let lz = p.z - Math.sin(p.ang) * side;
      // Defensive clearance so zero vehicles ever clip Tugu Gada Rujak Polo fountain basin
      const tdx = lx - TUGU_CENTER[0];
      const tdz = lz - TUGU_CENTER[1];
      const tDist = Math.hypot(tdx, tdz);
      if (tDist > 1e-4 && tDist < 16.8) {
        lx = TUGU_CENTER[0] + (tdx / tDist) * 16.8;
        lz = TUGU_CENTER[1] + (tdz / tDist) * 16.8;
      }
      const depth = getUnderpassTrenchDepth(lx, lz);
      const y = sampler.getTerrainHeight(lx, lz) - depth + VEHICLE_YLIFT;
      dummy.position.set(lx, y, lz);
      dummy.rotation.set(0, p.ang + (v.dir < 0 ? Math.PI : 0), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function updatePedestrians(elapsedSec) {
    if (!pedInst || !pedShadowInst) return;
    for (let i = 0; i < pedItems.length; i++) {
      const ped = pedItems[i];
      const dist = ped.dist0 + elapsedSec * ped.speedMps * ped.dir;
      const p = samplePolylineDist(ped.poly, dist);
      const px = p.x + Math.cos(p.ang) * ped.lateralOff;
      const pz = p.z - Math.sin(p.ang) * ped.lateralOff;
      const baseY = sampler.getTerrainHeight(px, pz) + ped.yLift;
      const bounce = Math.abs(Math.sin(elapsedSec * 7.2 + ped.phase)) * 0.12;
      const sway = Math.sin(elapsedSec * 7.2 + ped.phase) * 0.08;

      dummy.position.set(px, baseY + bounce, pz);
      dummy.rotation.set(0, p.ang + (ped.dir < 0 ? Math.PI : 0), sway);
      dummy.scale.set(ped.scale, ped.scale, ped.scale);
      dummy.updateMatrix();
      pedInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, baseY + 0.03, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(ped.scale, 1, ped.scale);
      dummy.updateMatrix();
      pedShadowInst.setMatrixAt(i, dummy.matrix);
    }
    pedInst.instanceMatrix.needsUpdate = true;
    pedShadowInst.instanceMatrix.needsUpdate = true;
  }

  function updateVehicles(elapsedSec = 0) {
    const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
    placeRoadFleet(busInst, busItems, t);
    placeRoadFleet(angkotInst, angkotItems, t);
    placeRoadFleet(carInst, carItems, t);
    updatePedestrians(t);

    if (trainInst && activeTrainRoutes.length > 0) {
      const carPitch = 18.6;
      for (let tIdx = 0; tIdx < activeTrainRoutes.length; tIdx++) {
        const poly = activeTrainRoutes[tIdx];
        const dir = tIdx === 0 ? 1 : -1;
        // Start Train 0 near Stasiun Purwokerto platforms (~48% along Cirebon-Kroya)
        // and Train 1 approaching Underpass Jenderal Soedirman (~62% along twin track).
        const startFrac = tIdx === 0 ? 0.48 : 0.62;
        const headDist = poly.totalLen * startFrac + t * 14.0 * dir;
        for (let i = 0; i < trainCarCount; i++) {
          const p = samplePolylineDist(poly, headDist - i * carPitch * dir);
          const y = sampler.getTerrainHeight(p.x, p.z) + VEHICLE_YLIFT + 0.06;
          dummy.position.set(p.x, y, p.z);
          dummy.rotation.set(0, p.ang + (dir < 0 ? Math.PI : 0), 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          trainInst.setMatrixAt(tIdx * trainCarCount + i, dummy.matrix);
        }
      }
      trainInst.instanceMatrix.needsUpdate = true;
    }
  }

  // Deterministic frame-0 placement immediately
  updateVehicles(0);

  const vehicleCount = busItems.length + angkotItems.length + carItems.length + totalTrainCars;
  const pedestrianCount = pedItems.length;
  return {
    group,
    updateVehicles,
    setDuskGlow,
    vehicleCount,
    pedestrianCount,
    lampCount: lampPlacements.length,
    signalCount: signalPlacements.length,
  };
}
