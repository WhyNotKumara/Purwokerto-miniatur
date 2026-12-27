const CLASS_WIDTH = { trunk: 14, primary: 11.5, secondary: 8.5, tertiary: 6.5, residential: 4.5, service: 3, path: 2 };
const SIDEWALK_CLASSES = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
const GRADE_SEPARATED_MIN = { trunk: 13.5, primary: 11, secondary: 8.4, tertiary: 6.6, residential: 4.6, service: 3.5, path: 2.2 };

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

export function roadWidth({ id, c, w, bridge, underground }) {
  // Two one-way lanes seen in the April 2026 frontage photo and recorded in OSM.
  if (id === 'w188861358') return 6.5;
  if (id === 'w779485041') return 9;
  if (id === BRI_ROAD_ID) return BRI_ROAD_WIDTH_M;
  const width = w || CLASS_WIDTH[c];
  return bridge || underground ? Math.max(width, GRADE_SEPARATED_MIN[c]) : width;
}

export function roadSurfaceWidth(road) {
  if (road.id === 'w779485041') return 9;
  if (road.id === BRI_ROAD_ID) return BRI_ROAD_SURFACE_WIDTH_M;
  if (road.junctionLane) return road.w;
  return roadWidth(road) + (SIDEWALK_CLASSES.has(road.c) ? 3.2 : 0);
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
