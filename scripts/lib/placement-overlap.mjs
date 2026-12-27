const KINDS = ['road', 'water', 'rail'];
const EPS = 1e-8;

function bounds(ring) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ring.length; i += 2) {
    box[0] = Math.min(box[0], ring[i]);
    box[1] = Math.min(box[1], ring[i + 1]);
    box[2] = Math.max(box[2], ring[i]);
    box[3] = Math.max(box[3], ring[i + 1]);
  }
  return box;
}

function intersects(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

function edges(ring) {
  const result = [];
  for (let i = 0; i < ring.length; i += 2) {
    const j = (i + 2) % ring.length;
    const x = ring[i], dx = ring[j] - x;
    if (Math.abs(dx) < EPS) continue;
    const z = ring[i + 1], slope = (ring[j + 1] - z) / dx;
    result.push({ lo: Math.min(x, ring[j]), hi: Math.max(x, ring[j]), x, z, slope });
  }
  return result;
}

const height = (edge, x) => edge.z + (x - edge.x) * edge.slope;

function intervals(ringEdges, x) {
  const cuts = ringEdges.filter((e) => x > e.lo && x < e.hi).map((e) => height(e, x)).sort((a, b) => a - b);
  const spans = [];
  for (let i = 1; i < cuts.length; i += 2) spans.push([cuts[i - 1], cuts[i]]);
  return spans;
}

export function overlapArea(building, corridors) {
  const box = bounds(building);
  const corridorEdges = corridors.filter((ring) => intersects(box, bounds(ring))).map(edges);
  if (!corridorEdges.length) return 0;
  const buildingEdges = edges(building);
  const allEdges = [...buildingEdges, ...corridorEdges.flat()];
  const cuts = [box[0], box[2]];
  for (let i = 0; i < allEdges.length; i++) {
    const a = allEdges[i];
    if (a.lo > box[0] && a.lo < box[2]) cuts.push(a.lo);
    if (a.hi > box[0] && a.hi < box[2]) cuts.push(a.hi);
    for (let j = 0; j < i; j++) {
      const b = allEdges[j];
      const lo = Math.max(a.lo, b.lo, box[0]), hi = Math.min(a.hi, b.hi, box[2]);
      if (hi <= lo || Math.abs(a.slope - b.slope) < EPS) continue;
      const x = lo + (height(b, lo) - height(a, lo)) / (a.slope - b.slope);
      if (x > lo && x < hi) cuts.push(x);
    }
  }
  cuts.sort((a, b) => a - b);
  let area = 0;
  // Between vertices and edge crossings, each clipped span varies linearly.
  for (let i = 1; i < cuts.length; i++) {
    const dx = cuts[i] - cuts[i - 1];
    if (dx < EPS) continue;
    const x = cuts[i - 1] + dx / 2;
    const inside = intervals(buildingEdges, x);
    const spans = corridorEdges.flatMap((ring) => intervals(ring, x)).sort((a, b) => a[0] - b[0]);
    let end = -Infinity;
    for (const [lo, hi] of spans) {
      for (const [bLo, bHi] of inside) area += dx * Math.max(0, Math.min(hi, bHi) - Math.max(lo, bLo, end));
      end = Math.max(end, hi);
    }
  }
  return area;
}

function corridorRings({ p, r, width }) {
  if (r) return [r];
  const rings = [];
  for (let i = 2; i < p.length; i += 2) {
    const [ax, az, bx, bz] = p.slice(i - 2, i + 2);
    const length = Math.hypot(bx - ax, bz - az);
    if (length < EPS) continue;
    const nx = -(bz - az) * width / (2 * length);
    const nz = (bx - ax) * width / (2 * length);
    rings.push([ax + nx, az + nz, bx + nx, bz + nz, bx - nx, bz - nz, ax - nx, az - nz]);
  }
  return rings;
}

function cells(box) {
  const result = [];
  for (let x = Math.floor(box[0] / 32); x <= Math.floor(box[2] / 32); x++) {
    for (let z = Math.floor(box[1] / 32); z <= Math.floor(box[3] / 32); z++) result.push(`${x}:${z}`);
  }
  return result;
}

export function auditPlacements(buildings, corridors) {
  const grid = new Map();
  for (const corridor of corridors) {
    for (const ring of corridorRings(corridor)) {
      const box = bounds(ring);
      const segment = { corridor, ring, box };
      for (const cell of cells(box)) {
        if (!grid.has(cell)) grid.set(cell, []);
        grid.get(cell).push(segment);
      }
    }
  }
  return buildings.map((building) => {
    const box = bounds(building.r);
    const candidates = new Set(cells(box).flatMap((cell) => grid.get(cell) || []));
    const groups = new Map();
    for (const { corridor, ring, box: other } of candidates) {
      if (!intersects(box, other)) continue;
      if (!groups.has(corridor)) groups.set(corridor, []);
      groups.get(corridor).push(ring);
    }
    const atGrade = {}, separated = {}, operational = {}, hits = [];
    const gradeRings = Object.fromEntries(KINDS.map((k) => [k, []]));
    const separatedRings = Object.fromEntries(KINDS.map((k) => [k, []]));
    const operationalRings = Object.fromEntries(KINDS.map((k) => [k, []]));
    for (const [corridor, rings] of groups) {
      const isSeparated = Boolean(corridor.bridge || corridor.underground || building.overhead);
      const isOperational = !isSeparated && building.railDepot && corridor.kind === 'rail';
      const area = overlapArea(building.r, rings);
      if (area < EPS) continue;
      hits.push({ id: corridor.id, kind: corridor.kind, area, separated: isSeparated, ...(isOperational && { operational: true }) });
      (isSeparated ? separatedRings : isOperational ? operationalRings : gradeRings)[corridor.kind].push(...rings);
    }
    for (const kind of KINDS) {
      atGrade[kind] = overlapArea(building.r, gradeRings[kind]);
      separated[kind] = overlapArea(building.r, separatedRings[kind]);
      operational[kind] = overlapArea(building.r, operationalRings[kind]);
    }
    return { id: building.id, atGrade, separated, operational, hits };
  });
}
