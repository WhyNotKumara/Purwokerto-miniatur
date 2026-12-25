import * as THREE from 'three';
import { hashString, mulberry32 } from '../../core/math.js';
import {
  extrudePolygonMesh,
  extrudePolygonRim,
  getShapeRing,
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
  'w988461595',  // Lokawisata Baturraden
  'w916796106',  // Kebun Raya Baturraden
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
 * 3D Sculpted UMP Pentagon Emblem (pentagonal shield, Muhammadiyah sun rays,
 * blue/yellow/white official identity colors — ZERO flat PNG stickers!).
 */
function makeUmp3DEmblem(blueMat, yellowMat, whiteMat) {
  const g = new THREE.Group();
  // Pentagonal outer blue shield extruded cleanly
  const shape = new THREE.Shape();
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 0.5 + (i / 5) * Math.PI * 2;
    const x = Math.cos(a) * 1.45;
    const y = Math.sin(a) * 1.45;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const shieldGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.28, bevelEnabled: false });
  shieldGeo.translate(0, 0, -0.14);
  const shield = new THREE.Mesh(shieldGeo, blueMat);
  shield.castShadow = true;
  g.add(shield);

  // Inner white circular crest ring
  addMesh(g, new THREE.TorusGeometry(0.86, 0.11, 6, 18), whiteMat, 0, 0, 0.18);
  // Central golden Muhammadiyah sun disc + 12 sculpted rays
  addMesh(g, new THREE.CylinderGeometry(0.36, 0.36, 0.16, 12), yellowMat, 0, 0, 0.18, Math.PI / 2, 0, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    addMesh(
      g,
      new THREE.BoxGeometry(0.1, 0.56, 0.14),
      yellowMat,
      Math.cos(a) * 0.58,
      Math.sin(a) * 0.58,
      0.18,
      0,
      0,
      a + Math.PI / 2
    );
  }
  return g;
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

export function buildOuterLandmarks(bespokeShapes, sampler, textures) {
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
  const glassGreenMat = new THREE.MeshStandardMaterial({ color: '#276d6e', roughness: 0.2, metalness: 0.54 });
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
  const umpCrownGlowMat = new THREE.MeshStandardMaterial({
    color: '#eef6ff',
    emissive: '#64b2ff',
    emissiveIntensity: 0.16,
    roughness: 0.35,
  });
  const signWhiteGlowMat = new THREE.MeshStandardMaterial({
    color: '#faf8f2',
    emissive: '#fff0cc',
    emissiveIntensity: 0.12,
    roughness: 0.38,
  });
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

    // (A) Campus Green Courtyards, Central Plazas, Twin N-S Boulevard & Roundabout Islands
    // Grounded cleanly to local terrain elevation (closing Dukuhwaluh landPolys: 0 gap!)
    const lawnZones = [
      [4212.0, -1220.0, 44.0, 26.0], // central fountain courtyard between Masjid & entry
      [4142.0, -1228.0, 56.0, 42.0], // west-south green quad
      [4142.0, -1120.0, 56.0, 44.0], // west-north campus park
      [4216.0, -1158.0, 52.0, 62.0], // east tower & rectorate landscaped precinct
    ];
    for (const [lx, lz, lw, ld] of lawnZones) {
      const ly = sampler.getTerrainHeight(lx, lz);
      addMesh(umpGrp, new THREE.BoxGeometry(lw, 0.32, ld), grassMat, lx, ly + 0.18, lz);
    }

    // Twin N-S boulevard median green strip (x = 4180, z = -1240..-1112)
    for (let bz = -1236; bz <= -1114; bz += 14) {
      const by = sampler.getTerrainHeight(4180, bz);
      addMesh(umpGrp, new THREE.BoxGeometry(2.6, 0.38, 12.5), grassMat, 4180, by + 0.24, bz);
      addBroadleafTree(umpGrp, 4180, by + 0.35, bz, 0.72, woodMat, bz % 28 === 0 ? treeLeafDark : treeLeafMid);
    }

    // Northern roundabout island (w193632679: center [4186, -1093])
    {
      const rx = 4186.0, rz = -1093.0;
      const ry = sampler.getTerrainHeight(rx, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(8.5, 9.0, 0.5, 20), concreteMat, rx, ry + 0.25, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(7.6, 7.6, 0.32, 20), grassMat, rx, ry + 0.45, rz);
      addBroadleafTree(umpGrp, rx, ry + 0.55, rz, 0.92, woodMat, treeLeafDark);
    }

    // Southern roundabout island (w193632738: center [4182.5, -1259.8])
    {
      const rx = 4182.5, rz = -1259.8;
      const ry = sampler.getTerrainHeight(rx, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(9.2, 9.8, 0.5, 20), concreteMat, rx, ry + 0.25, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(8.2, 8.2, 0.32, 20), grassMat, rx, ry + 0.45, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(4.2, 4.5, 0.65, 16), whiteMat, rx, ry + 0.78, rz);
      addMesh(umpGrp, new THREE.CylinderGeometry(3.5, 3.5, 0.25, 16), waterPoolMat, rx, ry + 1.05, rz);
      addMesh(umpGrp, new THREE.ConeGeometry(0.45, 2.2, 8), waterfallMat, rx, ry + 2.2, rz);
    }

    // (B) MASJID K.H. AHMAD DAHLAN UMP (w211424676, XZ [4228.5, -1253.0])
    {
      const mRing = getShapeRing(bespokeShapes, 'w211424676', MASJID_UMP_FALLBACK);
      const mb = ringBounds(mRing);
      const my = sampler.getTerrainHeight(mb.cx, mb.cz);
      const mGround = my + 0.38;

      // Courtyard apron & fountain garden west of Masjid
      const mApron = extrudePolygonMesh(mRing, my - 0.9, 1.28, pavingMat, -2.5, 10);
      if (mApron) umpGrp.add(mApron);
      addMesh(umpGrp, new THREE.BoxGeometry(16.0, 0.35, 18.0), pavingMat, 4206.0, my + 0.28, -1246.0);
      addMesh(umpGrp, new THREE.CylinderGeometry(3.6, 3.9, 0.65, 16), creamMat, 4206.0, my + 0.62, -1246.0);
      addMesh(umpGrp, new THREE.CylinderGeometry(3.0, 3.0, 0.22, 16), waterPoolMat, 4206.0, my + 0.9, -1246.0);

      // 2-story Middle-Eastern style prayer hall extruded from exact OSM polygon w211424676 (inset 0.6 m)
      const hallH = 9.4;
      const hall = extrudePolygonMesh(mRing, mGround, hallH, creamMat, 0.6, 12);
      if (hall) umpGrp.add(hall);
      const hallParapet = extrudePolygonRim(mRing, mGround + hallH, 1.05, 0.65, whiteMat, 0.55, 10);
      if (hallParapet) umpGrp.add(hallParapet);
      const hallRoof = extrudePolygonMesh(mRing, mGround + hallH - 0.1, 0.25, roofDeckMat, 1.1, 10);
      if (hallRoof) umpGrp.add(hallRoof);

      // Recessed arched windows around all 4 facades (rotated to match polygon's +23 deg angle)
      const mDetail = new THREE.Group();
      mDetail.position.set(mb.cx, mGround, mb.cz);
      mDetail.rotation.y = 0.4;
      for (const side of [-1, 1]) {
        for (const off of [-6.0, 0, 6.0]) {
          addMesh(mDetail, new THREE.BoxGeometry(2.8, 5.4, 0.65), darkRecessMat, off, 4.7, side * 11.1);
          addMesh(mDetail, new THREE.BoxGeometry(0.65, 5.4, 2.8), darkRecessMat, side * 11.1, 4.7, off);
        }
      }
      // Middle-Eastern multi-dome composition (central main dome + 4 smaller corner domes; exact count marked UNKNOWN)
      addMesh(mDetail, new THREE.CylinderGeometry(5.2, 5.5, 2.1, 20), whiteMat, 0, hallH + 1.05, 0);
      addMesh(mDetail, new THREE.SphereGeometry(5.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), umpGreenMat, 0, hallH + 2.0, 0);
      addMesh(mDetail, new THREE.CylinderGeometry(0.14, 0.22, 2.4, 8), umpYellowMat, 0, hallH + 8.1, 0);
      for (const sx of [-7.0, 7.0]) {
        for (const sz of [-7.0, 7.0]) {
          addMesh(mDetail, new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), creamMat, sx, hallH + 0.6, sz);
          addMesh(mDetail, new THREE.CylinderGeometry(0.08, 0.14, 1.3, 6), umpYellowMat, sx, hallH + 3.4, sz);
        }
      }
      umpGrp.add(mDetail);
    }

    // (C) UMP TOWER K.H. A.R. FACHRUDDIN (Gedung K) — 10 Floors: 41.1 m Roof / 53.3 m Total Peak
    {
      const tx = 4216.0;
      const tz = -1158.0;
      const ty = sampler.getTerrainHeight(tx, tz) + 0.35;
      const tGrp = new THREE.Group();
      tGrp.position.set(tx, ty, tz);

      // Landscaped arrival plaza & podium steps
      addMesh(tGrp, new THREE.BoxGeometry(36.0, 0.5, 30.0), pavingMat, 0, 0.25, 0);
      // 2-story wider podium base (y = 0..8.6 m) with entrance canopy facing west/boulevard & east
      addMesh(tGrp, new THREE.BoxGeometry(28.0, 8.2, 22.0), glassBlueMat, 0, 4.4, 0);
      addMesh(tGrp, new THREE.BoxGeometry(29.4, 0.9, 23.4), whiteMat, 0, 4.2, 0);
      addMesh(tGrp, new THREE.BoxGeometry(29.4, 1.0, 23.4), whiteMat, 0, 8.6, 0);
      addMesh(tGrp, new THREE.BoxGeometry(6.8, 0.45, 11.0), umpBlueMat, 16.5, 5.2, 0);
      addMesh(tGrp, new THREE.CylinderGeometry(0.24, 0.28, 5.0, 6), whiteMat, 19.2, 2.5, -4.4);
      addMesh(tGrp, new THREE.CylinderGeometry(0.24, 0.28, 5.0, 6), whiteMat, 19.2, 2.5, 4.4);

      // 10-story main tower shaft rising to exact verified rooftop height 41.1 m!
      // Recessed contemporary blue/green laminated glass curtain wall (>= 0.55 m behind slab ledges & fins!)
      addMesh(tGrp, new THREE.BoxGeometry(23.6, 32.5, 18.4), glassGreenMat, 0, 24.85, 0);
      // Horizontal white/blue architectural slab bands for floors 3..10 (creating 0.65 m glass recess on all 4 sides!)
      for (let f = 3; f <= 10; f++) {
        const fy = 8.6 + (f - 2) * 4.06; // f=10 lands at 41.08 m (~41.1 m!)
        const isTop = f === 10;
        addMesh(tGrp, new THREE.BoxGeometry(24.9, isTop ? 1.1 : 0.62, 19.7), isTop ? umpBlueMat : whiteMat, 0, fy, 0);
      }
      // Vertical white & UMP-green/blue architectural cladding fins on ALL 4 sides (including rear!)
      for (let fx = -11.8; fx <= 11.8; fx += 3.93) {
        const finMat = Math.abs(fx) < 4.5 ? umpBlueMat : whiteMat;
        addMesh(tGrp, new THREE.BoxGeometry(0.75, 32.8, 20.0), finMat, fx, 24.8, 0);
      }
      for (let fz = -9.0; fz <= 9.0; fz += 4.5) {
        addMesh(tGrp, new THREE.BoxGeometry(25.2, 32.8, 0.72), umpGreenMat, 0, 24.8, fz);
      }
      // Rooftop deck at 41.1 m + parapet
      addMesh(tGrp, new THREE.BoxGeometry(24.0, 0.3, 18.8), roofDeckMat, 0, 41.1, 0);

      // Structured 12.2 m Architectural Crown rising cleanly from 41.1 m to exact 53.3 m peak!
      // (Exact silhouette marked UNKNOWN in research — clean conservative open-frame architectural crown)
      addMesh(tGrp, new THREE.BoxGeometry(16.0, 4.8, 12.5), whiteMat, 0, 43.5, 0);
      addMesh(tGrp, new THREE.BoxGeometry(14.6, 3.8, 12.8), glassBlueMat, 0, 43.5, 0);
      addMesh(tGrp, new THREE.BoxGeometry(16.8, 0.9, 13.2), umpBlueMat, 0, 46.2, 0);
      // Stepped illuminated crown steel frame & finial peaking at 53.3 m
      for (const cxp of [-6.4, 6.4]) {
        for (const czp of [-4.8, 4.8]) {
          addMesh(tGrp, new THREE.BoxGeometry(0.65, 5.4, 0.65), umpCrownGlowMat, cxp, 49.0, czp);
        }
      }
      addMesh(tGrp, new THREE.BoxGeometry(13.6, 0.7, 10.4), umpCrownGlowMat, 0, 51.6, 0);
      addMesh(tGrp, new THREE.BoxGeometry(7.2, 0.6, 5.4), umpYellowMat, 0, 52.3, 0);
      addMesh(tGrp, new THREE.CylinderGeometry(0.14, 0.32, 1.4, 8), umpCrownGlowMat, 0, 52.6, 0); // peak = 53.3 m

      umpGrp.add(tGrp);
    }

    // (D) AUDITORIUM UKHUWAH ISLAMIYAH (Gedung G, 2 tall civic floors ~6,844 m²)
    {
      const ax = 4138.0;
      const az = -1172.0;
      const ay = sampler.getTerrainHeight(ax, az) + 0.35;
      const aGrp = new THREE.Group();
      aGrp.position.set(ax, ay, az);

      // Stepped civic plaza apron
      addMesh(aGrp, new THREE.BoxGeometry(48.0, 0.6, 38.0), pavingMat, 0, 0.3, 0);
      // Main modern white/light-grey institutional hall (42 × 32 × 13.5 m) with recessed tall glazing (>= 0.6 m)
      addMesh(aGrp, new THREE.BoxGeometry(40.0, 12.8, 30.0), glassBlueMat, 0, 6.9, 0);
      addMesh(aGrp, new THREE.BoxGeometry(42.4, 1.4, 32.4), whiteMat, 0, 1.2, 0);
      addMesh(aGrp, new THREE.BoxGeometry(42.8, 1.8, 32.8), concreteMat, 0, 13.4, 0);
      addMesh(aGrp, new THREE.BoxGeometry(40.8, 0.35, 30.8), roofDeckMat, 0, 14.3, 0);
      // Clerestory daylight roof lantern
      addMesh(aGrp, new THREE.BoxGeometry(24.0, 2.2, 14.0), whiteMat, 0, 15.4, 0);
      addMesh(aGrp, new THREE.BoxGeometry(22.0, 1.4, 14.3), glassClearMat, 0, 15.5, 0);
      // Bold rhythmic perimeter colonnade pillars on all 4 facades (0.75 m proud of glass)
      for (let px = -18; px <= 18; px += 6) {
        addMesh(aGrp, new THREE.BoxGeometry(1.15, 13.2, 1.2), whiteMat, px, 7.1, 15.6);
        addMesh(aGrp, new THREE.BoxGeometry(1.15, 13.2, 1.2), whiteMat, px, 7.1, -15.6);
      }
      for (let pz = -12; pz <= 12; pz += 6) {
        addMesh(aGrp, new THREE.BoxGeometry(1.2, 13.2, 1.15), whiteMat, 20.6, 7.1, pz);
        addMesh(aGrp, new THREE.BoxGeometry(1.2, 13.2, 1.15), whiteMat, -20.6, 7.1, pz);
      }
      // East arrival portico facing campus twin boulevard
      addMesh(aGrp, new THREE.BoxGeometry(6.5, 0.7, 14.0), concreteMat, 23.2, 6.8, 0);
      addMesh(aGrp, new THREE.BoxGeometry(6.8, 0.45, 14.2), umpBlueMat, 23.2, 7.35, 0);

      umpGrp.add(aGrp);
    }

    // (E) GEDUNG AHMAD DAHLAN / REKTORAT (Gedung A, 3 floors ~3,087 m²)
    {
      const rx = 4216.0;
      const rz = -1116.0;
      const ry = sampler.getTerrainHeight(rx, rz) + 0.35;
      const rGrp = new THREE.Group();
      rGrp.position.set(rx, ry, rz);

      addMesh(rGrp, new THREE.BoxGeometry(36.0, 0.5, 22.0), pavingMat, 0, 0.25, 0);
      // Recessed glazing core (inset 0.6 m behind projecting cream/white frames)
      addMesh(rGrp, new THREE.BoxGeometry(31.2, 11.2, 16.4), glassBlueMat, 0, 6.0, 0);
      for (const fy of [0.6, 4.2, 7.8, 11.4]) {
        addMesh(rGrp, new THREE.BoxGeometry(32.6, 0.78, 17.8), whiteMat, 0, fy, 0);
      }
      for (let fx = -15.6; fx <= 15.6; fx += 5.2) {
        addMesh(rGrp, new THREE.BoxGeometry(0.9, 11.5, 18.0), creamMat, fx, 6.1, 0);
      }
      // Hip terracotta roof (traditional institutional Javanese campus silhouette)
      const rekRoof = addMesh(rGrp, new THREE.ConeGeometry(21.5, 4.8, 4), tileMat, 0, 14.1, 0, 0, Math.PI / 4, 0);
      rekRoof.scale.set(1.22, 1.0, 0.74);
      // West-facing portico canopy toward boulevard
      addMesh(rGrp, new THREE.BoxGeometry(5.5, 0.65, 10.0), umpBlueMat, -18.5, 4.6, 0);
      addMesh(rGrp, new THREE.CylinderGeometry(0.24, 0.28, 4.6, 6), whiteMat, -20.6, 2.3, -3.8);
      addMesh(rGrp, new THREE.CylinderGeometry(0.24, 0.28, 4.6, 6), whiteMat, -20.6, 2.3, 3.8);

      umpGrp.add(rGrp);
    }

    // (F) JL. KH. AHMAD DAHLAN MAIN CAMPUS ENTRANCE GATE (XZ [4252, -1198.5])
    //     3D Sculpted UMP Pentagon Emblem + 3D "UMP" Channel Letters!
    {
      const gx = 4252.0;
      const gz = -1198.5;
      const gy = sampler.getTerrainHeight(gx, gz) + 0.35;
      const gGrp = new THREE.Group();
      gGrp.position.set(gx, gy, gz);
      gGrp.rotation.y = Math.PI / 2; // face East (+X) toward Jl. KH. Ahmad Dahlan

      // Twin monumental blue/white gate pylons straddling entry road w658318456
      for (const sx of [-7.4, 7.4]) {
        addMesh(gGrp, new THREE.BoxGeometry(2.6, 7.8, 2.2), whiteMat, sx, 3.9, 0);
        addMesh(gGrp, new THREE.BoxGeometry(2.8, 1.2, 2.4), umpBlueMat, sx, 7.6, 0);
        addMesh(gGrp, new THREE.BoxGeometry(2.85, 0.35, 2.45), umpYellowMat, sx, 6.8, 0);
      }
      // Overhead portal lintel beam (5.8 m vertical vehicle clearance)
      addMesh(gGrp, new THREE.BoxGeometry(18.6, 1.85, 2.4), umpBlueMat, 0, 7.4, 0);
      addMesh(gGrp, new THREE.BoxGeometry(19.0, 0.32, 2.6), umpYellowMat, 0, 8.45, 0);
      // Security pos jaga beside south pylon
      addMesh(gGrp, new THREE.BoxGeometry(3.4, 3.1, 3.2), creamMat, -10.8, 1.55, 0.2);
      addMesh(gGrp, new THREE.BoxGeometry(4.0, 0.45, 3.8), umpBlueMat, -10.8, 3.25, 0.2);

      // 3D Sculpted UMP Pentagon Emblem centered above portal
      const emblem = makeUmp3DEmblem(umpBlueMat, umpYellowMat, pureWhiteMat);
      emblem.position.set(-4.4, 10.1, 0.6);
      gGrp.add(emblem);

      // 3D Channel-Letter "UMP" Signage facing Jl. KH. Ahmad Dahlan
      const umpSign = make3DChannelSign('UMP', 2.0, 0.45, signWhiteGlowMat, umpBlueMat);
      umpSign.position.set(1.6, 8.75, 0.6);
      gGrp.add(umpSign);

      umpGrp.add(gGrp);
    }

    // Perimeter campus shade trees (3-layer tropical foliage closing Dukuhwaluh green gap)
    const umpTrees = [
      [4242, -1230], [4240, -1180], [4240, -1140], [4240, -1100],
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

  // =========================================================================
  // 2. LOKAWISATA BATURRADEN (w988461595, ~664 m) &
  //    KEBUN RAYA BATURRADEN (w916796106, ~796 m)
  //    Grounded STRICTLY to Copernicus DEM mountain slope (NEVER flattened!)
  // =========================================================================
  {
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
    umpCrownGlowMat.emissiveIntensity = 0.16 + t * 0.85;
    signWhiteGlowMat.emissiveIntensity = 0.12 + t * 0.55;
    warmAccentGlowMat.emissiveIntensity = 0.14 + t * 0.62;
  }

  return { group: root, setDuskGlow };
}
