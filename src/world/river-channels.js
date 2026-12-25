import * as THREE from 'three';
import { PALETTE } from '../config.js';

function quad(buffer, a, b, c, d, start = 0, end = 1) {
  buffer.positions.push(...a, ...b, ...c, ...a, ...c, ...d);
  buffer.uvs.push(0, start, 1, start, 1, end, 0, start, 1, end, 0, end);
}

function surface(name, buffer, material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffer.positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(buffer.uvs, 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildRiverChannels(waterways, sampler, textures, mode) {
  const banks = { positions: [], uvs: [] };
  const water = { positions: [], uvs: [] };
  const cuts = [];
  for (const { p, w } of waterways) {
    const points = [];
    for (let i = 2; i < p.length; i += 2) {
      const [x, z, ex, ez] = p.slice(i - 2, i + 2);
      const len = Math.hypot(ex - x, ez - z);
      if (len < 0.01) continue;
      const steps = Math.ceil(len / 12);
      for (let step = 0; step < steps; step++) {
        const t = step / steps;
        points.push([x + (ex - x) * t, z + (ez - z) * t]);
      }
    }
    if (points.length === 0) continue;
    points.push(p.slice(-2));

    // shortcut: coarse DEM has no surveyed channel sections, use procedural profiles until bank surveys are available.
    const half = w * 0.5;
    const bankWidth = Math.max(1.1, Math.min(3.0, w * 0.2));
    const depth = Math.max(1.25, Math.min(3.6, w * 0.29));
    let previous;
    let distance = 0;
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const lenIn = Math.hypot(x - a[0], z - a[1]) || 1;
      const lenOut = Math.hypot(b[0] - x, b[1] - z) || 1;
      const ni = [(a[1] - z) / lenIn, (x - a[0]) / lenIn];
      const no = [(z - b[1]) / lenOut, (b[0] - x) / lenOut];
      const nx = ni[0] + no[0], nz = ni[1] + no[1];
      const scale = 1 / Math.max(0.7, i === points.length - 1 ? 1 : nx * no[0] + nz * no[1]);
      const offset = (v, y) => [x + nx * scale * v, y, z + nz * scale * v];
      const left = offset(half + bankWidth, 0);
      const right = offset(-half - bankWidth, 0);
      left[1] = sampler.getTerrainHeight(left[0], left[2]) + 0.12;
      right[1] = sampler.getTerrainHeight(right[0], right[2]) + 0.12;
      const waterY = Math.min(left[1], right[1], sampler.getTerrainHeight(x, z)) - depth;
      const l = offset(half, waterY), r = offset(-half, waterY);
      const bottomL = offset(half * 0.82, waterY - depth * 0.35);
      const bottomR = offset(-half * 0.82, waterY - depth * 0.35);
      if (previous) {
        const d = distance + Math.hypot(x - a[0], z - a[1]) / 14;
        cuts.push([previous.left, previous.right, right, left]);
        quad(banks, previous.left, previous.bottomL, bottomL, left, distance, d);
        quad(banks, previous.bottomR, previous.right, right, bottomR, distance, d);
        quad(banks, previous.bottomL, previous.bottomR, bottomR, bottomL, distance, d);
        quad(water, previous.l, previous.r, r, l, distance, d);
        distance = d;
      }
      if (i === 0 || i === points.length - 1) quad(banks, left, right, bottomR, bottomL);
      previous = { left, right, l, r, bottomL, bottomR };
    }
  }

  const bankMat = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide });
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.riverWater || null, roughness: 0.19, metalness: 0.16, side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = 'recessed-river-channels';
  group.add(surface('river-bed-and-banks', banks, bankMat), surface('river-surface', water, waterMat));
  const applyMode = (value) => {
    const palette = PALETTE[value] || PALETTE.ilustrasi;
    bankMat.color.set(palette.embankment).lerp(new THREE.Color('#947951'), 0.33);
    waterMat.color.set(textures.riverWater ? '#ffffff' : palette.water);
  };
  applyMode(mode);
  return { group, cuts, applyMode };
}

// Subtract convex bank outlines from the terrain triangles. Interpolating all five
// components at each cut keeps the original DEM triangles and texture UVs intact.
function subtractConvex(polygon, cut, out) {
  const side = (a, b, v) => (b[0] - a[0]) * (v[2] - a[2]) - (b[2] - a[2]) * (v[0] - a[0]);
  const orientation = Math.sign(side(cut[0], cut[1], cut[2]));
  if (!orientation) { out.push(polygon); return; }
  if (cut.some((a, i) => polygon.every((p) => orientation * side(a, cut[(i + 1) % cut.length], p) <= 0))) {
    out.push(polygon);
    return;
  }
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length];
    const inside = [], outside = [];
    let last = polygon.at(-1);
    let prev = orientation * side(a, b, last);
    for (const point of polygon) {
      const curr = orientation * side(a, b, point);
      if ((prev < 0) !== (curr < 0)) {
        const t = prev / (prev - curr);
        const edge = last.map((v, k) => v + (point[k] - v) * t);
        inside.push(edge);
        outside.push(edge);
      }
      (curr < 0 ? outside : inside).push(point);
      last = point;
      prev = curr;
    }
    if (outside.length >= 3) out.push(outside);
    if (inside.length < 3) return;
    polygon = inside;
  }
}

export function buildRiverBridges(bridges, sampler) {
  const concrete = { positions: [], uvs: [] };
  const rails = { positions: [], uvs: [] };
  for (const bridge of bridges) {
    const { p, c, w } = bridge;
    const mainRoad = ['trunk', 'primary', 'secondary', 'tertiary'].includes(c);
    const deckWidth = bridge.deckWidth || (c ? mainRoad ? Math.max(w, c === 'tertiary' ? 6.6 : w) + 3.2
      : c === 'residential' ? Math.max(w, 4.6) : c === 'service' ? 3.5 : w : 5.4);
    const half = deckWidth * 0.5;
    const thickness = mainRoad || !c ? 0.7 : 0.35;
    for (let i = 2; i < p.length; i += 2) {
      const [ax, az, bx, bz] = p.slice(i - 2, i + 2);
      const length = Math.hypot(bx - ax, bz - az);
      if (length < 0.01) continue;
      const nx = (az - bz) / length, nz = (bx - ax) / length;
      const point = (t, offset, lift) => {
        const x = ax + (bx - ax) * t + nx * offset;
        const z = az + (bz - az) * t + nz * offset;
        return [x, sampler.getTerrainHeight(x, z) + lift, z];
      };
      const strip = (buffer, from, to, bottom, top, start, end) => {
        const a = point(start, from, bottom), b = point(start, to, bottom);
        const d = point(end, from, bottom), e = point(end, to, bottom);
        const A = point(start, from, top), B = point(start, to, top);
        const D = point(end, from, top), E = point(end, to, top);
        quad(buffer, A, B, E, D);
        quad(buffer, a, d, e, b);
        quad(buffer, a, A, D, d);
        quad(buffer, b, e, E, B);
        quad(buffer, a, b, B, A);
        quad(buffer, d, D, E, e);
      };
      const top = 0.20;
      strip(concrete, -half, half, top - thickness, top, 0, 1);
      for (const sign of [-1, 1]) {
        const edge = sign * half;
        const inner = (half - 0.23) * sign;
        const material = mainRoad || !c ? concrete : rails;
        strip(material, inner, edge, mainRoad || !c ? top : 1.02, 1.17, 0, 1);
        if (!mainRoad && c) {
          const posts = Math.ceil(length / 2.8);
          for (let j = 0; j <= posts; j++) {
            strip(rails, inner, edge, top, 1.02, Math.max(0, j / posts - 0.055 / length), Math.min(1, j / posts + 0.055 / length));
          }
        }
      }
      const supports = bridge.spans ? Array.from({ length: bridge.spans - 1 }, (_, j) => (j + 1) / bridge.spans)
        : length >= 22 && (mainRoad || !c) ? [1 / 3, 2 / 3] : [];
      if (supports.length) {
        for (const t of supports) {
          strip(concrete, -half * 0.54, half * 0.54, -5, top - thickness, t - 0.55 / length, t + 0.55 / length);
        }
      }
    }
  }
  const group = new THREE.Group();
  group.name = 'osm-river-bridges';
  for (const [name, buffer, color] of [['bridge-decks-and-parapets', concrete, '#b5aaa0'], ['bridge-railings', rails, '#656c70']]) {
    const mesh = surface(name, buffer, new THREE.MeshStandardMaterial({ color, roughness: 0.77, side: THREE.DoubleSide }));
    mesh.castShadow = true;
    group.add(mesh);
  }
  return group;
}

export function cutTerrainChannels(geometry, cuts, bounds, columns, rows) {
  if (!cuts.length) return;
  const [x0, z0, x1, z1] = bounds;
  const toCol = (x) => Math.floor((x - x0) * columns / (x1 - x0));
  const toRow = (z) => Math.floor((z - z0) * rows / (z1 - z0));
  const cells = new Map();
  for (const cut of cuts) {
    const xs = cut.map((p) => p[0]), zs = cut.map((p) => p[2]);
    for (let row = Math.max(0, toRow(Math.min(...zs))); row <= Math.min(rows - 1, toRow(Math.max(...zs))); row++) {
      for (let col = Math.max(0, toCol(Math.min(...xs))); col <= Math.min(columns - 1, toCol(Math.max(...xs))); col++) {
        const id = row * columns + col;
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(cut);
      }
    }
  }
  const position = Array.from(geometry.attributes.position.array);
  const uv = Array.from(geometry.attributes.uv.array);
  const indices = [];
  const original = geometry.index.array;
  for (let i = 0; i < original.length; i += 3) {
    const cell = cells.get(Math.floor(i / 6));
    const a = original[i], b = original[i + 1], c = original[i + 2];
    if (!cell) {
      indices.push(a, b, c);
      continue;
    }
    let polygons = [[a, b, c].map((k) => [position[3 * k], position[3 * k + 1], position[3 * k + 2], uv[2 * k], uv[2 * k + 1]])];
    for (const cut of cell) {
      const remaining = [];
      for (const polygon of polygons) subtractConvex(polygon, cut, remaining);
      polygons = remaining;
    }
    for (const polygon of polygons) {
      const k = position.length / 3;
      for (const [x, y, z, u, v] of polygon) {
        position.push(x, y, z);
        uv.push(u, v);
      }
      for (let j = 1; j < polygon.length - 1; j++) indices.push(k, k + j, k + j + 1);
    }
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.deleteAttribute('normal');
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
}
