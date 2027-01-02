import { buildSouthGerilyaMedian, pushSouthGerilyaPavement, southGerilyaPaintPaths, southGerilyaWalks, trimSouthGerilyaSurface } from './landmarks/simpang-selatan-gerilya.js';
import { buildBungKarnoSidewalk, gerilyaTreeInFrame, trimGerilyaRoad } from './landmarks/jembatan-gerilya-soedirman.js';
import { signalPhase } from '../core/traffic-signals.js';
import * as THREE from 'three';
import { DISTRICT_STYLE, HARDWARE_PROFILE, PALETTE } from '../config.js';
import { optimizeStaticGeometry, wrapSharedGeometry } from '../core/geometry-opt.js';
import { clamp, hashString, mulberry32, pointInFlatRing } from '../core/math.js';
import {
  bridgeSurfacePath,
  BUNG_KARNO_CORRIDOR,
  buildCircularPolylineFlat,
  hasRoadSidewalks,
  koberRoadOffset,
  roadMarkingSpec,
  roadSurfaceWidth,
  roadWidth,
  TUGU_CENTER,
  TUGU_RING_CENTER_R,
  TUGU_RING_INNER_R,
  TUGU_RING_OUTER_R,
  TUGU_RING_SEGMENTS,
  TUGU_ROUNDABOUT_ID,
  TUGU_SIDEWALK_OUTER_R,
} from '../core/road-profile.js';
import { stadiumTrack } from '../core/unsoed-grendeng.js';
import { roadsAroundMakam } from '../core/makam-ragasemangsang.js';
import { getUnderpassTrenchDepth, UNDERPASS_TRENCH_SPINE, UNDERPASS_ROAD_IDS, UNDERPASS_LEVELS, UNDERPASS_LANE_WIDTH } from '../core/underpass-jenderal-soedirman.js';
import {
  BUNDARAN_APPROACH_IDS,
  STRAY_UNDERPASS_CROSSING_ID,
  UNDERPASS_SMOOTH_IDS,
  clipStrayUnderpassCrossing,
  pushSmoothCircularRingRibbon,
  pushSmoothMiteredRibbon,
  computeMiteredRibbonFrames,
  trimPolylineOutsideCircle,
} from '../core/underpass-bundaran-roads.js';
import { buildDistrictChunks } from './building-kit.js';
import { STATION_EXIT_CENTER, STATION_EXIT_NODE, STATION_EXIT_PAVEMENT_RADIUS } from './landmarks/stasiun-purwokerto.js';
import { batchStaticLandmarkGroup } from './landmark-batcher.js';
import { buildUinSaizuPurwokerto, buildUnsoedGrendeng } from './landmarks/outer-landmarks.js';
import { buildBerkohGerilyaLandmarks, buildGatotSubrotoCorridor } from './landmarks/civic-corridor-landmarks.js';

/**
 * 6-Region District Layer & Macro Spine Builder for PurwokertoSim.
 *
 * - Base Spine: toggleable district boundaries, natural slate-teal spine rivers
 *   with dark stone embankments (MeshStandardMaterial + flow UVs), flush spine
 *   arterials & railway.
 * - Per-District Layer:
 *     1. ALL real OSM buildings via 1,000 m spatial chunks (buildDistrictChunks)
 *     2. Flush layered local roads (raised sidewalks, dark asphalt, dashed
 *        centerlines, polygonOffset to sit flush with zero Z-fighting)
 *     3. Flush local waterways with stone embankments & natural riverWater
 *     4. Flush railway ballast & track bed
 *     5. Realistic-scale dense vegetation avoiding buildings/roads/landmarks:
 *        - 3-tier conifer pines (14-26 m) across Baturraden & Gunung Slamet slopes
 *        - 3-lobe broadleaf canopies + trunks (7-13 m) across urban districts,
 *          Dukuhwaluh, and Baturraden valleys.
 *
 * ZERO floating ShapeGeometry landPolys, ZERO Math.random, ZERO shader-patch hooks.
 */

const UNDERPASS_CENTERLINE_FLAT = Object.freeze(UNDERPASS_TRENCH_SPINE.flat());

// Handcrafted Tier A landmark exclusion boxes [x0, z0, x1, z1] so generic trees
// never clip through plazas, stadiums, mosques, rails, roundabouts, or trenches.
const LANDMARK_TREE_EXCLUSIONS = Object.freeze([
  [-548, -26, -408, 114],    // Alun-alun Purwokerto
  [-648, -28, -542, 112],    // Masjid Agung Baitussalam
  [-565, -205, -400, -24],   // Pendopo Si Panji & Kompleks Bupati
  [-545, 116, -368, 234],    // Rita SuperMall
  [-275, 744, 26, 928],     // Teratai, Convention Hall dan DPRD
  [-375, 1005, -318, 1070], // Madhang Maning Park
  [-720, 748, -590, 1030], [-711, 958, -520, 1100], // Kolam retensi
  [-1520, -800, -1350, -255],// Stasiun Purwokerto active rail yard
  [-1480, -688, -1309, -345],// Stasiun Purwokerto complex, east parking & gates
  [-1237, -45, -1192, 0],    // Tugu Gada Rujak Polo fountain basin & roundabout
  [-1375, 130, -1225, 204],  // Underpass Jenderal Soedirman sunken trench & approaches
  [1712, -1005, 1874, -795], // GOR Satria stadium oval (w194870438)
  [1686, -1120, 1778, -1050], // Gedung Sasana Krida Raga Satria (w850612421)
  [1628, -826, 1672, -782],  // Satria Beach Volleyball Arena (w190867771)
  [1736, -1245, 1802, -1195], // GOR Satria Tennis Court North (w190867769)
  [1727, -1192, 1793, -1141], // GOR Satria Tennis Court South (w190867773)
  [1672, -796, 1702, -752],  // GOR Satria Main Gate & western entry apron
  [4195, -1285, 4278, -1210],// Masjid UMP & UMP central core (allows campus perimeter trees!)
  [4217, -1142, 4247, -1090],// UMP Tower w863181568
  [1215, -2142, 1270, -2092],// Rektorat Unsoed w190030574 and entry apron
]);

// --- Geometry Ribbon Helpers (Terrain-Hugging with Subdivision + Metric UVs) ---

function aboveTerrain(x, z, bounds, margin) {
  return !bounds || (x >= bounds[0] + margin && x <= bounds[2] - margin &&
    z >= bounds[1] + margin && z <= bounds[3] - margin);
}

const GERILYA_NORTH_CARRIAGEWAY = 'w449243348';
const GERILYA_MARKING_APPROACHES = new Set(['w997599876','w1001618577','w1102522554']);
const GERILYA_MOUTHS = [[-369.1,2011.2],[-317.3,2016.4],[-270.5,2019.8]];
const GERILYA_MARKING_GAPS = [...GERILYA_MOUTHS,[-311.5,1946.3]];
const outsideGerilyaGaps = (path,centers,radius) => centers.reduce((runs,[x,z]) =>
  runs.flatMap(run=>trimPolylineOutsideCircle(run,x,z,radius)),[path]);

function pushTexturedRibbon(pos, uv, ptsFlat, width, yLift, sampler, uvScale = 20, clipBounds = null, maxSegLen = 36, lateral = 0, yOffsetFn = null, uMaxAt = null) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = width * 0.5;
  let dist = 0;

  for (let i = 0; i < n - 1; i++) {
    const sx0 = ptsFlat[i * 2];
    const sz0 = ptsFlat[i * 2 + 1];
    const sx1 = ptsFlat[(i + 1) * 2];
    const sz1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = sx1 - sx0;
    const dz = sz1 - sz0;
    const totalLen = Math.hypot(dx, dz);
    if (totalLen < 0.2) continue;

    const nx = (-dz / totalLen) * hw;
    const nz = (dx / totalLen) * hw;
    const steps = Math.max(1, Math.ceil(totalLen / maxSegLen));
    const stepLen = totalLen / steps;

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const x0 = sx0 + dx * t0;
      const z0 = sz0 + dz * t0;
      const x1 = sx0 + dx * t1;
      const z1 = sz0 + dz * t1;
      const bounds = clipBounds || sampler.bounds;
      const margin = hw + Math.abs(lateral);
      if (!aboveTerrain(x0, z0, bounds, margin) || !aboveTerrain(x1, z1, bounds, margin)) continue;

      const shiftX = (-dz / totalLen) * lateral;
      const shiftZ = (dx / totalLen) * lateral;
      const ax = x0 + nx + shiftX, az = z0 + nz + shiftZ;
      const bx = x0 - nx + shiftX, bz = z0 - nz + shiftZ;
      const cx = x1 - nx + shiftX, cz = z1 - nz + shiftZ;
      const dxp = x1 + nx + shiftX, dzp = z1 + nz + shiftZ;

      const dy0 = yOffsetFn ? yOffsetFn(x0, z0) : 0;
      const dy1 = yOffsetFn ? yOffsetFn(x1, z1) : 0;
      const ya = sampler.getTerrainHeight(ax, az) + yLift + dy0;
      const yb = sampler.getTerrainHeight(bx, bz) + yLift + dy0;
      const yc = sampler.getTerrainHeight(cx, cz) + yLift + dy1;
      const yd = sampler.getTerrainHeight(dxp, dzp) + yLift + dy1;

      pos.push(ax, ya, az, bx, yb, bz, cx, yc, cz, ax, ya, az, cx, yc, cz, dxp, yd, dzp);
      const v0 = dist / uvScale;
      const v1 = (dist + stepLen) / uvScale;
      const uMax = uMaxAt ? uMaxAt((x0+x1)/2,(z0+z1)/2) : 1;
      uv.push(0, v0, uMax, v0, uMax, v1, 0, v0, uMax, v1, 0, v1);
      dist += stepLen;
    }
  }
}

/**
 * Smooth concentric circular ring ribbon centered on (cx, cz) between innerR and outerR.
 * Used for Bundaran Tugu Gada Rujak Polo (48 segments) so inner curb, asphalt ring,
 * and outer sidewalk curb align seamlessly with zero angular corners.
 */
function pushCircularRingRibbon(pos, uv, cx, cz, innerR, outerR, yLift, sampler, segments = TUGU_RING_SEGMENTS, uvScale = 18) {
  const avgR = (innerR + outerR) * 0.5;
  const stepLen = (Math.PI * 2 * avgR) / segments;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ax = cx + c0 * outerR, az = cz + s0 * outerR;
    const bx = cx + c0 * innerR, bz = cz + s0 * innerR;
    const cxp = cx + c1 * innerR, czp = cz + s1 * innerR;
    const dxp = cx + c1 * outerR, dzp = cz + s1 * outerR;
    const ya = sampler.getTerrainHeight(ax, az) + yLift;
    const yb = sampler.getTerrainHeight(bx, bz) + yLift;
    const yc = sampler.getTerrainHeight(cxp, czp) + yLift;
    const yd = sampler.getTerrainHeight(dxp, dzp) + yLift;
    pos.push(ax, ya, az, bx, yb, bz, cxp, yc, czp, ax, ya, az, cxp, yc, czp, dxp, yd, dzp);
    const v0 = (i * stepLen) / uvScale;
    const v1 = ((i + 1) * stepLen) / uvScale;
    uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
  }
}

/**
 * Raised 3D steel rail profile (top head + both vertical web sides) along a
 * track polyline so Indonesian 1,067 mm Cape-gauge twin steel rails catch
 * crisp Mode Cerah sunlight across station yards & over underpass bridges.
 */
function pushRaisedSteelRail(pos, uv, ptsFlat, width, height, yBase, sampler, maxSegLen = 20, lateral = 0) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = width * 0.5;
  let dist = 0;

  for (let i = 0; i < n - 1; i++) {
    const sx0 = ptsFlat[i * 2];
    const sz0 = ptsFlat[i * 2 + 1];
    const sx1 = ptsFlat[(i + 1) * 2];
    const sz1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = sx1 - sx0;
    const dz = sz1 - sz0;
    const totalLen = Math.hypot(dx, dz);
    if (totalLen < 0.2) continue;

    const ux = dx / totalLen;
    const uz = dz / totalLen;
    const nx = -uz * hw;
    const nz = ux * hw;
    const shiftX = -uz * lateral;
    const shiftZ = ux * lateral;
    const steps = Math.max(1, Math.ceil(totalLen / maxSegLen));
    const stepLen = totalLen / steps;

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const x0 = sx0 + dx * t0 + shiftX;
      const z0 = sz0 + dz * t0 + shiftZ;
      const x1 = sx0 + dx * t1 + shiftX;
      const z1 = sz0 + dz * t1 + shiftZ;
      const margin = hw + Math.abs(lateral) + 0.5;
      if (!aboveTerrain(x0, z0, sampler.bounds, margin) || !aboveTerrain(x1, z1, sampler.bounds, margin)) continue;

      const y0b = sampler.getTerrainHeight(x0, z0) + yBase;
      const y1b = sampler.getTerrainHeight(x1, z1) + yBase;
      const y0t = y0b + height;
      const y1t = y1b + height;

      const ax = x0 + nx, az = z0 + nz;
      const bx = x0 - nx, bz = z0 - nz;
      const cx = x1 - nx, cz = z1 - nz;
      const dxp = x1 + nx, dzp = z1 + nz;

      const v0 = dist / 12;
      const v1 = (dist + stepLen) / 12;

      // Top rail head (+Y)
      pos.push(ax, y0t, az, bx, y0t, bz, cx, y1t, cz, ax, y0t, az, cx, y1t, cz, dxp, y1t, dzp);
      uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
      // Left web face
      pos.push(ax, y0b, az, ax, y0t, az, dxp, y1t, dzp, ax, y0b, az, dxp, y1t, dzp, dxp, y1b, dzp);
      uv.push(0, v0, 0.25, v0, 0.25, v1, 0, v0, 0.25, v1, 0, v1);
      // Right web face
      pos.push(bx, y0t, bz, bx, y0b, bz, cx, y1b, cz, bx, y0t, bz, cx, y1b, cz, cx, y1t, cz);
      uv.push(0.75, v0, 1, v0, 1, v1, 0.75, v0, 1, v1, 0.75, v1);

      dist += stepLen;
    }
  }
}

function ensureCrispTexture(tex, maxAnisotropy = 16) {
  if (!tex) return null;
  const val = Number(maxAnisotropy);
  const aniso = Number.isFinite(val) ? Math.max(1, val) : 16;
  if (
    tex.anisotropy !== aniso ||
    tex.minFilter !== THREE.LinearMipmapLinearFilter ||
    tex.magFilter !== THREE.LinearFilter ||
    !tex.generateMipmaps
  ) {
    tex.anisotropy = aniso;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
  }
  return tex;
}

function pushDashedCenterline(pos, uv, ptsFlat, dashLen, gapLen, lineW, yLift, sampler, yOffsetFn = null, distanceWindow = [0, Infinity]) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = lineW * 0.5;
  const period = dashLen + gapLen;
  if (!(period > 0 && dashLen > 0)) return;
  let acc = 0;

  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2];
    const z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2];
    const z1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.001) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz * hw;
    const nz = ux * hw;

    const kStart = Math.floor(acc / period);
    const kEnd = Math.ceil((acc + len) / period);
    for (let k = kStart; k <= kEnd; k++) {
      const segStart = k * period - acc;
      if (segStart >= len) break;
      const s0 = Math.max(0, segStart, distanceWindow[0] - acc);
      const s1 = Math.min(len, segStart + dashLen, distanceWindow[1] - acc);
      const sLen = s1 - s0;
      if (sLen > 0.01) {
        const sx = x0 + ux * s0;
        const sz = z0 + uz * s0;
        const ex = x0 + ux * s1;
        const ez = z0 + uz * s1;
        if (aboveTerrain(sx, sz, sampler.bounds, hw) && aboveTerrain(ex, ez, sampler.bounds, hw)) {
          const y0 = sampler.getTerrainHeight(sx, sz) + yLift + (yOffsetFn ? yOffsetFn(sx, sz) : 0);
          const y1 = sampler.getTerrainHeight(ex, ez) + yLift + (yOffsetFn ? yOffsetFn(ex, ez) : 0);
          pos.push(
            sx + nx, y0, sz + nz, sx - nx, y0, sz - nz, ex - nx, y1, ez - nz,
            sx + nx, y0, sz + nz, ex - nx, y1, ez - nz, ex + nx, y1, ez + nz
          );
          if (uv) {
            const v1 = sLen / 3.0;
            uv.push(0, 0, 1, 0, 1, v1, 0, 0, 1, v1, 0, v1);
          }
        }
      }
    }
    acc += len;
  }
}

// Cut after the last affected bend on each OSM approach. The fourth arm is the exit driveway.
const STATION_EXIT_ORIGIN = new THREE.Vector2(...STATION_EXIT_NODE);
const STATION_EXIT_APPROACHES = new Map([
  ['w188868280', { segment: 0, cutAfter: 21, paintFrom: 17.5, lift: 0.42 }],
  ['w190400092', { segment: 3, cutAfter: 7, paintFrom: 14, lift: 0.42 }],
  ['w778730746', { segment: 4, cutAfter: 6, paintFrom: 16, lift: 0.34 }],
  ['w211570895', { segment: 0, cutAfter: 12, paintFrom: 0, lift: 0.28 }],
]);

export function stationExitApproach(road) {
  const settings = STATION_EXIT_APPROACHES.get(road.id);
  if (!settings) return null;
  const isStart = road.p[0] === STATION_EXIT_NODE[0] && road.p[1] === STATION_EXIT_NODE[1];
  const isEnd = road.p.at(-2) === STATION_EXIT_NODE[0] && road.p.at(-1) === STATION_EXIT_NODE[1];
  if (!isStart && !isEnd) return null;

  const points = stationPathPoints(road.p);
  if (isEnd) points.reverse();
  const a = points[settings.segment];
  const b = points[settings.segment + 1];
  if (!b || a.distanceTo(b) <= settings.cutAfter) return null;
  const cut = a.clone().lerp(b, settings.cutAfter / a.distanceTo(b));
  const local = [...points.slice(0, settings.segment + 1), cut];
  const patch = smoothStationApproach(local, roadWidth(road));
  const tail = [cut, ...points.slice(settings.segment + 1)];
  const outside = (isEnd ? tail.slice().reverse() : tail).flatMap(({ x, y }) => [x, y]);
  return { ...settings, road, isEnd, points, patch, tail, outside };
}

function stationPathPoints(path) {
  const points = [];
  for (let i = 0; i < path.length; i += 2) points.push(new THREE.Vector2(path[i], path[i + 1]));
  return points;
}

function smoothStationApproach(points, width) {
  const smoothed = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = points.slice(i - 1, i + 2);
    const left = a.distanceTo(b);
    const right = c.distanceTo(b);
    const trim = Math.min(width * 0.72, left * 0.42, right * 0.42);
    const curve = new THREE.QuadraticBezierCurve(b.clone().lerp(a, trim / left), b, b.clone().lerp(c, trim / right));
    smoothed.push(...curve.getPoints(8));
  }
  return [...smoothed, points.at(-1)];
}

export function trimStationPath(points, distance) {
  for (let i = 1; i < points.length; i++) {
    const length = points[i - 1].distanceTo(points[i]);
    if (distance < length) return [points[i - 1].clone().lerp(points[i], distance / length), ...points.slice(i)];
    distance -= length;
  }
  return [points.at(-1)];
}

export function stationOffsetPath(points, offset) {
  const normals = points.slice(1).map((p, i) => {
    const direction = p.clone().sub(points[i]).normalize();
    return new THREE.Vector2(-direction.y, direction.x);
  });
  return points.map((p, i) => {
    const before = normals[Math.max(0, i - 1)];
    const after = normals[Math.min(i, normals.length - 1)];
    const miter = before.clone().add(after).normalize();
    return p.clone().addScaledVector(miter, offset / Math.max(0.5, miter.dot(after)));
  });
}

// Join the two curb edges where their offset OSM approaches meet.
function stationJoinEdges(a, b) {
  for (let i = 0; i < a.length - 1; i++) {
    const u = a[i + 1].clone().sub(a[i]);
    for (let j = 0; j < b.length - 1; j++) {
      const v = b[j + 1].clone().sub(b[j]);
      const cross = u.cross(v);
      if (Math.abs(cross) < 1e-7) continue;
      const delta = b[j].clone().sub(a[i]);
      const t = delta.cross(v) / cross;
      const s = delta.cross(u) / cross;
      if (t < 0 || t > 1 || s < 0 || s > 1) continue;
      const joint = a[i].clone().addScaledVector(u, t);
      const left = trimStationPath([joint, ...a.slice(i + 1)], 4.25);
      const right = trimStationPath([joint, ...b.slice(j + 1)], 4.25);
      const curve = new THREE.QuadraticBezierCurve(left[0], joint, right[0]);
      return [...left.slice(1).reverse(), ...curve.getPoints(10), ...right.slice(1)];
    }
  }
  const gap = a[0].distanceTo(b[0]);
  if (gap < 1e-6) return [...a.slice(1).reverse(), a[0], ...b.slice(1)];
  const start = a[0].clone().lerp(a[1], Math.min(gap * 1.5 / a[0].distanceTo(a[1]), 0.45));
  const end = b[0].clone().lerp(b[1], Math.min(gap * 1.5 / b[0].distanceTo(b[1]), 0.45));
  const control = a[0].distanceTo(STATION_EXIT_ORIGIN) >= b[0].distanceTo(STATION_EXIT_ORIGIN) ? a[0] : b[0];
  return [...a.slice(1).reverse(), ...new THREE.QuadraticBezierCurve(start, control, end).getPoints(5), ...b.slice(1)];
}

function stationJunctionTriangles(vertices) {
  const contour = vertices.filter((p, i) => p.distanceToSquared(vertices[(i + 1) % vertices.length]) > 1e-10);
  return THREE.ShapeUtils.triangulateShape(contour, []).flatMap((face) => {
    const [a, b, c] = face.map((i) => contour[i]);
    const signedArea = b.clone().sub(a).cross(c.clone().sub(a));
    if (Math.abs(signedArea) < 1e-8) return [];
    return [signedArea > 0 ? [a, c, b] : [a, b, c]];
  });
}

function stationClipOutside(polygons, triangle) {
  return polygons.flatMap((polygon) => {
    // Keep the pieces outside each clockwise edge, then discard the intersection.
    const pieces = [];
    let remaining = polygon;
    for (let i = 0; i < 3 && remaining.length >= 3; i++) {
      const a = triangle[i];
      const direction = triangle[(i + 1) % 3].clone().sub(a);
      const distances = remaining.map((point) => direction.cross(point.clone().sub(a)));
      if (distances.every((d) => d >= -1e-8)) return [polygon];
      if (distances.every((d) => d <= 1e-8)) continue;
      const inner = [];
      const outer = [];
      for (let j = 0; j < remaining.length; j++) {
        const previous = (j + remaining.length - 1) % remaining.length;
        const d0 = distances[previous];
        const d1 = distances[j];
        if ((d0 < -1e-8 && d1 > 1e-8) || (d0 > 1e-8 && d1 < -1e-8)) {
          const cut = remaining[previous].clone().lerp(remaining[j], d0 / (d0 - d1));
          inner.push(cut);
          outer.push(cut);
        }
        if (d1 <= 1e-8) inner.push(remaining[j]);
        if (d1 >= -1e-8) outer.push(remaining[j]);
      }
      if (outer.length >= 3) pieces.push(outer);
      remaining = inner;
    }
    if (remaining.length < 3) return [polygon];
    const origin = remaining[0];
    const area = remaining.reduce((sum, point, i) =>
      sum + point.clone().sub(origin).cross(remaining[(i + 1) % remaining.length].clone().sub(origin)), 0);
    return Math.abs(area) > 1e-8 ? pieces : [polygon];
  });
}

function pushStationJunctionFaces(pos, uv, triangles, height, sampler, scale, asphaltRange) {
  for (const face of triangles) {
    for (const p of face) {
      pos.push(p.x, sampler.getTerrainHeight(p.x, p.y) + height(p), p.y);
      const u = asphaltRange ? 0.12 + 0.76 * (p.x - asphaltRange[0]) / (asphaltRange[1] - asphaltRange[0])
        : (p.x - STATION_EXIT_CENTER[0]) / scale;
      uv.push(u, (p.y - STATION_EXIT_CENTER[1]) / scale);
    }
  }
}

function pushStationExitJunction(approaches, sampler, majorPos, majorUv, sidewalkPos, sidewalkUv) {
  const legs = [...approaches.values()].sort((a, b) =>
    a.patch[1].clone().sub(a.patch[0]).angle() - b.patch[1].clone().sub(b.patch[0]).angle());
  const pavement = [];
  const sidewalkCandidates = [];
  const roadHeights = new Map();
  for (let i = 0; i < legs.length; i++) {
    const a = legs[i];
    const b = legs[(i + 1) % legs.length];
    const inner = stationJoinEdges(
      stationOffsetPath(a.patch, roadWidth(a.road) / 2),
      stationOffsetPath(b.patch, -roadWidth(b.road) / 2),
    );
    pavement.push(...inner);
    roadHeights.set(inner[0], a.lift);
    roadHeights.set(inner.at(-1), b.lift);
    const body = roadWidth(a.road) / 2;
    const shoulder = roadSurfaceWidth(a.road) / 2;
    if (shoulder > body) {
      for (const side of [-1, 1]) {
        const outer = stationOffsetPath(a.patch, side * shoulder);
        const edge = stationOffsetPath(a.patch, side * body);
        sidewalkCandidates.push(...stationJunctionTriangles([...outer, ...edge.reverse()]));
      }
    }
  }

  const asphalt = stationJunctionTriangles(pavement);
  // Carry the outer sweep of the turning vehicles across the mouths without stacking asphalt.
  const hub = Array.from({ length: 56 }, (_, i) => {
    const angle = i * Math.PI / 28;
    return new THREE.Vector2(
      STATION_EXIT_CENTER[0] + Math.cos(angle) * STATION_EXIT_PAVEMENT_RADIUS,
      STATION_EXIT_CENTER[1] + Math.sin(angle) * STATION_EXIT_PAVEMENT_RADIUS,
    );
  });
  const extraPavement = asphalt.reduce(stationClipOutside, stationJunctionTriangles(hub));
  asphalt.push(...extraPavement.flatMap(stationJunctionTriangles));
  const sidewalk = [];
  for (const seed of sidewalkCandidates) {
    const outsideRoad = asphalt.reduce(stationClipOutside, [seed]);
    const outsidePavement = sidewalk.reduce(stationClipOutside, outsideRoad);
    sidewalk.push(...outsidePavement.flatMap(stationJunctionTriangles));
  }
  // The road atlas has painted shoulders. Sample only the unpainted interior of the texture in this junction.
  const xs = pavement.map((point) => point.x);
  const asphaltRange = [Math.min(...xs), Math.max(...xs)];
  pushStationJunctionFaces(majorPos, majorUv, asphalt, (p) => roadHeights.get(p) ?? 0.42, sampler, 18, asphaltRange);
  pushStationJunctionFaces(sidewalkPos, sidewalkUv, sidewalk, () => 0.22, sampler, 14);
}

function stationExitPaint(approach, sampler, pos, uv, koberY) {
  const { road, points, patch, tail, outside, paintFrom, isEnd } = approach;
  const mark = roadMarkingSpec(road);
  const length = (p) => p.slice(1).reduce((sum, point, i) => sum + point.distanceTo(p[i]), 0);
  const outsideStart = length(points) - length(tail);
  const distances = isEnd ? [0, length(tail)] : [outsideStart, Infinity];
  pushDashedCenterline(pos, uv, road.p, mark.dashLen, mark.gapLen, mark.lineW, 0.44, sampler, koberY, distances);
  const localPaint = trimStationPath(patch, paintFrom).flatMap(({ x, y }) => [x, y]);
  pushDashedCenterline(pos, uv, localPaint, mark.dashLen, mark.gapLen, mark.lineW, 0.44, sampler);
  if (!mark.shoulderLines) return;

  for (const side of [-1, 1]) {
    pushTexturedRibbon(pos, uv, outside, mark.edgeWidth, 0.44, sampler, 12, null, 34, side * mark.edgeOffset);
    const edge = stationOffsetPath(patch, side * mark.edgeOffset);
    let travelled = 0;
    const visible = [];
    for (let i = 1; i < patch.length; i++) {
      const segment = patch[i].distanceTo(patch[i - 1]);
      if (travelled < paintFrom && travelled + segment >= paintFrom) {
        visible.push(edge[i - 1].clone().lerp(edge[i], (paintFrom - travelled) / segment));
      }
      travelled += segment;
      if (travelled > paintFrom) visible.push(edge[i]);
    }
    pushTexturedRibbon(pos, uv, visible.flatMap(({ x, y }) => [x, y]), mark.edgeWidth, 0.44, sampler, 12);
  }
}

function makeRibbonMesh(pos, uv, mat, name, receiveShadow = true) {
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv && uv.length) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.receiveShadow = receiveShadow;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

function makeLineGroup(ringsFlat, colorHex, yOffset, sampler) {
  const grp = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
  for (const flat of ringsFlat) {
    const pts = [];
    const n = Math.floor(flat.length / 2);
    for (let i = 0; i < n; i++) {
      const x = flat[i * 2];
      const z = flat[i * 2 + 1];
      pts.push(new THREE.Vector3(x, sampler.getTerrainHeight(x, z) + yOffset, z));
    }
    if (pts.length >= 2) {
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      grp.add(new THREE.Line(g, mat));
    }
  }
  return grp;
}

// --- Shared Merged Procedural Tree Geometries (With Baked Underside AO) ---

function mergeIndexedPartsWithAO(parts, minY, maxY, minAO = 0.50, maxAO = 1.05) {
  const pos = [];
  const norm = [];
  const col = [];
  const spanY = Math.max(0.01, maxY - minY);

  for (const geo of parts) {
    const nonIdx = geo.index ? geo.toNonIndexed() : geo;
    nonIdx.computeVertexNormals();
    const p = nonIdx.attributes.position;
    const nm = nonIdx.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      pos.push(vx, vy, vz);
      norm.push(nm.getX(i), nm.getY(i), nm.getZ(i));
      const t = clamp((vy - minY) / spanY, 0, 1);
      // Combine vertical gradient AO + strong upward-normal sunlit catchlight
      const upBoost = clamp(nm.getY(i) * 0.24, -0.06, 0.24);
      const ao = clamp(minAO + t * (maxAO - minAO) + upBoost, 0.52, 1.16);
      col.push(ao, ao, ao);
    }
    if (nonIdx !== geo) nonIdx.dispose();
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

let _cachedPineGeo = null;
let _cachedBroadleafVariants = null;
let _cachedBroadleafFarVariants = null;
let _cachedBroadleafTrunkGeo = null;
let _cachedShrubGeo = null;

/**
 * Deterministically perturbs an organic foliage puff so crowns read as natural
 * layered tropical foliage rather than uniform spheres / bubblegum balls.
 */
function makeFoliagePuff(radius, sx, sy, sz, tx, ty, tz, seed, detail = 1) {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i);
    const vy = p.getY(i);
    const vz = p.getZ(i);
    const w1 = Math.sin(vx * 1.45 + seed * 1.7 + vz * 1.15);
    const w2 = Math.cos(vy * 1.85 - seed * 2.3 + vx * 0.9);
    const jitter = 0.86 + (w1 * 0.11 + w2 * 0.08);
    // Slightly flatten underside of each crown pad like real tropical leaf layers
    const flatY = vy < 0 ? vy * 0.72 : vy * 1.06;
    p.setXYZ(i, vx * sx * jitter + tx, flatY * sy * jitter + ty, vz * sz * jitter + tz);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * 3-tier conifer pine geometry at true scale (base height ~18.5 m, base radius ~4.8 m).
 * Scaled 0.82..1.50 per instance -> 15-28 m tall, dense lush forest silhouettes.
 */
function getPineGeometry() {
  if (_cachedPineGeo) return _cachedPineGeo;
  const stem = new THREE.CylinderGeometry(0.65, 1.1, 5.2, 5);
  stem.translate(0, 1.8, 0);
  const tier1 = new THREE.ConeGeometry(5.1, 8.4, 7, 1, false);
  tier1.translate(0, 5.8, 0);
  const tier2 = new THREE.ConeGeometry(3.95, 7.8, 7, 1, false);
  tier2.rotateY(0.45);
  tier2.translate(0, 10.4, 0);
  const tier3 = new THREE.ConeGeometry(2.6, 6.6, 7, 1, false);
  tier3.rotateY(0.9);
  tier3.translate(0, 14.8, 0);
  _cachedPineGeo = mergeIndexedPartsWithAO([stem, tier1, tier2, tier3], 0.0, 18.0, 0.56, 1.10);
  return _cachedPineGeo;
}

/**
 * Three distinct asymmetric multi-crown tropical broadleaf silhouettes:
 *   0. Angsana / Trembesi — wide layered umbrella shade canopy
 *   1. Ketapang — 3-tier horizontal pagoda foliage whorls
 *   2. Beringin — dense irregular multi-lobe banyan crown
 */
export function getBroadleafCanopyVariants() {
  if (_cachedBroadleafVariants) return _cachedBroadleafVariants;

  // Variant 0: Angsana / Trembesi wide spreading layered umbrella crown
  const angsanaParts = [
    makeFoliagePuff(3.2, 1.48, 0.56, 1.32, 0.1, 6.3, -0.1, 1.1, 1),
    makeFoliagePuff(2.5, 1.34, 0.58, 1.18, 2.3, 6.8, 1.4, 2.3, 1),
    makeFoliagePuff(2.4, 1.28, 0.56, 1.24, -2.2, 6.6, -1.2, 3.7, 1),
    makeFoliagePuff(2.2, 1.22, 0.62, 1.16, -1.4, 7.6, 1.7, 4.9, 1),
    makeFoliagePuff(2.3, 1.24, 0.68, 1.18, 1.2, 8.2, -1.3, 6.1, 1),
    makeFoliagePuff(2.1, 1.18, 0.72, 1.12, 0.0, 8.9, 0.3, 7.4, 1),
  ];
  const angsanaGeo = mergeIndexedPartsWithAO(angsanaParts, 4.4, 10.6, 0.54, 1.16);

  // Variant 1: Ketapang tiered pagoda horizontal whorls
  const ketapangParts = [
    makeFoliagePuff(3.3, 1.42, 0.42, 1.38, 0.0, 5.2, 0.0, 11.2, 1),
    makeFoliagePuff(2.1, 1.25, 0.44, 1.18, 2.1, 5.4, -1.0, 12.6, 1),
    makeFoliagePuff(2.6, 1.32, 0.44, 1.26, -0.5, 7.2, 0.4, 13.9, 1),
    makeFoliagePuff(1.9, 1.18, 0.48, 1.15, 1.4, 7.5, 1.1, 15.1, 1),
    makeFoliagePuff(1.9, 1.16, 0.54, 1.12, 0.2, 9.2, -0.3, 16.5, 1),
  ];
  const ketapangGeo = mergeIndexedPartsWithAO(ketapangParts, 4.0, 10.6, 0.56, 1.16);

  // Variant 2: Beringin dense deep multi-crown cluster
  const beringinParts = [
    makeFoliagePuff(3.1, 1.22, 0.84, 1.18, 0.0, 6.8, 0.0, 21.3, 1),
    makeFoliagePuff(2.5, 1.18, 0.78, 1.12, 2.2, 6.0, 1.1, 22.8, 1),
    makeFoliagePuff(2.4, 1.16, 0.80, 1.22, -2.1, 6.2, -1.3, 24.1, 1),
    makeFoliagePuff(2.1, 1.15, 0.76, 1.10, -1.6, 5.9, 1.8, 25.4, 1),
    makeFoliagePuff(2.2, 1.12, 0.82, 1.16, 1.5, 8.2, -1.1, 26.7, 1),
    makeFoliagePuff(2.0, 1.14, 0.86, 1.08, -0.7, 8.9, 0.7, 28.0, 1),
  ];
  const beringinGeo = mergeIndexedPartsWithAO(beringinParts, 4.0, 10.9, 0.52, 1.16);

  _cachedBroadleafVariants = [angsanaGeo, ketapangGeo, beringinGeo];
  return _cachedBroadleafVariants;
}

/**
 * Lightweight far/overview tropical broadleaf silhouettes matching the near
 * variants' scale, height, spread, and vertex-color AO using 3 detail=0 puffs
 * (60 triangles per tree vs 400-480 near — ~7-8x reduction).
 */
export function getBroadleafCanopyFarVariants() {
  if (_cachedBroadleafFarVariants) return _cachedBroadleafFarVariants;

  // Variant 0: Angsana / Trembesi wide layered umbrella crown (3 x 20 = 60 tris)
  const angsanaFarParts = [
    makeFoliagePuff(3.3, 1.52, 0.56, 1.36, 0.1, 6.4, -0.1, 1.1, 0),
    makeFoliagePuff(2.7, 1.38, 0.58, 1.24, 2.2, 6.9, 1.3, 2.3, 0),
    makeFoliagePuff(2.6, 1.30, 0.64, 1.22, -1.6, 8.2, -0.5, 4.9, 0),
  ];
  const angsanaFarGeo = mergeIndexedPartsWithAO(angsanaFarParts, 4.4, 10.6, 0.54, 1.16);

  // Variant 1: Ketapang 3-tier horizontal pagoda whorls (3 x 20 = 60 tris)
  const ketapangFarParts = [
    makeFoliagePuff(3.4, 1.46, 0.44, 1.40, 0.1, 5.3, 0.0, 11.2, 0),
    makeFoliagePuff(2.7, 1.34, 0.46, 1.28, -0.4, 7.3, 0.4, 13.9, 0),
    makeFoliagePuff(2.0, 1.20, 0.54, 1.15, 0.2, 9.2, -0.3, 16.5, 0),
  ];
  const ketapangFarGeo = mergeIndexedPartsWithAO(ketapangFarParts, 4.0, 10.6, 0.56, 1.16);

  // Variant 2: Beringin dense irregular multi-lobe crown (3 x 20 = 60 tris)
  const beringinFarParts = [
    makeFoliagePuff(3.3, 1.28, 0.84, 1.22, 0.0, 6.7, 0.0, 21.3, 0),
    makeFoliagePuff(2.7, 1.20, 0.78, 1.18, 2.0, 6.3, 1.0, 22.8, 0),
    makeFoliagePuff(2.6, 1.18, 0.84, 1.20, -1.2, 8.3, -0.7, 26.7, 0),
  ];
  const beringinFarGeo = mergeIndexedPartsWithAO(beringinFarParts, 4.0, 10.9, 0.52, 1.16);

  _cachedBroadleafFarVariants = [angsanaFarGeo, ketapangFarGeo, beringinFarGeo];
  return _cachedBroadleafFarVariants;
}

function getBroadleafTrunkGeometry() {
  if (_cachedBroadleafTrunkGeo) return _cachedBroadleafTrunkGeo;
  const stem = new THREE.CylinderGeometry(0.30, 0.54, 5.4, 5);
  stem.translate(0, 2.5, 0);
  const limbA = new THREE.CylinderGeometry(0.14, 0.24, 2.5, 4);
  limbA.rotateZ(-0.55);
  limbA.rotateY(0.4);
  limbA.translate(0.75, 4.9, 0.3);
  const limbB = new THREE.CylinderGeometry(0.14, 0.22, 2.3, 4);
  limbB.rotateZ(0.52);
  limbB.rotateY(-0.6);
  limbB.translate(-0.7, 4.7, -0.35);
  _cachedBroadleafTrunkGeo = mergeIndexedPartsWithAO([stem, limbA, limbB], 0.0, 6.2, 0.68, 1.0);
  return _cachedBroadleafTrunkGeo;
}

/**
 * Low irregular multi-tuft understory shrub cluster (height ~3.2 m) for yards & park edges.
 */
function getShrubGeometry() {
  if (_cachedShrubGeo) return _cachedShrubGeo;
  const p1 = makeFoliagePuff(1.65, 1.26, 0.74, 1.18, 0.0, 1.25, 0.0, 31.1, 0);
  const p2 = makeFoliagePuff(1.35, 1.18, 0.68, 1.12, 1.4, 1.05, 0.75, 32.7, 0);
  const p3 = makeFoliagePuff(1.25, 1.15, 0.72, 1.16, -1.25, 1.0, -0.65, 34.3, 0);
  const p4 = makeFoliagePuff(1.05, 1.12, 0.78, 1.08, 0.3, 1.85, -0.4, 35.9, 0);
  _cachedShrubGeo = mergeIndexedPartsWithAO([p1, p2, p3, p4], 0.0, 3.0, 0.58, 1.14);
  return _cachedShrubGeo;
}

// --- Fast Integer-Key Spatial Hash Grid for Tree Clearance ---

export function buildSpatialExclusionGrid(districtData, cellSize = 10) {
  const occupied = new Set();
  const markCell = (gx, gz) => {
    occupied.add((gx + 32768) * 65536 + (gz + 32768));
  };
  const markBox = (x0, z0, x1, z1) => {
    const gx0 = Math.floor(x0 / cellSize);
    const gx1 = Math.floor(x1 / cellSize);
    const gz0 = Math.floor(z0 / cellSize);
    const gz1 = Math.floor(z1 / cellSize);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) markCell(gx, gz);
    }
  };
  const markPolyline = (ptsFlat, radius, stepM = 6) => {
    const n = Math.floor(ptsFlat.length / 2);
    for (let i = 0; i < n - 1; i++) {
      const x0 = ptsFlat[i * 2];
      const z0 = ptsFlat[i * 2 + 1];
      const x1 = ptsFlat[(i + 1) * 2];
      const z1 = ptsFlat[(i + 1) * 2 + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(len / stepM));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        markBox(px - radius, pz - radius, px + radius, pz + radius);
      }
    }
  };

  // Exclude all buildings (footprint bbox + 2.6 m setback to prevent canopy/trunk clipping)
  for (const b of districtData.buildings || []) {
    if (!b.r || b.r.length < 6) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let k = 0; k < b.r.length; k += 2) {
      const rx = b.r[k], rz = b.r[k + 1];
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (rz < minZ) minZ = rz;
      if (rz > maxZ) maxZ = rz;
    }
    markBox(minX - 2.6, minZ - 2.6, maxX + 2.6, maxZ + 2.6);
  }

  // Exclude all roads
  for (const r of districtData.roads || []) {
    if (r.underground || !r.p || r.p.length < 4) continue;
    const hw = (r.w || 5) * 0.5 + 2.2;
    markPolyline(r.p, hw, 4);
  }

  // Exclude waterways & rails
  for (const wt of districtData.waterways || []) {
    if (!wt.p || wt.p.length < 4) continue;
    markPolyline(wt.p, (wt.w || 5) * 0.5 + 1.8, 5);
  }
  for (const rl of districtData.rails || []) {
    if (rl.underground || !rl.p || rl.p.length < 4) continue;
    markPolyline(rl.p, 5.6, 5);
  }

  // Exclude Underpass Jenderal Soedirman curved trench corridor (halfWidth = 12 m)
  markPolyline(UNDERPASS_CENTERLINE_FLAT, 12.0, 4);

  // Exclude Tier A landmark compounds
  for (const [ex0, ez0, ex1, ez1] of LANDMARK_TREE_EXCLUSIONS) {
    markBox(ex0, ez0, ex1, ez1);
  }

  return (x, z) => {
    const tdx = x - TUGU_CENTER[0];
    const tdz = z - TUGU_CENTER[1];
    if (tdx * tdx + tdz * tdz < 22.5 * 22.5) return true;
    const gx = Math.floor(x / cellSize);
    const gz = Math.floor(z / cellSize);
    return occupied.has((gx + 32768) * 65536 + (gz + 32768));
  };
}

// --- Public API 1: Base Spine Network (Boundaries + Natural Rivers + Spine Arterials) ---

export function buildBaseSpineGroup(worldIndex, sampler, textures, mode = 'ilustrasi') {
  // Defensive compatibility if textures omitted and mode passed as 3rd arg
  if (typeof textures === 'string') {
    mode = textures;
    textures = null;
  }
  const pal = PALETTE[mode] || PALETTE.ilustrasi;
  const group = new THREE.Group();
  group.name = 'base-spine-network';

  const boundaryGroup = new THREE.Group();
  boundaryGroup.name = 'district-boundaries';
  const districtBorderGroups = {};
  const districtTintMeshes = {};

  const clip = sampler.bounds;
  for (const d of worldIndex.districts || []) {
    const style = DISTRICT_STYLE[d.slug] || { border: '#444444' };
    const borderGrp = makeLineGroup(d.boundary, style.border, 6.0, sampler);
    borderGrp.name = `border-${d.slug}`;
    const haloGrp = makeLineGroup(d.boundary, '#ffffff', 4.8, sampler);
    const wrap = new THREE.Group();
    wrap.add(haloGrp);
    wrap.add(borderGrp);
    boundaryGroup.add(wrap);
    districtBorderGroups[d.slug] = wrap;
  }
  group.add(boundaryGroup);

  const maxAniso = textures?.maxAnisotropy || 16;
  const isIlus = mode === 'ilustrasi';
  const arterialTex = ensureCrispTexture(textures?.roadMajor || textures?.asphalt || null, maxAniso);

  // Flush spine arterial roads (trunk, primary, secondary)
  const underpassYFn = (x, z) => -getUnderpassTrenchDepth(x, z);
  const arterialPos = [];
  const arterialUv = [];
  for (const r of worldIndex.spine?.roads || []) {
    if (r.underground) continue;
    if (UNDERPASS_SMOOTH_IDS.has(r.id)) {
      for (const run of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R - 0.6)) {
        pushSmoothMiteredRibbon(arterialPos, arterialUv, run, UNDERPASS_LANE_WIDTH, UNDERPASS_LEVELS.roadLift, sampler, {
          spacing: 2.8, uvScale: 18, uMin: 0.16, uMax: 0.84, yOffsetFn: underpassYFn, clipBounds: clip,
        });
      }
      continue;
    }
    if (r.id === TUGU_ROUNDABOUT_ID) {
      pushSmoothCircularRingRibbon(arterialPos, arterialUv, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_INNER_R, TUGU_RING_OUTER_R, 0.425, sampler, 64, 18, 0.16, 0.84);
      continue;
    }
    if (BUNDARAN_APPROACH_IDS.has(r.id)) {
      for (const run of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R - 0.6)) {
        pushSmoothMiteredRibbon(arterialPos, arterialUv, run, roadWidth(r), 0.415, sampler, {
          spacing: 2.8, uvScale: 18, uMin: 0.16, uMax: 0.84, clipBounds: clip,
        });
      }
      continue;
    }
    const rw = roadWidth(r);
    const koberY = koberRoadOffset(r.id, sampler);
    const surfacePath = stationExitApproach(r)?.outside ?? bridgeSurfacePath(r);
    pushTexturedRibbon(arterialPos, arterialUv, surfacePath, rw, 0.42, sampler, 18, clip, koberY ? 4 : 34, 0, koberY);
  }
  const arterialMat = new THREE.MeshStandardMaterial({
    map: arterialTex,
    color: arterialTex ? (isIlus ? '#eceff2' : '#d2d7dc') : pal.roadPrimary,
    roughness: 0.87,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -6,
    side: THREE.DoubleSide,
  });
  const arterialMesh = makeRibbonMesh(arterialPos, arterialUv, arterialMat, 'spine-arterial-roads', true);
  if (arterialMesh) group.add(arterialMesh);

  // Flush spine railway
  const railPos = [];
  const railUv = [];
  for (const rl of worldIndex.spine?.rails || []) {
    if (rl.underground) continue;
    pushTexturedRibbon(railPos, railUv, rl.p, 5.2, 0.48, sampler, 16, clip, 34);
  }
  const railMat = new THREE.MeshStandardMaterial({
    color: pal.rail,
    roughness: 0.92,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -7,
    side: THREE.DoubleSide,
  });
  const railMesh = makeRibbonMesh(railPos, railUv, railMat, 'spine-railway', true);
  if (railMesh) group.add(railMesh);

  function setBoundariesVisible(visible) {
    boundaryGroup.visible = visible;
  }

  function setNetworkVisible(visible) {
    if (arterialMesh) arterialMesh.visible = visible;
    if (railMesh) railMesh.visible = visible;
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode] || PALETTE.ilustrasi;
    arterialMat.color.set(arterialTex ? (nextMode === 'ilustrasi' ? '#eceff2' : '#d2d7dc') : p.roadPrimary);
    railMat.color.set(p.rail);
  }

  return {
    group,
    boundaryGroup,
    districtTintMeshes,
    districtBorderGroups,
    setBoundariesVisible,
    setNetworkVisible,
    applyMode,
  };
}

// --- Public API 2: Full-Detail Per-District Layer ---

const PINE_PALETTE = ['#1b482c', '#245b36', '#2e6c40', '#387b4a'];
const BROADLEAF_PALETTE = [
  '#1f5422', '#276427', '#31742c', '#3d8431',
  '#498e35', '#2c6232', '#539438', '#225b2d',
];

export function buildUmpJunction(roads, sampler) {
  const group = new THREE.Group();
  const asphalt = [], paint = [];
  const dark = new THREE.MeshStandardMaterial({ color: '#2b313a', roughness: 0.62, metalness: 0.35 });
  const housingMat = new THREE.MeshStandardMaterial({ color: '#171b20', roughness: 0.72, metalness: 0.18 });
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#787e84', roughness: 0.88, metalness: 0.04 });
  const hazardYellow = new THREE.MeshStandardMaterial({ color: '#e6b822', roughness: 0.55, metalness: 0.05 });
  const plinthGeo = new THREE.BoxGeometry(0.56, 0.62, 0.56);
  const hazardBandGeo = new THREE.BoxGeometry(0.30, 0.44, 0.30);
  const pole = new THREE.BoxGeometry(0.24, 5.45, 0.24);
  const armGeo = new THREE.BoxGeometry(2.75, 0.17, 0.17);
  const braceGeo = new THREE.BoxGeometry(1.15, 0.09, 0.09);
  const head = new THREE.BoxGeometry(0.68, 1.66, 0.42);
  const backplateGeo = new THREE.BoxGeometry(0.84, 1.82, 0.05);
  const visorTopGeo = new THREE.BoxGeometry(0.46, 0.04, 0.28);
  const visorSideGeo = new THREE.BoxGeometry(0.04, 0.26, 0.24);
  const lens = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 16).rotateX(Math.PI / 2);
  const lights = [];
  group.userData.updateSignals = seconds => {
    for (const { mat, phase, axis } of lights) {
      mat.emissiveIntensity = phase === signalPhase(seconds, axis) ? 2 : 0.02;
    }
  };
  for (const r of roads) {
    const p = r.p;
    const start = p[0] === 3910 && p[1] === -1194.5;
    if (!start && !(p.at(-2) === 3910 && p.at(-1) === -1194.5)) continue;
    const [x, z] = start ? p.slice(2, 4) : p.slice(-4, -2);
    const angle = Math.atan2(x - 3910, z + 1194.5);
    const dx = Math.sin(angle), dz = Math.cos(angle);
    // Distances outward from the common OSM node, left of the incoming driver.
    const at = (along, left) => [3910 + along * dx - left * dz, -1194.5 + along * dz + left * dx];
    pushTexturedRibbon(asphalt, [], [...at(-1, 0), ...at(12, 0)], roadWidth(r), 0.52, sampler, 18, null, 3);
    pushTexturedRibbon(paint, [], [...at(11.5, 0.18), ...at(11.5, 3.98)], 0.48, 0.59, sampler);
    const signal = new THREE.Group();
    signal.name = 'apill';
    const [sx, sz] = at(10.8, 4.83);
    signal.position.set(sx, sampler.getTerrainHeight(sx, sz) + 0.2, sz);
    signal.rotation.y = angle;
    // Indonesian L-shaped cantilever APILL: mast on left curb, overhanging arm reaching
    // rightward (+X local) over the incoming left-hand lane with visored 3-lens vertical head.
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.31;
    const band = new THREE.Mesh(hazardBandGeo, hazardYellow);
    band.position.y = 0.92;
    const post = new THREE.Mesh(pole, dark);
    post.position.y = 2.95;
    const arm = new THREE.Mesh(armGeo, dark);
    arm.position.set(1.26, 5.42, 0);
    const brace = new THREE.Mesh(braceGeo, dark);
    brace.position.set(0.42, 5.02, 0);
    brace.rotation.z = Math.PI * 0.22;
    const housingX = 2.18;
    const housing = new THREE.Mesh(head, housingMat);
    housing.position.set(housingX, 4.22, 0.24);
    const backplate = new THREE.Mesh(backplateGeo, housingMat);
    backplate.position.set(housingX, 4.22, 0.02);
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), dark);
    mount.position.set(housingX, 5.18, 0.14);
    signal.add(plinth, band, post, arm, brace, mount, backplate, housing);
    // Protruding visors/hoods (BoxGeometry so direct CylinderGeometry children stay exact 3)
    const lensYs = [4.68, 4.22, 3.76];
    for (const ly of lensYs) {
      const top = new THREE.Mesh(visorTopGeo, housingMat);
      top.position.set(housingX, ly + 0.22, 0.56);
      const vL = new THREE.Mesh(visorSideGeo, housingMat);
      vL.position.set(housingX - 0.21, ly + 0.08, 0.54);
      const vR = new THREE.Mesh(visorSideGeo, housingMat);
      vR.position.set(housingX + 0.21, ly + 0.08, 0.54);
      signal.add(top, vL, vR);
    }
    [0xff2416, 0xffb51b, 0x31ef85].forEach((emissive, i) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x181c20, emissive });
      lights.push({ mat, phase: ['red', 'amber', 'green'][i], axis: Math.abs(dx) > Math.abs(dz) });
      const light = new THREE.Mesh(lens, mat);
      light.position.set(housingX, lensYs[i], 0.49);
      signal.add(light);
    });
    group.add(signal);
  }
  group.userData.updateSignals(0);
  if (asphalt.length) {
    group.add(makeRibbonMesh(asphalt, [], new THREE.MeshStandardMaterial({ color: '#3b4149', side: THREE.DoubleSide }), 'simpang-dukuhwaluh'));
    group.add(makeRibbonMesh(paint, [], new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 'garis-henti'));
  }
  return group;
}

export function buildDistrictLayer(districtData, sampler, textures, mode = 'ilustrasi', options = {}) {
  const pal = PALETTE[mode] || PALETTE.ilustrasi;
  const isIlus = mode === 'ilustrasi';
  const maxAniso = textures?.maxAnisotropy || 16;
  const slug = districtData.slug || 'district';
  const rng = mulberry32(hashString(`district-layer-v2:${slug}`));
  const group = new THREE.Group();
  group.name = `district-${slug}`;
  const junction = slug === 'dukuhwaluh' ? buildUmpJunction(districtData.roads, sampler) : null;
  if (junction) group.add(junction);

  // 1. ALL real OSM buildings partitioned into 1,000 m spatial chunks (NO cap!)
  const bldgRig = buildDistrictChunks(districtData, sampler, textures, mode, {
    coldStore: options.coldStore,
    lazyDetail: options.lazyDetail,
  });
  const maybeBatch = (grp) => {
    if (options.batchLandmarks) batchStaticLandmarkGroup(grp);
    return grp;
  };
  if (slug === 'purwokerto-utara') {
    group.add(maybeBatch(buildUnsoedGrendeng(districtData, sampler, textures)));
    group.add(maybeBatch(buildUinSaizuPurwokerto(districtData, sampler, textures)));
  }
  if (slug === 'purwokerto-timur') group.add(maybeBatch(buildGatotSubrotoCorridor(districtData, sampler, textures)));
  if (slug === 'purwokerto-selatan') group.add(maybeBatch(buildBerkohGerilyaLandmarks(districtData, sampler, textures)));
  group.add(bldgRig.group);

  // 2. Flush layered local roads: sidewalks -> crisp dark-charcoal asphalt -> crisp white centerlines
  const isPwtBarat = slug === 'purwokerto-barat';
  const underpassYFn = (x, z) => -getUnderpassTrenchDepth(x, z);
  const sidewalkPos = [];
  const sidewalkUv = [];
  const majorRoadPos = [];
  const majorRoadUv = [];
  const localRoadPos = [];
  const localRoadUv = [];
  const dashPos = [];
  const dashUv = [];
  const yellow = [], yellowUv = [];
  const bungKarnoWalks = [];
  const stationApproaches = new Map();
  if (isPwtBarat) {
    for (const road of districtData.roads || []) {
      const approach = stationExitApproach(road);
      if (approach) stationApproaches.set(road.id, approach);
    }
  }
  const hasStationExit = stationApproaches.size === STATION_EXIT_APPROACHES.size;

  const southGerilya = slug === 'purwokerto-selatan';
  const localRoads=(districtData.roads || []).flatMap(roadsAroundMakam);
  const visibleRoads=southGerilya ? localRoads.flatMap(road=>trimSouthGerilyaSurface(road).map(p=>p===road.p?road:{...road,p})) : localRoads;
  for (const road of visibleRoads) {
    const path = slug === 'purwokerto-timur' && road.p ? trimGerilyaRoad(road) : road.p;
    const r = path === road.p ? road : { ...road, p: path };
    if (!r.p || r.p.length < 4) continue;
    const isUnderpassWay = isPwtBarat && UNDERPASS_ROAD_IDS.has(r.id);
    if (r.underground && !isUnderpassWay) continue;

    if (isUnderpassWay && UNDERPASS_SMOOTH_IDS.has(r.id)) {
      // Smooth continuous curved one-way Underpass Jenderal Soedirman carriageway
      // (trimmed cleanly at Bundaran Tugu outer rim; interior UV prevents baked shoulder spikes).
      const edgeOff = UNDERPASS_LANE_WIDTH * 0.5 - 0.22;
      for (const run of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R - 0.6)) {
        pushSmoothMiteredRibbon(majorRoadPos, majorRoadUv, run, UNDERPASS_LANE_WIDTH, UNDERPASS_LEVELS.roadLift - 0.005, sampler, {
          spacing: 2.8, uvScale: 18, uMin: 0.16, uMax: 0.84, yOffsetFn: underpassYFn,
        });
      }
      // Solid white edge lines ONLY (no unverified dashed lane dividers), stopped cleanly outside roundabout ring
      for (const markRun of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R + 1.8)) {
        pushSmoothMiteredRibbon(dashPos, dashUv, markRun, 0.16, 0.445, sampler, {
          spacing: 2.8, uvScale: 12, lateral: edgeOff, yOffsetFn: underpassYFn,
        });
        pushSmoothMiteredRibbon(dashPos, dashUv, markRun, 0.16, 0.445, sampler, {
          spacing: 2.8, uvScale: 12, lateral: -edgeOff, yOffsetFn: underpassYFn,
        });
      }
      continue;
    }

    if (isPwtBarat && r.id === TUGU_ROUNDABOUT_ID) {
      // Smooth 64-segment concentric Bundaran Tugu Gada Rujak Polo ring centered on [-1214.5, -22.3]:
      // unpainted interior asphalt UV (0.16..0.84) at 0.345 so ZERO cross-lines bleed in.
      pushSmoothCircularRingRibbon(majorRoadPos, majorRoadUv, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_INNER_R, TUGU_RING_OUTER_R, 0.345, sampler, 64, 18, 0.16, 0.84);
      pushCircularRingRibbon(sidewalkPos, sidewalkUv, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R, TUGU_SIDEWALK_OUTER_R, 0.22, sampler, 64, 14);
      const tuguCircleFlat = buildCircularPolylineFlat(TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_CENTER_R, 64);
      pushDashedCenterline(dashPos, dashUv, tuguCircleFlat, 3.2, 3.4, 0.26, 0.445, sampler);
      continue;
    }

    if (isPwtBarat && BUNDARAN_APPROACH_IDS.has(r.id)) {
      const rw = roadWidth(r);
      const mark = roadMarkingSpec(r);
      // Smooth asphalt stopping cleanly at roundabout rim (no baked shoulder criss-cross!)
      for (const run of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R - 0.6)) {
        pushSmoothMiteredRibbon(majorRoadPos, majorRoadUv, run, rw, 0.335, sampler, {
          spacing: 2.8, uvScale: 18, uMin: 0.16, uMax: 0.84,
        });
      }
      // Sidewalks strictly outside roundabout outer ring
      for (const swRun of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R + 0.1)) {
        pushSmoothMiteredRibbon(sidewalkPos, sidewalkUv, swRun, roadSurfaceWidth(r), 0.22, sampler, {
          spacing: 2.8, uvScale: 14,
        });
      }
      // Markings stop strictly before the east/west slip V-forks (zero criss-crossing lines!)
      for (const markRun of trimPolylineOutsideCircle(r.p, TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_OUTER_R + 15.5)) {
        if (mark.shoulderLines) {
          pushSmoothMiteredRibbon(dashPos, dashUv, markRun, mark.edgeWidth, 0.445, sampler, {
            spacing: 2.8, uvScale: 12, lateral: mark.edgeOffset,
          });
          pushSmoothMiteredRibbon(dashPos, dashUv, markRun, mark.edgeWidth, 0.445, sampler, {
            spacing: 2.8, uvScale: 12, lateral: -mark.edgeOffset,
          });
        }
        pushDashedCenterline(dashPos, dashUv, markRun, mark.dashLen, mark.gapLen, mark.lineW, 0.445, sampler);
      }
      continue;
    }

    if (isPwtBarat && r.id === STRAY_UNDERPASS_CROSSING_ID) {
      const clipped = clipStrayUnderpassCrossing(r.p);
      if (clipped.length >= 4) {
        pushTexturedRibbon(localRoadPos, localRoadUv, clipped, roadWidth(r), 0.30, sampler, 16, null, 22);
      }
      continue;
    }

    const c = r.c;
    const stationApproach = hasStationExit ? stationApproaches.get(r.id) : null;
    const roadPath = stationApproach?.outside ?? r.p;
    if (hasRoadSidewalks(r)) {
      const rw = roadWidth(r);
      const mark = roadMarkingSpec(r);
      const koberY = koberRoadOffset(r.id, sampler);
      const step = koberY ? 4 : 34;
      if (BUNG_KARNO_CORRIDOR.has(r.id)) {
        const ribbon = { spacing: 0, uvScale: 14 };
        const walkPath=roadPath;
        const inner=computeMiteredRibbonFrames(walkPath,rw);
        const outer=computeMiteredRibbonFrames(walkPath,roadSurfaceWidth(r));
        for(const side of ['l','r']) {
          const edge=frames=>frames.map(f=>new THREE.Vector2(f[side+'x'],f[side+'z']));
          bungKarnoWalks.push([edge(inner),edge(outer)]);
        }
        if(GERILYA_MARKING_APPROACHES.has(r.id)) {
          pushSmoothMiteredRibbon(majorRoadPos,majorRoadUv,roadPath,rw,0.34,sampler,
            { ...ribbon, uvScale:18, uMin:0.10, uMax:0.90 });
          for(const run of outsideGerilyaGaps(roadPath,GERILYA_MARKING_GAPS,15)) {
            pushDashedCenterline(dashPos,dashUv,run,mark.dashLen,mark.gapLen,mark.lineW,0.44,sampler);
          }
          const shoulderRuns = outsideGerilyaGaps(roadPath,GERILYA_MOUTHS,21)
            .flatMap(run=>outsideGerilyaGaps(run,[[-311.5,1946.3]],34));
          for(const run of shoulderRuns) {
            for(const lateral of [-mark.edgeOffset,mark.edgeOffset]) {
              pushSmoothMiteredRibbon(dashPos,dashUv,run,mark.edgeWidth,0.44,sampler,
                { spacing:0, uvScale:12, lateral });
            }
          }
        } else {
          pushSmoothMiteredRibbon(majorRoadPos,majorRoadUv,roadPath,rw,0.34,sampler,{ ...ribbon, uvScale:18 });
          pushDashedCenterline(dashPos,dashUv,roadPath,mark.dashLen,mark.gapLen,mark.lineW,0.44,sampler);
        }
        continue;
      }
      // Raised sidewalks (trotoar)
      if(southGerilya && r.id==='w190395437') {
        const from=roadPath.findIndex((x,i)=>i%2===0&&x===-228.6);
        const to=roadPath.findIndex((x,i)=>i%2===0&&x===-392);
        if(from>=0 && to>from) {
          for(const outside of [roadPath.slice(0,from+2),roadPath.slice(to)])
            pushTexturedRibbon(sidewalkPos,sidewalkUv,outside,roadSurfaceWidth(r),0.22,sampler,14);
          pushTexturedRibbon(sidewalkPos,sidewalkUv,roadPath.slice(from,to+2),1.6,0.22,sampler,14,null,34,-rw/2-0.8);
        } else {
          pushTexturedRibbon(sidewalkPos,sidewalkUv,roadPath,roadSurfaceWidth(r),0.22,sampler,14);
        }
      } else {
        pushTexturedRibbon(sidewalkPos, sidewalkUv, roadPath, roadSurfaceWidth(r), 0.22, sampler, 14, null, step, 0, koberY);
      }
      // Crisp dark-charcoal asphalt carriageway with shoulder lines
      if(r.id==='w1252509159') {
        // Short connection through the median, with no independent longitudinal markings.
        pushSmoothMiteredRibbon(majorRoadPos,majorRoadUv,roadPath,rw,0.34,sampler,
          { spacing:0, uMin:0.10, uMax:0.90 });
        continue;
      }
      const atGerilya = r.id===GERILYA_NORTH_CARRIAGEWAY;
      // The asphalt texture includes a painted edge. Sample its interior at each mouth.
      const northShoulderUV = atGerilya ? (x,z) => GERILYA_MOUTHS.some(([a,b])=>Math.hypot(x-a,z-b)<14)?0.90:1 : null;
      pushTexturedRibbon(majorRoadPos,majorRoadUv,stationApproach?roadPath:bridgeSurfacePath(r),
        rw,0.34,sampler,18,null,atGerilya?2:step,0,koberY,northShoulderUV);
      if (stationApproach) {
        stationExitPaint(stationApproach, sampler, dashPos, dashUv, koberY);
        continue;
      }
      if (r.junctionLane) continue;
      if (r.id === 'w277183434') {
        pushDashedCenterline(yellow, yellowUv, r.p, 4, 4, 0.24, 0.46, sampler);
        continue;
      }
      if (mark.shoulderLines) {
        // Consistent crisp white shoulder edge lines on trunk/primary/secondary, BRI road & Jembatan Sorjem
        pushTexturedRibbon(dashPos, dashUv, r.p, mark.edgeWidth, 0.44, sampler, 12, null, step, mark.edgeOffset, koberY);
        const northEdgeRuns = atGerilya ? outsideGerilyaGaps(r.p,GERILYA_MOUTHS,14) : [r.p];
        for(const run of northEdgeRuns) pushTexturedRibbon(dashPos,dashUv,run,mark.edgeWidth,0.44,sampler,12,null,step,-mark.edgeOffset,koberY);
      }
      // Crisp dashed white centerlines calibrated by road hierarchy
      pushDashedCenterline(dashPos, dashUv, r.p, mark.dashLen, mark.gapLen, mark.lineW, 0.44, sampler, koberY);
    } else if (c === 'residential' || c === 'service' || c === 'path') {
      pushTexturedRibbon(localRoadPos, localRoadUv, roadPath, roadWidth(r), c === 'residential' ? 0.30 : 0.28, sampler, 16, null, 22);
    }
  }

  if(southGerilya) {
    pushSouthGerilyaPavement(majorRoadPos,majorRoadUv,sampler);
    bungKarnoWalks.push(...southGerilyaWalks);
    for(const path of southGerilyaPaintPaths) {
      for(const run of outsideGerilyaGaps(path,GERILYA_MARKING_GAPS,15))
        pushDashedCenterline(dashPos,dashUv,run,3.4,4,0.15,0.44,sampler);
    }
    pushDashedCenterline(dashPos,dashUv,[-392,2009.2,-369.1,2011.2,-317.3,2016.4,-270.5,2019.8,-228.8,2022.2],
      3.4,4,0.18,0.44,sampler);
    const median=buildSouthGerilyaMedian(districtData.roads || [],sampler);
    batchStaticLandmarkGroup(median,{namePrefix:'median-gerilya'});
    group.add(median);
  }

  if (hasStationExit) pushStationExitJunction(stationApproaches, sampler, majorRoadPos, majorRoadUv, sidewalkPos, sidewalkUv);

  // Watertight depressed concrete sub-floor & median bed spanning full 18.8 m
  // Underpass Jenderal Soedirman trench width so zero hairline gaps appear
  // between carriageways, central median, or retaining walls.
  if (isPwtBarat) {
    pushSmoothMiteredRibbon(sidewalkPos, sidewalkUv, UNDERPASS_CENTERLINE_FLAT, 18.8, 0.14, sampler, {
      spacing: 2.8, uvScale: 14, yOffsetFn: underpassYFn,
    });
  }

  const sidewalkTex = ensureCrispTexture(textures?.sidewalk || textures?.paving || null, maxAniso);
  const majorRoadTex = ensureCrispTexture(textures?.roadMajor || textures?.asphalt || null, maxAniso);
  const localRoadTex = ensureCrispTexture(textures?.asphalt || null, maxAniso);
  const markingTex = ensureCrispTexture(textures?.roadMarking || null, maxAniso);

  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    color: sidewalkTex ? (isIlus ? '#dcd9d0' : '#c4c1b8') : pal.sidewalk,
    roughness: 0.91,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });
  const majorAsphaltMat = new THREE.MeshStandardMaterial({
    map: majorRoadTex,
    color: majorRoadTex ? (isIlus ? '#eceff2' : '#d2d7dc') : pal.roadPrimary,
    roughness: 0.87,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -5,
    side: THREE.DoubleSide,
  });
  const localAsphaltMat = new THREE.MeshStandardMaterial({
    map: localRoadTex,
    color: localRoadTex ? (isIlus ? '#d8dde2' : '#c0c5ca') : pal.roadResidential,
    roughness: 0.90,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    map: markingTex,
    color: markingTex ? '#f5f3ec' : '#ebe9e1',
    roughness: 0.78,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -8,
    side: THREE.DoubleSide,
  });

  if(bungKarnoWalks.length) group.add(buildBungKarnoSidewalk(bungKarnoWalks,sampler,textures || {}));
  const swMesh = makeRibbonMesh(sidewalkPos, sidewalkUv, sidewalkMat, `sidewalks-${slug}`, true);
  const mrMesh = makeRibbonMesh(majorRoadPos, majorRoadUv, majorAsphaltMat, `roads-major-${slug}`, true);
  const lrMesh = makeRibbonMesh(localRoadPos, localRoadUv, localAsphaltMat, `roads-local-${slug}`, true);
  const dsMesh = makeRibbonMesh(dashPos, dashUv, dashMat, `roads-dashes-${slug}`, true);
  if (yellow.length) {
    const yMesh = makeRibbonMesh(yellow, yellowUv,
      new THREE.MeshStandardMaterial({ color: '#ffca32', side: THREE.DoubleSide }), 'marka-ump');
    optimizeStaticGeometry(yMesh.geometry);
    group.add(yMesh);
  }
  for (const m of [swMesh, mrMesh, lrMesh, dsMesh]) {
    if (!m) continue;
    optimizeStaticGeometry(m.geometry);
    group.add(m);
  }

  // 4. Upgraded active railway ballast + concrete/timber sleepers + 3D raised twin steel rails
  const ballastPos = [];
  const ballastUv = [];
  const railTrackPos = [];
  const railTrackUv = [];
  const sleeperPlacements = [];
  for (const rl of districtData.rails || []) {
    if (rl.underground || !rl.p || rl.p.length < 4) continue;
    pushTexturedRibbon(ballastPos, ballastUv, rl.p, 5.6, UNDERPASS_LEVELS.railLift, sampler, 6.0, null, 24);
    for (const offset of [-0.5335, 0.5335]) {
      pushRaisedSteelRail(railTrackPos, railTrackUv, rl.p, 0.16, 0.13, 0.30, sampler, 20, offset);
    }
    // Batched 3D tactile concrete sleepers across Purwokerto Barat's high-visibility
    // Stasiun Purwokerto yard & Underpass Jenderal Soedirman railway bridge span.
    if (isPwtBarat) {
      const n = Math.floor(rl.p.length / 2);
      for (let i = 0; i < n - 1; i++) {
        const x0 = rl.p[i * 2], z0 = rl.p[i * 2 + 1];
        const x1 = rl.p[(i + 1) * 2], z1 = rl.p[(i + 1) * 2 + 1];
        const segMinZ = Math.min(z0, z1);
        const segMaxZ = Math.max(z0, z1);
        const inZone = (segMaxZ >= -760 && segMinZ <= -260) || (segMaxZ >= 145 && segMinZ <= 225);
        if (!inZone) continue;
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 1.2) continue;
        const ang = Math.atan2(dx, dz);
        const step = 1.65;
        const count = Math.floor(len / step);
        for (let k = 0; k <= count; k++) {
          const t = (k + 0.5) / (count + 1);
          const sx = x0 + dx * t;
          const sz = z0 + dz * t;
          if (!((sz >= -760 && sz <= -260) || (sz >= 145 && sz <= 225))) continue;
          if (!aboveTerrain(sx, sz, sampler.bounds, 3)) continue;
          sleeperPlacements.push({ x: sx, z: sz, ang });
        }
      }
    }
  }
  const railBallastTex = ensureCrispTexture(textures?.railBallastSleeper || null, maxAniso);
  const ballastMat = new THREE.MeshStandardMaterial({
    map: railBallastTex,
    color: railBallastTex ? (isIlus ? '#e8e4dc' : '#d2cec6') : pal.railBallast,
    roughness: 0.93,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const railTrackMat = new THREE.MeshStandardMaterial({
    color: isIlus ? '#9aa4ae' : '#85909a',
    roughness: 0.38,
    metalness: 0.66,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -7,
    side: THREE.DoubleSide,
  });
  const balMesh = makeRibbonMesh(ballastPos, ballastUv, ballastMat, `rail-ballast-${slug}`, true);
  const trkMesh = makeRibbonMesh(railTrackPos, railTrackUv, railTrackMat, `rail-track-${slug}`, true);
  if (balMesh) {
    optimizeStaticGeometry(balMesh.geometry);
    group.add(balMesh);
  }
  if (trkMesh) {
    optimizeStaticGeometry(trkMesh.geometry);
    group.add(trkMesh);
  }

  if (sleeperPlacements.length > 0) {
    const slGeo = new THREE.BoxGeometry(2.25, 0.11, 0.24);
    const slMat = new THREE.MeshStandardMaterial({
      color: isIlus ? '#aba69c' : '#969188',
      roughness: 0.92,
      metalness: 0.02,
    });
    const slInst = new THREE.InstancedMesh(slGeo, slMat, sleeperPlacements.length);
    slInst.name = `rail-sleepers-3d-${slug}`;
    slInst.castShadow = false;
    slInst.receiveShadow = true;
    const slDummy = new THREE.Object3D();
    for (let i = 0; i < sleeperPlacements.length; i++) {
      const sp = sleeperPlacements[i];
      const sy = sampler.getTerrainHeight(sp.x, sp.z) + 0.31;
      slDummy.position.set(sp.x, sy, sp.z);
      slDummy.rotation.set(0, sp.ang, 0);
      slDummy.scale.set(1, 1, 1);
      slDummy.updateMatrix();
      slInst.setMatrixAt(i, slDummy.matrix);
    }
    slInst.instanceMatrix.needsUpdate = true;
    group.add(slInst);
  }

  // 5. Lush JakSim-style dense vegetation avoiding buildings, roads, rivers & landmarks
  const occupied = buildSpatialExclusionGrid(districtData, 4);
  const isPwtUtara = slug === 'purwokerto-utara';
  const isPwtSelatan = slug === 'purwokerto-selatan';
  const trackRing = isPwtUtara ? stadiumTrack(districtData.roads) : [];
  const isOccupied = (x, z) => occupied(x, z) || (isPwtUtara && (
    (x >= 1196 && x <= 1265 && z >= -2240 && z <= -2155) || pointInFlatRing(x, z, trackRing)
  ));
  const pineList = [];
  const broadleafList = [];
  const shrubList = [];
  const treeCellSet = new Set();
  const shrubCellSet = new Set();

  const isBaturraden = slug === 'baturraden';
  const isPwtTimur = slug === 'purwokerto-timur';
  const isDetailedUrban = isPwtTimur || isPwtBarat || isPwtUtara || isPwtSelatan;
  const targetPines = isBaturraden ? 12500 : 0;
  const targetBroadleaf = isBaturraden ? 1400 : slug === 'dukuhwaluh' ? 2200 : isPwtBarat ? 6600 : isPwtTimur ? 6400 : isPwtUtara ? 5800 : 4200;
  const targetShrubs = isBaturraden ? 1200 : slug === 'dukuhwaluh' ? 900 : isPwtBarat ? 2500 : isPwtTimur ? 2400 : isPwtUtara ? 1950 : 1200;

  const tryAddShrub = (sx, sz, minSpacingM = 5) => {
    if (shrubList.length >= targetShrubs) return false;
    if (!aboveTerrain(sx, sz, sampler.bounds, minSpacingM)) return false;
    if (isOccupied(sx, sz)) return false;
    const spKey = (Math.floor(sx / minSpacingM) + 32768) * 65536 + (Math.floor(sz / minSpacingM) + 32768);
    if (shrubCellSet.has(spKey)) return false;
    const ele = sampler.sampleElevationM(sx, sz);
    if (ele > 1600) return false;
    shrubCellSet.add(spKey);
    shrubList.push({ x: sx, z: sz });
    return true;
  };

  const tryAddTree = (tx, tz, minSpacingM = 6.5) => {
    if (!aboveTerrain(tx, tz, sampler.bounds, minSpacingM)) return false;
    if (isOccupied(tx, tz)) return false;
    const spKey = (Math.floor(tx / minSpacingM) + 32768) * 65536 + (Math.floor(tz / minSpacingM) + 32768);
    if (treeCellSet.has(spKey)) return false;

    const ele = sampler.sampleElevationM(tx, tz);
    if (ele > 2050) return false; // leave Gunung Slamet upper volcanic cone bare

    if (ele >= 220 && isBaturraden) {
      if (pineList.length >= targetPines) return false;
      treeCellSet.add(spKey);
      pineList.push({ x: tx, z: tz });
      return true;
    }
    if (ele < 260) {
      if (broadleafList.length >= targetBroadleaf) return false;
      treeCellSet.add(spKey);
      broadleafList.push({ x: tx, z: tz });
      return true;
    }
    return false;
  };

  // Compute main boundary bbox
  const boundaryRings = districtData.boundary || [];
  let bMinX = Infinity, bMaxX = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
  for (const ring of boundaryRings) {
    for (let i = 0; i < ring.length; i += 2) {
      if (ring[i] < bMinX) bMinX = ring[i];
      if (ring[i] > bMaxX) bMaxX = ring[i];
      if (ring[i + 1] < bMinZ) bMinZ = ring[i + 1];
      if (ring[i + 1] > bMaxZ) bMaxZ = ring[i + 1];
    }
  }
  const inDistrictBoundary = (x, z) => {
    for (let r = 0; r < boundaryRings.length; r++) {
      if (pointInFlatRing(x, z, boundaryRings[r])) return true;
    }
    return false;
  };

  // 5a. Priority 1: Lush clustered groves inside OSM forest, park & green polygons
  for (const lp of districtData.landPolys || []) {
    if (pineList.length >= targetPines && broadleafList.length >= targetBroadleaf) break;
    if (!/^(forest|park|green)$/.test(lp.t) || !lp.r || lp.r.length < 6) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < lp.r.length; i += 2) {
      if (lp.r[i] < minX) minX = lp.r[i];
      if (lp.r[i] > maxX) maxX = lp.r[i];
      if (lp.r[i + 1] < minZ) minZ = lp.r[i + 1];
      if (lp.r[i + 1] > maxZ) maxZ = lp.r[i + 1];
    }
    const maxTries = isDetailedUrban
      ? Math.min(420, Math.max(18, Math.floor((lp.a || 2000) / 340)))
      : Math.min(isBaturraden ? 420 : 140, Math.max(12, Math.floor((lp.a || 2000) / 700)));
    const parkSpacing = isDetailedUrban ? 5.4 : 6.0;
    for (let t = 0; t < maxTries; t++) {
      const gx = minX + rng() * (maxX - minX);
      const gz = minZ + rng() * (maxZ - minZ);
      if (!pointInFlatRing(gx, gz, lp.r)) continue;
      tryAddTree(gx, gz, parkSpacing);
      // Organic 2-4 tree grove clump + shrub edge
      const clump = 2 + Math.floor(rng() * 3);
      for (let c = 0; c < clump; c++) {
        const ang = rng() * Math.PI * 2;
        const rad = 5.0 + rng() * 8.0;
        const cx = gx + Math.cos(ang) * rad;
        const cz = gz + Math.sin(ang) * rad;
        if (pointInFlatRing(cx, cz, lp.r)) {
          tryAddTree(cx, cz, parkSpacing);
          if (c <= 1) tryAddShrub(cx + 3.0, cz - 2.2, 4.5);
        }
      }
    }
  }

  // 5b. Priority 2: Urban & Dukuhwaluh avenue trees along roadsides
  if (broadleafList.length < targetBroadleaf) {
    const roadCap = Math.floor(targetBroadleaf * (isDetailedUrban ? 0.42 : 0.36));
    for (const r of districtData.roads || []) {
      if (broadleafList.length >= roadCap) break;
      if (r.underground || !r.p || r.p.length < 4 || r.c === 'service') continue;
      if (isPwtBarat && (UNDERPASS_ROAD_IDS.has(r.id) || r.id === TUGU_ROUNDABOUT_ID)) continue;
      const isMajor = r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary' || r.c === 'tertiary';
      const spacing = isMajor ? (isDetailedUrban ? 12 : 15) : (isDetailedUrban ? 18 : 22);
      const offset = (r.w || 6) * 0.5 + 3.6;
      const n = Math.floor(r.p.length / 2);
      for (let i = 0; i < n - 1 && broadleafList.length < roadCap; i++) {
        const x0 = r.p[i * 2], z0 = r.p[i * 2 + 1];
        const x1 = r.p[(i + 1) * 2], z1 = r.p[(i + 1) * 2 + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 10) continue;
        const nx = -(z1 - z0) / len;
        const nz = (x1 - x0) / len;
        const count = Math.floor(len / spacing);
        const sides = isDetailedUrban && isMajor ? [1, -1] : [rng() > 0.5 ? 1 : -1];
        for (let k = 0; k < count && broadleafList.length < roadCap; k++) {
          for (const side of sides) {
            if (broadleafList.length >= roadCap) break;
            const t = (k + 0.25 + rng() * 0.5) / Math.max(1, count);
            const distOff = offset + rng() * 2.8;
            const tx = x0 + (x1 - x0) * t + nx * side * distOff;
            const tz = z0 + (z1 - z0) * t + nz * side * distOff;
            tryAddTree(tx, tz, isDetailedUrban ? 5.8 : 6.8);
            if (k % 2 === 0) tryAddShrub(tx - nx * side * 1.3, tz - nz * side * 1.3, 4.8);
          }
        }
      }
    }
  }

  // 5b2. Priority 2b: Pohon pekarangan (building backyard & courtyard infill)
  if (!isBaturraden && broadleafList.length < Math.floor(targetBroadleaf * (isDetailedUrban ? 0.78 : 0.72))) {
    const bldgs = districtData.buildings || [];
    const yardCap = Math.floor(targetBroadleaf * (isDetailedUrban ? 0.78 : 0.72));
    const step = isDetailedUrban ? 2 : bldgs.length > 10000 ? 4 : bldgs.length > 4000 ? 2 : 1;
    for (let i = 0; i < bldgs.length && broadleafList.length < yardCap; i += step) {
      const b = bldgs[i];
      if (!b.r || b.r.length < 6) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let k = 0; k < b.r.length; k += 2) {
        const rx = b.r[k], rz = b.r[k + 1];
        if (rx < minX) minX = rx;
        if (rx > maxX) maxX = rx;
        if (rz < minZ) minZ = rz;
        if (rz > maxZ) maxZ = rz;
      }
      const radBase = Math.max(maxX - minX, maxZ - minZ) * 0.5;
      const ang = rng() * Math.PI * 2;
      const distOff = radBase + 3.0 + rng() * 6.0;
      const tx = b.cx + Math.cos(ang) * distOff;
      const tz = b.cz + Math.sin(ang) * distOff;
      if (tryAddTree(tx, tz, isDetailedUrban ? 5.8 : 6.5) && (i & 1) === 0) {
        tryAddShrub(tx + Math.cos(ang + 1.1) * 2.8, tz + Math.sin(ang + 1.1) * 2.8, 4.6);
      }
    }
  }

  // 5c. Priority 3: Riparian riverbanks (dense Kali Banjaran & Kranji canopy edges)
  if (broadleafList.length < targetBroadleaf) {
    const ripCap = Math.floor(targetBroadleaf * (isPwtBarat ? 0.88 : 0.80));
    const ripStep = isPwtBarat ? 10 : 14;
    for (const wt of districtData.waterways || []) {
      if (broadleafList.length >= ripCap) break;
      if (!wt.p || wt.p.length < 4) continue;
      const offset = (wt.w || 6) * 0.5 + 4.8;
      const n = Math.floor(wt.p.length / 2);
      for (let i = 0; i < n - 1 && broadleafList.length < ripCap; i++) {
        const x0 = wt.p[i * 2], z0 = wt.p[i * 2 + 1];
        const x1 = wt.p[(i + 1) * 2], z1 = wt.p[(i + 1) * 2 + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 10) continue;
        const nx = -(z1 - z0) / len;
        const nz = (x1 - x0) / len;
        const steps = Math.max(1, Math.floor(len / ripStep));
        const sides = isPwtBarat ? [1, -1] : [rng() > 0.5 ? 1 : -1];
        for (let s = 0; s < steps && broadleafList.length < ripCap; s++) {
          for (const side of sides) {
            if (broadleafList.length >= ripCap) break;
            const t = (s + rng()) / steps;
            const d = offset + rng() * 6.0;
            const tx = x0 + (x1 - x0) * t + nx * side * d;
            const tz = z0 + (z1 - z0) * t + nz * side * d;
            tryAddTree(tx, tz, isPwtBarat ? 5.8 : 6.5);
            tryAddShrub(tx - nx * side * 1.6, tz - nz * side * 1.6, 5);
          }
        }
      }
    }
  }

  // 5d. Priority 4: Dense clustered Baturraden pine slopes & urban yard groves
  if (boundaryRings.length > 0 && Number.isFinite(bMinX)) {
    const bw = bMaxX - bMinX;

    // Pass A: Baturraden conifer pines across 220..2,050 m slopes
    if (isBaturraden && pineList.length < targetPines) {
      const pMinZ = Math.max(bMinZ, -19000);
      const pMaxZ = Math.min(bMaxZ, -3000);
      const pSpanZ = Math.max(100, pMaxZ - pMinZ);
      let guard = 0;
      while (pineList.length < targetPines && guard < 28000) {
        guard++;
        const gx = bMinX + rng() * bw;
        const gz = pMinZ + rng() * pSpanZ;
        const ele = sampler.sampleElevationM(gx, gz);
        if (ele < 220 || ele > 2050) continue;
        if (!inDistrictBoundary(gx, gz)) continue;
        if (tryAddTree(gx, gz, 7.5)) {
          const nClump = 5 + Math.floor(rng() * 4);
          for (let c = 0; c < nClump && pineList.length < targetPines; c++) {
            const ang = rng() * Math.PI * 2;
            const rad = 7 + rng() * 14;
            const tx = gx + Math.cos(ang) * rad;
            const tz = gz + Math.sin(ang) * rad;
            tryAddTree(tx, tz, 7.5);
            if (c === 0 && shrubList.length < targetShrubs) tryAddShrub(tx + 3.5, tz + 3.5, 6);
          }
        }
      }
    }

    // Pass B: Urban / Dukuhwaluh / Baturraden lowland (< 260 m) broadleaf tree groves
    if (broadleafList.length < targetBroadleaf) {
      const lMinZ = isBaturraden ? Math.max(bMinZ, -6600) : bMinZ;
      const lSpanZ = Math.max(100, bMaxZ - lMinZ);
      let guard = 0;
      while (broadleafList.length < targetBroadleaf && guard < 18000) {
        guard++;
        const gx = bMinX + rng() * bw;
        const gz = lMinZ + rng() * lSpanZ;
        const ele = sampler.sampleElevationM(gx, gz);
        if (ele >= 260) continue;
        if (!inDistrictBoundary(gx, gz)) continue;
        if (tryAddTree(gx, gz, 6.8)) {
          const nClump = 2 + Math.floor(rng() * 3);
          for (let c = 0; c < nClump && broadleafList.length < targetBroadleaf; c++) {
            const ang = rng() * Math.PI * 2;
            const rad = 6 + rng() * 9;
            const tx = gx + Math.cos(ang) * rad;
            const tz = gz + Math.sin(ang) * rad;
            tryAddTree(tx, tz, 6.2);
            if (c === 0 && shrubList.length < targetShrubs) tryAddShrub(tx + 3.0, tz - 2.6, 5.5);
          }
        }
      }
    }
  }

  for (const trees of [pineList, broadleafList]) {
    for (let i=trees.length-1;i>=0;i--) if (gerilyaTreeInFrame(trees[i])) trees.splice(i,1);
  }

  // Build InstancedMeshes for pines, broadleaf trees & shrubs
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const treeMeshes = [];
  const canopyChunks = [];
  const detailChunks = [];
  const chunkSizeM = HARDWARE_PROFILE.chunkSizeM;
  let canVariants = null;
  let canFarVariants = null;

  if (pineList.length > 0) {
    const pineGeo = getPineGeometry();
    const pineMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    });
    const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, pineList.length);
    pineInst.name = `trees-pine-${slug}`;
    pineInst.castShadow = true;
    pineInst.receiveShadow = true;
    for (let i = 0; i < pineList.length; i++) {
      const tc = pineList[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      // Fuller forest pine crown scale: height 15-28 m
      const sy = 0.82 + rng() * 0.68;
      const sxz = 0.92 + rng() * 0.65;
      dummy.position.set(tc.x, ty - 0.8, tc.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);

      tmpColor.set(PINE_PALETTE[Math.floor(rng() * PINE_PALETTE.length)]);
      tmpColor.multiplyScalar(0.94 + rng() * 0.18);
      pineInst.setColorAt(i, tmpColor);
    }
    pineInst.instanceMatrix.needsUpdate = true;
    if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
    group.add(pineInst);
    treeMeshes.push(pineInst);
  }

  let trunkMat = null;
  if (broadleafList.length > 0) {
    canVariants = getBroadleafCanopyVariants();
    canFarVariants = getBroadleafCanopyFarVariants();
    for (let v = 0; v < canVariants.length; v++) {
      optimizeStaticGeometry(canVariants[v], { index: false, quantize: true, cpuDrop: true });
      optimizeStaticGeometry(canFarVariants[v], { index: false, quantize: true, cpuDrop: true });
    }
    const trkGeo = getBroadleafTrunkGeometry();
    optimizeStaticGeometry(trkGeo, { index: false, quantize: true, cpuDrop: true });
    const canMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.01,
    });
    trunkMat = new THREE.MeshStandardMaterial({
      color: pal.treeTrunk,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.01,
    });

    // Partition trees deterministically across 3 distinct tropical silhouettes (Angsana, Ketapang, Beringin)
    // and 1,000 m spatial cells so Three.js frustum-culls and LOD-swaps locally with zero extra matrix RAM.
    const buckets = new Map();
    const trunkBuckets = new Map();
    for (let i = 0; i < broadleafList.length; i++) {
      const tc = broadleafList[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      const vRoll = rng();
      const variantIdx = vRoll < 0.42 ? 0 : vRoll < 0.74 ? 1 : 2;
      // Rich height & crown width variation: 0.65..1.45
      const sy = 0.65 + rng() * 0.80;
      const sxz = 0.65 + rng() * 0.80;
      const rotY = rng() * Math.PI * 2;
      const tiltX = (rng() - 0.5) * 0.08;
      const tiltZ = (rng() - 0.5) * 0.08;
      const colHex = BROADLEAF_PALETTE[Math.floor(rng() * BROADLEAF_PALETTE.length)];
      const colMul = 0.92 + rng() * 0.20;
      const gx = Math.floor(tc.x / chunkSizeM);
      const gz = Math.floor(tc.z / chunkSizeM);
      const canKey = `${gx}:${gz}:${variantIdx}`;
      let canBucket = buckets.get(canKey);
      if (!canBucket) {
        canBucket = { v: variantIdx, minX: tc.x, maxX: tc.x, minZ: tc.z, maxZ: tc.z, list: [] };
        buckets.set(canKey, canBucket);
      } else {
        if (tc.x < canBucket.minX) canBucket.minX = tc.x;
        if (tc.x > canBucket.maxX) canBucket.maxX = tc.x;
        if (tc.z < canBucket.minZ) canBucket.minZ = tc.z;
        if (tc.z > canBucket.maxZ) canBucket.maxZ = tc.z;
      }
      canBucket.list.push({ x: tc.x, y: ty - 0.35, z: tc.z, sxz, sy, rotY, tiltX, tiltZ, colHex, colMul });

      const trkKey = `${gx}:${gz}`;
      let trkBucket = trunkBuckets.get(trkKey);
      if (!trkBucket) {
        trkBucket = { minX: tc.x, maxX: tc.x, minZ: tc.z, maxZ: tc.z, list: [] };
        trunkBuckets.set(trkKey, trkBucket);
      } else {
        if (tc.x < trkBucket.minX) trkBucket.minX = tc.x;
        if (tc.x > trkBucket.maxX) trkBucket.maxX = tc.x;
        if (tc.z < trkBucket.minZ) trkBucket.minZ = tc.z;
        if (tc.z > trkBucket.maxZ) trkBucket.maxZ = tc.z;
      }
      trkBucket.list.push({ x: tc.x, y: ty - 0.35, z: tc.z, sxz, sy, rotY, tiltX, tiltZ });
    }

    for (const bucket of trunkBuckets.values()) {
      const { list, minX, maxX, minZ, maxZ } = bucket;
      const trkInst = new THREE.InstancedMesh(wrapSharedGeometry(trkGeo), trunkMat, list.length);
      trkInst.name = `trees-trunks-${slug}`;
      trkInst.castShadow = false;
      trkInst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
        dummy.scale.set(t.sxz, t.sy, t.sxz);
        dummy.updateMatrix();
        trkInst.setMatrixAt(i, dummy.matrix);
      }
      trkInst.instanceMatrix.needsUpdate = true;
      trkInst.computeBoundingSphere();
      group.add(trkInst);
      detailChunks.push({ mesh: trkInst, cx: (minX + maxX) * 0.5, cz: (minZ + maxZ) * 0.5 });
    }

    const variantNames = ['angsana', 'ketapang', 'beringin'];
    for (const { v, minX, maxX, minZ, maxZ, list } of buckets.values()) {
      const nearGeo = wrapSharedGeometry(canVariants[v]);
      const farGeo = wrapSharedGeometry(canFarVariants[v]);
      const canInst = new THREE.InstancedMesh(nearGeo, canMat, list.length);
      canInst.name = `trees-canopy-${variantNames[v]}-${slug}`;
      canInst.castShadow = true;
      canInst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        dummy.position.set(t.x, t.y, t.z);
        dummy.rotation.set(t.tiltX, t.rotY, t.tiltZ);
        dummy.scale.set(t.sxz, t.sy, t.sxz);
        dummy.updateMatrix();
        canInst.setMatrixAt(i, dummy.matrix);

        tmpColor.set(t.colHex);
        tmpColor.multiplyScalar(t.colMul);
        canInst.setColorAt(i, tmpColor);
      }
      canInst.instanceMatrix.needsUpdate = true;
      if (canInst.instanceColor) canInst.instanceColor.needsUpdate = true;
      canInst.computeBoundingSphere();
      group.add(canInst);
      canopyChunks.push({ mesh: canInst, cx: (minX + maxX) * 0.5, cz: (minZ + maxZ) * 0.5, v, nearGeo, farGeo, isNear: true });
    }
  }

  if (shrubList.length > 0) {
    const shGeo = getShrubGeometry();
    optimizeStaticGeometry(shGeo, { index: false, quantize: true, cpuDrop: true });
    const shMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.91,
      metalness: 0.01,
    });
    const shrubBuckets = new Map();
    for (let i = 0; i < shrubList.length; i++) {
      const sc = shrubList[i];
      const ty = sampler.getTerrainHeight(sc.x, sc.z);
      const sxz = 0.85 + rng() * 0.65;
      const sy = 0.75 + rng() * 0.55;
      const rotY = rng() * Math.PI * 2;
      const colHex = BROADLEAF_PALETTE[(i + 2) % BROADLEAF_PALETTE.length];
      const colMul = 0.90 + rng() * 0.18;
      const gx = Math.floor(sc.x / chunkSizeM);
      const gz = Math.floor(sc.z / chunkSizeM);
      const shKey = `${gx}:${gz}`;
      let shBucket = shrubBuckets.get(shKey);
      if (!shBucket) {
        shBucket = { minX: sc.x, maxX: sc.x, minZ: sc.z, maxZ: sc.z, list: [] };
        shrubBuckets.set(shKey, shBucket);
      } else {
        if (sc.x < shBucket.minX) shBucket.minX = sc.x;
        if (sc.x > shBucket.maxX) shBucket.maxX = sc.x;
        if (sc.z < shBucket.minZ) shBucket.minZ = sc.z;
        if (sc.z > shBucket.maxZ) shBucket.maxZ = sc.z;
      }
      shBucket.list.push({ x: sc.x, y: ty - 0.15, z: sc.z, sxz, sy, rotY, colHex, colMul });
    }
    for (const { minX, maxX, minZ, maxZ, list } of shrubBuckets.values()) {
      const shInst = new THREE.InstancedMesh(wrapSharedGeometry(shGeo), shMat, list.length);
      shInst.name = `trees-shrubs-${slug}`;
      shInst.castShadow = false;
      shInst.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(s.sxz, s.sy, s.sxz);
        dummy.updateMatrix();
        shInst.setMatrixAt(i, dummy.matrix);

        tmpColor.set(s.colHex);
        tmpColor.multiplyScalar(s.colMul);
        shInst.setColorAt(i, tmpColor);
      }
      shInst.instanceMatrix.needsUpdate = true;
      if (shInst.instanceColor) shInst.instanceColor.needsUpdate = true;
      shInst.computeBoundingSphere();
      group.add(shInst);
      detailChunks.push({ mesh: shInst, cx: (minX + maxX) * 0.5, cz: (minZ + maxZ) * 0.5 });
    }
  }

  const renderedTrees = pineList.length + broadleafList.length + shrubList.length;
  const distCx = districtData.centroid ? districtData.centroid[0] : 0;
  const distCz = districtData.centroid ? districtData.centroid[1] : 0;

  function updateLod(targetPos, showFacadeDetail = true) {
    bldgRig.updateLod(targetPos, showFacadeDetail);
    if (!targetPos) {
      if (!showFacadeDetail) {
        for (let i = 0; i < canopyChunks.length; i++) {
          const c = canopyChunks[i];
          const targetGeo = c.farGeo;
          if (c.mesh.geometry !== targetGeo) {
            c.mesh.geometry = targetGeo;
            c.mesh.computeBoundingSphere();
          }
          c.isNear = false;
          c.mesh.castShadow = false;
        }
        for (let i = 0; i < detailChunks.length; i++) {
          detailChunks[i].mesh.visible = false;
        }
      }
      return;
    }

    for (let i = 0; i < canopyChunks.length; i++) {
      const c = canopyChunks[i];
      const cellDist = Math.hypot(c.cx - targetPos.x, c.cz - targetPos.z);
      const useNear = Boolean(showFacadeDetail && cellDist <= 1150);
      const targetGeo = useNear ? c.nearGeo : c.farGeo;
      if (c.mesh.geometry !== targetGeo) {
        c.mesh.geometry = targetGeo;
        c.mesh.computeBoundingSphere();
      }
      c.isNear = useNear;
      c.mesh.castShadow = Boolean(showFacadeDetail && cellDist <= 1650);
    }

    for (let i = 0; i < detailChunks.length; i++) {
      const c = detailChunks[i];
      if (!showFacadeDetail) {
        c.mesh.visible = false;
      } else {
        const cellDist = Math.hypot(c.cx - targetPos.x, c.cz - targetPos.z);
        c.mesh.visible = cellDist <= 1250;
      }
    }

    if (treeMeshes.length) {
      const dist = Math.hypot(distCx - targetPos.x, distCz - targetPos.z);
      const castTreeShadow = dist <= (isBaturraden ? 5500 : 3200);
      for (let i = 0; i < treeMeshes.length; i++) {
        treeMeshes[i].castShadow = castTreeShadow;
      }
    }
  }

  function setNightGlow(intensity) {
    bldgRig.setNightGlow(intensity);
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode] || PALETTE.ilustrasi;
    const ilus = nextMode === 'ilustrasi';
    bldgRig.applyMode(nextMode);
    sidewalkMat.color.set(sidewalkTex ? (ilus ? '#dcd9d0' : '#c4c1b8') : p.sidewalk);
    majorAsphaltMat.color.set(majorRoadTex ? (ilus ? '#eceff2' : '#d2d7dc') : p.roadPrimary);
    localAsphaltMat.color.set(localRoadTex ? (ilus ? '#d8dde2' : '#c0c5ca') : p.roadResidential);
    dashMat.color.set(markingTex ? (ilus ? '#f5f3ec' : '#e4e2da') : '#ebe9e1');
    ballastMat.color.set(railBallastTex ? (ilus ? '#e8e4dc' : '#d2cec6') : p.railBallast);
    railTrackMat.color.set(ilus ? '#9aa4ae' : '#85909a');
    if (trunkMat) trunkMat.color.set(p.treeTrunk);
  }

  return {
    group,
    updateSignals: junction?.userData.updateSignals,
    renderedBuildings: bldgRig.renderedBuildings,
    renderedTrees,
    updateLod,
    setNightGlow,
    applyMode,
  };
}

// Backwards-compatible export alias
export const buildDistrictGroup = buildDistrictLayer;
