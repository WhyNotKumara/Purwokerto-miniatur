const CLASS_WIDTH = { trunk: 14, primary: 11.5, secondary: 8.5, tertiary: 6.5, residential: 4.5, service: 3, path: 2 };
const SIDEWALK_CLASSES = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
const GRADE_SEPARATED_MIN = { trunk: 13.5, primary: 11, secondary: 8.4, tertiary: 6.6, residential: 4.6, service: 3.5, path: 2.2 };

export function roadWidth({ id, c, w, bridge, underground }) {
  // Two one-way lanes seen in the April 2026 frontage photo and recorded in OSM.
  if (id === 'w188861358') return 6.5;
  if (id === 'w779485041') return 9;
  const width = w || CLASS_WIDTH[c];
  return bridge || underground ? Math.max(width, GRADE_SEPARATED_MIN[c]) : width;
}

export function roadSurfaceWidth(road) {
  if (road.id === 'w779485041') return 9;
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
