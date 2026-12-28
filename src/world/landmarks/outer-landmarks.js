import * as THREE from 'three';
import { isDistrictActive } from '../../config.js';
import { hashString, mulberry32 } from '../../core/math.js';
import { campusGate, eastCampusGate, grahaWidyatama, stadiumTrack } from '../../core/unsoed-grendeng.js';
import {
  extrudePolygonMesh,
  extrudePolygonRim,
  getShapeRing,
  insetPolygonRing,
  make3DChannelSign,
  ringBounds,
} from './alun-alun-landmarks.js';

/**
 * Handcrafted outer-district Tier A landmarks for PurwokertoSim v0.2:
 *   1. Kampus I UMP Dukuhwaluh (w1320772638, w211424676) — strictly Kampus I Dukuhwaluh
 *      (Kampus II Sokaraja lies outside the v0.1/v0.2 6-region scope).
 *   2. Lokawisata Baturraden (w988461595, ~664 m) & Kebun Raya Baturraden (w916796106, ~796 m)
 *      grounded strictly to the Copernicus DEM slope rising toward Gunung Slamet (NEVER flattened!).
 *
 * ZERO Math.random, ZERO flat PNG sticker signage, ZERO invented Jakarta assets.
 */

export const OUTER_LANDMARK_IDS = Object.freeze([
  'w211424676',  // Masjid K.H. Ahmad Dahlan UMP
  'w1320772638', // Kampus I Universitas Muhammadiyah Purwokerto
  'w863181568',  // UMP Tower A.R. Fachruddin
  'w190030574',  // Gedung Rektorat Unsoed
  'w988461595',  // Lokawisata Baturraden
  'w916796106',  // Kebun Raya Baturraden
]);

export const UMP_UPGRADED_IDS = new Set([
  'w863177424', 'w876309916', 'w863181569', 'w863177436', 'w879040002',
  'ov_84b931fe95', // The island is a fountain in photos 08–09.
  'ov_b97fdc9171', // Photos 15–17 show an open frontage along this strip.
]);

// Verified OSM footprint fallback for Masjid K.H. Ahmad Dahlan UMP (from dukuhwaluh.json)
const MASJID_UMP_FALLBACK = [
  4222.3, -1268.7,
  4212.8, -1246.5,
  4234.8, -1237.3,
  4244.3, -1259.4,
];

function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function makeTileMaterial(textures, tintHex) {
  if (textures?.roofTileNeutral) {
    return new THREE.MeshStandardMaterial({ map: textures.roofTileNeutral, color: tintHex, roughness: 0.84 });
  }
  const map = textures?.roofTerracotta?.[0] || null;
  return new THREE.MeshStandardMaterial({ map, color: map ? '#ffffff' : tintHex, roughness: 0.84 });
}

function makeRoofDeckMaterial(textures) {
  const map = textures?.roofFlat || textures?.roofDeckNeutral || null;
  return new THREE.MeshStandardMaterial({
    map,
    color: textures?.roofDeckNeutral && !textures?.roofFlat ? '#9b9992' : '#d2d0c8',
    roughness: 0.88,
  });
}

export function buildUnsoedGrendeng(district, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'landmarks-unsoed-grendeng';
  const material = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.82 });
  const ground = (x, z) => sampler.getTerrainHeight(x, z);
  const cream = material('#ece2cb');
  const stone = material('#484547');
  const paving = material('#b9b1a2');
  const gold = material('#dbb044');
  const white = material('#f5eee1');
  const red = material('#ad2831');
  const bronze = material('#39342d');
  const grayArch = material('#4c5258');
  const orange = material('#c75b2b');
  const dustyPink = material('#c98c88');
  const brick = material('#8d4635');
  const domeBlue = material('#6a97ad');
  const darkRoof = makeTileMaterial(textures, '#302d2a');
  const terracotta = makeTileMaterial(textures, '#8c442c');
  const glass = material('#52616b');
  const screenMat = new THREE.MeshStandardMaterial({ color: '#1e4668', emissive: '#3e8fd6', emissiveIntensity: 0.25, roughness: 0.28 });
  const byId = new Map((district.buildings || []).map((b) => [b.id, b]));

  const addPolyBuilding = (name, b, height, wallMat, roofMat, insetM = 0.5, floors = 1) => {
    if (!b || !b.r) return null;
    const grp = new THREE.Group();
    grp.name = name;
    const y = ground(b.cx, b.cz);
    const body = extrudePolygonMesh(b.r, y - 0.8, height + 0.8, wallMat, insetM, 12);
    if (body) grp.add(body);
    // Keep glazing just outside the solid walls, inside the surveyed footprint.
    for (let f = 0; f < floors; f++) {
      const fy = y + ((f + 0.52) * height) / floors;
      const win = extrudePolygonMesh(b.r, fy - 0.55, 1.05, glass, insetM - 0.08, 12);
      if (win) grp.add(win);
      if (floors >= 3 && f < floors - 1) {
        const skirt = extrudePolygonMesh(b.r, y + ((f + 1) * height) / floors - 0.2, 0.36, darkRoof, Math.max(0.22, insetM - 0.28), 12);
        if (skirt) grp.add(skirt);
      }
    }
    const cornice = extrudePolygonMesh(b.r, y + height, 0.28, white, Math.max(0.3, insetM - 0.14), 12);
    if (cornice) grp.add(cornice);
    let ry = y + height + 0.28;
    for (const [dIn, rh] of [[0.15, 0.9], [1.25, 0.85], [2.45, 0.8]]) {
      const slab = extrudePolygonMesh(b.r, ry, rh, roofMat, insetM + dIn, 12);
      if (slab) grp.add(slab);
      ry += rh;
    }
    root.add(grp);
    return { grp, y, bounds: ringBounds(insetPolygonRing(b.r, insetM)) };
  };

  const gate = campusGate(district.roads);
  if (gate) {
    const group = new THREE.Group();
    group.name = 'gerbang-lengkung-unsoed';
    group.position.set(gate.x, ground(gate.x, gate.z), gate.z);
    group.rotation.y = gate.angle;
    root.add(group);
    const band = (offset, width, depth, mat, spanScale = 1) => {
      const section = new THREE.Shape();
      const n = 40;
      const hs = gate.halfSpan * spanScale;
      for (let i = 0; i <= n; i++) {
        const x = hs * (2 * i / n - 1);
        const y = gate.heightAt(x / spanScale) * spanScale + offset;
        if (i === 0) section.moveTo(x, y);
        else section.lineTo(x, y);
      }
      for (let i = n; i >= 0; i--) {
        const x = hs * (2 * i / n - 1);
        section.lineTo(x, gate.heightAt(x / spanScale) * spanScale + offset + width);
      }
      section.closePath();
      addMesh(group, new THREE.ExtrudeGeometry(section, { depth, bevelEnabled: false }), mat, 0, 0, -depth / 2);
    };
    band(0, 1.2, 1.1, red);
    band(0.27, 0.58, 1.17, white);
    // Thinner white secondary inner rib arch (May 2026 photo #05)
    band(-0.48, 0.24, 0.48, white, 0.96);
    for (const side of [-1, 1]) {
      addMesh(group, new THREE.BoxGeometry(2.25, 0.68, 3.1), paving, side * 18.7, 0.34, 0);
      addMesh(group, new THREE.BoxGeometry(0.7, 4, 1.2), white, side * 13.1, 2, -1.3, 0, 0, -side * 0.18);
      // Gold diagonal diamond flank motif on both red arch feet
      addMesh(group, new THREE.BoxGeometry(0.65, 0.65, 1.24), gold, side * 17.6, 1.65, 0, 0, 0, Math.PI / 4);
      addMesh(group, new THREE.BoxGeometry(0.55, 0.55, 1.24), gold, side * 16.4, 2.55, 0, 0, 0, Math.PI / 4);
    }
    for (const [i, char] of [...gate.name].entries()) {
      if (char === ' ') continue;
      const x = (i - (gate.name.length - 1) / 2) * 0.58;
      const sign = make3DChannelSign(char, 0.58, 0.12, gold);
      sign.position.set(x, gate.heightAt(x) + 0.29, 0.61);
      sign.rotation.z = Math.atan2(gate.heightAt(x + 0.1) - gate.heightAt(x - 0.1), 0.2);
      group.add(sign);
    }
    addMesh(group, new THREE.CylinderGeometry(0.95, 0.95, 0.22, 32), gold, 0, 10.4, 0.27, Math.PI / 2);
    // Gray-pedestal LED videotron flanking left side of West Gate (photo #05, clear of roadway)
    const videoGrp = new THREE.Group();
    videoGrp.name = 'unsoed-west-gate-videotron';
    videoGrp.position.set(-20.4, 0, 0.6);
    addMesh(videoGrp, new THREE.BoxGeometry(1.1, 4.6, 1.1), paving, 0, 2.3, 0);
    addMesh(videoGrp, new THREE.BoxGeometry(5.6, 3.6, 0.55), stone, 0, 6.2, 0);
    addMesh(videoGrp, new THREE.BoxGeometry(5.0, 3.0, 0.14), screenMat, 0, 6.2, 0.3);
    group.add(videoGrp);
  }

  // East / Karangwangkal Campus Gate (photo #13 Feb 2024, Jl. Dr. Soeparno entry w1251105140 -> FMIPA)
  const eastGate = eastCampusGate(district.roads);
  if (eastGate) {
    const eg = new THREE.Group();
    eg.name = 'gerbang-lengkung-unsoed-karangwangkal';
    eg.position.set(eastGate.x, ground(eastGate.x, eastGate.z), eastGate.z);
    eg.rotation.y = eastGate.angle;
    const sec = new THREE.Shape();
    const n = 32;
    for (let i = 0; i <= n; i++) {
      const x = eastGate.halfSpan * (2 * i / n - 1);
      const y = eastGate.heightAt(x);
      if (i === 0) sec.moveTo(x, y);
      else sec.lineTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const x = eastGate.halfSpan * (2 * i / n - 1);
      sec.lineTo(x, eastGate.heightAt(x) + 1.05);
    }
    sec.closePath();
    addMesh(eg, new THREE.ExtrudeGeometry(sec, { depth: 0.95, bevelEnabled: false }), grayArch, 0, 0, -0.475);
    for (const [i, char] of [...eastGate.name].entries()) {
      if (char === ' ') continue;
      const x = (i - (eastGate.name.length - 1) / 2) * 0.42;
      const ch = make3DChannelSign(char, 0.4, 0.1, white);
      ch.position.set(x, eastGate.heightAt(x) + 0.32, 0.5);
      ch.rotation.z = Math.atan2(eastGate.heightAt(x + 0.1) - eastGate.heightAt(x - 0.1), 0.2);
      eg.add(ch);
    }
    const mottoSign = make3DChannelSign(eastGate.motto, 0.22, 0.06, gold, grayArch);
    mottoSign.position.set(0, eastGate.heightAt(0) - 0.65, 0.5);
    eg.add(mottoSign);
    addMesh(eg, new THREE.CylinderGeometry(0.75, 0.75, 0.2, 24), gold, 0, 8.95, 0.2, Math.PI / 2);

    const gununganShape = new THREE.Shape();
    gununganShape.moveTo(-0.85, 0); gununganShape.lineTo(0.85, 0);
    gununganShape.quadraticCurveTo(1.2, 1.3, 0, 2.55);
    gununganShape.quadraticCurveTo(-1.2, 1.3, -0.85, 0);
    const gununganGeo = new THREE.ExtrudeGeometry(gununganShape, { depth: 0.14, bevelEnabled: false });

    for (const side of [-1, 1]) {
      addMesh(eg, new THREE.BoxGeometry(1.75, 0.62, 2.2), paving, side * eastGate.halfSpan, 0.31, 0);
      addMesh(eg, new THREE.BoxGeometry(0.45, 0.45, 1.05), orange, side * (eastGate.halfSpan - 0.9), 1.65, 0, 0, 0, Math.PI / 4);
      // Pointed red-bordered directory totem flanking pier
      const totemX = side * (eastGate.halfSpan + 1.55);
      addMesh(eg, new THREE.BoxGeometry(1.05, 3.3, 0.32), red, totemX, 1.65, 0.25);
      addMesh(eg, new THREE.BoxGeometry(0.85, 2.9, 0.36), white, totemX, 1.65, 0.25);
      // 3 golden wayang gunungan per side (total 6)
      for (const d of [3.2, 4.9, 6.6]) {
        addMesh(eg, gununganGeo, gold, side * (eastGate.halfSpan + d), 0.35, 0.45);
      }
      // Boom barrier pedestals on apron sides
      addMesh(eg, new THREE.BoxGeometry(0.28, 1.0, 0.28), orange, side * 3.1, 0.5, 0.2);
    }
    // 3 orange-white boom barrier arms across entrance bay (elevated above vehicle lane)
    for (const bx of [-2.4, 0, 2.4]) {
      const bar = addMesh(eg, new THREE.BoxGeometry(2.0, 0.09, 0.08), bx === 0 ? white : orange, bx, 1.05, 0.2);
      bar.rotation.z = 0.04;
    }
    root.add(eg);
  }

  const graha = grahaWidyatama(district.buildings);
  if (graha) {
    const { cx: x, cz: z, r } = graha;
    const y = ground(x, z);
    const hall = new THREE.Group();
    hall.name = 'landmark-graha-widyatama';
    hall.add(extrudePolygonMesh(r, y - 1.2, 10.2, cream, 0.35, 9));
    for (const [w, d, height, base] of [[86, 47, 7.5, 8.5], [68, 35, 5.5, 14.6]]) {
      const shell = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.22, Math.SQRT1_2, height, 4).rotateY(Math.PI / 4);
      const roof = addMesh(hall, shell, darkRoof, x + 1, y + base + height / 2, z, 0, -0.10);
      roof.scale.set(w, 1, d);
    }
    const front = new THREE.Group();
    front.position.set(1230, y, z);
    front.rotation.y = -Math.PI / 2;
    hall.add(front);
    addMesh(front, new THREE.BoxGeometry(21, 6.5, 0.65), glass, 0, 3.9, 0);
    for (let i = -2; i <= 2; i++) addMesh(front, new THREE.BoxGeometry(0.7, 7.8, 1.5), cream, i * 4.4, 3.9, 0.7);
    addMesh(front, new THREE.BoxGeometry(24, 0.6, 2.5), red, 0, 7.9, 0.6);
    // Terracotta-roofed guardhouse + dusty-pink fence piers (May 2026 photos #06/#07)
    const gwGuard = new THREE.Group();
    gwGuard.name = 'graha-widyatama-guardhouse';
    gwGuard.position.set(1204, ground(1204, -2564), -2564);
    addMesh(gwGuard, new THREE.BoxGeometry(3.6, 2.5, 3.0), cream, 0, 1.25, 0);
    addMesh(gwGuard, new THREE.ConeGeometry(Math.SQRT1_2, 1.25, 4).rotateY(Math.PI / 4), terracotta, 0, 3.12, 0).scale.set(4.1, 1, 3.5);
    hall.add(gwGuard);
    for (const pz of [-2552, -2536]) {
      addMesh(hall, new THREE.BoxGeometry(0.75, 2.2, 0.75), dustyPink, 1191.5, ground(1191.5, pz) + 1.1, pz);
    }
    root.add(hall);
  }

  // Polygon-following faculty & mosque upgrades (zero AABB overhang on roads!)
  addPolyBuilding('landmark-fisip-front', byId.get('w219612464'), 4.4, orange, terracotta, 0.45, 1);
  addPolyBuilding('landmark-fisip-rear', byId.get('w219612474'), 16.5, white, darkRoof, 0.55, 5);
  addPolyBuilding('landmark-pkm-unsoed', byId.get('w190159238'), 4.8, cream, darkRoof, 0.55, 1);
  addPolyBuilding('landmark-fapet-unsoed', byId.get('w190159327'), 10.5, white, darkRoof, 0.55, 3);
  addPolyBuilding('landmark-fmipa-unsoed', byId.get('ov_d307124c9b'), 8.2, cream, darkRoof, 0.55, 2);

  // Outdoor rock-climbing wall beside PKM (photo #10 May 2026)
  const pkmB = byId.get('w190159238');
  if (pkmB) {
    const cw = new THREE.Group();
    cw.name = 'pkm-rock-climbing-wall';
    cw.position.set(1971, ground(1971, -1939), -1939);
    addMesh(cw, new THREE.BoxGeometry(3.4, 9.5, 1.4), stone, 0, 4.75, 0);
    for (let i = 0; i < 8; i++) {
      addMesh(cw, new THREE.BoxGeometry(0.35, 0.35, 0.25), i % 3 === 0 ? red : i % 3 === 1 ? gold : domeBlue, -1.0 + (i % 4) * 0.65, 2.0 + Math.floor(i / 4) * 3.2, 0.8);
    }
    root.add(cw);
  }

  // Masjid Fatimatuzzahra (w219612469, photos #02 & #10)
  const mafaza = byId.get('w219612469');
  if (mafaza) {
    const mRes = addPolyBuilding('landmark-masjid-fatimatuzzahra', mafaza, 7.6, cream, white, 0.6, 1);
    if (mRes) {
      const { grp, y, bounds } = mRes;
      addMesh(grp, new THREE.SphereGeometry(Math.min(bounds.w, bounds.d) * 0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), domeBlue, bounds.cx, y + 10.2, bounds.cz);
      addMesh(grp, new THREE.CylinderGeometry(1.15, 1.55, 22.0, 8), white, bounds.cx - bounds.w * 0.3, y + 11.0, bounds.minZ + 3.0);
      addMesh(grp, new THREE.SphereGeometry(1.35, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), domeBlue, bounds.cx - bounds.w * 0.3, y + 22.2, bounds.minZ + 3.0);
    }
  }

  const board = (name, x, z, mat, height = 2.6, subtitle, groupName = '', yaw = -Math.PI / 2) => {
    const group = new THREE.Group();
    if (groupName) group.name = groupName;
    group.position.set(x, ground(x, z), z);
    group.rotation.y = yaw;
    const text = make3DChannelSign(name, 0.5, 0.15, mat);
    addMesh(group, new THREE.BoxGeometry(Math.max(10, name.length * 0.49), height, 0.66), stone, 0, height / 2, 0);
    text.position.set(0, height * (subtitle ? 0.57 : 0.44), 0.35);
    group.add(text);
    if (subtitle) {
      const letters = make3DChannelSign(subtitle, 0.27, 0.12, mat);
      letters.position.set(0, height * 0.36, 0.35);
      group.add(letters);
    }
    root.add(group);
  };
  board('GRAHA WIDYATAMA', 1189, -2544, gold, 2.6, 'PROF. RUBIJANTO MISMAN');
  board('FAKULTAS ILMU SOSIAL DAN ILMU POLITIK', 1193, -2444, white, 2.0);
  // Opposite verges of Jl. Soeparno w190002399, photos #10–11.
  const towardPkm = Math.atan2(-39.1, 17.8);
  board('PUSAT KEGIATAN MAHASISWA', 1983, -1940, white, 2.0, '', 'unsoed-board-pkm', towardPkm + Math.PI);
  board('FAKULTAS PETERNAKAN', 1996, -1952, gold, 2.0, '', 'unsoed-board-fapet', towardPkm);
  board('FAKULTAS MIPA', 2046, -1836, red, 2.0);
  // Verified 3D nameplates for OSM-named faculties (individual facades UNKNOWN)
  board('FAKULTAS HUKUM', 1435, -2050, white, 1.8, '', 'unsoed-board-fh');
  board('FAKULTAS EKONOMI DAN BISNIS', 1362.5, -2290.5, white, 1.8, '', 'unsoed-board-feb');
  board('FAKULTAS PERTANIAN', 1990, -1725, white, 1.8, '', 'unsoed-board-faperta');
  board('FKIK UNSOED', 1926, -1626, white, 1.8, '', 'unsoed-board-fkik');

  // Short frontage sections seen in photos #05 and #08–#12. Leave the mapped driveways open.
  const pickets = [];
  for (const [x0, z0, x1, z1] of [
    [1201, -2181, 1202, -2200], [1194, -2426, 1194, -2435], [1191.4, -2453, 1191, -2464],
    [1978, -1953, 1983.2, -1942], [2000, -1940, 2005.5, -1928], [2049, -1827, 2053.5, -1814],
  ]) {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const y = (ground(x0, z0) + ground(x1, z1)) / 2;
    addMesh(root, new THREE.BoxGeometry(length, 0.53, 0.28), cream, (x0 + x1) / 2, y + 0.24,
      (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    for (let i = 0; i < length; i += 0.56) pickets.push([x0 + (x1 - x0) * i / length, z0 + (z1 - z0) * i / length]);
  }
  const dummy = new THREE.Object3D();
  for (const [height, lift, mat] of [[0.88, 0.9, white], [0.28, 1.22, red]]) {
    const railings = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, height, 0.18), mat, pickets.length);
    for (const [i, [x, z]] of pickets.entries()) {
      dummy.position.set(x, ground(x, z) + lift, z);
      dummy.updateMatrix();
      railings.setMatrixAt(i, dummy.matrix);
    }
    railings.castShadow = true;
    root.add(railings);
  }

  const stopX = 1188, stopZ = -2530;
  const stopY = ground(stopX, stopZ);
  for (const dz of [-2.2, 2.2]) addMesh(root, new THREE.BoxGeometry(0.16, 2.7, 0.16), stone, stopX, stopY + 1.35, stopZ + dz);
  addMesh(root, new THREE.BoxGeometry(2.05, 0.22, 5.7), darkRoof, stopX, stopY + 2.7, stopZ);
  addMesh(root, new THREE.BoxGeometry(0.55, 0.15, 3.75), cream, stopX + 0.5, stopY + 0.55, stopZ);
  const stop = make3DChannelSign('TRANS BANYUMAS', 0.27, 0.08, white, material('#285784'));
  stop.position.set(stopX - 1.05, stopY + 2.19, stopZ);
  stop.rotation.y = -Math.PI / 2;
  root.add(stop);

  const parkX = 1226, parkZ = -2194;
  const parkY = ground(parkX, parkZ);
  for (const [radius, height, y] of [[7, 0.52, 0.26], [5.6, 0.44, 0.74], [3.6, 1.8, 1.86]]) {
    addMesh(root, new THREE.CylinderGeometry(radius, radius, height, 6), y === 0.26 ? brick : paving, parkX, parkY + y, parkZ);
  }
  addMesh(root, new THREE.CylinderGeometry(3.5, 3.53, 0.4, 24), red, parkX, parkY + 2.69, parkZ);
  // Sculptural silhouette from the municipal-facing photo and Unsoed's published cover.
  const oval = (x, y, z, sx, sy, sz) => {
    const mesh = addMesh(root, new THREE.SphereGeometry(1, 10, 8), bronze, parkX + x, parkY + y, parkZ + z);
    mesh.scale.set(sx, sy, sz);
  };
  oval(0, 4.55, 0, 0.72, 0.73, 1.65);
  oval(-0.02, 5.14, 1.22, 0.43, 1.05, 0.48);
  oval(-0.02, 5.6, 1.75, 0.36, 0.40, 0.64);
  oval(0, 5.75, -0.20, 0.51, 0.86, 0.43);
  oval(0, 6.75, -0.24, 0.34, 0.43, 0.32);
  for (const dx of [-0.47, 0.47]) for (const dz of [-1.05, 0.94]) {
    addMesh(root, new THREE.CylinderGeometry(0.16, 0.11, 1.5, 7), bronze, parkX + dx, parkY + 3.6, parkZ + dz, dz < 0 ? 0.15 : -0.2);
  }
  const puppet = new THREE.Shape();
  puppet.moveTo(-1.1, 0); puppet.lineTo(1.1, 0); puppet.quadraticCurveTo(1.55, 1.6, 0, 3.1);
  puppet.quadraticCurveTo(-1.55, 1.6, -1.1, 0);
  const puppetMesh = new THREE.ExtrudeGeometry(puppet, { depth: 0.16, bevelEnabled: false });
  for (const z of [-12, -9, -6, 6, 9, 12]) addMesh(root, puppetMesh, gold, parkX + 2, parkY + 0.75, parkZ + z, 0, -Math.PI / 2);

  const fibAccess = district.roads.find(({ id }) => id === 'w190161441');
  if (fibAccess) {
    const [x, z, ax, az] = fibAccess.p.slice(2, 6);
    const frame = new THREE.Group();
    frame.position.set(x, ground(x, z), z);
    frame.rotation.y = Math.atan2(x - ax, z - az);
    for (const side of [-1, 1]) {
      addMesh(frame, new THREE.BoxGeometry(0.92, 5.2, 1.1), cream, side * 4.25, 2.6, 0);
      addMesh(frame, new THREE.BoxGeometry(0.62, 4.5, 0.22), stone, side * 4.25, 2.55, 0.51);
    }
    addMesh(frame, new THREE.BoxGeometry(9.45, 0.56, 1.1), stone, 0, 5.22, 0);
    const crown = addMesh(frame, puppetMesh, white, 0, 5.45, 0.53);
    crown.scale.setScalar(0.38);
    root.add(frame);
  }

  const track = stadiumTrack(district.roads);
  if (track.length) {
    const outer = insetPolygonRing(track, -1.2);
    const inner = insetPolygonRing(track, 5.6);
    const vertices = [];
    const point = ([x, z]) => [x, ground(x, z) + 0.39, z];
    for (let i = 0; i < outer.length; i++) {
      const j = (i + 1) % outer.length;
      vertices.push(...point(outer[i]), ...point(outer[j]), ...point(inner[j]),
        ...point(outer[i]), ...point(inner[j]), ...point(inner[i]));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    const trackMat = material('#a14d44');
    trackMat.side = THREE.DoubleSide;
    addMesh(root, geometry, trackMat, 0, 0, 0, 0, 0, 0, 'stadion-soesilo-lintasan');
  }
  return root;
}

/**
 * Builds a single merged 3-tier conifer pine BufferGeometry (true scale 14-24 m)
 * with baked underside vertex AO (0.50 bottom -> 1.05 top) for dense Baturraden woodland.
 */
function buildMergedConiferGeo() {
  const parts = [
    { rBot: 4.8, rTop: 1.6, h: 7.2, y: 6.2, aoBot: 0.50, aoTop: 0.82 },
    { rBot: 3.9, rTop: 1.1, h: 6.8, y: 11.2, aoBot: 0.62, aoTop: 0.94 },
    { rBot: 2.7, rTop: 0.15, h: 6.4, y: 16.0, aoBot: 0.78, aoTop: 1.06 },
  ];
  const pos = [];
  const norm = [];
  const col = [];
  const segs = 7;

  for (const p of parts) {
    const tmp = new THREE.ConeGeometry(p.rBot, p.h, segs, 1, false);
    const nonIdx = tmp.toNonIndexed();
    const pa = nonIdx.getAttribute('position');
    const na = nonIdx.getAttribute('normal');
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const vz = pa.getZ(i);
      const t = (vy + p.h * 0.5) / p.h;
      const ao = p.aoBot + (p.aoTop - p.aoBot) * Math.max(0, Math.min(1, t));
      pos.push(vx, vy + p.y, vz);
      norm.push(na.getX(i), na.getY(i), na.getZ(i));
      col.push(ao, ao, ao);
    }
    tmp.dispose();
    nonIdx.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

/**
 * Miniature tropical broadleaf shade tree for campus boulevards & courtyards.
 */
function addBroadleafTree(parent, x, y, z, scale, trunkMat, leafMat) {
  addMesh(parent, new THREE.CylinderGeometry(0.24 * scale, 0.38 * scale, 3.8 * scale, 6), trunkMat, x, y + 1.9 * scale, z);
  addMesh(parent, new THREE.IcosahedronGeometry(3.2 * scale, 1), leafMat, x, y + 4.9 * scale, z).scale.set(1.12, 0.82, 1.1);
  addMesh(parent, new THREE.IcosahedronGeometry(2.2 * scale, 1), leafMat, x + 1.5 * scale, y + 4.2 * scale, z - 1.1 * scale).scale.set(1.0, 0.78, 1.0);
}

/**
 * Natural Javanese Joglo pavilion builder (reused at Kebun Raya Baturraden).
 */
function buildJogloPavilion(cx, baseY, cz, span, tileMat, tileDarkMat, woodMat, stoneMat) {
  const g = new THREE.Group();
  // Deep slope-gripping stone plinth (extends 4.5 m below baseY so steep mountain slopes never float!)
  addMesh(g, new THREE.BoxGeometry(span, 5.4, span), stoneMat, 0, -1.8, 0);
  const flY = 0.9;
  const s = span * 0.16;
  for (const sx of [-s, s]) {
    for (const sz of [-s, s]) {
      addMesh(g, new THREE.BoxGeometry(0.42, 4.4, 0.42), woodMat, sx, flY + 2.2, sz);
    }
  }
  const o = span * 0.4;
  for (const ox of [-o, 0, o]) {
    for (const oz of [-o, 0, o]) {
      if (ox === 0 && oz === 0) continue;
      addMesh(g, new THREE.CylinderGeometry(0.14, 0.18, 3.3, 6), woodMat, ox, flY + 1.65, oz);
    }
  }
  addMesh(g, new THREE.ConeGeometry(span * 0.82, 2.5, 4), tileMat, 0, flY + 4.3, 0, 0, Math.PI / 4, 0);
  addMesh(g, new THREE.ConeGeometry(span * 0.42, 3.4, 4), tileDarkMat, 0, flY + 6.9, 0, 0, Math.PI / 4, 0);
  g.position.set(cx, baseY, cz);
  return g;
}

// ---------------------------------------------------------------------------
// Main Outer Tier A Landmarks Builder
// ---------------------------------------------------------------------------

export function buildOuterLandmarks(bespokeShapes, sampler, textures, options = {}) {
  const { includeBaturraden = isDistrictActive('baturraden') } = options;
  const root = new THREE.Group();
  root.name = 'tier-a-outer-landmarks';

  const rng = mulberry32(hashString('purwokertosim-outer-landmarks-v2'));

  // Shared Materials
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f3f0e8', roughness: 0.78 });
  const pureWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8f7f3', roughness: 0.56 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.82 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#d0cdc4', roughness: 0.86 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7a7b75', roughness: 0.92 });
  const stoneDarkMat = new THREE.MeshStandardMaterial({ color: '#585a55', roughness: 0.94 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#46505a', roughness: 0.62, metalness: 0.25 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#272f36', roughness: 0.52, metalness: 0.55 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#1a2530', roughness: 0.46 });

  const umpBlueMat = new THREE.MeshStandardMaterial({ color: '#14539a', roughness: 0.42, metalness: 0.24 });
  const umpGreenMat = new THREE.MeshStandardMaterial({ color: '#21754e', roughness: 0.48, metalness: 0.16 });
  const umpYellowMat = new THREE.MeshStandardMaterial({ color: '#e3b83a', roughness: 0.36, metalness: 0.58 });
  const glassBlueMat = new THREE.MeshStandardMaterial({ color: '#28648f', roughness: 0.2, metalness: 0.56 });
  const glassClearMat = new THREE.MeshStandardMaterial({
    color: '#9ad0eb',
    roughness: 0.14,
    metalness: 0.28,
    transparent: true,
    opacity: 0.66,
  });

  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.86 });
  const teakDarkMat = new THREE.MeshStandardMaterial({ color: '#4b2d1a', roughness: 0.88 });
  const tileMat = makeTileMaterial(textures, '#7b3c26');
  const tileDarkMat = makeTileMaterial(textures, '#582c1c');
  const roofDeckMat = makeRoofDeckMaterial(textures);

  const pavingMat = new THREE.MeshStandardMaterial({
    map: textures?.paving || null,
    color: textures?.paving ? '#ded7c8' : '#c8c1b2',
    roughness: 0.9,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures?.grass || null,
    color: textures?.grass ? '#b0cf98' : '#437933',
    roughness: 0.94,
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#245826', roughness: 0.88 });
  const treeLeafDark = new THREE.MeshStandardMaterial({ color: '#225524', roughness: 0.88 });
  const treeLeafMid = new THREE.MeshStandardMaterial({ color: '#337230', roughness: 0.86 });
  const waterPoolMat = new THREE.MeshStandardMaterial({ color: '#296e84', roughness: 0.14, metalness: 0.24 });
  const bridgeRedMat = new THREE.MeshStandardMaterial({ color: '#b82c26', roughness: 0.48, metalness: 0.35 });
  const sulfurGoldMat = new THREE.MeshStandardMaterial({ color: '#caa23b', roughness: 0.86 });
  const sulfurOchreMat = new THREE.MeshStandardMaterial({ color: '#9c782d', roughness: 0.92 });
  const waterfallMat = new THREE.MeshStandardMaterial({
    color: '#d9f2fa',
    roughness: 0.2,
    transparent: true,
    opacity: 0.82,
  });

  // Dusk-reactive accents
  const warmAccentGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffeec6',
    emissive: '#ffca6b',
    emissiveIntensity: 0.14,
    roughness: 0.35,
  });

  // =========================================================================
  // 1. KAMPUS I UMP DUKUHWALUH (w1320772638, w211424676)
  //    Strictly Kampus I in Dukuhwaluh (Kampus II Sokaraja excluded from v0.2)
  // =========================================================================
  {
    const umpGrp = new THREE.Group();
    umpGrp.name = 'landmark-ump-dukuhwaluh';
    const place = (name, x, z, angle = Math.PI / 2) => {
      const group = new THREE.Group();
      group.name = name;
      group.position.set(x, sampler.getTerrainHeight(x, z), z);
      group.rotation.y = angle;
      umpGrp.add(group);
      return group;
    };
    const box = (group, mat, w, h, d, x, y, z, rz = 0) =>
      addMesh(group, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, 0, rz);
    const sign = (group, label, height, mat, x, y, z) => {
      const letters = make3DChannelSign(label, height, 0.12, mat);
      letters.position.set(x, y, z);
      group.add(letters);
    };
    const hipRoof = (group, w, d, h, x, y, z) => {
      const geometry = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.19, Math.SQRT1_2, h, 4).rotateY(Math.PI / 4);
      addMesh(group, geometry, tileMat, x, y + h / 2, z).scale.set(w, 1, d);
    };

    // Roof lettering visible behind Serbaguna in the May 2026 courtyard view.
    {
      const building = place('atap-we-are-ump', 4232.5, -1283.4, -Math.PI / 2);
      box(building, creamMat, 17.8, 9.65, 24.5, 0, 3.97, 0);
      hipRoof(building, 19.0, 27.1, 4.48, 0, 8.8, 0);
      for (const y of [1.64, 4.72, 7.8]) {
        for (const x of [-5.5, 0, 5.5]) {
          box(building, glassBlueMat, 2.62, 1.36, 0.64, x, y, 12.34);
          box(building, glassBlueMat, 2.62, 1.36, 0.64, x, y, -12.34);
        }
        for (const x of [-8.98, 8.98]) {
          box(building, glassBlueMat, 0.64, 1.36, 18.3, x, y, 0);
        }
      }
      const letters = make3DChannelSign('WE ARE UMP', 1.08, 0.09, whiteMat);
      letters.name = 'huruf-atap-we-are-ump';
      letters.position.set(0, 10.48, 9.66);
      letters.rotation.x = -Math.atan2(27.1 * 0.405, 4.48);
      building.add(letters);
    }

    // Photo 05, 06 and 14: set-back glazing between the two stone wings.
    {
      const office = place('kantor-pusat-ump', 4119, -1297, Math.PI);
      const wall = new THREE.MeshStandardMaterial({ color: '#e3d2b0', roughness: 0.89 });
      box(office, stoneDarkMat, 34, 1.3, 17.8, 0, -0.1, -1);
      box(office, wall, 31, 3.4, 15.3, 0, 2.17, -0.8);
      box(office, wall, 13.1, 9.6, 17.4, -10.1, 8.12, -0.6);
      box(office, wall, 11.4, 8.4, 16.0, 10.1, 7.55, -1.0);
      box(office, wall, 12.3, 12.5, 12.2, 4.9, 6.75, -3.4);
      box(office, glassBlueMat, 9.1, 10.1, 0.6, 0.25, 6.08, 6.37);
      for (const x of [-4.1, -1.29, 1.59, 4.53]) box(office, darkIronMat, 0.18, 10.4, 0.24, x, 6.08, 6.74);
      for (const y of [3.65, 6.45, 9.21]) box(office, darkIronMat, 8.9, 0.15, 0.27, 0.23, y, 6.75);
      for (const [w, y, z] of [[9.4, 0.35, 9.4], [8.8, 0.65, 8.8], [8.2, 0.95, 8.3]]) {
        box(office, stoneMat, w, 0.38, 4, 0.3, y, z);
      }
      box(office, whiteMat, 9.8, 0.54, 5.3, 0.25, 3.86, 8.4);
      for (const x of [-3.55, 3.95]) addMesh(office, new THREE.CylinderGeometry(0.32, 0.39, 3.35, 12), whiteMat, x, 2.1, 10.4);

      const fascia = new THREE.CylinderGeometry(13.1, 13.1, 2.15, 20, 1, true, -0.37, 0.74);
      addMesh(office, fascia, darkRecessMat, 0.16, 11.9, -4.4);
      sign(office, 'KANTOR PUSAT', 0.57, umpYellowMat, 0.13, 11.9, 8.78);
      sign(office, 'UMP', 0.56, umpYellowMat, 0.13, 11.21, 8.78);
      hipRoof(office, 15, 15.8, 4.0, 5.0, 12.84, -3.2);
      box(office, slateMat, 14.8, 0.32, 12.6, -9.9, 14.18, -2.5);
      for (const x of [-16, -4]) for (const z of [-8, 3]) box(office, darkIronMat, 0.24, 1.62, 0.24, x, 13.38, z);
      for (const y of [1.97, 5.47, 9.2]) {
        for (const [x, front] of [[-12.9, 8.2], [-7.8, 8.2], [8.9, 7.05], [13.0, 7.05]]) {
          box(office, darkRecessMat, 3.3, 2.0, 0.54, x, y, y < 3 ? 7.0 : front);
          box(office, glassBlueMat, 2.8, 1.63, 0.14, x, y, y < 3 ? 7.29 : front + 0.29);
          box(office, creamMat, 0.13, 1.69, 0.25, x, y, y < 3 ? 7.38 : front + 0.37);
          box(office, glassBlueMat, 2.9, 1.44, 0.55, x, y, -9.22);
        }
        for (const x of [-16.72, 15.94]) for (const z of [-6.0, -1, 4]) box(office, glassBlueMat, 0.62, 1.54, 2.2, x, y, z);
      }
      box(office, pavingMat, 30.5, 1.18, 12.2, 0, -0.05, 12.2);
      for (const radius of [2.2, 4, 6]) {
        addMesh(office, new THREE.RingGeometry(radius - 0.12, radius, 36), stoneDarkMat, 0.3, 0.55, 12.0, -Math.PI / 2);
      }
      box(office, stoneMat, 11.2, 0.58, 2.85, 12.3, 0.72, 13.4);
      box(office, grassMat, 10.9, 0.18, 2.59, 12.3, 1.06, 13.4);
      for (let i = 0; i < 14; i++) box(office, i % 2 ? whiteMat : darkIronMat, 0.8, 0.22, 0.33, 7.1 + i * 0.8, 0.65, 15.0);
      addBroadleafTree(office, 13.0, 1.15, 13.45, 0.74, woodMat, treeLeafMid);
    }

    // Both approach ways from Jl. KH Ahmad Dahlan straddle the guard post.
    {
      const gate = place('gerbang-utama-ump', 4127.8, -1357.6, Math.atan2(-7.2, -9.3));
      const blue = new THREE.MeshStandardMaterial({ color: '#267ac2', roughness: 0.68 });
      box(gate, pavingMat, 22.4, 0.65, 12, 0, 0.04, -1.2);
      box(gate, blue, 23.8, 1.08, 1.22, 0, 8.65, 0);
      box(gate, whiteMat, 23.9, 0.18, 1.32, 0, 9.23, 0);
      sign(gate, 'UNIVERSITAS MUHAMMADIYAH PURWOKERTO', 0.56, umpYellowMat, 0, 8.37, 0.62);
      for (const side of [-1, 1]) {
        const x = side * 5.7;
        const arch = new THREE.Shape();
        arch.moveTo(-5.05, 4.5);
        arch.quadraticCurveTo(-3.8, 7.2, 0, 8.35);
        arch.quadraticCurveTo(3.8, 7.2, 5.05, 4.5);
        arch.lineTo(4.46, 4.5);
        arch.quadraticCurveTo(3.25, 6.76, 0, 7.7);
        arch.quadraticCurveTo(-3.25, 6.76, -4.46, 4.5);
        arch.closePath();
        addMesh(gate, new THREE.ExtrudeGeometry(arch, { depth: 0.64, bevelEnabled: false }), blue, x, 0, -0.32);
        box(gate, blue, 1.16, 8.2, 1.24, side * 11.24, 4.1, 0);
        box(gate, blue, 0.64, 4.55, 0.66, side * 1.0, 2.275, 0);
        box(gate, whiteMat, 1.6, 0.65, 1.7, side * 11.24, 0.325, 0);
      }
      box(gate, blue, 1.25, 8.2, 1.38, 0, 4.1, 0);
      box(gate, blue, 4.18, 4.27, 0.58, 0, 5.91, 0.72);
      for (let i = 0; i < 7; i++) box(gate, whiteMat, 4.13, 0.19, 0.14, 0, 4.22 + 0.53 * i, 1.06);
      box(gate, whiteMat, 2.85, 2.45, 3.4, 0, 1.23, -1.35);
      box(gate, blue, 3.15, 0.35, 3.91, 0, 2.65, -1.35);
      box(gate, glassBlueMat, 2.2, 0.91, 0.55, 0, 1.71, 0.33);
      for (const side of [-1, 1]) box(gate, glassBlueMat, 0.53, 0.91, 1.55, side * 1.4, 1.71, -1.35);

      // Relief based on the institutional crest and the circular gate mounting in photo 03.
      const crest = new THREE.Group();
      crest.position.z = 0.45;
      gate.add(crest);
      addMesh(crest, new THREE.CylinderGeometry(1.25, 1.25, 0.22, 32), whiteMat, 0, 6.3, 0.75, Math.PI / 2);
      addMesh(crest, new THREE.CylinderGeometry(0.91, 0.91, 0.17, 5), umpBlueMat, 0, 6.33, 0.89, Math.PI / 2);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        box(crest, umpYellowMat, 0.11, 0.37, 0.13, 0.32 * Math.sin(a), 6.34 + 0.32 * Math.cos(a), 1, -a);
      }
      for (const side of [-1, 1]) {
        const count = side < 0 ? 19 : 12;
        for (let i = 0; i < count; i++) {
          const a = 0.24 + 2.01 * i / count;
          addMesh(crest, new THREE.SphereGeometry(side < 0 ? 0.059 : 0.074, 6, 4),
            side < 0 ? umpYellowMat : whiteMat, side * Math.sin(a) * 0.71, 6.13 - 0.68 * Math.cos(a), 1);
        }
      }

      const displayX = -17.6, displayZ = 1.6;
      box(gate, stoneDarkMat, 5.0, 0.56, 1.95, displayX, 0.28, displayZ);
      box(gate, concreteMat, 4.9, 4.9, 1.15, displayX, 2.65, displayZ, 0.04);
      box(gate, darkRecessMat, 4.8, 3.5, 0.56, displayX, 3.55, displayZ + 0.74);
      const screen = new THREE.MeshStandardMaterial({ color: '#873b36', emissive: '#6b1e15', emissiveIntensity: 0.25 });
      box(gate, screen, 4.5, 3.04, 0.15, displayX, 3.55, displayZ + 1.05);

      box(gate, stoneDarkMat, 10.6, 2.04, 1.3, 17.3, 1.02, -3.2);
      sign(gate, 'UNIVERSITAS MUHAMMADIYAH', 0.42, umpYellowMat, 17.3, 1.13, -2.53);
      sign(gate, 'PURWOKERTO', 0.46, umpYellowMat, 17.3, 0.53, -2.53);
      box(gate, grassMat, 10.8, 0.42, 4.6, 17.3, 0.21, -3.5);
      box(gate, whiteMat, 2.25, 8.8, 1.3, 24, 4.4, -3.1, -0.09);
      box(gate, umpBlueMat, 1.67, 6.8, 0.45, 24.02, 3.72, -2.38, -0.09);
      for (const [i, letter] of [...'UMP'].entries()) sign(gate, letter, 1.0, umpYellowMat, 24, 5.45 - i * 1.5, -2.13);
      addMesh(gate, new THREE.CylinderGeometry(0.057, 0.11, 10.7, 9), whiteMat, 16.5, 5.47, -5.7);
      box(gate, whiteMat, 1.55, 0.48, 0.055, 17.29, 9.75, -5.7);
      const flagRed = new THREE.MeshStandardMaterial({ color: '#b8262f', roughness: 0.78 });
      box(gate, flagRed, 1.55, 0.48, 0.055, 17.29, 10.23, -5.7);
    }

    // (A) Campus Green Courtyards, Central Plazas, Twin N-S Boulevard & Roundabout Islands
    // Grounded cleanly to local terrain elevation (closing Dukuhwaluh landPolys: 0 gap!)
    const lawnZones = [
      [4212.0, -1220.0, 44.0, 26.0], // central fountain courtyard between Masjid & entry
      [4142.0, -1228.0, 56.0, 42.0], // west-south green quad
      [4142.0, -1130.5, 56.0, 21.0], // west park north of w661367010
      [4142.0, -1106.0, 56.0, 13.0], // west park south of w661367010
      [4216.0, -1158.0, 52.0, 62.0], // east tower & rectorate landscaped precinct
    ];
    for (const [lx, lz, lw, ld] of lawnZones) {
      const ly = sampler.getTerrainHeight(lx, lz);
      addMesh(umpGrp, new THREE.BoxGeometry(lw, 0.32, ld), grassMat, lx, ly + 0.18, lz);
    }

    // Twin N-S boulevard median green strip (x = 4180, z = -1240..-1112)
    for (let bz = -1236; bz <= -1114; bz += 14) {
      const z = bz === -1194 ? -1191 : bz;
      const span = bz === -1194 ? 7 : bz === -1166 || bz === -1152 ? 8.5 : 12.5;
      const by = sampler.getTerrainHeight(4180, z);
      addMesh(umpGrp, new THREE.BoxGeometry(2.6, 0.38, span), grassMat, 4180, by + 0.24, z);
      addBroadleafTree(umpGrp, 4180, by + 0.35, z, 0.72, woodMat, bz % 28 === 0 ? treeLeafDark : treeLeafMid);
    }

    // Tower-side roundabout island (w193632679: center [4186, -1093])
    {
      const rx = 4186.0, rz = -1093.0;
      const ry = sampler.getTerrainHeight(rx, rz);
      // The OSM through lane w193632716 runs south of this half-island.
      const rim = [];
      for (let i = 0; i <= 16; i++) {
        const a = Math.PI * i / 16;
        rim.push(rx + 8.8 * Math.cos(a), rz - 8.8 * Math.sin(a));
      }
      umpGrp.add(extrudePolygonMesh(rim, ry - 0.36, 0.69, concreteMat, 0));
      umpGrp.add(extrudePolygonMesh(rim, ry + 0.3, 0.25, grassMat, 0.72));
      addBroadleafTree(umpGrp, rx, ry + 0.55, rz - 4.2, 0.92, woodMat, treeLeafDark);
    }

    // Photo 08/09: Serbaguna looks onto the w193632738 fountain island.
    {
      const hall = place('gedung-serbaguna-ump', 4209.4, -1284.8, -0.83);
      const salmon = new THREE.MeshStandardMaterial({ color: '#cfaa94', roughness: 0.81 });
      box(hall, stoneDarkMat, 23, 1.7, 12.0, 0, -0.5, 0.7);
      box(hall, creamMat, 22, 10.9, 11.4, 0, 5.48, 0.15);
      box(hall, salmon, 11, 12.65, 10.8, -5.8, 6.35, -0.1);
      hipRoof(hall, 12.25, 15.0, 2.55, 5.3, 10.93, -1.3);
      const drumX = -4.8, drumZ = 5.08, drumR = 4.97;
      addMesh(hall, new THREE.CylinderGeometry(drumR, drumR, 12.7, 32), glassBlueMat, drumX, 6.45, drumZ);
      addMesh(hall, new THREE.CylinderGeometry(4.43, 5.19, 0.85, 32), tileMat, drumX, 13.17, drumZ);
      for (const y of [0.33, 3.03, 5.88, 8.7, 11.53, 12.78]) {
        addMesh(hall, new THREE.CylinderGeometry(drumR + 0.045, drumR + 0.045, 0.13, 32), slateMat, drumX, y, drumZ);
      }
      for (let i = -5; i <= 5; i++) {
        const a = i * Math.PI / 12;
        box(hall, slateMat, 0.14, 12.53, 0.13, drumX + Math.sin(a) * drumR, 6.46, drumZ + Math.cos(a) * drumR);
      }
      for (const y of [1.7, 4.67, 7.9]) {
        box(hall, glassBlueMat, 3.7, 1.88, 0.65, 2.65, y, 5.94);
        box(hall, glassBlueMat, 3.65, 1.65, 0.6, 4.9, y, -5.69);
        box(hall, creamMat, 4.15, 0.25, 1.8, 2.65, y - 1.0, 6.25);
      }
      sign(hall, 'GEDUNG SERBAGUNA', 0.44, darkRecessMat, 7.9, 8.26, 5.93);
      box(hall, pavingMat, 23.8, 0.82, 5, 0, -0.1, 9.2);

      const basin = place('kolam-serbaguna-ump', 4182.5, -1259.8, 0);
      addMesh(basin, new THREE.CylinderGeometry(10.8, 10.8, 0.66, 48), pavingMat, 0, 0.03, 0);
      addMesh(basin, new THREE.CylinderGeometry(9.72, 9.72, 0.56, 48), grassMat, 0, 0.42, 0);
      addMesh(basin, new THREE.CylinderGeometry(7.53, 7.63, 0.21, 48), whiteMat, 0, 0.73, 0);
      addMesh(basin, new THREE.CylinderGeometry(7.34, 7.34, 0.11, 48), waterPoolMat, 0, 0.815, 0);
      const curbBlock = new THREE.BoxGeometry(1.28, 0.47, 0.39);
      const matrix = new THREE.Matrix4();
      for (const [offset, mat] of [darkIronMat, whiteMat].entries()) {
        const curb = new THREE.InstancedMesh(curbBlock, mat, 24);
        curb.name = 'kerb-kolam-ump';
        curb.castShadow = curb.receiveShadow = true;
        for (let i = 0; i < curb.count; i++) {
          const a = (2 * i + offset) * Math.PI / 24;
          matrix.makeRotationY(a).setPosition(9.74 * Math.sin(a), 0.44, 9.74 * Math.cos(a));
          curb.setMatrixAt(i, matrix);
        }
        basin.add(curb);
      }
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const sx = Math.cos(a), sz = Math.sin(a);
        const arc = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(6.78 * sx, 0.89, 6.78 * sz),
          new THREE.Vector3(5.18 * sx, 4.8, 5.18 * sz),
          new THREE.Vector3(2.83 * sx, 0.88, 2.83 * sz),
        );
        addMesh(basin, new THREE.TubeGeometry(arc, 9, 0.043, 4, false), waterfallMat, 0, 0, 0);
      }
      for (const [x, z, h] of [[0, 0, 4.1], [0.2, -0.13, 3.4], [-0.23, 0.12, 3.05]]) {
        addMesh(basin, new THREE.CylinderGeometry(0.023, 0.105, h, 7), waterfallMat, x, 0.87 + h / 2, z);
      }
      const blossoms = new THREE.MeshStandardMaterial({ color: '#c95770', roughness: 0.8 });
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.22;
        const x = Math.cos(a) * 8.57, z = Math.sin(a) * 8.57;
        addMesh(basin, new THREE.IcosahedronGeometry(0.81, 1), i % 2 ? treeLeafMid : treeLeafDark, x, 1.04, z).scale.y = 0.63;
        if (i % 2 === 0) for (const off of [-0.46, 0, 0.41]) {
          addMesh(basin, new THREE.IcosahedronGeometry(0.25, 1), blossoms, x + off, 1.44 - Math.abs(off) * 0.35, z + off * 0.45);
        }
      }
    }

    // Photo 15–17: three floors, paired curved screens and a four-post entrance.
    {
      const hall = place('gedung-prof-baedhowi', 4230.8, -1161.7);
      const screen = new THREE.MeshStandardMaterial({ color: '#676972', roughness: 0.72 });
      box(hall, concreteMat, 36.8, 1.9, 14, 0, -0.37, -0.48);
      box(hall, creamMat, 36.5, 11.0, 13.3, 0, 5.45, -0.65);
      box(hall, glassBlueMat, 5.35, 3.28, 0.56, 0, 2.15, 6.17);
      box(hall, umpGreenMat, 4.25, 10.9, 0.62, 0, 8.1, 6.24);
      box(hall, whiteMat, 0.19, 10.7, 0.23, 0, 8.1, 6.62);
      hipRoof(hall, 15.1, 12.8, 3.43, 0, 10.92, -2.0);
      for (const side of [-1, 1]) {
        const panel = new THREE.Shape();
        panel.moveTo(side * 2.1, 1.1);
        panel.lineTo(side * 2.3, 10.36);
        panel.lineTo(side * 6.13, 15.13);
        panel.bezierCurveTo(side * 10.9, 12, side * 10.55, 4.3, side * 7.73, 1.1);
        panel.closePath();
        addMesh(hall, new THREE.ExtrudeGeometry(panel, { depth: 0.6, bevelEnabled: false }), screen, 0, 0, 6.03);
        const ornament = [[3.2, 2.1], [4.34, 6.4], [8.6, 6.0], [4.9, 8.5], [8.99, 9.45], [5.6, 10.57], [8.3, 12.9], [6.2, 13.35]];
        for (let i = 1; i < ornament.length; i++) {
          const [x0, y0] = ornament[i - 1], [x1, y1] = ornament[i];
          box(hall, umpYellowMat, Math.hypot(x1 - x0, y1 - y0), 0.19, 0.19,
            side * (x0 + x1) / 2, (y0 + y1) / 2, 6.78, Math.atan2(y1 - y0, side * (x1 - x0)));
        }
        for (const y of [2.17, 5.48, 8.78]) {
          box(hall, whiteMat, 9.9, 0.42, 1.05, side * 13.35, y - 1.02, 6.13);
          for (const x of [10.9, 13.8, 16.6]) {
            box(hall, slateMat, 2.37, 1.23, 0.56, side * x, y, 6.07);
            box(hall, whiteMat, 0.12, 1.23, 0.17, side * x, y, 6.41);
            box(hall, glassBlueMat, 2.37, 1.22, 0.58, side * x, y, -7.52);
          }
        }
        for (const x of [10.48, 14.29, 17.2]) {
          const rib = new THREE.CatmullRomCurve3([[1.18, 6.2], [5.3, 7.18], [9.2, 7.04], [12.04, 6.12]]
            .map(([y, z]) => new THREE.Vector3(side * x, y, z)));
          addMesh(hall, new THREE.TubeGeometry(rib, 11, 0.27, 5, false), whiteMat, 0, 0, 0);
        }
      }
      box(hall, pavingMat, 29.0, 0.9, 5.4, 0, -0.03, 7.75);
      box(hall, slateMat, 15.5, 0.48, 3.45, 0, 4.75, 7.75);
      for (const x of [-6.0, -2.1, 2.1, 6.0]) box(hall, whiteMat, 0.39, 4.15, 0.44, x, 2.47, 8.78);
      sign(hall, 'GEDUNG PROF. BAEDHOWI', 0.58, umpYellowMat, 0, 5.03, 9.27);
      for (const x of [-11.2, 11.2]) {
        box(hall, stoneDarkMat, 5.0, 0.35, 1.65, x, 0.5, 9.28);
        box(hall, grassMat, 4.86, 0.17, 1.53, x, 0.73, 9.28);
      }
      box(hall, pavingMat, 28.4, 0.85, 5.8, -5.4, -0.1, 16.1);
      for (let i = 0; i < 7; i++) box(hall, whiteMat, 0.11, 0.025, 4, -18.3 + i * 4.1, 0.34, 16.1);
    }

    // (B) MASJID K.H. AHMAD DAHLAN UMP (w211424676, XZ [4228.5, -1253.0])
    {
      const mRing = getShapeRing(bespokeShapes, 'w211424676', MASJID_UMP_FALLBACK);
      const mb = ringBounds(mRing);
      const my = sampler.getTerrainHeight(mb.cx, mb.cz);
      const mGround = my + 0.38;
      const mosque = new THREE.Group();
      mosque.name = 'masjid-ahmad-dahlan-ump';
      umpGrp.add(mosque);
      const blue = new THREE.MeshStandardMaterial({ color: '#3784bd', roughness: 0.68 });
      const mApron = extrudePolygonMesh(mRing, my - 0.9, 1.28, pavingMat, -2.5, 10);
      mosque.add(mApron);

      const hallH = 8.8;
      const hall = extrudePolygonMesh(mRing, mGround - 0.8, hallH + 0.8, blue, 0, 12);
      hall.name = 'w211424676';
      mosque.add(hall, extrudePolygonRim(mRing, mGround + hallH, 0.75, 0.57, whiteMat, 0.08, 10));
      mosque.add(extrudePolygonMesh(mRing, mGround + hallH - 0.08, 0.24, roofDeckMat, 0.9, 10));

      const mDetail = new THREE.Group();
      mDetail.position.set(mb.cx, mGround, mb.cz);
      mDetail.rotation.y = -0.4;
      mosque.add(mDetail);
      const opening = new THREE.Shape();
      opening.moveTo(-1.65, 0);
      opening.lineTo(1.65, 0);
      opening.lineTo(1.65, 3.03);
      opening.quadraticCurveTo(1.65, 4.34, 0, 4.87);
      opening.quadraticCurveTo(-1.65, 4.34, -1.65, 3.03);
      opening.closePath();
      const frame = new THREE.ExtrudeGeometry(opening, { depth: 0.7, bevelEnabled: false });
      for (const side of [-1, 1]) {
        for (const off of [-6, 0, 6]) {
          for (const [x, z, rot] of [[off, side * 11.8, side === 1 ? 0 : Math.PI], [side * 11.84, off, side * Math.PI / 2]]) {
            addMesh(mDetail, frame, whiteMat, x, 1.56, z, 0, rot);
            addMesh(mDetail, frame, glassBlueMat, x + Math.sin(rot) * 0.61, 1.79,
              z + Math.cos(rot) * 0.61, 0, rot).scale.set(0.82, 0.87, 0.18);
          }
        }
      }
      const porch = new THREE.Group();
      porch.position.set(11.25, 0, 0);
      porch.rotation.y = Math.PI / 2;
      mDetail.add(porch);
      box(porch, whiteMat, 8.8, 0.42, 2.78, 0, 5.18, 1.15);
      box(porch, umpBlueMat, 8.8, 0.84, 0.44, 0, 5.63, 2.27);
      for (const x of [-4, 4]) box(porch, whiteMat, 0.48, 4.9, 0.52, x, 2.51, 2.02);
      sign(porch, 'MASJID K.H. AHMAD DAHLAN', 0.31, whiteMat, 0, 5.49, 2.51);

      addMesh(mDetail, new THREE.CylinderGeometry(5.5, 5.84, 1.34, 26), umpBlueMat, 0, hallH + 0.77, 0);
      addMesh(mDetail, new THREE.SphereGeometry(5.5, 24, 12, 0, 2 * Math.PI, 0, Math.PI / 2), whiteMat, 0, hallH + 1.43, 0).scale.y = 0.83;
      addMesh(mDetail, new THREE.CylinderGeometry(0.09, 0.19, 1.45, 8), umpYellowMat, 0, hallH + 6.63, 0);
      for (const z of [-8.9, 8.9]) {
        const tower = new THREE.Group();
        tower.name = 'menara-masjid-ump';
        tower.position.set(9.1, 0, z);
        mDetail.add(tower);
        box(tower, blue, 3.4, 8.85, 3.4, 0, 4.43, 0);
        for (const [r, h, y] of [[2.08, 0.55, 9.17], [1.64, 0.42, 13.66], [1.31, 0.34, 17.9]]) {
          addMesh(tower, new THREE.CylinderGeometry(r, r, h, 8), whiteMat, 0, y, 0);
          addMesh(tower, new THREE.CylinderGeometry(r * 0.97, r * 0.97, 0.36, 8), blue, 0, y + h * 0.78, 0);
        }
        addMesh(tower, new THREE.CylinderGeometry(1.27, 1.44, 4.1, 8), blue, 0, 11.37, 0);
        addMesh(tower, new THREE.CylinderGeometry(0.98, 1.15, 3.96, 12), whiteMat, 0, 15.65, 0);
        addMesh(tower, new THREE.SphereGeometry(1.04, 16, 8, 0, 2 * Math.PI, 0, Math.PI / 2), blue, 0, 18.22, 0);
        addMesh(tower, new THREE.CylinderGeometry(0.056, 0.12, 1.3, 7), umpYellowMat, 0, 19.75, 0);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const z = side * (4.75 + i * 0.88);
          box(mDetail, whiteMat, 0.34, 0.59, 0.81, 14.6, 0.27, z);
          box(mDetail, stoneDarkMat, 0.14, 0.86, 0.14, 14.6, 0.83, z);
          addMesh(mDetail, new THREE.TorusGeometry(0.29, 0.047, 5, 10, Math.PI),
            umpBlueMat, 14.62, 0.94, z, 0, Math.PI / 2);
        }
      }
    }

    // (C) UMP Tower, just west of the sports field in the 2025 aerial photo.
    const towerRing = getShapeRing(bespokeShapes, 'w863181568');
    if (towerRing) {
      const b = ringBounds(towerRing);
      const ty = sampler.getTerrainHeight(b.cx, b.cz);
      const span = b.d, depth = b.w;
      const tower = new THREE.Group();
      tower.name = 'landmark-ump-tower';
      umpGrp.add(tower);
      const tGrp = new THREE.Group();
      tGrp.position.set(b.cx, ty, b.cz);
      tGrp.rotation.y = Math.PI * 0.5;
      const base = extrudePolygonMesh(towerRing, ty - 1.1, 42.2, whiteMat, 0, 10);
      base.name = 'w863181568';
      tower.add(base, tGrp);
      const front = depth * 0.5 - 0.26;
      box(tGrp, roofDeckMat, span + 0.3, 0.55, depth + 0.2, 0, 40.82, 0);
      addMesh(tGrp, new THREE.BoxGeometry(span * 0.28, 30.0, 0.86), slateMat, -span * 0.32, 20.5, front);
      addMesh(tGrp, new THREE.BoxGeometry(span * 0.32, 30.0, 0.86), slateMat, span * 0.20, 20.5, front);
      addMesh(tGrp, new THREE.BoxGeometry(2.9, 34.6, 0.52), glassBlueMat, -span * 0.13, 21.7, front + 0.1);
      addMesh(tGrp, new THREE.BoxGeometry(span * 0.53, 2.6, 0.58), glassBlueMat, span * 0.14, 36.9, front + 0.2);
      box(tGrp, glassBlueMat, 3.8, 32.3, 0.65, span * 0.38, 20.8, front + 0.27);
      box(tGrp, whiteMat, 0.36, 33.4, 0.73, span * 0.43, 20.7, front + 0.22);
      for (let f = 1; f <= 9; f++) {
        const fy = f * 3.82 + 0.55;
        addMesh(tGrp, new THREE.BoxGeometry(2.85, 0.9, 0.55), glassBlueMat, span * 0.045, fy, front + 0.17);
        for (const side of [-1, 1]) {
          addMesh(tGrp, new THREE.BoxGeometry(0.54, 1.67, depth * 0.41), glassBlueMat,
            (span * 0.5 + 0.19) * side, fy, -depth * 0.09);
        }
        box(tGrp, slateMat, 3.7, 0.17, 0.25, span * 0.38, fy, front + 0.61);
        box(tGrp, glassBlueMat, span * 0.59, 1.22, 0.5, 0, fy, -front - 0.31);
      }
      addMesh(tGrp, new THREE.BoxGeometry(17.6, 3.5, 0.52), glassBlueMat, -span * 0.17, 2.1, front + 0.24);
      addMesh(tGrp, new THREE.BoxGeometry(18.8, 0.30, 5.2), pavingMat, -span * 0.17, 0.12, front + 2.2);
      addMesh(tGrp, new THREE.BoxGeometry(18.5, 0.40, 4.0), slateMat, -span * 0.17, 4.25, front + 1.4);
      addMesh(tGrp, new THREE.BoxGeometry(18.5, 2.95, 0.38), slateMat, -span * 0.17, 5.69, front + 3.35);
      const signTop = make3DChannelSign('UMP TOWER', 1.3, 0.24, umpYellowMat);
      signTop.position.set(-span * 0.17, 5.67, front + 3.59);
      tGrp.add(signTop);
      const signBottom = make3DChannelSign('A.R. FACHRUDDIN', 1.03, 0.23, umpYellowMat);
      signBottom.position.set(-span * 0.17, 4.47, front + 3.59);
      tGrp.add(signBottom);
      box(tGrp, slateMat, 3.7, 9.7, 3.2, -span * 0.25, 45.92, 0);
      box(tGrp, whiteMat, 1.06, 7.65, 0.33, -span * 0.21, 45.27, 1.73);
      const crescent = new THREE.Shape();
      crescent.moveTo(0, 0);
      crescent.bezierCurveTo(8.0, 1.9, 8.0, 10.6, 0, 12.2);
      crescent.bezierCurveTo(6.45, 10.30, 6.45, 2.43, 0, 0);
      addMesh(tGrp, new THREE.ExtrudeGeometry(crescent, { depth: 0.70, bevelEnabled: false }),
        umpYellowMat, -span * 0.21, 41.1, 0.25);
    }

    // The sports field and auditorium extend east of the compiled village, as one campus block.
    {
      const field = place('lapangan-timur-ump', 4330, -1178, 0);
      const turf = new THREE.PlaneGeometry(94, 140, 18, 26).rotateX(-Math.PI / 2);
      const coords = turf.getAttribute('position');
      for (let i = 0; i < coords.count; i++) {
        const x = field.position.x + coords.getX(i), z = field.position.z + coords.getZ(i);
        coords.setY(i, sampler.getTerrainHeight(x, z) - field.position.y + 0.19);
      }
      turf.computeVertexNormals();
      addMesh(field, turf, grassMat, 0, 0, 0).castShadow = false;

      const hall = place('auditorium-ukhuwah-islamiyah', 4421, -1145, -Math.PI / 2);
      box(hall, stoneDarkMat, 54, 2.5, 60, 0, -0.75, 0);
      box(hall, concreteMat, 53, 13.7, 47.6, 0, 6.62, -6.9);
      box(hall, roofDeckMat, 53.8, 0.46, 48.1, 0, 13.63, -6.9);
      const drum = new THREE.CylinderGeometry(30.0, 30.0, 9.95, 28, 1, true, -0.56, 1.12);
      addMesh(hall, drum, glassBlueMat, -4.2, 5.58, -6.3);
      for (const y of [0.67, 3.65, 6.82, 10.08]) {
        const band = new THREE.CylinderGeometry(30.1, 30.1, 0.22, 28, 1, true, -0.56, 1.12);
        addMesh(hall, band, slateMat, -4.2, y, -6.3);
      }
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.125;
        box(hall, slateMat, 0.23, 9.49, 0.26, -4.2 + 30.03 * Math.sin(a), 5.51, -6.3 + 30.03 * Math.cos(a));
      }
      const cap = new THREE.CylinderGeometry(30.51, 31.3, 1.18, 28, 1, false, -0.57, 1.14);
      addMesh(hall, cap, tileDarkMat, -4.2, 10.94, -6.3);
      const angled = new THREE.Shape();
      angled.moveTo(9.4, 0);
      angled.lineTo(24.8, 0);
      angled.lineTo(24.8, 13.9);
      angled.lineTo(13.68, 13.9);
      angled.closePath();
      addMesh(hall, new THREE.ExtrudeGeometry(angled, { depth: 1.18, bevelEnabled: false }), stoneMat, 0, 0, 22.9);
      box(hall, glassBlueMat, 3.13, 5.62, 0.55, 21.6, 4.11, 24.18);
      sign(hall, 'AUDITORIUM', 0.76, umpYellowMat, 18.8, 10.26, 24.13);
      sign(hall, 'UKHUWAH ISLAMIYAH', 0.65, umpYellowMat, 18.25, 9.29, 24.13);
      box(hall, pavingMat, 53.4, 1.56, 9.56, 0, 0.05, 27.8);
      box(hall, concreteMat, 25.4, 0.36, 1.44, -3.3, 0.21, 32.56);
      for (const y of [2.64, 6.39, 10.3]) {
        for (const side of [-1, 1]) box(hall, glassBlueMat, 0.62, 1.39, 28, side * 26.5, y, -4);
        for (const x of [-16, 0, 16]) box(hall, glassBlueMat, 4.6, 1.54, 0.56, x, y, -30.96);
      }
      for (let i = 0; i < 10; i++) {
        const x = 4287 + (i % 5) * 20.6, z = i < 5 ? -1253 : -1102;
        addBroadleafTree(umpGrp, x, sampler.getTerrainHeight(x, z), z,
          0.77 + (i % 4) * 0.23, woodMat, i % 2 ? treeLeafMid : treeLeafDark);
      }
    }

    // The 2026 aerial pin and the official FTS frontage photo agree on the west lot.
    {
      const fts = place('fakultas-teknik-dan-sains-ump', 4137.9, -1137.4, 0);
      box(fts, slateMat, 51.7, 1.6, 34.2, 0, -0.45, 0);
      box(fts, whiteMat, 50.6, 17.3, 33.1, 0, 8.42, -0.32);
      hipRoof(fts, 51.9, 34.8, 4.25, 0, 17.0, -0.25);
      const panel = new THREE.Shape();
      panel.moveTo(-2.4, 0);
      panel.lineTo(2.4, 0);
      panel.lineTo(2.4, 2.45);
      panel.lineTo(-2.4, 2.45);
      panel.closePath();
      for (let row = 0; row < 4; row++) for (let col = 0; col < 8; col++) {
        const hole = new THREE.Path();
        hole.absarc(-2.04 + col * 0.58, 0.37 + row * 0.56, 0.15, 0, 2 * Math.PI, true);
        panel.holes.push(hole);
      }
      const roster = new THREE.ExtrudeGeometry(panel, { depth: 0.29, bevelEnabled: false, curveSegments: 4 });
      for (let floor = 0; floor < 5; floor++) {
        const y = 1.44 + floor * 3.23;
        box(fts, concreteMat, 50.9, 0.24, 0.81, 0, y - 1.23, 16.6);
        for (const x of [-20.8, -14, -6.9, 6.9, 14, 20.8]) {
          box(fts, glassBlueMat, 4.9, 1.81, 0.58, x, y, 16.42);
          box(fts, glassBlueMat, 4.9, 1.81, 0.58, x, y, -17.07);
        }
        for (const x of [-25.45, 25.45]) for (const z of [-11.4, -4.9, 1.6, 8.1]) {
          box(fts, glassBlueMat, 0.6, 1.7, 4.15, x, y, z);
        }
        if (floor > 0) for (const x of [-17.5, 17.5]) {
          box(fts, slateMat, 4.84, 2.45, 0.55, x, y + 0.14, 16.41);
          addMesh(fts, roster, whiteMat, x, y - 1.09, 17.01, 0, 0, 0, 'roster-fts');
        }
      }
      box(fts, slateMat, 23.3, 1.6, 0.71, 0, 4.22, 16.81);
      sign(fts, 'FAKULTAS TEKNIK DAN SAINS', 0.83, umpYellowMat, 0, 3.82, 17.24);
      box(fts, pavingMat, 49.8, 0.91, 4.16, 0, -0.03, 18.62);
      for (const x of [-20.1, 19.1]) {
        box(fts, grassMat, 9, 0.28, 1.41, x, 0.48, 19.52);
        addBroadleafTree(fts, x, 0.62, 18.38, 0.73, woodMat, treeLeafMid);
      }
    }

    // Perimeter campus shade trees (layered tropical foliage closing Dukuhwaluh green gap)
    const umpTrees = [
      [4242, -1230], [4240, -1180],
      [4198, -1232], [4198, -1186], [4198, -1140], [4198, -1105],
      [4164, -1240], [4164, -1198], [4164, -1150], [4164, -1108],
      [4118, -1236], [4118, -1196], [4118, -1152], [4118, -1110],
    ];
    for (let i = 0; i < umpTrees.length; i++) {
      const [ux, uz] = umpTrees[i];
      const uy = sampler.getTerrainHeight(ux, uz);
      addBroadleafTree(umpGrp, ux, uy, uz, 0.85 + (i % 3) * 0.14, woodMat, i % 2 === 0 ? treeLeafDark : treeLeafMid);
    }

    root.add(umpGrp);
  }

  // Rektorat Unsoed: named OSM footprint, three-storey mass and 2026 street façade.
  if (bespokeShapes?.shapes?.w190030574 || bespokeShapes?.w190030574) {
    const ring = getShapeRing(bespokeShapes, 'w190030574');
    const b = ringBounds(ring);
    const centreX = (b.minX + b.maxX) * 0.5, centreZ = (b.minZ + b.maxZ) * 0.5;
    const y = sampler.getTerrainHeight(centreX, centreZ);
    const hall = new THREE.Group();
    hall.name = 'landmark-rektorat-unsoed';
    const facade = new THREE.Group();
    facade.position.set(b.minX + 0.15, y, centreZ);
    facade.rotation.y = -Math.PI * 0.5;
    hall.add(facade);
    const body = extrudePolygonMesh(ring, y - 1.1, 14.8, creamMat, 0.22, 12);
    if (body) hall.add(body);
    const roofMat = makeTileMaterial(textures, '#555448');
    const roof = addMesh(hall, new THREE.ConeGeometry(28.8, 5.0, 4), roofMat,
      centreX, y + 15.8, centreZ, 0, Math.PI * 0.25);
    roof.scale.set(1.02, 1, 1.02);
    addMesh(facade, new THREE.BoxGeometry(28, 0.42, 7.2), pavingMat, 0, 0.08, 3.3);
    addMesh(facade, new THREE.BoxGeometry(14.2, 4.25, 0.48), darkRecessMat, 0, 2.38, 0.62);
    for (const floor of [6.0, 10.5]) {
      for (const side of [-1, 1]) {
        const centre = side * 11.45;
        addMesh(facade, new THREE.BoxGeometry(12.8, 2.36, 0.28), darkRecessMat, centre, floor, 0.52);
        for (let i = -3; i <= 3; i++) {
          addMesh(facade, new THREE.BoxGeometry(0.23, 2.75, 0.80), creamMat, centre + i * 2.05, floor, 0.78);
        }
        addMesh(facade, new THREE.BoxGeometry(13.2, 0.46, 1.12), creamMat, centre, floor - 1.28, 0.66);
      }
    }
    for (const side of [-1, 1]) {
      addMesh(facade, new THREE.BoxGeometry(0.86, 4.6, 0.82), slateMat, side * 6.0, 2.4, 4.5);
      addMesh(facade, new THREE.BoxGeometry(0.50, 4.0, 0.38), umpYellowMat, side * 16.6, 2.1, 0.48);
    }
    addMesh(facade, new THREE.BoxGeometry(17.7, 0.40, 7.5), slateMat, 0, 5.52, 2.7);
    const portico = addMesh(facade, new THREE.ConeGeometry(12.4, 2.5, 4), roofMat,
      0, 6.72, 2.7, 0, Math.PI * 0.25);
    portico.scale.set(1.02, 1, 0.45);
    addMesh(facade, new THREE.BoxGeometry(11.9, 1.42, 0.40), whiteMat, 0, 4.52, 6.23);
    const letters = make3DChannelSign('REKTORAT', 0.98, 0.18, darkIronMat);
    letters.position.set(0, 4.04, 6.46);
    facade.add(letters);
    const maroon = new THREE.MeshStandardMaterial({ color: '#784549', roughness: 0.72 });
    for (const x of [-4.62, 4.62]) {
      addMesh(facade, new THREE.BoxGeometry(0.47, 0.47, 0.13), maroon, x, 4.52, 6.47, 0, 0, Math.PI / 4);
    }
    root.add(hall);
  }

  // =========================================================================
  // 2. LOKAWISATA BATURRADEN (w988461595, ~664 m) &
  //    KEBUN RAYA BATURRADEN (w916796106, ~796 m)
  //    Grounded STRICTLY to Copernicus DEM mountain slope (NEVER flattened!)
  //    Disabled in v0.1 while Baturraden is inactive; code preserved for future update.
  // =========================================================================
  if (includeBaturraden) {
    const batGrp = new THREE.Group();
    batGrp.name = 'landmark-baturraden-complex';

    // Track clearings so Baturraden dense pine woodland surrounds but never overlaps key structures
    const clearings = [];
    const registerClearing = (x, z, r) => clearings.push({ x, z, r });

    // --- A. LOKAWISATA BATURRADEN ---

    // 1) Terraced natural-stone entrance plaza & 3D "LOKAWISATA BATURRADEN" lettering
    // Anchored along Jl. Raya Baturaden / service loop w188866575 ([-570, -12240])
    {
      const ex = -576.0;
      const ez = -12242.0;
      const ey = sampler.getTerrainHeight(ex, ez);
      registerClearing(ex, ez, 28);

      // 3 stepped hillside stone terraces following DEM gradient (deep foundations prevent downhill floating!)
      const steps = [
        [ex + 8, ez + 14, 24, 14],
        [ex, ez, 28, 16],
        [ex - 10, ez - 15, 24, 14],
      ];
      for (const [sx, sz, sw, sd] of steps) {
        const sy = sampler.getTerrainHeight(sx, sz);
        addMesh(batGrp, new THREE.BoxGeometry(sw, 6.2, sd), stoneMat, sx, sy - 2.6, sz);
        addMesh(batGrp, new THREE.BoxGeometry(sw - 1.2, 0.28, sd - 1.2), pavingMat, sx, sy + 0.52, sz);
      }

      // Natural stone & timber entrance gate pavilion
      const gateGrp = new THREE.Group();
      gateGrp.position.set(ex, ey + 0.5, ez);
      gateGrp.rotation.y = 0.25;
      addMesh(gateGrp, new THREE.BoxGeometry(2.6, 6.2, 2.4), stoneDarkMat, -8.5, 3.1, 0);
      addMesh(gateGrp, new THREE.BoxGeometry(2.6, 6.2, 2.4), stoneDarkMat, 8.5, 3.1, 0);
      addMesh(gateGrp, new THREE.BoxGeometry(21.0, 1.3, 3.2), woodMat, 0, 6.4, 0);
      addMesh(gateGrp, new THREE.BoxGeometry(22.4, 0.55, 4.4), tileDarkMat, 0, 7.25, 0);
      // Ticket pavilion beside entrance
      addMesh(gateGrp, new THREE.BoxGeometry(6.8, 3.4, 4.5), creamMat, -14.2, 1.7, 1.5);
      addMesh(gateGrp, new THREE.ConeGeometry(5.6, 2.2, 4), tileMat, -14.2, 4.5, 1.5, 0, Math.PI / 4, 0);

      // Prominent 3D "LOKAWISATA BATURRADEN" Channel Letters on stone plinth facing south
      addMesh(gateGrp, new THREE.BoxGeometry(28.5, 1.2, 1.8), stoneDarkMat, 0, 0.6, 10.5);
      const lokaSign = make3DChannelSign('LOKAWISATA BATURRADEN', 1.4, 0.4, warmAccentGlowMat, stoneDarkMat);
      lokaSign.position.set(0, 1.15, 10.7);
      gateGrp.add(lokaSign);

      batGrp.add(gateGrp);
    }

    // 2) Teater Alam — Fokker F-28 Aircraft Fuselage Silhouette near entrance ([-618, -12278])
    {
      const fx = -618.0;
      const fz = -12278.0;
      const fy = sampler.getTerrainHeight(fx, fz);
      registerClearing(fx, fz, 22);

      const fGrp = new THREE.Group();
      fGrp.position.set(fx, fy, fz);
      fGrp.rotation.y = -0.55;

      // Stepped display apron gripping the slope
      addMesh(fGrp, new THREE.BoxGeometry(28.0, 5.5, 24.0), stoneMat, 0, -2.3, 0);
      addMesh(fGrp, new THREE.BoxGeometry(26.5, 0.3, 22.5), pavingMat, 0, 0.5, 0);

      const planeY = 2.6;
      const fuselageMat = pureWhiteMat;
      const stripeMat = umpBlueMat;
      // Cylindrical Fokker F-28 fuselage (length ~27 m, diameter ~3.3 m)
      addMesh(fGrp, new THREE.CylinderGeometry(1.65, 1.65, 22.0, 14), fuselageMat, 0, planeY, 0, Math.PI / 2, 0, 0);
      // Nose radome & tapered tailcone
      addMesh(fGrp, new THREE.SphereGeometry(1.65, 12, 10), fuselageMat, 0, planeY, 11.0).scale.set(1.0, 0.96, 2.2);
      addMesh(fGrp, new THREE.ConeGeometry(1.65, 6.2, 12), fuselageMat, 0, planeY + 0.15, -14.1, -Math.PI / 2, 0, 0);
      // Cockpit windscreen & cabin cheatline stripe
      addMesh(fGrp, new THREE.BoxGeometry(2.3, 0.65, 1.8), darkRecessMat, 0, planeY + 0.65, 11.4);
      addMesh(fGrp, new THREE.BoxGeometry(3.38, 0.45, 21.0), stripeMat, 0, planeY + 0.1, 0);
      // Low swept wings (~23.5 m wingspan)
      addMesh(fGrp, new THREE.BoxGeometry(11.8, 0.36, 3.6), concreteMat, 6.4, planeY - 0.65, -0.8, 0, -0.24, 0.04);
      addMesh(fGrp, new THREE.BoxGeometry(11.8, 0.36, 3.6), concreteMat, -6.4, planeY - 0.65, -0.8, 0, 0.24, -0.04);
      // Characteristic Fokker F-28 twin rear-mounted turbofan pods + T-tail!
      for (const sx of [-2.25, 2.25]) {
        addMesh(fGrp, new THREE.CylinderGeometry(0.55, 0.5, 3.8, 10), slateMat, sx, planeY + 0.35, -9.2, Math.PI / 2, 0, 0);
      }
      addMesh(fGrp, new THREE.BoxGeometry(0.42, 5.2, 3.6), stripeMat, 0, planeY + 3.2, -12.6, -0.25, 0, 0);
      addMesh(fGrp, new THREE.BoxGeometry(8.6, 0.3, 2.2), concreteMat, 0, planeY + 5.7, -13.6);
      // Landing gear struts resting on pad
      addMesh(fGrp, new THREE.CylinderGeometry(0.18, 0.18, 2.0, 6), darkIronMat, 0, 1.4, 9.0);
      addMesh(fGrp, new THREE.CylinderGeometry(0.22, 0.22, 2.0, 6), darkIronMat, -2.5, 1.4, -1.2);
      addMesh(fGrp, new THREE.CylinderGeometry(0.22, 0.22, 2.0, 6), darkIronMat, 2.5, 1.4, -1.2);

      batGrp.add(fGrp);
    }

    // 3) Taman Teratai (lotus ponds + timber viewing gazebos, [-668, -12312])
    {
      const lx = -668.0;
      const lz = -12312.0;
      registerClearing(lx, lz, 24);
      const ponds = [
        [lx, lz, 10.5],
        [lx - 14.0, lz - 10.0, 8.5],
        [lx + 11.0, lz - 13.0, 7.2],
      ];
      const lotusPinkMat = new THREE.MeshStandardMaterial({ color: '#e57c9c', roughness: 0.65 });
      for (const [px, pz, pr] of ponds) {
        const py = sampler.getTerrainHeight(px, pz);
        addMesh(batGrp, new THREE.CylinderGeometry(pr + 1.1, pr + 1.5, 5.2, 16), stoneMat, px, py - 2.1, pz);
        addMesh(batGrp, new THREE.CylinderGeometry(pr, pr, 0.35, 16), waterPoolMat, px, py + 0.42, pz);
        // Lotus pads & blossoms
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + pr * 0.3;
          const r = pr * (0.28 + (k % 3) * 0.2);
          const bx = px + Math.cos(a) * r;
          const bz = pz + Math.sin(a) * r;
          addMesh(batGrp, new THREE.CylinderGeometry(0.75, 0.75, 0.08, 8), hedgeMat, bx, py + 0.64, bz);
          if (k % 2 === 0) addMesh(batGrp, new THREE.ConeGeometry(0.32, 0.42, 6), lotusPinkMat, bx, py + 0.85, bz);
        }
      }
      // 3 Timber gazebos around Taman Teratai
      for (const [gx, gz] of [[lx + 12.5, lz + 4.0], [lx - 14.0, lz + 6.0], [lx - 4.0, lz - 21.0]]) {
        const gy = sampler.getTerrainHeight(gx, gz);
        addMesh(batGrp, new THREE.BoxGeometry(5.2, 4.2, 5.2), stoneMat, gx, gy - 1.6, gz);
        for (const cxp of [-1.9, 1.9]) {
          for (const czp of [-1.9, 1.9]) {
            addMesh(batGrp, new THREE.CylinderGeometry(0.14, 0.16, 3.0, 6), woodMat, gx + cxp, gy + 2.0, gz + czp);
          }
        }
        addMesh(batGrp, new THREE.ConeGeometry(4.4, 2.2, 4), tileMat, gx, gy + 4.4, gz, 0, Math.PI / 4, 0);
      }
    }

    // 4) Terraced Artificial Lake + Mountain Spring Pools ([-720, -12358])
    {
      const lakes = [
        [-706.0, -12344.0, 32.0, 22.0, 0.18], // Lower artificial lake + fountain
        [-735.4, -12368.0, 26.0, 18.0, 0.22], // Upper mountain spring pool / waterpark terrace
      ];
      for (let i = 0; i < lakes.length; i++) {
        const [kx, kz, kw, kd, rot] = lakes[i];
        const ky = sampler.getTerrainHeight(kx, kz);
        registerClearing(kx, kz, Math.max(kw, kd) * 0.75);
        const lGrp = new THREE.Group();
        lGrp.position.set(kx, ky, kz);
        lGrp.rotation.y = rot;
        // Deep hillside retaining stone basin
        addMesh(lGrp, new THREE.BoxGeometry(kw + 2.8, 7.5, kd + 2.8), stoneDarkMat, 0, -3.2, 0);
        addMesh(lGrp, new THREE.BoxGeometry(kw + 1.4, 0.4, kd + 1.4), pavingMat, 0, 0.55, 0);
        addMesh(lGrp, new THREE.BoxGeometry(kw - 1.4, 0.42, kd - 1.4), waterPoolMat, 0, 0.62, 0);
        if (i === 0) {
          // Central lake fountain
          addMesh(lGrp, new THREE.CylinderGeometry(1.6, 2.0, 1.2, 10), stoneMat, 0, 1.0, 0);
          addMesh(lGrp, new THREE.ConeGeometry(0.85, 5.2, 8), waterfallMat, 0, 3.8, 0);
        } else {
          // Spring pool waterslide chute accent
          addMesh(lGrp, new THREE.BoxGeometry(2.2, 4.2, 2.2), concreteMat, -8.5, 2.5, -5.0);
          addMesh(lGrp, new THREE.BoxGeometry(1.6, 0.45, 7.5), umpBlueMat, -8.5, 2.7, -1.2, 0.45, 0, 0);
        }
        batGrp.add(lGrp);
      }
    }

    // 5) Jembatan Merah (Red Iron Arched Footbridge, [-752, -12394])
    {
      const bx = -752.0;
      const bz = -12394.0;
      const by = sampler.getTerrainHeight(bx, bz);
      registerClearing(bx, bz, 18);

      const brGrp = new THREE.Group();
      brGrp.position.set(bx, by + 1.5, bz);
      brGrp.rotation.y = 0.62;
      const span = 24.0;
      // Stone abutments gripping both banks
      addMesh(brGrp, new THREE.BoxGeometry(4.6, 7.5, 4.6), stoneDarkMat, -span * 0.5, -3.2, 0);
      addMesh(brGrp, new THREE.BoxGeometry(4.6, 7.5, 4.6), stoneDarkMat, span * 0.5, -3.2, 0);
      // Timber plank bridge deck + red steel floor stringers
      addMesh(brGrp, new THREE.BoxGeometry(span, 0.42, 3.6), woodMat, 0, 0.4, 0);
      addMesh(brGrp, new THREE.BoxGeometry(span, 0.55, 0.35), bridgeRedMat, 0, 0.35, -1.85);
      addMesh(brGrp, new THREE.BoxGeometry(span, 0.55, 0.35), bridgeRedMat, 0, 0.35, 1.85);
      // Twin vivid red arched steel trusses + vertical hanger rods
      for (const side of [-1.8, 1.8]) {
        const archCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-span * 0.5, 0.4, side),
          new THREE.Vector3(-span * 0.25, 4.2, side),
          new THREE.Vector3(0, 5.4, side),
          new THREE.Vector3(span * 0.25, 4.2, side),
          new THREE.Vector3(span * 0.5, 0.4, side),
        ]);
        const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 18, 0.24, 6, false), bridgeRedMat);
        arch.castShadow = true;
        brGrp.add(arch);
        for (let hx = -9; hx <= 9; hx += 3) {
          const hh = 5.2 * (1 - (hx / (span * 0.52)) ** 2);
          addMesh(brGrp, new THREE.CylinderGeometry(0.08, 0.08, Math.max(0.8, hh), 5), bridgeRedMat, hx, 0.4 + hh * 0.5, side);
        }
      }
      // Overhead cross-bracing between red arches
      for (const hx of [-4.5, 0, 4.5]) {
        const hh = 5.2 * (1 - (hx / (span * 0.52)) ** 2);
        addMesh(brGrp, new THREE.BoxGeometry(0.25, 0.25, 3.8), bridgeRedMat, hx, 0.4 + hh, 0);
      }
      batGrp.add(brGrp);
    }

    // 6) Curug Gumawang Waterfall & Pancuran Telu Sulfur Mineral Outcrop
    {
      // Curug Gumawang (~25 m terraced cascade cliff upslope of Jembatan Merah)
      const cx = -772.0;
      const cz = -12438.0;
      const cy = sampler.getTerrainHeight(cx, cz);
      registerClearing(cx, cz, 18);
      addMesh(batGrp, new THREE.BoxGeometry(16.0, 22.0, 9.0), stoneDarkMat, cx, cy + 5.0, cz - 4.0);
      addMesh(batGrp, new THREE.BoxGeometry(4.8, 20.0, 1.4), waterfallMat, cx, cy + 5.5, cz + 0.8, 0.14, 0, 0);
      addMesh(batGrp, new THREE.CylinderGeometry(7.2, 7.8, 1.2, 16), waterPoolMat, cx, cy - 3.5, cz + 5.5);

      // Pancuran Telu sulfur hot-spring rock outcrop (yellow-gold mineral staining + 3 spouts)
      const px = -856.0;
      const pz = -12468.0;
      const py = sampler.getTerrainHeight(px, pz);
      registerClearing(px, pz, 20);
      addMesh(batGrp, new THREE.DodecahedronGeometry(9.5, 1), sulfurOchreMat, px, py + 1.5, pz - 4.0).scale.set(1.4, 0.9, 1.0);
      addMesh(batGrp, new THREE.DodecahedronGeometry(7.0, 1), sulfurGoldMat, px + 3.2, py + 2.2, pz - 1.5).scale.set(1.2, 0.8, 0.9);
      addMesh(batGrp, new THREE.DodecahedronGeometry(6.2, 1), sulfurGoldMat, px - 4.0, py + 1.0, pz - 1.0).scale.set(1.1, 0.75, 0.85);
      // 3 hot sulfur water spouts & stepped soaking basin
      for (const ox of [-2.4, 0, 2.4]) {
        addMesh(batGrp, new THREE.CylinderGeometry(0.16, 0.16, 2.2, 6), woodMat, px + ox, py + 2.2, pz + 1.8, Math.PI / 2, 0, 0);
        addMesh(batGrp, new THREE.CylinderGeometry(0.14, 0.32, 2.6, 6), waterfallMat, px + ox, py + 1.0, pz + 2.9);
      }
      addMesh(batGrp, new THREE.BoxGeometry(11.5, 3.8, 7.0), stoneMat, px, py - 1.8, pz + 4.8);
      addMesh(batGrp, new THREE.BoxGeometry(9.8, 0.35, 5.4), waterPoolMat, px, py + 0.1, pz + 4.8);
    }

    // --- B. KEBUN RAYA BATURRADEN (w916796106, ~796 m elev) ---

    // 1) Gedung Putih (tall-pillared clean-white botanical garden office & viewing deck)
    {
      const gx = -378.0;
      const gz = -13122.0;
      const gy = sampler.getTerrainHeight(gx, gz);
      registerClearing(gx, gz, 24);

      const gGrp = new THREE.Group();
      gGrp.position.set(gx, gy, gz);
      gGrp.rotation.y = 0.2;
      // Deep mountain-slope stone terrace foundation
      addMesh(gGrp, new THREE.BoxGeometry(28.0, 7.2, 20.0), stoneMat, 0, -3.0, 0);
      addMesh(gGrp, new THREE.BoxGeometry(26.8, 0.4, 18.8), pavingMat, 0, 0.7, 0);
      // Clean-white 2-story main block with deeply recessed dark-blue glass galleries (>= 0.6 m recess)
      addMesh(gGrp, new THREE.BoxGeometry(21.0, 9.0, 13.0), glassBlueMat, 0, 5.4, 0);
      addMesh(gGrp, new THREE.BoxGeometry(22.8, 1.0, 14.8), pureWhiteMat, 0, 5.2, 0);
      addMesh(gGrp, new THREE.BoxGeometry(23.6, 1.4, 15.6), pureWhiteMat, 0, 10.2, 0);
      addMesh(gGrp, new THREE.BoxGeometry(22.2, 0.3, 14.2), roofDeckMat, 0, 11.0, 0);
      // Tall white classical/contemporary colonnade pillars framing the south viewing deck
      for (let px = -10.4; px <= 10.4; px += 4.16) {
        addMesh(gGrp, new THREE.CylinderGeometry(0.42, 0.48, 9.6, 10), pureWhiteMat, px, 5.5, 7.6);
        addMesh(gGrp, new THREE.CylinderGeometry(0.42, 0.48, 9.6, 10), pureWhiteMat, px, 5.5, -7.2);
      }
      // Viewing deck glass balustrade overlooking Purwokerto valley
      addMesh(gGrp, new THREE.BoxGeometry(23.0, 1.1, 0.2), glassClearMat, 0, 6.2, 8.2);
      batGrp.add(gGrp);
    }

    // 2) Rumah Kaca / Taman Anggrek (vaulted glass & dark-steel greenhouse conservatory)
    {
      const rx = -422.0;
      const rz = -13158.0;
      const ry = sampler.getTerrainHeight(rx, rz);
      registerClearing(rx, rz, 22);

      const rGrp = new THREE.Group();
      rGrp.position.set(rx, ry, rz);
      rGrp.rotation.y = -0.18;
      addMesh(rGrp, new THREE.BoxGeometry(24.0, 6.2, 16.0), stoneMat, 0, -2.6, 0);
      addMesh(rGrp, new THREE.BoxGeometry(22.6, 0.35, 14.6), pavingMat, 0, 0.58, 0);
      // Double-bay vaulted greenhouse bays (clear glass/polycarbonate on dark charcoal steel ribs)
      for (const bayZ of [-3.6, 3.6]) {
        addMesh(rGrp, new THREE.BoxGeometry(19.6, 3.2, 6.4), glassClearMat, 0, 2.3, bayZ);
        addMesh(
          rGrp,
          new THREE.CylinderGeometry(3.2, 3.2, 19.6, 14, 1, false, 0, Math.PI),
          glassClearMat,
          0,
          3.9,
          bayZ,
          0,
          0,
          Math.PI / 2
        );
        // Interior orchid/fern green plant benches visible through glazing!
        addMesh(rGrp, new THREE.BoxGeometry(16.5, 1.0, 4.0), hedgeMat, 0, 1.25, bayZ);
        // Dark steel structural portal frames
        for (let fx = -9.6; fx <= 9.6; fx += 3.2) {
          addMesh(rGrp, new THREE.BoxGeometry(0.22, 3.4, 6.6), darkIronMat, fx, 2.35, bayZ);
          addMesh(rGrp, new THREE.TorusGeometry(3.22, 0.12, 6, 14, Math.PI), darkIronMat, fx, 3.9, bayZ, 0, Math.PI / 2, 0);
        }
      }
      batGrp.add(rGrp);
    }

    // 3) Joglo Kebun Raya (tiered timber & terracotta Javanese pavilion on mountain terrace)
    {
      const jx = -342.0;
      const jz = -13156.0;
      const jy = sampler.getTerrainHeight(jx, jz);
      registerClearing(jx, jz, 18);
      batGrp.add(buildJogloPavilion(jx, jy, jz, 16.5, tileMat, tileDarkMat, teakDarkMat, stoneMat));
    }

    // 4) Taman Labirin (terraced hedged botanical maze + central wooden lookout gazebo)
    {
      const mx = -402.0;
      const mz = -13218.0;
      const my = sampler.getTerrainHeight(mx, mz);
      registerClearing(mx, mz, 24);

      const mGrp = new THREE.Group();
      mGrp.position.set(mx, my, mz);
      mGrp.rotation.y = 0.12;
      // Stepped gravel-stone mountain terrace
      addMesh(mGrp, new THREE.BoxGeometry(30.0, 7.2, 30.0), stoneMat, 0, -3.1, 0);
      addMesh(mGrp, new THREE.BoxGeometry(28.4, 0.32, 28.4), pavingMat, 0, 0.56, 0);

      // Concentric hedged maze walls with clean entry openings
      const mazeRings = [12.5, 9.2, 5.8];
      for (let ri = 0; ri < mazeRings.length; ri++) {
        const s = mazeRings[ri];
        const len = s * 2;
        const h = 1.9;
        const t = 0.95;
        // North & South hedge walls (with alternating maze gaps)
        if (ri !== 0) addMesh(mGrp, new THREE.BoxGeometry(len, h, t), hedgeMat, 0, 0.65 + h * 0.5, -s);
        else {
          addMesh(mGrp, new THREE.BoxGeometry(len * 0.42, h, t), hedgeMat, -s * 0.58, 0.65 + h * 0.5, -s);
          addMesh(mGrp, new THREE.BoxGeometry(len * 0.42, h, t), hedgeMat, s * 0.58, 0.65 + h * 0.5, -s);
        }
        if (ri !== 1) addMesh(mGrp, new THREE.BoxGeometry(len, h, t), hedgeMat, 0, 0.65 + h * 0.5, s);
        else {
          addMesh(mGrp, new THREE.BoxGeometry(len * 0.42, h, t), hedgeMat, -s * 0.58, 0.65 + h * 0.5, s);
          addMesh(mGrp, new THREE.BoxGeometry(len * 0.42, h, t), hedgeMat, s * 0.58, 0.65 + h * 0.5, s);
        }
        // East & West hedge walls
        if (ri !== 2) addMesh(mGrp, new THREE.BoxGeometry(t, h, len), hedgeMat, -s, 0.65 + h * 0.5, 0);
        else {
          addMesh(mGrp, new THREE.BoxGeometry(t, h, len * 0.4), hedgeMat, -s, 0.65 + h * 0.5, -s * 0.6);
          addMesh(mGrp, new THREE.BoxGeometry(t, h, len * 0.4), hedgeMat, -s, 0.65 + h * 0.5, s * 0.6);
        }
        addMesh(mGrp, new THREE.BoxGeometry(t, h, len * 0.78), hedgeMat, s, 0.65 + h * 0.5, ri % 2 === 0 ? s * 0.2 : -s * 0.2);
      }
      // Central timber lookout gazebo inside Taman Labirin
      addMesh(mGrp, new THREE.CylinderGeometry(2.6, 2.8, 0.7, 8), stoneDarkMat, 0, 0.9, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        addMesh(mGrp, new THREE.CylinderGeometry(0.14, 0.16, 3.2, 6), woodMat, Math.cos(a) * 1.9, 2.8, Math.sin(a) * 1.9);
      }
      addMesh(mGrp, new THREE.ConeGeometry(3.4, 1.8, 8), tileMat, 0, 5.1, 0);

      batGrp.add(mGrp);
    }

    // --- C. DENSE PINE / DAMAR / RASAMALA WOODLAND FRAMING LOKAWISATA & KEBUN RAYA ---
    {
      const pineGeo = buildMergedConiferGeo();
      const pineMat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.9 });
      const pineTrunkGeo = new THREE.CylinderGeometry(0.32, 0.58, 6.4, 6);
      pineTrunkGeo.translate(0, 3.2, 0);
      const pineTrunkMat = new THREE.MeshStandardMaterial({ color: '#4c3828', roughness: 0.96 });
      const pinePalette = [
        new THREE.Color('#163624'),
        new THREE.Color('#1f452d'),
        new THREE.Color('#275235'),
        new THREE.Color('#2f5e3b'),
      ];

      const treeList = [];
      const zones = [
        { cx: -710, cz: -12360, rx: 280, rz: 240, count: 290 }, // Lokawisata hillside forest
        { cx: -388, cz: -13170, rx: 320, rz: 280, count: 380 }, // Kebun Raya dense pine/damar woodland
      ];
      for (const zc of zones) {
        let attempts = 0;
        let placed = 0;
        while (placed < zc.count && attempts < zc.count * 5) {
          attempts++;
          const ang = rng() * Math.PI * 2;
          const rad = Math.sqrt(rng());
          const tx = zc.cx + Math.cos(ang) * zc.rx * rad;
          const tz = zc.cz + Math.sin(ang) * zc.rz * rad;
          let blocked = false;
          for (const cl of clearings) {
            if (Math.hypot(tx - cl.x, tz - cl.z) < cl.r) {
              blocked = true;
              break;
            }
          }
          if (blocked) continue;
          const ty = sampler.getTerrainHeight(tx, tz);
          const sc = 0.72 + rng() * 0.56; // true scale ~14-25 m conifers!
          treeList.push({ x: tx, y: ty, z: tz, sc, rot: rng() * Math.PI * 2, shade: Math.floor(rng() * pinePalette.length) });
          placed++;
        }
      }

      if (treeList.length > 0) {
        const canopyInst = new THREE.InstancedMesh(pineGeo, pineMat, treeList.length);
        canopyInst.name = 'baturraden-landmark-pines';
        canopyInst.castShadow = true;
        canopyInst.receiveShadow = true;

        const trunkInst = new THREE.InstancedMesh(pineTrunkGeo, pineTrunkMat, treeList.length);
        trunkInst.name = 'baturraden-landmark-pine-trunks';
        trunkInst.castShadow = true;

        const dummy = new THREE.Object3D();
        for (let i = 0; i < treeList.length; i++) {
          const t = treeList[i];
          dummy.position.set(t.x, t.y - 0.6, t.z);
          dummy.rotation.set(0, t.rot, 0);
          dummy.scale.set(t.sc, t.sc, t.sc);
          dummy.updateMatrix();
          canopyInst.setMatrixAt(i, dummy.matrix);
          trunkInst.setMatrixAt(i, dummy.matrix);
          canopyInst.setColorAt(i, pinePalette[t.shade]);
        }
        canopyInst.instanceMatrix.needsUpdate = true;
        trunkInst.instanceMatrix.needsUpdate = true;
        if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
        batGrp.add(trunkInst);
        batGrp.add(canopyInst);
      }
    }

    root.add(batGrp);
  }

  function setDuskGlow(intensity) {
    const t = Math.max(0, Math.min(1, intensity || 0));
    warmAccentGlowMat.emissiveIntensity = 0.14 + t * 0.62;
  }

  return { group: root, setDuskGlow };
}

// ---------------------------------------------------------------------------
// UIN Prof. K.H. Saifuddin Zuhri (UIN Saizu Purwokerto — Kampus 1, Jl. A. Yani No. 40A)
// Note: Kampus 2 Purbalingga (Dakwah & Saintek) lies outside v0.1 scope.
// Exact building-to-faculty mapping, rear/side facades & dome colors stay UNKNOWN
// in docs/research/uin-saizu.md (zero OSM name tags on campus footprints).
// ---------------------------------------------------------------------------

export const UIN_SAIZU_UPGRADED_IDS = Object.freeze(new Set([
  'w903201648', // Front institutional/Rektorat anchor facing Jl. A. Yani
  'w850898782', // 4-floor UPT Perpustakaan height candidate
  'w851169988', // Kampus 1 academic block
  'w870957478', // Kampus 1 academic block
  'w944496543', // Kampus 1 academic block
  'w211665653', // Masjid Darunnajah candidate (near-square interior footprint)
]));

export function buildUinSaizuPurwokerto(district, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'landmark-uin-saizu-purwokerto';
  const ground = (x, z) => sampler.getTerrainHeight(x, z);
  const byId = new Map((district.buildings || []).map((b) => [b.id, b]));

  const white = new THREE.MeshStandardMaterial({ color: '#f2f0e8', roughness: 0.78 });
  const cream = new THREE.MeshStandardMaterial({ color: '#e8e0cc', roughness: 0.82 });
  const green = new THREE.MeshStandardMaterial({ color: '#1d6b3b', roughness: 0.62 });
  const stone = new THREE.MeshStandardMaterial({ color: '#3b423e', roughness: 0.84 });
  const gold = new THREE.MeshStandardMaterial({ color: '#d7b04e', roughness: 0.36, metalness: 0.68 });
  const glass = new THREE.MeshStandardMaterial({ color: '#2b4d52', roughness: 0.44, metalness: 0.28 });
  const roofGreen = makeTileMaterial(textures, '#23593a');
  const roofDark = makeTileMaterial(textures, '#343b37');

  const addCampusPoly = (name, b, height, wallMat, roofMat, floors, insetM = 0.6) => {
    if (!b || !b.r) return null;
    const grp = new THREE.Group();
    grp.name = name;
    const y = ground(b.cx, b.cz);
    const body = extrudePolygonMesh(b.r, y - 0.8, height + 0.8, wallMat, insetM, 12);
    if (body) grp.add(body);
    for (let f = 0; f < floors; f++) {
      const fy = y + ((f + 0.5) * height) / floors;
      const win = extrudePolygonMesh(b.r, fy - 0.55, 1.05, glass, insetM - 0.08, 12);
      if (win) grp.add(win);
    }
    const trim = extrudePolygonMesh(b.r, y + height, 0.34, green, Math.max(0.35, insetM - 0.12), 12);
    if (trim) grp.add(trim);
    let ry = y + height + 0.34;
    for (const [dIn, rh] of [[0.15, 0.85], [1.3, 0.8], [2.6, 0.75]]) {
      const slab = extrudePolygonMesh(b.r, ry, rh, roofMat, insetM + dIn, 12);
      if (slab) grp.add(slab);
      ry += rh;
    }
    root.add(grp);
    return { grp, y, bounds: ringBounds(insetPolygonRing(b.r, insetM)) };
  };

  // Front entrance gate spanning driveway w1247544515 east of Jl. Jenderal Ahmad Yani (w190210958)
  const driveway = (district.roads || []).find((r) => r.id === 'w1247544515');
  if (driveway && driveway.p.length >= 4) {
    const [x0, z0, x1, z1] = driveway.p;
    const len = Math.hypot(x1 - x0, z1 - z0) || 1;
    const t = 12.0 / len;
    const gx = x0 + (x1 - x0) * t;
    const gz = z0 + (z1 - z0) * t;
    const gate = new THREE.Group();
    gate.name = 'gerbang-uin-saizu';
    gate.position.set(gx, ground(gx, gz), gz);
    gate.rotation.y = Math.atan2(x0 - x1, z0 - z1);
    const halfSpan = 3.8;
    for (const side of [-1, 1]) {
      addMesh(gate, new THREE.BoxGeometry(1.15, 5.2, 1.35), green, side * halfSpan, 2.6, 0);
      addMesh(gate, new THREE.BoxGeometry(1.32, 0.42, 1.5), cream, side * halfSpan, 5.25, 0);
    }
    addMesh(gate, new THREE.BoxGeometry(halfSpan * 2 + 1.4, 1.15, 1.25), green, 0, 5.15, 0);
    addMesh(gate, new THREE.BoxGeometry(halfSpan * 2 + 1.6, 0.24, 1.4), gold, 0, 5.82, 0);
    const sign = make3DChannelSign('UIN SAIZU PURWOKERTO', 0.34, 0.08, gold);
    sign.position.set(0, 4.98, 0.66);
    gate.add(sign);
    root.add(gate);
  }

  // Front stone nameplate wall on lawn island between w1247544515 and w211568655
  const np = new THREE.Group();
  np.name = 'uin-saizu-nameplate';
  np.position.set(-381.0, ground(-381.0, -1482.5), -1482.5);
  np.rotation.y = -Math.PI / 2;
  addMesh(np, new THREE.BoxGeometry(10.8, 2.1, 0.52), stone, 0, 1.05, 0);
  addMesh(np, new THREE.BoxGeometry(11.0, 0.22, 0.6), green, 0, 2.2, 0);
  const npLine1 = make3DChannelSign('UIN PROF. K.H.', 0.28, 0.06, gold);
  npLine1.position.set(0, 1.35, 0.28);
  np.add(npLine1);
  const npLine2 = make3DChannelSign('SAIFUDDIN ZUHRI', 0.28, 0.06, white);
  npLine2.position.set(0, 0.72, 0.28);
  np.add(npLine2);
  root.add(np);

  // Front institutional/Rektorat anchor (w903201648)
  const rek = addCampusPoly('uin-saizu-rektorat', byId.get('w903201648'), 10.6, white, roofGreen, 3, 0.6);
  if (rek) {
    const rs = make3DChannelSign('REKTORAT UIN SAIZU', 0.34, 0.08, gold, stone);
    rs.position.set(rek.bounds.minX - 0.85, rek.y + 3.2, rek.bounds.cz);
    rs.rotation.y = -Math.PI / 2;
    rek.grp.add(rs);
  }

  // Verified 4-floor UPT Perpustakaan height candidate & institutional academic blocks (exact mapping UNKNOWN)
  addCampusPoly('uin-saizu-perpustakaan', byId.get('w850898782'), 14.4, cream, roofDark, 4, 0.6);
  addCampusPoly('uin-saizu-akademik-a', byId.get('w851169988'), 10.2, white, roofDark, 3, 0.6);
  addCampusPoly('uin-saizu-akademik-b', byId.get('w870957478'), 10.8, cream, roofGreen, 3, 0.6);
  addCampusPoly('uin-saizu-akademik-c', byId.get('w944496543'), 10.4, white, roofDark, 3, 0.6);

  // Masjid Darunnajah candidate (w211665653 near-square interior footprint; exact mapping/dome color UNKNOWN)
  const masjid = addCampusPoly('uin-saizu-masjid-darunnajah', byId.get('w211665653'), 8.2, cream, white, 1, 0.6);
  if (masjid) {
    const { grp, y, bounds } = masjid;
    addMesh(grp, new THREE.SphereGeometry(Math.min(bounds.w, bounds.d) * 0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), green, bounds.cx, y + 10.8, bounds.cz);
    addMesh(grp, new THREE.CylinderGeometry(1.1, 1.45, 19.5, 8), white, bounds.minX + 2.6, y + 9.75, bounds.minZ + 2.6);
    addMesh(grp, new THREE.SphereGeometry(1.25, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), green, bounds.minX + 2.6, y + 19.7, bounds.minZ + 2.6);
    const ms = make3DChannelSign('MASJID DARUNNAJAH', 0.26, 0.06, gold, stone);
    ms.position.set(bounds.minX - 0.75, y + 1.2, bounds.cz);
    ms.rotation.y = -Math.PI / 2;
    grp.add(ms);
  }

  return root;
}
