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
 *   SMAN 2, SMAN 1).
 * - Purwokerto Selatan: Monumen Jenderal Gatot Soebroto (Berkoh, w181772829)
 *   & Pengadilan Negeri Purwokerto Kelas I B (Jl. Gerilya No. 241).
 *
 * ZERO Math.random, ZERO flat PNG sticker signage, ZERO photo textures.
 * All unproven colors/roofs/finials stay conservative and marked UNKNOWN in
 * docs/research/koridor-gatot-subroto-berkoh-pn.md.
 */

export const TUGU_PEMBANGUNAN_CENTER = Object.freeze([357.45, -264.45]);
export const MONUMEN_GATOT_SOEBROTO_CENTER = Object.freeze([3687.15, 1613.25]);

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
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff4d2',
      emissive: '#ffcf78',
      emissiveIntensity: 0.16,
      roughness: 0.3,
    }),
  };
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
  // Muhammadiyah documents a 24 m square hall. OSM traces the dome separately.
  const dome = byId.get('w851621400');
  if (dome) {
    const hall = new THREE.Group();
    hall.name = 'landmark-masjid-17';
    hall.position.set(dome.cx, sampler.getTerrainHeight(dome.cx, dome.cz), dome.cz);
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
    const step = new THREE.BoxGeometry(12, 0.18, 0.42);
    for (let i = 0; i < 17; i++) {
      addBox(hall, step, mats.terracotta, 0, 0.19 + i * 0.17, 18.5 - i * 0.4);
    }
    root.add(hall);
  }

  for (const id of ['w851621399', 'ov_717b24b1e0']) {
    const b = byId.get(id);
    if (!b) continue;
    const y = sampler.getTerrainHeight(b.cx, b.cz);
    const roof = extrudePolygonMesh(b.r, y + b.h, 0.3, mats.concrete, 0.45);
    roof.name = 'masjid-17-' + id;
    root.add(roof);
    for (let i = 0; i < b.r.length; i += 2) {
      const x = b.r[i] * 0.83 + b.cx * 0.17;
      const z = b.r[i + 1] * 0.83 + b.cz * 0.17;
      addBox(root, new THREE.BoxGeometry(0.48, b.h + 0.6, 0.48), mats.white, x, y + b.h / 2 - 0.3, z);
    }
  }

  const ward = byId.get('w189647157');
  if (ward) {
    const y = sampler.getTerrainHeight(ward.cx, ward.cz);
    const { grp } = buildFootprintBuilding('landmark-margono-abiyasa', ward, y, ward.h,
      mats.terracotta, mats.cream, mats, 0.8);
    const porch = new THREE.Group();
    porch.position.set(-317, sampler.getTerrainHeight(-317, -823), -823);
    porch.rotation.y = -0.08;
    addBox(porch, new THREE.BoxGeometry(11.5, 0.48, 7), mats.white, 0, 4.5, 0);
    for (const x of [-5, 5]) {
      addBox(porch, new THREE.BoxGeometry(0.55, 5, 0.55), mats.cream, x, 2, -2.9);
    }
    grp.add(porch);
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

  return root;
}
