import { clamp, smoothstep } from './math.js';

// One profile for the terrain opening, roads, railway deck and moving vehicles.
export const UNDERPASS_LEVELS = Object.freeze({ roadLift: 0.34, vehicleLift: 0.38, deckTop: 0.14, deckThickness: 1.02, railLift: 0.28 });
export const UNDERPASS_LANE_WIDTH = 6.8;

export const UNDERPASS_ROAD_IDS = Object.freeze(new Set([
  'w749670387',
  'w749670388',
  'w749670389',
  'w749670390',
  'w749670393',
  'w749670395',
]));

export const UNDERPASS_CUT_HALF_WIDTH = 9.2;
export const UNDERPASS_MAX_DEPTH = 6.0;

// Exact 11-point centerline polyline (east grade -> east portal -> box -> west portal -> west grade)
export const UNDERPASS_TRENCH_SPINE = Object.freeze([
  [-1244.6, 173.7], // 0: east ramp grade mouth (d = 0 m)
  [-1254.0, 181.8], // 1
  [-1266.0, 187.2], // 2
  [-1281.5, 190.4], // 3
  [-1307.2, 187.6], // 4: East portal (d = -6.0 m)
  [-1318.3, 186.3], // 5: Box center beneath active rails (d = -6.0 m)
  [-1328.1, 185.1], // 6: West portal (d = -6.0 m)
  [-1345.2, 179.8], // 7
  [-1354.5, 171.5], // 8
  [-1360.2, 163.0], // 9
  [-1363.0, 148.0], // 10: west ramp grade mouth (d = 0 m)
]);

export const UNDERPASS_CUM_DIST = (() => {
  const arr = [0];
  for (let i = 1; i < UNDERPASS_TRENCH_SPINE.length; i++) {
    const a = UNDERPASS_TRENCH_SPINE[i - 1];
    const b = UNDERPASS_TRENCH_SPINE[i];
    arr.push(arr[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return arr;
})();

export const UNDERPASS_EAST_PORTAL_S = UNDERPASS_CUM_DIST[4];
export const UNDERPASS_WEST_PORTAL_S = UNDERPASS_CUM_DIST[6];
export const UNDERPASS_TOTAL_S = UNDERPASS_CUM_DIST[UNDERPASS_CUM_DIST.length - 1];

export function underpassDepthAtArcS(s) {
  if (s <= 0 || s >= UNDERPASS_TOTAL_S) return 0;
  if (s < UNDERPASS_EAST_PORTAL_S) {
    return UNDERPASS_MAX_DEPTH * smoothstep(0, UNDERPASS_EAST_PORTAL_S, s);
  }
  if (s <= UNDERPASS_WEST_PORTAL_S) {
    return UNDERPASS_MAX_DEPTH;
  }
  return UNDERPASS_MAX_DEPTH * (1 - smoothstep(UNDERPASS_WEST_PORTAL_S, UNDERPASS_TOTAL_S, s));
}

export function getUnderpassTrenchDepth(x, z, maxHalfWidth = 14.5) {
  if (x < -1382 || x > -1228 || z < 134 || z > 210) return 0;
  let bestD2 = Infinity;
  let bestS = 0;
  for (let i = 0; i < UNDERPASS_TRENCH_SPINE.length - 1; i++) {
    const a = UNDERPASS_TRENCH_SPINE[i];
    const b = UNDERPASS_TRENCH_SPINE[i + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / len2, 0, 1);
    const px = a[0] + dx * t;
    const pz = a[1] + dz * t;
    const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (d2 < bestD2) {
      bestD2 = d2;
      bestS = UNDERPASS_CUM_DIST[i] + (UNDERPASS_CUM_DIST[i + 1] - UNDERPASS_CUM_DIST[i]) * t;
    }
  }
  if (bestD2 > maxHalfWidth * maxHalfWidth) return 0;
  return underpassDepthAtArcS(bestS);
}

export function buildUnderpassTerrainCuts(halfWidth = UNDERPASS_CUT_HALF_WIDTH) {
  const n = UNDERPASS_TRENCH_SPINE.length;
  const leftPts = new Array(n);
  const rightPts = new Array(n);

  for (let i = 0; i < n; i++) {
    const [x, z] = UNDERPASS_TRENCH_SPINE[i];
    const prev = UNDERPASS_TRENCH_SPINE[Math.max(0, i - 1)];
    const next = UNDERPASS_TRENCH_SPINE[Math.min(n - 1, i + 1)];
    let nx = 0;
    let nz = 0;
    if (i > 0) {
      const dx = x - prev[0];
      const dz = z - prev[1];
      const len = Math.hypot(dx, dz) || 1;
      nx += -dz / len;
      nz += dx / len;
    }
    if (i < n - 1) {
      const dx = next[0] - x;
      const dz = next[1] - z;
      const len = Math.hypot(dx, dz) || 1;
      nx += -dz / len;
      nz += dx / len;
    }
    const nLen = Math.hypot(nx, nz) || 1;
    nx /= nLen;
    nz /= nLen;
    let miter = 1.0;
    if (i > 0 && i < n - 1) {
      const dx = next[0] - x;
      const dz = next[1] - z;
      const len = Math.hypot(dx, dz) || 1;
      const dot = Math.max(0.7, nx * (-dz / len) + nz * (dx / len));
      miter = Math.min(1.25, 1 / dot);
    }
    const off = halfWidth * miter;
    leftPts[i] = [x + nx * off, 0, z + nz * off];
    rightPts[i] = [x - nx * off, 0, z - nz * off];
  }

  const cuts = [];
  for (let i = 0; i < n - 1; i++) {
    // Emit two guaranteed-convex triangles per trench segment
    cuts.push([leftPts[i], rightPts[i], rightPts[i + 1]]);
    cuts.push([leftPts[i], rightPts[i + 1], leftPts[i + 1]]);
  }
  return cuts;
}
