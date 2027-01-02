const CLASS_WIDTH = { trunk: 14, primary: 11.5, secondary: 8.5, tertiary: 6.5, residential: 4.5, service: 3, path: 2 };
const SIDEWALK_CLASSES = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
const GRADE_SEPARATED_MIN = { trunk: 13.5, primary: 11, secondary: 8.4, tertiary: 6.6, residential: 4.6, service: 3.5, path: 2.2 };

// Pedestrian sidewalk walking band clearances (measured from asphalt edge and outer curb edge)
export const SIDEWALK_CLEAR_INNER_M = 0.45;
export const SIDEWALK_CLEAR_OUTER_M = 0.35;

// Verified concentric geometry for Bundaran Tugu Gada Rujak Polo (w779485041)
// Coordinated to the centimeter with @west-bridges-tugu monument island (R_in = 12.50 m).
export const TUGU_ROUNDABOUT_ID = 'w779485041';
export const TUGU_CENTER = Object.freeze([-1214.5, -22.3]);
export const TUGU_RING_SEGMENTS = 48;
export const TUGU_RING_INNER_R = 12.5;
export const TUGU_RING_OUTER_R = 21.5;
export const TUGU_RING_CENTER_R = 17.0;
export const TUGU_SIDEWALK_OUTER_R = 23.1;

// Jalan RA. Wiriatmaja (alt/old name: Jalan Bank) beside Museum BRI & BRI KC Purwokerto.
// OSM tags highway=unclassified, lanes=2, sidewalk=both, surface=asphalt, oneway=no,
// so classifyRoad previously dropped it to residential 4.5 m with zero sidewalks/markings.
export const BRI_ROAD_ID = 'w188867662';
export const BRI_ROAD_WIDTH_M = 8.0;
export const BRI_ROAD_SURFACE_WIDTH_M = 9.5; // 8.0 carriageway + 0.75 m curb/sidewalk per side (clears nearest building 4.76 m)

export function isUpgradedBriRoad(road) {
  return road?.id === BRI_ROAD_ID;
}

export function hasRoadSidewalks(road) {
  return SIDEWALK_CLASSES.has(road?.c) || isUpgradedBriRoad(road);
}

/**
 * Width of ONE raised sidewalk strip (per side) in meters.
 * 1.6 m for trunk/primary/secondary/tertiary, 0.75 m for BRI road, 0 for local/service/path.
 */
export function roadSidewalkWidth(road) {
  if (!road || road.id === TUGU_ROUNDABOUT_ID || road.junctionLane) return 0;
  return Math.max(0, Math.round((roadSurfaceWidth(road) - roadWidth(road)) * 500) / 1000);
}

/**
 * Unified road marking hierarchy shared across all 5 districts.
 */
export function roadMarkingSpec(road) {
  const c = road?.c;
  const rw = roadWidth(road);
  const isMajor = c === 'trunk' || c === 'primary';
  const isSec = c === 'secondary';
  const hasShoulder = isMajor || isSec || isUpgradedBriRoad(road) || road?.id === 'w190006884';
  return {
    lineW: isMajor ? 0.32 : isSec ? 0.28 : 0.24,
    dashLen: c === 'tertiary' ? 4.8 : 5.0,
    gapLen: isMajor ? 5.6 : isSec ? 5.8 : 6.0,
    shoulderLines: hasShoulder,
    edgeOffset: Math.max(0.5, rw * 0.5 - (isUpgradedBriRoad(road) || road?.id === 'w190006884' ? 0.18 : 0.22)),
    edgeWidth: isUpgradedBriRoad(road) || road?.id === 'w190006884' ? 0.16 : 0.15,
  };
}

/**
 * Returns a signed lateral offset from the road centerline that places a pedestrian
 * strictly INSIDE the raised sidewalk strip (NEVER inside the asphalt carriageway!).
 *   - For standard sidewalk roads (1.6 m strip): |offset| in [rw/2 + 0.45, rsw/2 - 0.35].
 *   - For narrow upgraded sidewalks (e.g. BRI 0.75 m strip): exact midpoint (rw + rsw)/4.
 *   - For non-sidewalk classes: outer verge at rw/2 + 0.65 (still strictly off asphalt).
 * @param {object} road - OSM road object ({ id, c, w, bridge, underground, junctionLane })
 * @param {number} side - +1 (left of travel) or -1 (right of travel)
 * @param {number} jitter - deterministic offset selector in [-1, 1]
 */
export function sidewalkLateralOffset(road, side = 1, jitter = 0) {
  const hw = roadWidth(road) * 0.5;
  const hsw = roadSurfaceWidth(road) * 0.5;
  const sign = side >= 0 ? 1 : -1;
  if (hsw > hw) {
    const lo = hw + SIDEWALK_CLEAR_INNER_M;
    const hi = hsw - SIDEWALK_CLEAR_OUTER_M;
    if (lo > hi) {
      return sign * ((hw + hsw) * 0.5);
    }
    const t = Math.max(0, Math.min(1, jitter * 0.5 + 0.5));
    return sign * (lo + t * (hi - lo));
  }
  return sign * (hw + 0.65);
}

/**
 * Computes a pedestrian world XZ position strictly on the raised sidewalk of an OSM road.
 */
export function computePedestrianWalkPosition(road, dist, side = 1, jitter = 0) {
  const p = road?.p;
  if (!Array.isArray(p) || p.length < 4) return null;
  const segCount = Math.floor(p.length / 2) - 1;
  let totalLen = 0;
  const segLens = [];
  for (let i = 0; i < segCount; i++) {
    const len = Math.hypot(p[i * 2 + 2] - p[i * 2], p[i * 2 + 3] - p[i * 2 + 1]);
    segLens.push(len);
    totalLen += len;
  }
  if (totalLen <= 1e-4) return null;
  let d = dist % totalLen;
  if (d < 0) d += totalLen;
  let acc = 0;
  let idx = 0;
  while (idx < segCount - 1 && acc + segLens[idx] < d) {
    acc += segLens[idx];
    idx++;
  }
  const segLen = Math.max(1e-5, segLens[idx]);
  const f = (d - acc) / segLen;
  const ax = p[idx * 2];
  const az = p[idx * 2 + 1];
  const bx = p[idx * 2 + 2];
  const bz = p[idx * 2 + 3];
  const cx = ax + (bx - ax) * f;
  const cz = az + (bz - az) * f;
  const ang = Math.atan2(bx - ax, bz - az);
  const lateralOffset = sidewalkLateralOffset(road, side, jitter);
  // Matches samplePolylineDist normal convention: (+cos(ang), -sin(ang)) points left of travel
  const x = cx + Math.cos(ang) * lateralOffset;
  const z = cz - Math.sin(ang) * lateralOffset;
  const rw = roadWidth(road);
  const rsw = roadSurfaceWidth(road);
  const absOff = Math.abs(lateralOffset);
  return {
    x,
    z,
    ang,
    lateralOffset,
    roadWidth: rw,
    surfaceWidth: rsw,
    onSidewalk: rsw > rw ? (absOff > rw * 0.5 && absOff < rsw * 0.5) : absOff > rw * 0.5,
  };
}

const ALUN_ALUN_WEST_ROAD_WIDTH = 6.5;
const ALUN_ALUN_MATCH_WEST_WIDTH = new Set(['w188861358', 'w189196437', 'w189196365']);
const WHITELISTED_WIDTH_OVERRIDES = new Set([...ALUN_ALUN_MATCH_WEST_WIDTH, TUGU_ROUNDABOUT_ID, BRI_ROAD_ID]);

/**
 * Pure consistency audit for OSM road widths & sidewalk strips across all districts.
 */
export function auditRoadWidthConsistency(roads = []) {
  const byClass = {};
  const anomalies = [];
  for (const r of roads) {
    if (!r || !r.c) continue;
    const rw = roadWidth(r);
    const rsw = roadSurfaceWidth(r);
    const sw = roadSidewalkWidth(r);
    if (!byClass[r.c]) {
      byClass[r.c] = { count: 0, minW: rw, maxW: rw, minSurface: rsw, maxSurface: rsw, sidewalkW: sw };
    }
    const entry = byClass[r.c];
    entry.count++;
    entry.minW = Math.min(entry.minW, rw);
    entry.maxW = Math.max(entry.maxW, rw);
    entry.minSurface = Math.min(entry.minSurface, rsw);
    entry.maxSurface = Math.max(entry.maxSurface, rsw);
    const expected = BUNG_KARNO_CORRIDOR.has(r.id) ? BUNG_KARNO_WIDTH : CLASS_WIDTH[r.c];
    if (
      expected !== undefined &&
      rw !== expected &&
      !WHITELISTED_WIDTH_OVERRIDES.has(r.id) &&
      !r.junctionLane &&
      !r.bridge &&
      !r.underground
    ) {
      anomalies.push({ id: r.id, c: r.c, w: r.w, resolved: rw, expected });
    }
  }
  return { byClass, anomalies };
}

/**
 * Left-hand-drive lane center offset (Indonesian convention: drive on the left).
 * Positive lateral shifts left of travel direction (+1 forward, -1 reverse).
 */
export function briRoadLaneOffset(dir) {
  return dir >= 0 ? 1.9 : -1.9;
}

// These OSM ways belong to the overview spine only. Keep the UMP section at street zoom.
export function umpApproaches(roads) {
  return roads.flatMap(r => {
    const end = { w277183434: 4241.4, w178418527: 3871.7, w190006397: 3916.7 }[r.id];
    if (!end) return [];
    const i = r.p.indexOf(end);
    if (i < 0) return [];
    return [{ ...r, p: r.id === 'w178418527' ? r.p.slice(0, i + 2) : r.p.slice(i) }];
  });
}

// Compress the rendered lot perpendicular to the nearest road segment, keeping its rear fixed.
export function umpFrontage({ cx, cz, r }, road) {
  const { p } = road;
  let nearest = 40, nx, nz;
  for (let i = 0; i < p.length - 2; i += 2) {
    const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
    const t = Math.min(1, Math.max(0, ((cx - p[i]) * dx + (cz - p[i + 1]) * dz) / (dx * dx + dz * dz)));
    const x = cx - p[i] - t * dx, z = cz - p[i + 1] - t * dz;
    const distance = Math.hypot(x, z);
    if (distance >= nearest || !distance) continue;
    nearest = distance;
    nx = x / distance;
    nz = z / distance;
  }
  if (nx === undefined) return r;
  const depth = [];
  for (let i = 0; i < r.length; i += 2) depth.push(nearest + (r[i] - cx) * nx + (r[i + 1] - cz) * nz);
  const front = Math.min(...depth), rear = Math.max(...depth);
  const edge = roadSurfaceWidth(road) / 2 + 0.65;
  if (front >= edge || rear <= edge) return r;
  return r.map((v, i) => v + (i % 2 ? nz : nx) * (edge - front) * (rear - depth[i >> 1]) / (rear - front));
}

export const BUNG_KARNO_WIDTH = CLASS_WIDTH.primary;
export const BUNG_KARNO_CORRIDOR = new Set([
  'w997599877', 'w997599878', 'w997599875', 'w1191730480',
  'w1102522555', 'w1191730479', 'w1102522554', 'w997599876', 'w1001618577',
]);

export function roadWidth({ id, c, w, bridge, underground }) {
  if (BUNG_KARNO_CORRIDOR.has(id)) return BUNG_KARNO_WIDTH;
  // Match the north and east carriageways to Jalan Mesjid on the west edge.
  if (ALUN_ALUN_MATCH_WEST_WIDTH.has(id)) return ALUN_ALUN_WEST_ROAD_WIDTH;
  if (id === TUGU_ROUNDABOUT_ID) return TUGU_RING_OUTER_R - TUGU_RING_INNER_R;
  if (id === BRI_ROAD_ID) return BRI_ROAD_WIDTH_M;
  const width = w || CLASS_WIDTH[c];
  return bridge || underground ? Math.max(width, GRADE_SEPARATED_MIN[c]) : width;
}

export function roadSurfaceWidth(road) {
  if (road.id === TUGU_ROUNDABOUT_ID) return TUGU_RING_OUTER_R - TUGU_RING_INNER_R;
  if (road.id === BRI_ROAD_ID) return BRI_ROAD_SURFACE_WIDTH_M;
  if (road.junctionLane) return road.w;
  return roadWidth(road) + (SIDEWALK_CLASSES.has(road.c) ? 3.2 : 0);
}

/**
 * Generates a closed circular polyline of `segments` points around (cx, cz) at radius r.
 * Used for smooth concentric roundabout centerlines/lane dividers.
 */
export function buildCircularPolylineFlat(cx, cz, radius, segments = TUGU_RING_SEGMENTS) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(cx + Math.cos(a) * radius, cz + Math.sin(a) * radius);
  }
  return pts;
}

export const KOBER_BRIDGE_ID = 'w188869091';
export const KOBER_SPAN = Object.freeze([-1315.1, -546.8, -1314.7, -572.3]);
export const KOBER_APPROACH_IDS = Object.freeze(['w778730746', 'w188869542']);
const KOBER_RAMP_RUN = 58;

// shortcut: deck clearance for the simulation, replace with surveyed grades when available.
export function koberDeckY(sampler) {
  const [ax, az, bx, bz] = KOBER_SPAN;
  return sampler.getTerrainHeight((ax + bx) / 2, (az + bz) / 2) + 5.9;
}

export function koberRoadOffset(id, sampler) {
  if (id !== KOBER_BRIDGE_ID && !KOBER_APPROACH_IDS.includes(id)) return undefined;
  const [, south, , north] = KOBER_SPAN;
  const deckBase = koberDeckY(sampler) - 0.34;
  return (x, z) => {
    const outside = Math.max(0, z - south, north - z);
    const progress = Math.max(0, 1 - outside / KOBER_RAMP_RUN);
    const blend = progress * progress * (3 - 2 * progress);
    return (deckBase - sampler.getTerrainHeight(x, z)) * blend;
  };
}

export function bridgeSurfacePath(road) {
  if (road.id !== 'w189172332') return road.p;
  const [ax, az, x, z] = road.p.slice(-4);
  const scale = 0.85 / Math.hypot(x - ax, z - az);
  // The wearing course overlaps the skewed abutment. Surveyed deck geometry stays fixed.
  return [...road.p, x + (x - ax) * scale, z + (z - az) * scale];
}

// Clip only the east edge of the rendered compound, behind the sidewalk.
// shortcut: photographed frontage only, recompute against a surveyed road edge when available.
export function mosqueApronRing(ring) {
  const east = -547;
  const result = [];
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + ring.length - 2) % ring.length;
    const [x, z] = ring.slice(i, i + 2);
    const [px, pz] = ring.slice(j, j + 2);
    if ((x <= east) !== (px <= east)) result.push(east, pz + (z - pz) * (east - px) / (x - px));
    if (x <= east) result.push(x, z);
  }
  return result;
}
