import * as THREE from 'three';
import { hashString, mulberry32 } from '../core/math.js';

/**
 * Purwokerto civic streetscape accents & animated transit vehicles:
 *   1. Crisp white zebra crosswalks flush with asphalt on all 4 sides of Alun-alun Purwokerto
 *      (yLift = 0.48 m + polygonOffset).
 *   2. Authentic Purwokerto procedural miniature vehicles grounded cleanly at yLift = 0.38 m:
 *      - Bus Trans Banyumas (blue/white livery)
 *      - Angkot Purwokerto (turquoise/cream)
 *      - Miniature private cars
 *      - 5-car KAI passenger train along the active Stasiun Purwokerto rail line
 *
 * Does NOT duplicate roads, sidewalks, rivers, ballast, or trees (handled across all 6 districts
 * by district-builder.js). ZERO Math.random, ZERO external transit brands.
 */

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
 * Builds crisp Alun-alun zebra crosswalks (yLift = 0.48 m) + deterministic animated
 * Purwokerto vehicles (Trans Banyumas, Angkot, Cars, 5-car KAI train) at yLift = 0.38 m.
 */
export function buildPilotStreetscape(arterialRoads = [], railLines = [], sampler, bridges = []) {
  const group = new THREE.Group();
  group.name = 'pilot-streetscape';
  const rng = mulberry32(hashString('purwokertosim-streetscape-v2'));

  // -------------------------------------------------------------------------
  // 1. Zebra Crosswalks around ALL 4 sides of Alun-alun Purwokerto (yLift = 0.48 m)
  //    Aligned to real OSM bounding streets:
  //    North: Jl. Kabupaten, South: Jl. Jend. Soedirman (-13° slant),
  //    West: Jl. Masjid (Masjid Baitussalam), East: Jl. Pengadilan
  // -------------------------------------------------------------------------
  const cwPos = [];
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
    }
  }

  const cwGeo = new THREE.BufferGeometry();
  cwGeo.setAttribute('position', new THREE.Float32BufferAttribute(cwPos, 3));
  cwGeo.computeVertexNormals();
  const cwMat = new THREE.MeshBasicMaterial({
    color: '#f5f3ec',
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -9,
  });
  const cwMesh = new THREE.Mesh(cwGeo, cwMat);
  cwMesh.name = 'alun-alun-zebra-crosswalks';
  group.add(cwMesh);

  // -------------------------------------------------------------------------
  // 1b. Purwokerto Timur Zebra Crosswalks & Left-Hand Stop Lines (yLift = 0.48 m)
  //     Exact OSM road coordinates & unit tangents (tx, tz) along carriageway:
  //     - Stripes run parallel to traffic (length along tangent) and repeat
  //       across the asphalt width (normal = (-tz, tx)), keeping inside curbs.
  //     - Crisp stop lines on both incoming left-hand approach lanes.
  // -------------------------------------------------------------------------
  const pwtCwPos = [];
  const pushOrientedQuad = (arr, cx, cz, ux, uz, halfLenU, halfLenV, yLift) => {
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
      pushOrientedQuad(pwtCwPos, cx + lx * off, cz + lz * off, tx, tz, sLen * 0.5, halfStripeW, 0.48);
    }
    // Left-hand approach stop lines 2.1 m upstream of crosswalk on both travel directions
    const stopDist = sLen * 0.5 + 2.1;
    const laneHalfW = Math.max(1.2, (rw * 0.5 - 0.65) * 0.5);
    const laneCenterOff = laneHalfW + 0.22;
    // Direction +tangent stops at -stopDist on +left side
    pushOrientedQuad(
      pwtCwPos,
      cx - tx * stopDist + lx * laneCenterOff,
      cz - tz * stopDist + lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
    // Direction -tangent stops at +stopDist on -left side
    pushOrientedQuad(
      pwtCwPos,
      cx + tx * stopDist - lx * laneCenterOff,
      cz + tz * stopDist - lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
  }

  const pwtCwGeo = new THREE.BufferGeometry();
  pwtCwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwtCwPos, 3));
  pwtCwGeo.computeVertexNormals();
  const pwtCwMesh = new THREE.Mesh(pwtCwGeo, cwMat);
  pwtCwMesh.name = 'purwokerto-timur-zebra-crosswalks';
  group.add(pwtCwMesh);

  // -------------------------------------------------------------------------
  // 2. Compile Arterial Road & Rail Polylines (constant-speed arc-length)
  // -------------------------------------------------------------------------
  const PWT_TIMUR_CORRIDOR_RE = /soeharso|suharso|soeparno|bambang\s+suprapto|kombas|overste\s+isdiman|d(?:r|okt(?:o|e)r)\.?\s*angka/i;
  const priorityRoads = [];
  const roadPolys = [];
  const seenRoadIds = new Set();
  const bridgeRoads = bridges.filter((b) => ['trunk', 'primary', 'secondary'].includes(b.c))
    .map((b) => compilePolyline(b, 18)).filter(Boolean);
  for (const r of arterialRoads || []) {
    if (r?.underground) continue;
    if (r?.id) {
      if (seenRoadIds.has(r.id)) continue;
      seenRoadIds.add(r.id);
    }
    const poly = compilePolyline(r);
    if (!poly || poly.totalLen < 110) continue;
    const isEastSudirman = /sudirman|soedirman/i.test(r?.n || '') && poly.pts.some(([x]) => x > 250);
    if (PWT_TIMUR_CORRIDOR_RE.test(r?.n || '') || isEastSudirman) {
      priorityRoads.push(poly);
    } else {
      roadPolys.push(poly);
    }
  }
  // Prefer longer urban arterial corridors deterministically while NEVER starving Purwokerto Timur corridors
  priorityRoads.sort((a, b) => b.totalLen - a.totalLen);
  roadPolys.sort((a, b) => b.totalLen - a.totalLen);
  const activeRoads = [...priorityRoads, ...bridgeRoads, ...roadPolys].slice(0, 64);

  const railPolys = [];
  const distinctRail = [...new Map(railLines.filter((r) => !r.underground && r.p?.length >= 4)
    .map((r) => [r.id, r])).values()];
  for (const rl of joinRailWays(distinctRail)) {
    const poly = compilePolyline(rl);
    if (poly && poly.totalLen >= 220) railPolys.push(poly);
  }
  const stationDistance = (poly) => Math.min(...poly.pts.map(([x, z]) => Math.hypot(x + 1377, z + 547)));
  railPolys.sort((a, b) => (stationDistance(a) > 120) - (stationDistance(b) > 120) || b.totalLen - a.totalLen);
  const mainRail = railPolys[0] || null;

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
  }

  const dummy = new THREE.Object3D();

  const busInst = busItems.length
    ? new THREE.InstancedMesh(
        buildTransBanyumasBusGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.46 }),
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
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.48 }),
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
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.44 }),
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

  // 5-car KAI passenger train along the active rail corridor through Stasiun Purwokerto
  const trainCarCount = 5;
  const trainInst = mainRail
    ? new THREE.InstancedMesh(
        buildKaiTrainCarGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.42 }),
        trainCarCount
      )
    : null;
  if (trainInst) {
    trainInst.name = 'vehicles-kai-train';
    trainInst.castShadow = true;
    const tCol = new THREE.Color();
    for (let i = 0; i < trainCarCount; i++) {
      // Classic KAI orange-red locomotive leading 4 crisp silver-white coaches
      tCol.set(i === 0 ? '#d85a2b' : '#edf1f5');
      trainInst.setColorAt(i, tCol);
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

  const VEHICLE_YLIFT = 0.38; // flush on top of 0.34 m asphalt / rail ballast

  function placeRoadFleet(inst, items, elapsedSec) {
    if (!inst) return;
    for (let i = 0; i < items.length; i++) {
      const v = items[i];
      const dist = v.dist0 + elapsedSec * v.speedMps * v.dir;
      const p = samplePolylineDist(v.poly, dist);
      // Left-hand traffic offset (Indonesia drives on the left!)
      const side = v.dir > 0 ? v.laneOff : -v.laneOff;
      const lx = p.x + Math.cos(p.ang) * side;
      const lz = p.z - Math.sin(p.ang) * side;
      const y = sampler.getTerrainHeight(lx, lz) + VEHICLE_YLIFT;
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

    if (trainInst && mainRail) {
      const headDist = mainRail.totalLen * 0.38 + t * 14.0;
      const carPitch = 18.6;
      for (let i = 0; i < trainCarCount; i++) {
        const p = samplePolylineDist(mainRail, headDist - i * carPitch);
        const y = sampler.getTerrainHeight(p.x, p.z) + VEHICLE_YLIFT;
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, p.ang, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trainInst.setMatrixAt(i, dummy.matrix);
      }
      trainInst.instanceMatrix.needsUpdate = true;
    }
  }

  // Deterministic frame-0 placement immediately
  updateVehicles(0);

  const vehicleCount = busItems.length + angkotItems.length + carItems.length + (trainInst ? trainCarCount : 0);
  const pedestrianCount = pedItems.length;
  return { group, updateVehicles, vehicleCount, pedestrianCount };
}
