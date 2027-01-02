import * as THREE from 'three';
import {
  extrudePolygonMesh,
  insetPolygonRing,
  make3DChannelSign,
  ringBounds,
} from './alun-alun-landmarks.js';

/**
 * Part 2 Civic Corridor Landmarks:
 * - Purwokerto Timur: Jl. Jenderal Gatot Subroto corridor (Tugu Pembangunan,
 *   GKI Gatot Subroto, Katedral Kristus Raja, SMP Susteran, SMP Bruderan,
 *   SMAN 2, SMAN 1) and Jl. Dr. Angka compounds (Masjid 17 Purwokerto &
 *   RSUD Prof. Dr. Margono Soekarjo — Unit Geriatri / Paviliun Abiyasa).
 * - Purwokerto Selatan: Monumen Jenderal Gatot Soebroto (Berkoh, w181772829),
 *   Pengadilan Negeri Purwokerto Kelas I B (Jl. Gerilya No. 241),
 *   Tugu Estafet (roundabout Jl. Gerilya x Jl. KH. Wachid Hasyim x Jl. S. Parman),
 *   and Taman Kota Andhang Pangrenan (w295950197).
 *
 * ZERO Math.random, ZERO flat PNG sticker signage, ZERO photo textures.
 * All unproven colors/roofs/finials stay conservative and marked UNKNOWN in
 * docs/research/koridor-gatot-subroto-berkoh-pn.md,
 * docs/research/doktor-angka.md, and
 * docs/research/tugu-estafet-andhang-pangrenan.md.
 */

export const TUGU_PEMBANGUNAN_CENTER = Object.freeze([357.45, -264.45]);
export const MONUMEN_GATOT_SOEBROTO_CENTER = Object.freeze([3687.15, 1613.25]);
export const TUGU_ESTAFET_CENTER = Object.freeze([1088.25, 1720.15]);

export const ANDHANG_PANGRENAN_PARK_ID = 'w295950197';

export const GATOT_SUBROTO_UPGRADED_IDS = Object.freeze(new Set([
  'w851621400',  // Masjid 17 dome footprint
  'w851621399',  // South frontage
  'ov_717b24b1e0', // East annex
  'w189647157',  // Margono Geriatri / Paviliun Abiyasa
  'w868733420',  // GKI Gatot Subroto
  'w1081304008', // Katedral Kristus Raja (Jl. Gereja No. 3; OSM name blank)
  'w851198687',  // SMP Susteran Purwokerto (OSM name blank)
  'w851282136',  // SMP Bruderan Purwokerto (OSM name blank)
  'w189646092',  // SMAN 2 Purwokerto (OSM name blank)
  'w189646767',  // SMAN 1 Purwokerto (OSM name blank)
]));

export const BERKOH_GERILYA_UPGRADED_IDS = Object.freeze(new Set([
  'w850938460',  // Pengadilan Negeri Purwokerto Kelas I B (OSM name blank)
]));

function addBox(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function makeMaterials(textures) {
  return {
    white: new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.78 }),
    cream: new THREE.MeshStandardMaterial({ color: '#e7dec9', roughness: 0.82 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#cfccc3', roughness: 0.86 }),
    slate: new THREE.MeshStandardMaterial({ color: '#474f57', roughness: 0.68, metalness: 0.18 }),
    darkRecess: new THREE.MeshStandardMaterial({ color: '#1d2732', roughness: 0.5 }),
    terracotta: new THREE.MeshStandardMaterial({
      map: textures?.roofTileNeutral || null,
      color: '#8e4028',
      roughness: 0.84,
    }),
    terracottaDark: new THREE.MeshStandardMaterial({
      map: textures?.roofTileNeutral || null,
      color: '#632e1d',
      roughness: 0.86,
    }),
    wood: new THREE.MeshStandardMaterial({ color: '#5c3a22', roughness: 0.86 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d7b04e', roughness: 0.34, metalness: 0.72 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#4a3d2b', roughness: 0.42, metalness: 0.68 }),
    grass: new THREE.MeshStandardMaterial({
      map: textures?.grass || null,
      color: textures?.grass ? '#b8d4a0' : '#4a7f37',
      roughness: 0.94,
    }),
    paving: new THREE.MeshStandardMaterial({ color: '#b7b3a8', roughness: 0.9 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#4c5259', roughness: 0.92 }),
    paintLine: new THREE.MeshStandardMaterial({ color: '#eae6dc', roughness: 0.8 }),
    paintYellow: new THREE.MeshStandardMaterial({ color: '#d8b24c', roughness: 0.78 }),
    iron: new THREE.MeshStandardMaterial({ color: '#2b323a', roughness: 0.52, metalness: 0.45 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#5e432c', roughness: 0.92 }),
    leafDark: new THREE.MeshStandardMaterial({ color: '#2f6327', roughness: 0.88 }),
    leafMid: new THREE.MeshStandardMaterial({ color: '#407c31', roughness: 0.86 }),
    leafBright: new THREE.MeshStandardMaterial({ color: '#57963d', roughness: 0.84 }),
    emerald: new THREE.MeshStandardMaterial({ color: '#1f6a48', roughness: 0.74 }),
    hospitalRed: new THREE.MeshStandardMaterial({ color: '#b2342c', roughness: 0.56 }),
    flameGold: new THREE.MeshStandardMaterial({
      color: '#e5a93c',
      emissive: '#c86f18',
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.55,
    }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff4d2',
      emissive: '#ffcf78',
      emissiveIntensity: 0.16,
      roughness: 0.3,
    }),
    lanternRed: new THREE.MeshStandardMaterial({
      color: '#d4483c',
      emissive: '#9c2d1f',
      emissiveIntensity: 0.18,
      roughness: 0.5,
    }),
    lanternAmber: new THREE.MeshStandardMaterial({
      color: '#e6b84c',
      emissive: '#b57b1b',
      emissiveIntensity: 0.18,
      roughness: 0.5,
    }),
  };
}

function detHash(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function addPavedPolygon(parent, ringFlat, sampler, liftTop, skirtDepth, mat, name = '') {
  if (!Array.isArray(ringFlat) || ringFlat.length < 8) return null;
  // Subdivide 4-corner quad bilinearly so sloped Copernicus DEM never buries or clips the slab
  const p0 = [ringFlat[0], ringFlat[1]];
  const p1 = [ringFlat[2], ringFlat[3]];
  const p2 = [ringFlat[4], ringFlat[5]];
  const p3 = [ringFlat[6], ringFlat[7]];
  const segs = 6;
  const cols = segs + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  const evalPt = (u, v) => {
    const x = (1 - u) * (1 - v) * p0[0] + u * (1 - v) * p1[0] + u * v * p2[0] + (1 - u) * v * p3[0];
    const z = (1 - u) * (1 - v) * p0[1] + u * (1 - v) * p1[1] + u * v * p2[1] + (1 - u) * v * p3[1];
    return [x, z];
  };

  for (let j = 0; j <= segs; j++) {
    const v = j / segs;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const [x, z] = evalPt(u, v);
      positions.push(x, sampler.getTerrainHeight(x, z) + liftTop, z);
      uvs.push(u, v);
    }
  }

  // Ensure strictly +Y upward-facing triangle winding
  const ax = positions[3] - positions[0];
  const az = positions[5] - positions[2];
  const bx = positions[cols * 3] - positions[0];
  const bz = positions[cols * 3 + 2] - positions[2];
  const flip = (az * bx - ax * bz) >= 0;

  for (let j = 0; j < segs; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols + 1;
      const d = a + cols;
      if (flip) {
        indices.push(a, b, c, a, c, d);
      } else {
        indices.push(a, c, b, a, d, c);
      }
    }
  }

  // Add perimeter skirt dropping below local DEM to seal sloped edges cleanly
  if (skirtDepth > 0) {
    const perimeter = [];
    for (let i = 0; i < segs; i++) perimeter.push(i);
    for (let j = 0; j < segs; j++) perimeter.push(j * cols + segs);
    for (let i = segs; i > 0; i--) perimeter.push(segs * cols + i);
    for (let j = segs; j > 0; j--) perimeter.push(j * cols);
    for (let k = 0; k < perimeter.length; k++) {
      const i0 = perimeter[k];
      const i1 = perimeter[(k + 1) % perimeter.length];
      const x0 = positions[i0 * 3], y0 = positions[i0 * 3 + 1], z0 = positions[i0 * 3 + 2];
      const x1 = positions[i1 * 3], y1 = positions[i1 * 3 + 1], z1 = positions[i1 * 3 + 2];
      const base = positions.length / 3;
      positions.push(x0, y0, z0, x1, y1, z1, x1, y1 - skirtDepth, z1, x0, y0 - skirtDepth, z0);
      uvs.push(0, 1, 1, 1, 1, 0, 0, 0);
      if (flip) {
        indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
      } else {
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.receiveShadow = true;
  m.userData.footprintRing = ringFlat.slice();
  m.userData.isTerrainConforming = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function addParkingBays(parent, x0, z0, ry, count, bayW, bayD, sampler, liftTop, mats, name = '') {
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const toWorld = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
  const positions = [];
  const indices = [];

  const pushStrip = (lx0, lz0, lx1, lz1, halfW) => {
    const dx = lx1 - lx0;
    const dz = lz1 - lz0;
    const len = Math.hypot(dx, dz) || 1;
    const nx = (-dz / len) * halfW;
    const nz = (dx / len) * halfW;
    const segs = Math.max(1, Math.ceil(len / 2.5));
    for (let k = 0; k < segs; k++) {
      const t0 = k / segs;
      const t1 = (k + 1) / segs;
      const ax = lx0 + dx * t0, az = lz0 + dz * t0;
      const bx = lx0 + dx * t1, bz = lz0 + dz * t1;
      const p0 = toWorld(ax + nx, az + nz);
      const p1 = toWorld(ax - nx, az - nz);
      const p2 = toWorld(bx - nx, bz - nz);
      const p3 = toWorld(bx + nx, bz + nz);
      const base = positions.length / 3;
      for (const [wx, wz] of [p0, p1, p2, p3]) {
        positions.push(wx, sampler.getTerrainHeight(wx, wz) + liftTop, wz);
      }
      const ux = positions[(base + 1) * 3] - positions[base * 3];
      const uz = positions[(base + 1) * 3 + 2] - positions[base * 3 + 2];
      const vx = positions[(base + 3) * 3] - positions[base * 3];
      const vz = positions[(base + 3) * 3 + 2] - positions[base * 3 + 2];
      if ((uz * vx - ux * vz) >= 0) {
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      } else {
        indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
      }
    }
  };

  for (let i = 0; i <= count; i++) {
    const lx = i * bayW;
    pushStrip(lx, -bayD * 0.5, lx, bayD * 0.5, 0.06);
  }
  pushStrip(-0.06, -bayD * 0.5, count * bayW + 0.06, -bayD * 0.5, 0.06);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mats.paintLine);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.isParkingBays = true;
  if (name) mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function addFenceSegment(parent, ax, az, bx, bz, sampler, mats, opts = {}) {
  const dx = bx - ax;
  const dz = bz - az;
  const len = Math.hypot(dx, dz);
  if (len < 0.8) return null;
  const ux = dx / len;
  const uz = dz / len;
  const ry = Math.atan2(dx, dz); // local +Z aligns with (dx, dz)

  const plinthH = opts.plinthH ?? 0.72;
  const railH = opts.railH ?? 1.05;
  const totalH = plinthH + railH;
  const wallMat = opts.wallMat || mats.white;
  const capMat = opts.capMat || mats.concrete;
  const railMat = opts.railMat || mats.iron;
  const pillarStep = opts.pillarStep ?? 7.5;
  const wallT = opts.wallT ?? 0.24;
  const pillarW = opts.pillarW ?? 0.44;
  const gaps = (opts.gaps || []).slice().sort((a, b) => a[0] - b[0]);

  const solidSpans = [];
  let cursor = 0;
  for (const [gs, ge] of gaps) {
    const s = Math.max(0, Math.min(len, gs));
    const e = Math.max(s, Math.min(len, ge));
    if (s - cursor > 0.25) solidSpans.push([cursor, s]);
    cursor = e;
  }
  if (len - cursor > 0.25) solidSpans.push([cursor, len]);

  const g = new THREE.Group();
  if (opts.name) g.name = opts.name;
  const pillarGeo = new THREE.BoxGeometry(pillarW, totalH + 0.22, pillarW);
  const capGeo = new THREE.BoxGeometry(pillarW + 0.14, 0.14, pillarW + 0.14);

  const placePillar = (t) => {
    const px = ax + ux * t;
    const pz = az + uz * t;
    const py = sampler.getTerrainHeight(px, pz);
    addBox(g, pillarGeo, wallMat, px, py + (totalH + 0.22) * 0.5 - 0.15, pz, 0, ry, 0);
    addBox(g, capGeo, capMat, px, py + totalH + 0.14, pz, 0, ry, 0);
  };

  for (const [s, e] of solidSpans) {
    const spanLen = e - s;
    const mid = (s + e) * 0.5;
    const mx = ax + ux * mid;
    const mz = az + uz * mid;
    const my = sampler.getTerrainHeight(mx, mz);

    // Masonry base plinth + coping
    addBox(g, new THREE.BoxGeometry(wallT, plinthH + 0.18, spanLen), wallMat, mx, my + plinthH * 0.5 - 0.09, mz, 0, ry, 0);
    addBox(g, new THREE.BoxGeometry(wallT + 0.1, 0.1, spanLen), capMat, mx, my + plinthH + 0.05, mz, 0, ry, 0);

    // Iron top/mid rails & periodic balusters (lean geometry for low draw/tri cost)
    addBox(g, new THREE.BoxGeometry(0.08, 0.07, spanLen), railMat, mx, my + plinthH + railH - 0.06, mz, 0, ry, 0);
    addBox(g, new THREE.BoxGeometry(0.06, 0.05, spanLen), railMat, mx, my + plinthH + railH * 0.45, mz, 0, ry, 0);
    const barCount = Math.min(28, Math.max(2, Math.floor(spanLen / 1.15)));
    const barGeo = new THREE.BoxGeometry(0.05, railH - 0.08, 0.05);
    for (let i = 1; i < barCount; i++) {
      const bt = s + (i / barCount) * spanLen;
      const bx2 = ax + ux * bt;
      const bz2 = az + uz * bt;
      const by2 = sampler.getTerrainHeight(bx2, bz2);
      addBox(g, barGeo, railMat, bx2, by2 + plinthH + (railH - 0.08) * 0.5, bz2, 0, ry, 0);
    }

    // End + interior pillars
    placePillar(s);
    const segs = Math.max(1, Math.round(spanLen / pillarStep));
    for (let i = 1; i < segs; i++) {
      placePillar(s + (i / segs) * spanLen);
    }
    placePillar(e);
  }
  parent.add(g);
  return g;
}

function addGatePortal(parent, x, z, ry, width, sampler, mats, opts = {}) {
  const g = new THREE.Group();
  if (opts.name) g.name = opts.name;
  const y = sampler.getTerrainHeight(x, z);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const pillarH = opts.pillarH ?? 3.6;
  const pillarW = opts.pillarW ?? 0.92;
  const wallMat = opts.wallMat || mats.white;
  const accentMat = opts.accentMat || mats.terracottaDark;
  const beamMat = opts.beamMat || mats.slate;
  const textMat = opts.textMat || mats.gold;
  const hw = width * 0.5;

  for (const side of [-1, 1]) {
    const px = side * (hw + pillarW * 0.5);
    addBox(g, new THREE.BoxGeometry(pillarW, pillarH, pillarW), wallMat, px, pillarH * 0.5 - 0.1, 0);
    addBox(g, new THREE.BoxGeometry(pillarW + 0.18, 0.24, pillarW + 0.18), beamMat, px, 0.18, 0);
    addBox(g, new THREE.BoxGeometry(pillarW + 0.24, 0.22, pillarW + 0.24), accentMat, px, pillarH + 0.02, 0);
    if (opts.lampTop) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), mats.lampGlow);
      lamp.position.set(px, pillarH + 0.34, 0);
      g.add(lamp);
    }
    // Slightly open wrought-iron gate leaf tucked along entrance flank
    const leafW = Math.min(2.6, width * 0.34);
    addBox(g, new THREE.BoxGeometry(leafW, 1.55, 0.08), mats.iron, side * (hw - 0.25), 0.95, 0.85, 0, side * 1.15, 0);
  }

  if (opts.hasOverheadBeam !== false) {
    const beamY = pillarH + 0.48;
    const beamW = width + pillarW * 2 + 0.4;
    addBox(g, new THREE.BoxGeometry(beamW, 0.95, 0.72), beamMat, 0, beamY, 0);
    if (opts.roofCap) {
      const capGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1.15, 4);
      capGeo.rotateY(Math.PI / 4);
      addBox(g, capGeo, accentMat, 0, beamY + 1.0, 0).scale.set(beamW + 0.8, 1, 2.0);
    } else {
      addBox(g, new THREE.BoxGeometry(beamW + 0.32, 0.16, 0.92), accentMat, 0, beamY + 0.54, 0);
    }
    if (opts.label) {
      const sign = make3DChannelSign(opts.label, opts.labelSize ?? 0.26, 0.05, textMat);
      sign.position.set(0, beamY - 0.16, 0.4);
      g.add(sign);
      if (opts.doubleSided) {
        const signBack = make3DChannelSign(opts.label, opts.labelSize ?? 0.26, 0.05, textMat);
        signBack.rotation.y = Math.PI;
        signBack.position.set(0, beamY - 0.16, -0.4);
        g.add(signBack);
      }
    }
  }
  parent.add(g);
  return g;
}

function addGuardhouse(parent, x, z, ry, sampler, mats, name = 'pos-satpam', roofMat = null) {
  const g = new THREE.Group();
  g.name = name;
  const y = sampler.getTerrainHeight(x, z);
  g.position.set(x, y, z);
  g.rotation.y = ry;
  addBox(g, new THREE.BoxGeometry(2.6, 0.35, 2.2), mats.slate, 0, 0.12, 0);
  addBox(g, new THREE.BoxGeometry(2.4, 2.25, 2.0), mats.white, 0, 1.38, 0);
  addBox(g, new THREE.BoxGeometry(2.48, 0.72, 2.08), mats.darkRecess, 0, 1.72, 0);
  addBox(g, new THREE.BoxGeometry(2.44, 0.12, 2.04), mats.cream, 0, 2.15, 0);
  addBox(g, new THREE.BoxGeometry(0.68, 1.55, 0.12), mats.wood, -0.62, 1.05, 1.02);
  const roofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 0.88, 4);
  roofGeo.rotateY(Math.PI / 4);
  addBox(g, roofGeo, roofMat || mats.terracotta, 0, 2.9, 0).scale.set(3.45, 1, 2.95);
  parent.add(g);
  return g;
}

function addTropicalTree(parent, x, z, scale, seed, mats, baseY = null) {
  const g = new THREE.Group();
  const y = baseY === null ? 0 : baseY;
  g.position.set(x, y, z);
  const h = (3.1 + detHash(seed + 1) * 1.6) * scale;
  const trR = (0.14 + detHash(seed + 2) * 0.06) * scale;
  const leanX = (detHash(seed + 3) - 0.5) * 0.12;
  const leanZ = (detHash(seed + 4) - 0.5) * 0.12;
  addBox(g, new THREE.CylinderGeometry(trR * 0.7, trR * 1.15, h, 6), mats.trunk, 0, h * 0.5, 0, leanX, 0, leanZ);

  const leafPalette = [mats.leafDark, mats.leafMid, mats.leafBright];
  const crownGeo = new THREE.IcosahedronGeometry(1.0, 0);
  const lobes = 4;
  for (let i = 0; i < lobes; i++) {
    const a = (i / lobes) * Math.PI * 2 + detHash(seed + 10 + i) * 1.1;
    const dist = (i === 0 ? 0.15 : 0.72 + detHash(seed + 20 + i) * 0.45) * scale;
    const rx = (1.15 + detHash(seed + 30 + i) * 0.45) * scale;
    const ry = (0.68 + detHash(seed + 40 + i) * 0.25) * scale;
    const rz = (1.05 + detHash(seed + 50 + i) * 0.42) * scale;
    const lx = Math.cos(a) * dist;
    const lz = Math.sin(a) * dist;
    const ly = h + (i === 0 ? 0.85 : 0.2 + detHash(seed + 60 + i) * 0.45) * scale;
    const m = addBox(g, crownGeo, leafPalette[(Math.floor(seed) + i) % 3], lx, ly, lz, 0, a, 0);
    m.scale.set(rx, ry, rz);
  }
  parent.add(g);
  return g;
}

function addParkBench(parent, x, z, ry, mats) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  addBox(g, new THREE.BoxGeometry(1.9, 0.12, 0.55), mats.wood, 0, 0.46, 0);
  addBox(g, new THREE.BoxGeometry(1.9, 0.42, 0.08), mats.wood, 0, 0.78, -0.24, -0.15);
  for (const lx of [-0.72, 0.72]) {
    addBox(g, new THREE.BoxGeometry(0.12, 0.46, 0.48), mats.iron, lx, 0.23, 0);
  }
  parent.add(g);
  return g;
}

function addLampPost(parent, x, z, h, mats) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  addBox(g, new THREE.CylinderGeometry(0.08, 0.13, h, 6), mats.iron, 0, h * 0.5, 0);
  addBox(g, new THREE.CylinderGeometry(0.2, 0.24, 0.28, 6), mats.slate, 0, 0.14, 0);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), mats.lampGlow);
  glow.position.set(0, h + 0.18, 0);
  g.add(glow);
  parent.add(g);
  return g;
}

function addGazebo(parent, x, z, ry, radius, mats, name = 'gazebo-taman') {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  addBox(g, new THREE.CylinderGeometry(radius, radius + 0.25, 0.36, 8), mats.concrete, 0, 0.18, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addBox(g, new THREE.CylinderGeometry(0.11, 0.13, 2.55, 6), mats.wood, Math.cos(a) * (radius - 0.32), 1.62, Math.sin(a) * (radius - 0.32));
  }
  addBox(g, new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.16, 6), mats.wood, 0, 0.85, 0);
  const roofLower = new THREE.ConeGeometry(radius + 0.85, 1.5, 4);
  roofLower.rotateY(Math.PI / 4);
  addBox(g, roofLower, mats.terracotta, 0, 3.55, 0);
  const roofTop = new THREE.ConeGeometry(radius * 0.58, 1.0, 4);
  roofTop.rotateY(Math.PI / 4);
  addBox(g, roofTop, mats.terracottaDark, 0, 4.45, 0);
  parent.add(g);
  return g;
}

function makeNameplateWall(text, x, y, z, ry, mats, line2 = '') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const label1 = make3DChannelSign(text, 0.30, 0.06, mats.gold);
  const w = Math.max(4.4, (label1.userData.boardWidth || 4.0) + 0.8);
  const h = line2 ? 1.95 : 1.35;
  addBox(g, new THREE.BoxGeometry(w, h, 0.38), mats.slate, 0, h * 0.5, 0);
  addBox(g, new THREE.BoxGeometry(w + 0.16, 0.16, 0.46), mats.terracottaDark, 0, h + 0.08, 0);
  label1.position.set(0, line2 ? 1.18 : 0.54, 0.22);
  g.add(label1);
  if (line2) {
    const label2 = make3DChannelSign(line2, 0.24, 0.05, mats.white);
    label2.position.set(0, 0.52, 0.22);
    g.add(label2);
  }
  return g;
}

function addSteppedPolyRoof(parent, ring, startY, tiers, mats) {
  for (const [inset, h, mat] of tiers) {
    const slab = extrudePolygonMesh(ring, startY, h, mat, inset, 12);
    if (slab) parent.add(slab);
    startY += h;
  }
}

function buildFootprintBuilding(name, b, baseY, height, roofMat, wallMat, mats, insetM = 0.6) {
  const grp = new THREE.Group();
  grp.name = name;
  const lowH = Math.min(height * 0.44, 3.0);
  const winH = Math.min(height * 0.30, 2.1);
  const topH = Math.max(0.9, height - lowH - winH);

  // Strictly polygon-following layers so rotated/L-shaped OSM footprints never overhang roads
  const lowWall = extrudePolygonMesh(b.r, baseY - 0.6, lowH + 0.6, wallMat, insetM, 12);
  const winBand = extrudePolygonMesh(b.r, baseY + lowH, winH, mats.darkRecess, insetM + 0.35, 12);
  const topWall = extrudePolygonMesh(b.r, baseY + lowH + winH, topH, wallMat, insetM, 12);
  const cornice = extrudePolygonMesh(b.r, baseY + height, 0.32, mats.white, Math.max(0.35, insetM - 0.12), 12);
  for (const m of [lowWall, winBand, topWall, cornice]) if (m) grp.add(m);

  const bounds = ringBounds(insetPolygonRing(b.r, insetM));
  const roofH = Math.max(2.0, Math.min(4.0, Math.min(bounds.w, bounds.d) * 0.18));
  addSteppedPolyRoof(grp, b.r, baseY + height + 0.32, [
    [insetM, roofH * 0.28, roofMat],
    [insetM + 1.2, roofH * 0.26, roofMat],
    [insetM + 2.5, roofH * 0.24, roofMat],
    [insetM + 3.8, roofH * 0.22, mats.terracottaDark],
  ], mats);
  return { grp, bounds };
}

function addCrossFinial(parent, x, y, z, h, mat) {
  addBox(parent, new THREE.BoxGeometry(0.18, h, 0.18), mat, x, y + h * 0.5, z);
  addBox(parent, new THREE.BoxGeometry(h * 0.58, 0.18, 0.18), mat, x, y + h * 0.72, z);
}

function addDoktorAngkaLandmarks(root, byId, sampler, mats) {
  // ---------------------------------------------------------------------------
  // #3 Masjid 17 Purwokerto (Jl. Dr. Angka No. 1, north side) — complete 1-compound
  // Parcel bounds cleared 100% against w188860061 (Dr. Angka), w726047187 (west),
  // and w926087722 (east alley).
  // ---------------------------------------------------------------------------
  const dome = byId.get('w851621400');
  if (dome) {
    const baseY = sampler.getTerrainHeight(dome.cx, dome.cz);
    const hall = new THREE.Group();
    hall.name = 'landmark-masjid-17';
    hall.position.set(dome.cx, baseY, dome.cz);
    hall.rotation.y = Math.atan2(2, 32.1);
    const slab = new THREE.BoxGeometry(24, 0.38, 24);
    addBox(hall, new THREE.BoxGeometry(23.5, 11.4, 23.5), mats.white, 0, 5, 0);
    for (const y of [2.8, 6.8, 10.8]) addBox(hall, slab, mats.slate, 0, y, 0);
    const window = new THREE.BoxGeometry(1.35, 4.9, 0.5);
    for (let side = 0; side < 4; side++) {
      const wall = new THREE.Group();
      wall.rotation.y = side * Math.PI / 2;
      const count = side === 0 ? 2 : 5;
      for (let i = 0; i < count; i++) {
        const x = side === 0 ? (i ? 9 : -9) : (i - 2) * 4;
        addBox(wall, window, mats.darkRecess, x, 6.7, 11.75);
      }
      hall.add(wall);
    }
    const radius = ringBounds(insetPolygonRing(dome.r, 0)).w / 2;
    addBox(hall, new THREE.CylinderGeometry(radius, radius, 1.2, 32), mats.concrete, 0, 11.5, 0);
    addBox(hall, new THREE.SphereGeometry(radius, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mats.white, 0, 12.1, 0);
    addBox(hall, new THREE.CylinderGeometry(0.14, 0.24, 1.8, 8), mats.gold, 0, 12.1 + radius + 0.7, 0);
    const doorway = new THREE.BoxGeometry(3.5, 3.7, 0.55);
    const arch = new THREE.TorusGeometry(1.75, 0.23, 6, 20, Math.PI);
    const glazing = new THREE.CircleGeometry(1.75, 20, 0, Math.PI);
    for (const x of [-4.2, 0, 4.2]) {
      addBox(hall, doorway, mats.darkRecess, x, 4.8, 11.86);
      addBox(hall, arch, mats.white, x, 6.65, 12.22);
      addBox(hall, glazing, mats.darkRecess, x, 6.65, 12.1);
    }
    const number = make3DChannelSign('17', 1.4, 0.18, mats.gold);
    number.position.set(0, 9.5, 12.1);
    hall.add(number);
    // Keep 17 direct-child step meshes (depth === 0.42) per tests/doktor-angka.test.mjs
    const step = new THREE.BoxGeometry(12, 0.18, 0.42);
    for (let i = 0; i < 17; i++) {
      addBox(hall, step, mats.terracotta, 0, 0.19 + i * 0.17, 18.5 - i * 0.4);
    }
    root.add(hall);

    // Complete Masjid 17 compound: courtyard, parking apron, driveway, fence, gate, signage & trees
    const compound = new THREE.Group();
    compound.name = 'masjid-17-compound';
    const yardRing = [-369.0, -924.8, -338.0, -924.8, -336.8, -889.8, -369.0, -885.6];
    addPavedPolygon(compound, yardRing, sampler, 0.06, 0.45, mats.paving, 'masjid-17-courtyard-apron');

    // Internal entry/exit driveway apron from Jl. Dr. Angka along front forecourt
    const driveRing = [-368.0, -890.0, -338.2, -893.8, -337.7, -890.0, -368.2, -886.1];
    addPavedPolygon(compound, driveRing, sampler, 0.10, 0.45, mats.asphalt, 'masjid-17-driveway');

    // Parking bays tucked cleanly on front-west & west apron clearing 17 steps & w851621399
    addParkingBays(compound, -367.2, -888.2, 0.125, 4, 2.35, 3.0, sampler, 0.14, mats, 'masjid-17-parking-west');
    addParkingBays(compound, -347.2, -890.8, 0.125, 3, 2.35, 3.0, sampler, 0.14, mats, 'masjid-17-parking-east');

    // Perimeter fence & wall (strictly 0 m² overlap with Dr. Angka, w726047187, w926087722)
    const fence = new THREE.Group();
    fence.name = 'masjid-17-fence';
    addFenceSegment(fence, -369.0, -924.8, -369.0, -885.6, sampler, mats, { name: 'm17-fence-west', pillarStep: 7.5 });
    addFenceSegment(fence, -369.0, -924.8, -338.0, -924.8, sampler, mats, { name: 'm17-fence-north', pillarStep: 7.5 });
    addFenceSegment(fence, -338.0, -924.8, -336.8, -889.8, sampler, mats, { name: 'm17-fence-east', pillarStep: 7.5 });
    // South front fence along Jl. Dr. Angka with wide main entrance gap (10.5 m .. 21.5 m)
    addFenceSegment(fence, -369.0, -885.6, -336.8, -889.8, sampler, mats, {
      name: 'm17-fence-south',
      pillarStep: 6.0,
      gaps: [[11.0, 21.0]],
    });
    compound.add(fence);

    // Main gate portal & 3D signage facing Jl. Dr. Angka (south)
    const gateX = -353.0;
    const gateZ = -887.7;
    addGatePortal(compound, gateX, gateZ, -0.13, 9.2, sampler, mats, {
      name: 'masjid-17-main-gate',
      pillarH: 3.4,
      accentMat: mats.emerald,
      beamMat: mats.slate,
      textMat: mats.gold,
      label: 'MASJID 17 PURWOKERTO',
      labelSize: 0.24,
      doubleSided: true,
      lampTop: true,
    });

    // Dedicated front nameplate monument wall west of gate
    compound.add(makeNameplateWall('MASJID 17', -363.2, sampler.getTerrainHeight(-363.2, -886.6), -886.6, -0.13, mats, 'PURWOKERTO'));

    // Courtyard planters & multi-lobe shade trees (clear of hall, steps & roads)
    const m17Trees = [
      [-366.8, -922.2, 0.72, 101],
      [-340.5, -922.2, 0.74, 102],
      [-366.6, -915.0, 0.62, 103],
      [-366.6, -900.2, 0.64, 104],
    ];
    for (const [tx, tz, sc, sd] of m17Trees) {
      const ty = sampler.getTerrainHeight(tx, tz);
      addBox(compound, new THREE.BoxGeometry(1.7, 0.26, 1.7), mats.concrete, tx, ty + 0.13, tz).castShadow = false;
      addBox(compound, new THREE.BoxGeometry(1.35, 0.3, 1.35), mats.grass, tx, ty + 0.15, tz).castShadow = false;
      addTropicalTree(compound, tx, tz, sc, sd, mats, ty + 0.18);
    }
    root.add(compound);
  }

  for (const id of ['w851621399', 'ov_717b24b1e0']) {
    const b = byId.get(id);
    if (!b) continue;
    const y = sampler.getTerrainHeight(b.cx, b.cz);
    const wing = new THREE.Group();
    wing.name = 'masjid-17-' + id;
    const inset = id === 'ov_717b24b1e0' ? 1.2 : 0.5;
    const base = extrudePolygonMesh(b.r, y - 0.3, 0.9, mats.slate, inset, 12);
    const lowWall = extrudePolygonMesh(b.r, y + 0.6, Math.max(1.2, b.h * 0.42), mats.white, inset, 12);
    const winBand = extrudePolygonMesh(b.r, y + 0.6 + Math.max(1.2, b.h * 0.42), Math.max(0.8, b.h * 0.28), mats.darkRecess, inset + 0.2, 12);
    const roof = extrudePolygonMesh(b.r, y + b.h, 0.34, mats.concrete, Math.max(inset - 0.05, 0.45), 12);
    for (const m of [base, lowWall, winBand, roof]) if (m) wing.add(m);
    for (let i = 0; i < b.r.length; i += 2) {
      const x = b.r[i] * 0.8 + b.cx * 0.2;
      const z = b.r[i + 1] * 0.8 + b.cz * 0.2;
      addBox(wing, new THREE.BoxGeometry(0.44, b.h + 0.6, 0.44), mats.white, x, y + b.h / 2 - 0.3, z);
    }
    root.add(wing);
  }

  // ---------------------------------------------------------------------------
  // #4 RSUD Prof. Dr. Margono Soekarjo — Unit Geriatri & Paviliun Abiyasa
  // (Jl. Dr. Angka No. 1–2, south side across Masjid 17; NOT Berkoh main campus)
  // ---------------------------------------------------------------------------
  const ward = byId.get('w189647157');
  if (ward) {
    const y = sampler.getTerrainHeight(ward.cx, ward.cz);
    const { grp } = buildFootprintBuilding('landmark-margono-abiyasa', ward, y, ward.h,
      mats.terracotta, mats.cream, mats, 0.8);

    // Refined flat pillared ambulance / drop-off canopy on north facade
    const porchY = sampler.getTerrainHeight(-317, -823);
    const porch = new THREE.Group();
    porch.name = 'abiyasa-dropoff-canopy';
    porch.position.set(-317, porchY, -823);
    porch.rotation.y = -0.08;
    addBox(porch, new THREE.BoxGeometry(11.8, 0.52, 7.2), mats.white, 0, 4.5, 0);
    addBox(porch, new THREE.BoxGeometry(12.1, 0.16, 7.4), mats.hospitalRed, 0, 4.82, 0);
    for (const x of [-5, -1.7, 1.7, 5]) {
      addBox(porch, new THREE.BoxGeometry(0.55, 5, 0.55), mats.cream, x, 2, -2.9);
      addBox(porch, new THREE.BoxGeometry(0.72, 0.42, 0.72), mats.slate, x, 0.18, -2.9);
    }
    const canopySign = make3DChannelSign('PAVILIUN ABIYASA', 0.28, 0.05, mats.white);
    canopySign.rotation.y = Math.PI;
    canopySign.position.set(0, 4.38, -3.66);
    porch.add(canopySign);
    grp.add(porch);

    // Complete hospital compound parcel (forecourt north of w926102596 + drop-off south of w926102596)
    const compound = new THREE.Group();
    compound.name = 'abiyasa-compound';

    // 1. Forecourt garden & parking apron (between Jl. Dr. Angka and service road w926102596)
    const forecourtRing = [-371.0, -870.0, -284.0, -881.5, -308.0, -843.0, -371.0, -843.0];
    addPavedPolygon(compound, forecourtRing, sampler, 0.05, 0.5, mats.grass, 'abiyasa-forecourt-lawn');

    // Paved parking lot & curved internal drop-off loop inside forecourt (strictly inside forecourtRing)
    const parkingLotRing = [-367.5, -866.5, -327.0, -871.8, -327.0, -846.5, -367.5, -846.5];
    addPavedPolygon(compound, parkingLotRing, sampler, 0.09, 0.45, mats.paving, 'abiyasa-parking-apron');
    const loopDriveRing = [-365.5, -864.5, -306.5, -872.0, -312.5, -846.2, -365.5, -846.2];
    addPavedPolygon(compound, loopDriveRing, sampler, 0.12, 0.45, mats.asphalt, 'abiyasa-internal-driveway');

    // Landscaped front garden island inside forecourt loop
    const gardenIsland = [-350.0, -861.2, -320.0, -864.6, -322.0, -852.0, -350.0, -852.0];
    addPavedPolygon(compound, gardenIsland, sampler, 0.24, 0.45, mats.concrete, 'abiyasa-garden-kerb');
    const gardenTurf = [-348.8, -860.1, -321.2, -863.4, -323.0, -853.1, -348.8, -853.1];
    addPavedPolygon(compound, gardenTurf, sampler, 0.28, 0.35, mats.grass, 'abiyasa-garden-bed');

    // Organized parking bay stripes along west & south forecourt
    addParkingBays(compound, -364.8, -849.5, 0, 5, 2.55, 4.4, sampler, 0.16, mats, 'abiyasa-parking-bays-south');
    addParkingBays(compound, -364.2, -861.8, 0.125, 4, 2.55, 4.2, sampler, 0.16, mats, 'abiyasa-parking-bays-north');

    // 2. Drop-off apron directly in front of Paviliun Abiyasa porch (south of w926102596)
    const dropoffRing = [-372.0, -833.5, -305.0, -835.5, -305.0, -821.5, -372.0, -821.5];
    addPavedPolygon(compound, dropoffRing, sampler, 0.09, 0.45, mats.paving, 'abiyasa-dropoff-apron');
    const ambulanceBay = [-332.0, -832.2, -308.0, -833.2, -308.0, -825.8, -332.0, -825.8];
    addPavedPolygon(compound, ambulanceBay, sampler, 0.12, 0.45, mats.asphalt, 'abiyasa-ambulance-drive');

    // 3. Perimeter hospital fence/wall along Jl. Dr. Angka, east/west lot edges & west flank
    const fence = new THREE.Group();
    fence.name = 'abiyasa-fence';
    // North frontage along Jl. Dr. Angka with separate entry (west-center) & exit (east-center) gates
    addFenceSegment(fence, -371.0, -870.0, -284.0, -881.5, sampler, mats, {
      name: 'abiyasa-fence-north',
      wallMat: mats.cream,
      pillarStep: 7.5,
      gaps: [[14.0, 23.0], [56.0, 65.0]],
    });
    addFenceSegment(fence, -284.0, -881.5, -308.0, -843.0, sampler, mats, {
      name: 'abiyasa-fence-east',
      wallMat: mats.cream,
      pillarStep: 7.5,
    });
    addFenceSegment(fence, -371.0, -843.0, -371.0, -870.0, sampler, mats, {
      name: 'abiyasa-fence-west',
      wallMat: mats.cream,
      pillarStep: 7.0,
    });
    addFenceSegment(fence, -381.0, -822.0, -381.0, -720.0, sampler, mats, {
      name: 'abiyasa-fence-west-flank',
      wallMat: mats.cream,
      pillarStep: 8.5,
    });
    compound.add(fence);

    // Entry gate (west-center) & exit gate (east-center) + pos satpam
    const northAng = Math.PI - 0.131; // face north toward Jl. Dr. Angka & Masjid 17
    addGatePortal(compound, -352.7, -872.4, northAng, 8.4, sampler, mats, {
      name: 'abiyasa-entry-gate',
      wallMat: mats.cream,
      accentMat: mats.hospitalRed,
      beamMat: mats.slate,
      textMat: mats.white,
      label: 'MASUK · RSUD MARGONO',
      labelSize: 0.21,
      doubleSided: true,
      lampTop: true,
    });
    addGatePortal(compound, -311.0, -877.9, northAng, 8.4, sampler, mats, {
      name: 'abiyasa-exit-gate',
      wallMat: mats.cream,
      accentMat: mats.hospitalRed,
      beamMat: mats.slate,
      textMat: mats.white,
      label: 'KELUAR',
      labelSize: 0.24,
      doubleSided: true,
      lampTop: true,
    });
    addGuardhouse(compound, -345.0, -870.5, northAng, sampler, mats, 'abiyasa-pos-satpam', mats.terracotta);

    // Monumental 3D hospital nameplate wall facing Jl. Dr. Angka
    compound.add(makeNameplateWall('RSUD MARGONO', -331.5, sampler.getTerrainHeight(-331.5, -874.2), -874.2, northAng, mats, 'PAVILIUN ABIYASA'));

    // Front garden bed & forecourt shade trees (strictly clear of buildings & roads)
    const abTrees = [
      [-345.5, -856.8, 0.78, 201],
      [-335.5, -857.5, 0.88, 202],
      [-326.5, -858.0, 0.74, 203],
      [-367.8, -868.0, 0.68, 204],
      [-303.0, -875.5, 0.72, 205],
      [-309.5, -847.2, 0.66, 206],
      [-358.0, -826.5, 0.72, 207],
      [-342.0, -826.5, 0.68, 208],
    ];
    for (const [tx, tz, sc, sd] of abTrees) {
      addTropicalTree(compound, tx, tz, sc, sd, mats, sampler.getTerrainHeight(tx, tz) + 0.12);
    }
    grp.add(compound);
    root.add(grp);
  }
}

export function buildGatotSubrotoCorridor(districtData, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'part2-gatot-subroto-corridor';
  const mats = makeMaterials(textures);
  const byId = new Map((districtData.buildings || []).map((b) => [b.id, b]));

  addDoktorAngkaLandmarks(root, byId, sampler, mats);

  // 1. Tugu Pembangunan Purwokerto (roundabout w1146029535 center, base radius <= 3.6 m)
  {
    const [tx, tz] = TUGU_PEMBANGUNAN_CENTER;
    const ty = sampler.getTerrainHeight(tx, tz) + 0.28;
    const tugu = new THREE.Group();
    tugu.name = 'landmark-tugu-pembangunan';
    tugu.position.set(tx, ty, tz);
    addBox(tugu, new THREE.CylinderGeometry(3.55, 3.7, 0.55, 8), mats.slate, 0, 0.27, 0);
    addBox(tugu, new THREE.CylinderGeometry(2.65, 2.85, 0.75, 8), mats.concrete, 0, 0.92, 0);
    addBox(tugu, new THREE.CylinderGeometry(1.75, 1.9, 1.35, 8), mats.white, 0, 1.96, 0);
    // Clean tapered white obelisk (exact height & finial UNKNOWN — no ornate crown invented)
    addBox(tugu, new THREE.CylinderGeometry(0.46, 1.08, 10.6, 4), mats.white, 0, 7.9, 0, 0, Math.PI / 4, 0);
    for (const ry of [3.5, 5.2, 6.9]) {
      addBox(tugu, new THREE.BoxGeometry(2.0 - (ry - 3.5) * 0.16, 0.18, 2.0 - (ry - 3.5) * 0.16), mats.concrete, 0, ry, 0);
    }
    const plaque = make3DChannelSign('TUGU PEMBANGUNAN', 0.22, 0.04, mats.gold, mats.slate);
    plaque.position.set(0, 1.65, 2.05);
    tugu.add(plaque);
    root.add(tugu);
  }

  // 2. GKI Gatot Subroto (w868733420, Jl. Gatot Subroto No. 88)
  const gkiB = byId.get('w868733420');
  if (gkiB) {
    const gy = sampler.getTerrainHeight(gkiB.cx, gkiB.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-gki-gatot-subroto', gkiB, gy, 7.8, mats.terracottaDark, mats.white, mats, 0.6);
    addCrossFinial(grp, bounds.cx, gy + 12.6, bounds.minZ + 2.2, 2.4, mats.gold);
    grp.add(makeNameplateWall('GKI GATOT SUBROTO', bounds.cx, gy, bounds.minZ - 1.2, Math.PI, mats));
    root.add(grp);
  }

  // 3. Katedral Kristus Raja (w1081304008, Jl. Gereja No. 3 — 3-tier Javanese Joglo Trajumas/Tikelan)
  const katB = byId.get('w1081304008');
  if (katB) {
    const ky = sampler.getTerrainHeight(katB.cx, katB.cz) + 0.15;
    const grp = new THREE.Group();
    grp.name = 'landmark-katedral-kristus-raja';
    const base = extrudePolygonMesh(katB.r, ky - 0.6, 4.4, mats.cream, 0.55, 12);
    if (base) grp.add(base);
    const bounds = ringBounds(insetPolygonRing(katB.r, 0.55));
    // 4 soko guru rhythm columns along west porch facing Jl. Gereja
    for (let i = 0; i < 4; i++) {
      const pz = bounds.minZ + 3.2 + (i / 3) * Math.max(4, bounds.d - 6.4);
      addBox(grp, new THREE.CylinderGeometry(0.28, 0.34, 4.2, 8), mats.wood, bounds.minX + 0.45, ky + 2.1, pz);
    }
    // 3-tier broken-slope tajug roof following exact OSM polygon
    addSteppedPolyRoof(grp, katB.r, ky + 4.3, [
      [0.45, 1.9, mats.terracotta],
      [1.75, 2.2, mats.terracottaDark],
      [3.1, 2.4, mats.terracottaDark],
    ], mats);
    addCrossFinial(grp, bounds.cx, ky + 10.8, bounds.cz, 2.6, mats.gold);
    grp.add(makeNameplateWall('KATEDRAL KRISTUS RAJA', bounds.minX - 1.2, ky, bounds.cz, -Math.PI / 2, mats));
    root.add(grp);
  }

  // 4. SMP Susteran Purwokerto (w851198687, Jl. Gatot Subroto No. 44)
  const susB = byId.get('w851198687');
  if (susB) {
    const sy = sampler.getTerrainHeight(susB.cx, susB.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-smp-susteran', susB, sy, 7.6, mats.terracotta, mats.white, mats, 0.55);
    grp.add(makeNameplateWall('SMP SUSTERAN', bounds.cx, sy, bounds.minZ - 1.0, Math.PI, mats, 'PURWOKERTO'));
    root.add(grp);
  }

  // 5. SMP Bruderan Purwokerto (w851282136, Jl. Gatot Subroto No. 63)
  const bruB = byId.get('w851282136');
  if (bruB) {
    const by = sampler.getTerrainHeight(bruB.cx, bruB.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-smp-bruderan', bruB, by, 7.8, mats.terracotta, mats.cream, mats, 0.6);
    grp.add(makeNameplateWall('SMP BRUDERAN', bounds.cx, by, bounds.maxZ + 1.2, -0.24, mats, 'PURWOKERTO'));
    root.add(grp);
  }

  // 6. SMAN 2 Purwokerto (w189646092, Jl. Gatot Subroto No. 69 — elongated colonial + arched/wuwungan gate)
  const sman2B = byId.get('w189646092');
  if (sman2B) {
    const y2 = sampler.getTerrainHeight(sman2B.cx, sman2B.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-sman-2-purwokerto', sman2B, y2, 6.4, mats.terracottaDark, mats.cream, mats, 0.6);
    const gate = new THREE.Group();
    gate.name = 'sman2-arched-wuwungan-gate';
    gate.position.set(191.2, y2, -398.4);
    gate.rotation.y = -0.24;
    addBox(gate, new THREE.BoxGeometry(0.95, 4.2, 0.95), mats.white, -3.0, 2.1, 0);
    addBox(gate, new THREE.BoxGeometry(0.95, 4.2, 0.95), mats.white, 3.0, 2.1, 0);
    addBox(gate, new THREE.BoxGeometry(7.0, 0.95, 1.1), mats.cream, 0, 4.4, 0);
    const gateRoofGeo = new THREE.ConeGeometry(Math.SQRT1_2, 1.35, 4);
    gateRoofGeo.rotateY(Math.PI / 4);
    addBox(gate, gateRoofGeo, mats.terracottaDark, 0, 5.55, 0).scale.set(7.4, 1.0, 2.4);
    grp.add(gate);
    // Keep nameplate west of Jalan Kasatrian (w189331286)
    grp.add(makeNameplateWall('SMAN 2 PURWOKERTO', 191.2, y2, -400.6, -0.24, mats));
    root.add(grp);
  }

  // 7. SMAN 1 Purwokerto (w189646767, Jl. Gatot Subroto No. 73 — symmetric colonial facade)
  const sman1B = byId.get('w189646767');
  if (sman1B) {
    const y1 = sampler.getTerrainHeight(sman1B.cx, sman1B.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-sman-1-purwokerto', sman1B, y1, 8.2, mats.terracottaDark, mats.white, mats, 0.6);
    // Symmetric porch columns along south facade
    for (let i = -2; i <= 2; i++) {
      addBox(grp, new THREE.CylinderGeometry(0.28, 0.34, 4.6, 8), mats.white, bounds.cx + i * 3.8, y1 + 2.3, bounds.maxZ + 0.6);
    }
    addBox(grp, new THREE.BoxGeometry(17.4, 0.6, 2.2), mats.white, bounds.cx, y1 + 4.7, bounds.maxZ + 0.6);
    grp.add(makeNameplateWall('SMAN 1 PURWOKERTO', bounds.cx, y1, bounds.maxZ + 2.6, -0.24, mats));
    root.add(grp);
  }

  return root;
}

export function buildBerkohGerilyaLandmarks(districtData, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'part2-berkoh-gerilya-landmarks';
  const mats = makeMaterials(textures);
  const byId = new Map((districtData.buildings || []).map((b) => [b.id, b]));

  // 1. Monumen Jenderal Gatot Soebroto (Berkoh, roundabout w181772829 south of RSUD Margono)
  {
    const [mx, mz] = MONUMEN_GATOT_SOEBROTO_CENTER;
    const my = sampler.getTerrainHeight(mx, mz) + 0.25;
    const mon = new THREE.Group();
    mon.name = 'landmark-monumen-gatot-soebroto';
    mon.position.set(mx, my, mz);

    // Roundabout park island (r = 9.8 m clears trunk carriageway inner edge ~10.83 m)
    addBox(mon, new THREE.CylinderGeometry(9.8, 10.0, 0.35, 32), mats.concrete, 0, 0.17, 0);
    addBox(mon, new THREE.CylinderGeometry(9.1, 9.1, 0.42, 32), mats.grass, 0, 0.21, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addBox(mon, new THREE.CylinderGeometry(0.1, 0.14, 3.2, 6), mats.slate, Math.cos(a) * 7.4, 1.8, Math.sin(a) * 7.4);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mats.lampGlow);
      glow.position.set(Math.cos(a) * 7.4, 3.55, Math.sin(a) * 7.4);
      mon.add(glow);
    }

    // Pentagonal plinth (persegi lima) + ~5 m cylindrical concrete pedestal
    addBox(mon, new THREE.CylinderGeometry(3.6, 4.1, 1.35, 5), mats.slate, 0, 0.9, 0);
    addBox(mon, new THREE.CylinderGeometry(1.45, 1.65, 5.0, 20), mats.concrete, 0, 4.05, 0);
    addBox(mon, new THREE.CylinderGeometry(1.75, 1.6, 0.42, 20), mats.concrete, 0, 6.72, 0);

    // Bronze equestrian statue (~3.5 m tall: horse + upright rider + command baton)
    const horse = new THREE.Group();
    horse.name = 'patung-kuda-gatot-soebroto';
    horse.position.set(0, 6.95, 0);
    addBox(horse, new THREE.BoxGeometry(0.85, 0.95, 2.35), mats.bronze, 0, 1.55, 0); // torso
    addBox(horse, new THREE.BoxGeometry(0.55, 1.25, 0.65), mats.bronze, 0, 2.25, 1.05, 0.42); // neck
    addBox(horse, new THREE.BoxGeometry(0.42, 0.42, 0.92), mats.bronze, 0, 2.75, 1.5, 0.25); // head
    for (const lx of [-0.28, 0.28]) {
      addBox(horse, new THREE.CylinderGeometry(0.11, 0.08, 1.35, 6), mats.bronze, lx, 0.68, -0.82);
      addBox(horse, new THREE.CylinderGeometry(0.11, 0.08, 1.35, 6), mats.bronze, lx, 0.68, 0.78);
    }
    addBox(horse, new THREE.CylinderGeometry(0.08, 0.14, 0.95, 5), mats.bronze, 0, 1.45, -1.35, -0.5); // tail
    // Upright rider + colonial hat + command baton in left hand
    addBox(horse, new THREE.BoxGeometry(0.56, 0.85, 0.42), mats.bronze, 0, 2.42, -0.05);
    addBox(horse, new THREE.SphereGeometry(0.2, 8, 8), mats.bronze, 0, 3.05, -0.05);
    addBox(horse, new THREE.CylinderGeometry(0.32, 0.28, 0.12, 8), mats.bronze, 0, 3.22, -0.05); // hat
    addBox(horse, new THREE.CylinderGeometry(0.04, 0.04, 0.72, 6), mats.gold, 0.42, 2.65, 0.25, 0.8, 0, -0.2); // baton
    mon.add(horse);

    const plaque = make3DChannelSign('MONUMEN JENDERAL GATOT SOEBROTO', 0.13, 0.04, mats.gold, mats.slate);
    plaque.position.set(0, 0.95, 4.15);
    mon.add(plaque);
    root.add(mon);
  }

  // 2. Pengadilan Negeri Purwokerto Kelas I B (w850938460, Jl. Gerilya No. 241 — OSM tag gap marked UNKNOWN)
  const pnB = byId.get('w850938460');
  if (pnB) {
    const py = sampler.getTerrainHeight(pnB.cx, pnB.cz) + 0.15;
    const { grp, bounds } = buildFootprintBuilding('landmark-pengadilan-negeri', pnB, py, 8.6, mats.terracottaDark, mats.white, mats, 0.7);
    // Formal north portico tucked flush inside east-center frontage clearing Jl. Gerilya curve
    const px = bounds.cx + 2.0;
    const frontZ = bounds.minZ + 1.2;
    for (let i = -2; i <= 2; i++) {
      addBox(grp, new THREE.CylinderGeometry(0.32, 0.38, 5.2, 8), mats.white, px + i * 4.2, py + 2.6, frontZ);
    }
    addBox(grp, new THREE.BoxGeometry(19.2, 0.65, 2.2), mats.cream, px, py + 5.4, frontZ);
    grp.add(makeNameplateWall('PENGADILAN NEGERI PURWOKERTO', px, py, frontZ - 1.6, Math.PI, mats, 'KELAS I B'));
    root.add(grp);
  }

  // 3. Tugu Estafet (roundabout Jl. Gerilya x Jl. KH. Wachid Hasyim x Jl. S. Parman)
  // Verified circle center [1088.25, 1720.15], min ring radius 26.94 m, trunk half-width 8.6 m -> clear inner edge 18.34 m.
  {
    const [ex, ez] = TUGU_ESTAFET_CENTER;
    const ey = sampler.getTerrainHeight(ex, ez) + 0.22;
    const tugu = new THREE.Group();
    tugu.name = 'landmark-tugu-estafet';
    tugu.position.set(ex, ey, ez);

    // Circular stone-kerbed garden island (r = 15.8 m leaves >2.5 m clearance inside carriageway)
    addBox(tugu, new THREE.CylinderGeometry(15.8, 16.0, 0.36, 40), mats.concrete, 0, 0.14, 0).castShadow = false;
    addBox(tugu, new THREE.CylinderGeometry(14.9, 14.9, 0.42, 40), mats.grass, 0, 0.18, 0).castShadow = false;
    // Concentric paver apron & radial compass paths
    addBox(tugu, new THREE.CylinderGeometry(6.8, 6.8, 0.46, 32), mats.paving, 0, 0.2, 0).castShadow = false;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const path = addBox(tugu, new THREE.BoxGeometry(2.0, 0.45, 29.0), mats.paving, 0, 0.19, 0, 0, a, 0);
      path.castShadow = false;
    }
    // Ornamental perimeter lamp posts + low shrub clusters (clearing carriageway)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const lx = Math.cos(a) * 12.2;
      const lz = Math.sin(a) * 12.2;
      addLampPost(tugu, lx, lz, 3.6, mats);
      const sx = Math.cos(a + 0.52) * 10.6;
      const sz = Math.sin(a + 0.52) * 10.6;
      const bush = addBox(tugu, new THREE.IcosahedronGeometry(0.95, 0), i % 2 ? mats.leafMid : mats.leafDark, sx, 0.65, sz, 0, a, 0);
      bush.scale.set(1.25, 0.62, 1.15);
    }

    // Stepped octagonal/circular stone pedestal
    addBox(tugu, new THREE.CylinderGeometry(4.6, 4.9, 0.55, 8), mats.slate, 0, 0.68, 0);
    addBox(tugu, new THREE.CylinderGeometry(3.6, 3.85, 0.68, 8), mats.concrete, 0, 1.28, 0);
    addBox(tugu, new THREE.CylinderGeometry(2.6, 2.8, 0.85, 8), mats.white, 0, 2.02, 0);
    addBox(tugu, new THREE.CylinderGeometry(2.9, 2.75, 0.24, 8), mats.slate, 0, 2.52, 0);

    // Stylized 3D Estafet / Torch column (relay baton & flame motif; exact relief/colors UNKNOWN)
    const shaft = new THREE.Group();
    shaft.name = 'tugu-estafet-column';
    shaft.position.set(0, 2.64, 0);
    addBox(shaft, new THREE.CylinderGeometry(0.68, 1.18, 4.8, 12), mats.white, 0, 2.4, 0);
    // Ascending interlocking relay fins wrapping the shaft (evoking handing over the torch)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fin = new THREE.Group();
      fin.rotation.y = a;
      addBox(fin, new THREE.BoxGeometry(0.32, 4.4, 0.92), mats.cream, 0.82, 2.2, 0, 0, 0, 0.14);
      addBox(fin, new THREE.BoxGeometry(0.38, 0.45, 1.05), mats.slate, 0.55, 4.35, 0);
      shaft.add(fin);
    }
    // Decorative ring collar + sculpted bronze torch chalice + stylized flame tip
    addBox(shaft, new THREE.CylinderGeometry(1.08, 0.82, 0.65, 16), mats.bronze, 0, 5.05, 0);
    addBox(shaft, new THREE.CylinderGeometry(1.38, 0.92, 0.72, 16), mats.gold, 0, 5.7, 0);
    addBox(shaft, new THREE.ConeGeometry(0.76, 1.95, 10), mats.flameGold, 0, 6.95, 0);
    const flameSide = addBox(shaft, new THREE.ConeGeometry(0.42, 1.25, 8), mats.flameGold, 0.28, 6.65, 0.12, 0.15, 0, -0.26);
    flameSide.name = 'tugu-estafet-flame-accent';
    tugu.add(shaft);

    // 3D plaque on SW & NE pedestal faces
    const plaque = make3DChannelSign('TUGU ESTAFET', 0.28, 0.05, mats.gold, mats.slate);
    plaque.position.set(0, 1.96, 2.86);
    tugu.add(plaque);
    const plaqueBack = make3DChannelSign('TUGU ESTAFET', 0.28, 0.05, mats.gold, mats.slate);
    plaqueBack.rotation.y = Math.PI;
    plaqueBack.position.set(0, 1.96, -2.86);
    tugu.add(plaqueBack);
    root.add(tugu);
  }

  // 4. Taman Kota Andhang Pangrenan (w295950197 — complete 1-compound public park parcel)
  // Inset safely from Jl. Gerilya (N), roundabout (NE), Jl. KH. Wahid Hasyim (E), and w630130981 gap (SE).
  const parkPoly = (districtData.landPolys || []).find((lp) => lp.id === ANDHANG_PANGRENAN_PARK_ID);
  if (parkPoly) {
    const py = sampler.getTerrainHeight(1030, 1825);
    const park = new THREE.Group();
    park.name = 'landmark-andhang-pangrenan';

    // Perimeter fence & masonry walls (exact 0 m² overlap with all surrounding roads, leaving w630130981 open)
    const fence = new THREE.Group();
    fence.name = 'andhang-pangrenan-fence';
    const fOpts = { wallMat: mats.cream, capMat: mats.slate, railMat: mats.iron, pillarStep: 9.0 };
    // North edge along Jl. Gerilya (main entrance gate gap around center-west)
    addFenceSegment(fence, 988.5, 1767.0, 1057.5, 1749.2, sampler, mats, {
      ...fOpts, name: 'ap-fence-north', gaps: [[18.0, 31.0]],
    });
    // NE curve facing Tugu Estafet roundabout
    addFenceSegment(fence, 1057.5, 1749.2, 1066.5, 1751.6, sampler, mats, { ...fOpts, name: 'ap-fence-ne1' });
    addFenceSegment(fence, 1066.5, 1751.6, 1075.5, 1756.8, sampler, mats, { ...fOpts, name: 'ap-fence-ne2' });
    addFenceSegment(fence, 1075.5, 1756.8, 1083.8, 1771.0, sampler, mats, { ...fOpts, name: 'ap-fence-ne3' });
    // East edge along Jl. KH. Wahid Hasyim (secondary east gate gap + leaves w630130981 open at z=1872..1882)
    addFenceSegment(fence, 1083.8, 1771.0, 1086.5, 1872.0, sampler, mats, {
      ...fOpts, name: 'ap-fence-east-north', gaps: [[36.0, 44.0]],
    });
    addFenceSegment(fence, 1086.8, 1882.0, 1087.6, 1910.5, sampler, mats, { ...fOpts, name: 'ap-fence-east-south' });
    addFenceSegment(fence, 1087.6, 1910.5, 970.5, 1909.5, sampler, mats, { ...fOpts, name: 'ap-fence-south', pillarStep: 11.0 });
    addFenceSegment(fence, 970.5, 1909.5, 988.5, 1767.0, sampler, mats, { ...fOpts, name: 'ap-fence-west', pillarStep: 11.0 });
    park.add(fence);

    // Iconic Main Entrance Gate facing Jl. Gerilya + 3D signage + ticket/guardhouse booth
    const northEdgeAng = Math.atan2(69.0, -17.8); // direction along north fence
    const gateRot = northEdgeAng - Math.PI / 2 + Math.PI; // face north-west outward toward Jl. Gerilya
    addGatePortal(park, 1012.6, 1762.3, gateRot, 11.4, sampler, mats, {
      name: 'andhang-pangrenan-main-gate',
      pillarH: 4.5,
      pillarW: 1.25,
      wallMat: mats.cream,
      accentMat: mats.terracottaDark,
      beamMat: mats.slate,
      textMat: mats.gold,
      label: 'TAMAN ANDHANG PANGRENAN',
      labelSize: 0.28,
      doubleSided: true,
      roofCap: true,
      lampTop: true,
    });
    addGuardhouse(park, 1003.8, 1766.8, gateRot, sampler, mats, 'andhang-pangrenan-loket', mats.terracottaDark);

    // Secondary East Entrance Gate along Jl. KH. Wahid Hasyim
    addGatePortal(park, 1084.9, 1811.0, Math.PI / 2, 7.2, sampler, mats, {
      name: 'andhang-pangrenan-east-gate',
      pillarH: 3.4,
      pillarW: 0.9,
      wallMat: mats.cream,
      accentMat: mats.terracotta,
      beamMat: mats.slate,
      textMat: mats.white,
      label: 'TRAP TIMUR',
      labelSize: 0.22,
      doubleSided: true,
      lampTop: true,
    });

    // Paved front parking apron & internal driveway (north-west open zone, clear of OSM buildings)
    const parkingRing = [990.0, 1771.0, 1029.0, 1761.0, 1030.0, 1785.0, 987.0, 1785.0];
    addPavedPolygon(park, parkingRing, sampler, 0.08, 0.45, mats.asphalt, 'andhang-pangrenan-parking-apron');
    addParkingBays(park, 991.5, 1776.5, 0.25, 6, 2.75, 4.8, sampler, 0.13, mats, 'ap-parking-bays-north');
    addParkingBays(park, 991.5, 1782.4, 0, 8, 2.75, 4.5, sampler, 0.13, mats, 'ap-parking-bays-south');

    // Internal paved pedestrian walkways radiating from gate -> central plaza -> hall -> east promenade
    const centralPlaza = [988.0, 1788.0, 1032.0, 1788.0, 1032.0, 1833.0, 988.0, 1833.0];
    addPavedPolygon(park, centralPlaza, sampler, 0.07, 0.45, mats.paving, 'andhang-pangrenan-central-plaza');

    const eastPromenade = [1068.0, 1760.0, 1082.0, 1768.0, 1084.0, 1870.0, 1068.0, 1870.0];
    addPavedPolygon(park, eastPromenade, sampler, 0.07, 0.45, mats.paving, 'andhang-pangrenan-east-promenade');

    // Connecting walkway strips (all strictly clear of existing OSM buildings)
    const walkConnector = [1029.5, 1806.0, 1070.0, 1806.0, 1070.0, 1813.0, 1029.5, 1813.0];
    addPavedPolygon(park, walkConnector, sampler, 0.09, 0.4, mats.paving, 'ap-walk-east-west');
    const walkGateEntry = [1009.5, 1784.0, 1016.5, 1784.0, 1016.5, 1791.0, 1009.5, 1791.0];
    addPavedPolygon(park, walkGateEntry, sampler, 0.09, 0.4, mats.paving, 'ap-walk-gate-plaza');

    // Central circular plaza inlay + open-air stage (panggung hiburan) + Javanese gazebos
    const plazaX = 1010.0;
    const plazaZ = 1810.5;
    const plazaY = sampler.getTerrainHeight(plazaX, plazaZ);
    const plaza = new THREE.Group();
    plaza.name = 'andhang-pangrenan-plaza-stage';
    plaza.position.set(plazaX, plazaY, plazaZ);
    addBox(plaza, new THREE.CylinderGeometry(12.2, 12.5, 0.2, 32), mats.concrete, 0, 0.12, 0).castShadow = false;
    addBox(plaza, new THREE.CylinderGeometry(10.8, 10.8, 0.24, 32), mats.paving, 0, 0.14, 0).castShadow = false;
    addBox(plaza, new THREE.CylinderGeometry(4.2, 4.4, 0.28, 24), mats.terracotta, 0, 0.16, 0).castShadow = false;

    // Open-air entertainment stage on south edge of central plaza (faces north toward crowd plaza)
    const stage = new THREE.Group();
    stage.name = 'andhang-pangrenan-stage';
    stage.position.set(0, sampler.getTerrainHeight(plazaX, plazaZ + 15.8) - plazaY, 15.8);
    addBox(stage, new THREE.BoxGeometry(16.0, 0.95, 7.2), mats.slate, 0, 0.48, 0);
    addBox(stage, new THREE.BoxGeometry(14.8, 0.14, 6.2), mats.wood, 0, 1.0, 0);
    // Rear backdrop wall + 3D signage + angled canopy
    addBox(stage, new THREE.BoxGeometry(13.6, 4.4, 0.6), mats.cream, 0, 3.15, 2.75);
    addBox(stage, new THREE.BoxGeometry(14.2, 0.35, 0.9), mats.terracottaDark, 0, 5.45, 2.75);
    for (const sx of [-6.4, 6.4]) {
      addBox(stage, new THREE.CylinderGeometry(0.22, 0.26, 4.8, 8), mats.slate, sx, 3.35, -2.5);
    }
    addBox(stage, new THREE.BoxGeometry(15.6, 0.36, 7.8), mats.terracotta, 0, 5.85, 0.2, 0.08, 0, 0);
    const stageSign = make3DChannelSign('PANGGUNG HIBURAN', 0.26, 0.05, mats.gold);
    stageSign.rotation.y = Math.PI;
    stageSign.position.set(0, 4.1, 2.38);
    stage.add(stageSign);
    plaza.add(stage);

    // Park benches & lamp posts ringing the circular plaza
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      const bx = Math.cos(a) * 14.0, bz = Math.sin(a) * 14.0;
      const bench = addParkBench(plaza, bx, bz, -a + Math.PI / 2, mats);
      bench.position.y = sampler.getTerrainHeight(plazaX + bx, plazaZ + bz) - plazaY;
      const lx = Math.cos(a + 0.26) * 11.4, lz = Math.sin(a + 0.26) * 11.4;
      const lamp = addLampPost(plaza, lx, lz, 3.2, mats);
      lamp.position.y = sampler.getTerrainHeight(plazaX + lx, plazaZ + lz) - plazaY;
    }
    // Festive hanging lampion pergola strip leading from main gate toward central plaza
    const pergola = new THREE.Group();
    pergola.name = 'ap-lampion-walkway';
    pergola.position.set(0, sampler.getTerrainHeight(plazaX, plazaZ - 16.5) - plazaY, -16.5);
    for (const pz of [-3.5, 0.5, 4.5]) {
      for (const px of [-3.1, 3.1]) {
        addBox(pergola, new THREE.BoxGeometry(0.14, 3.3, 0.14), mats.iron, px, 1.65, pz);
      }
      addBox(pergola, new THREE.BoxGeometry(6.4, 0.1, 0.1), mats.iron, 0, 3.3, pz);
      for (let li = -2; li <= 2; li++) {
        const lan = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 6),
          (li + Math.round(pz)) % 2 === 0 ? mats.lanternRed : mats.lanternAmber,
        );
        lan.position.set(li * 1.15, 2.95, pz);
        pergola.add(lan);
      }
    }
    plaza.add(pergola);
    park.add(plaza);

    // Javanese-roofed park gazebos (placed in verified open lawn spaces)
    const gazebos = [
      [994.0, 1796.0, 0.2, 2.7],
      [1026.0, 1796.0, -0.2, 2.7],
      [1075.5, 1785.0, 0.0, 2.6],
      [1075.5, 1844.0, 0.0, 2.6],
    ];
    gazebos.forEach(([gx, gz, ry, rad], idx) => {
      const gzObj = addGazebo(park, gx, gz, ry, rad, mats, `ap-gazebo-${idx + 1}`);
      gzObj.position.y = sampler.getTerrainHeight(gx, gz);
    });

    // Clustered tropical shade trees (strictly clear of OSM buildings, parking, stage & w630130981)
    const parkTrees = [
      [982.5, 1782.0, 1.15, 301], [984.5, 1796.0, 0.98, 302], [982.0, 1812.0, 1.22, 303],
      [981.0, 1830.0, 1.05, 304], [978.5, 1848.0, 1.18, 305], [976.5, 1866.0, 1.08, 306],
      [976.0, 1880.0, 0.95, 307], [998.0, 1884.0, 1.12, 308], [1018.0, 1884.0, 1.08, 309],
      [1036.0, 1882.0, 1.02, 310], [1042.0, 1866.0, 0.92, 311], [1038.0, 1824.0, 1.10, 312],
      [1044.0, 1802.0, 1.04, 313], [1058.0, 1798.0, 0.96, 314], [1068.0, 1770.0, 1.05, 315],
      [1078.0, 1774.0, 0.90, 316], [1079.5, 1800.0, 0.92, 317], [1079.0, 1826.0, 1.04, 318],
      [1079.0, 1856.0, 0.98, 319], [1078.5, 1868.0, 0.88, 320], [1036.0, 1762.0, 0.94, 321],
      [1029.5, 1790.5, 0.82, 322], [990.5, 1824.5, 0.86, 323], [1029.5, 1824.5, 0.88, 324],
    ];
    for (const [tx, tz, sc, sd] of parkTrees) {
      addTropicalTree(park, tx, tz, sc, sd, mats, sampler.getTerrainHeight(tx, tz));
    }

    root.add(park);
  }

  return root;
}
