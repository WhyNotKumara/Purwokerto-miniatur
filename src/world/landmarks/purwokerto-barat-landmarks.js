import * as THREE from 'three';
import { buildStasiunPurwokerto } from './stasiun-purwokerto.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import optimerBoldTypeface from 'three/examples/fonts/optimer_bold.typeface.json' with { type: 'json' };
import { clamp, hashString, mulberry32 } from '../../core/math.js';
import { underpassDepthAtArcS, UNDERPASS_CUM_DIST, UNDERPASS_TRENCH_SPINE, UNDERPASS_TOTAL_S, UNDERPASS_EAST_PORTAL_S, UNDERPASS_WEST_PORTAL_S, UNDERPASS_LEVELS } from '../../core/underpass-jenderal-soedirman.js';
import {
  extrudePolygonMesh,
  extrudePolygonRim,
  flatRingToPairs,
  getShapeRing,
  insetPolygonRing,
  make3DChannelSign,
  ringBounds,
} from './alun-alun-landmarks.js';

/**
 * Handcrafted Bagian 2 (Purwokerto Barat) Tier A Landmarks for PurwokertoSim v0.1:
 *   1. Stasiun Purwokerto & Jembatan Kober — see stasiun-purwokerto.js.
 *   2. Tugu Gada Rujak Polo ([-1214.5, -22.3], photos #01 & #02):
 *      - Sculpted ~13.4 m golden Gada Rujak Polo mace & spire atop charcoal-black drum
 *        with bright red horizontal accent ring & base trim, flanked radially by 8 upright
 *        Banyumas Kudi (dark-brown handles + curved silver-grey blades), elevated circular
 *        slate-grey stone fountain basin with perimeter water jets, 8 projecting triangular
 *        stone planters with dense green/red shrubs, stepped concrete curb, and perimeter curbs.
 *   3. Jembatan Kali Banjaran (w189171478, [-1176.2,-33.7] -> [-1069.6,-17.1]):
 *      - Clean neutral architectural concrete fascia, hammerhead river piers, abutment
 *        wing-walls, upper steel-grey pedestrian guardrails, and bridge streetlamps.
 *   4. Underpass Jenderal Soedirman (w749670387/w749670388, x=-1328..-1307, z=180..192):
 *      - Sunken U-bend precast Multiblock concrete retaining walls overlapping the shared
 *        9.2 m terrain cut rim cleanly, top coping & neutral steel guardrails, subtle
 *        recessed concrete relief panels (no flat stickers/unverified bright paint),
 *        central Jersey median with black-white kerb & planters, concrete box tunnel &
 *        dark-grey portals with orange 3D channel "UNDERPASS JENDERAL SOEDIRMAN
 *        PURWOKERTO" lettering + three emblems, green retaining walls with red/gold
 *        tree-of-life & gold portrait reliefs, overhead railway bridge supporting active
 *        Cirebon-Kroya rails, yellow-black 4.2 m height-limiter gantries with round signs
 *        & hanging lamps on both approaches, yellow chevrons, warm LED lighting.
 *
 * ZERO Math.random, ZERO shader patches, ZERO flat PNG photo textures, ZERO invented tenants.
 */

// Exact 3 OSM building IDs inside Stasiun Purwokerto upgraded with bespoke geometry here
// (shared contract with src/world/building-kit.js — renderedBuildings count stays exact 18,806).
export const PURWOKERTO_BARAT_UPGRADED_IDS = Object.freeze(new Set([
  'w1573340746', // Stasiun Purwokerto overcapping canopy (building=roof)
  'w1573340747', // Stasiun Purwokerto north main wing connecting to skybridge
  'w255666186',  // Masjid Al Ikhlas — traditional tiered red-tile mushola inside Gerbang Timur
]));

// Exact verified OSM fallback footprints for the 3 upgraded Stasiun structures
const PB_FALLBACK_RINGS = Object.freeze({
  w1573340746: [
    -1376.4, -503.1, -1367.0, -504.3, -1354.8, -415.1, -1396.8, -409.4,
    -1413.6, -532.1, -1401.8, -533.7, -1409.6, -590.7, -1391.1, -593.2,
    -1390.6, -590.0, -1389.3, -590.2, -1388.4, -590.3,
  ],
  w1573340747: [
    -1395.5, -626.9, -1391.1, -593.2, -1390.6, -590.0, -1389.3, -590.2,
    -1388.4, -590.3, -1383.3, -590.9, -1378.3, -591.6, -1381.2, -613.1,
    -1381.6, -616.2, -1382.0, -619.0, -1382.3, -621.6, -1372.1, -623.0,
    -1373.6, -634.3, -1384.6, -632.9, -1384.0, -628.4,
  ],
  w255666186: [
    -1357.9, -663.0, -1338.6, -657.7, -1335.5, -674.4, -1352.5, -678.0,
  ],
});

let _parsedFont = null;
function getBoldFont() {
  if (!_parsedFont) {
    _parsedFont = new FontLoader().parse(optimerBoldTypeface);
  }
  return _parsedFont;
}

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

function minTerrainAlongRing(ringFlat, sampler) {
  const pts = Array.isArray(ringFlat[0]) ? ringFlat : flatRingToPairs(ringFlat);
  let minY = Infinity;
  let maxY = -Infinity;
  let sumY = 0;
  for (const [x, z] of pts) {
    const y = sampler.getTerrainHeight(x, z);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    sumY += y;
  }
  return { minY, maxY, meanY: sumY / Math.max(1, pts.length) };
}

function makeBatuKaliTexture(aniso = 16) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(hashString('pb-batu-kali-v1'));

  ctx.fillStyle = '#5a554c';
  ctx.fillRect(0, 0, 512, 256);

  const stoneTones = ['#6f685c', '#5b564e', '#7e7567', '#4e4c47', '#867a68', '#64625b', '#736a5a'];
  const rows = 7;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -12;
    while (x < 524) {
      const w = 34 + rng() * 34;
      const h = rh * (0.76 + rng() * 0.18);
      const y = r * rh + (rh - h) * 0.5 + (rng() - 0.5) * 4;
      ctx.fillStyle = stoneTones[Math.floor(rng() * stoneTones.length)];
      ctx.beginPath();
      ctx.moveTo(x + 4 + rng() * 4, y + 2);
      ctx.lineTo(x + w - 4 - rng() * 4, y + 1 + rng() * 3);
      ctx.lineTo(x + w - 1, y + h * 0.52);
      ctx.lineTo(x + w - 5 - rng() * 3, y + h - 2);
      ctx.lineTo(x + 4 + rng() * 3, y + h - 1);
      ctx.lineTo(x + 1, y + h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3c3a35';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      x += w + 2;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeGreenMuralTexture(aniso = 16) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(hashString('pb-stasiun-green-mural-v1'));

  // Deep emerald-teal base matching photo #04 Jl. Stasiun mural wall
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#2a6f59');
  grad.addColorStop(0.55, '#1d5d4e');
  grad.addColorStop(1, '#16453b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Flowing turquoise-teal & leafy green sculptural wave arcs (pure procedural Canvas2D)
  const waveColors = ['#3b9479', '#2b7c68', '#5bb08b', '#1c5346', '#7bc494', '#b89f4e'];
  for (let w = 0; w < 14; w++) {
    ctx.strokeStyle = waveColors[w % waveColors.length];
    ctx.lineWidth = 6 + (w % 4) * 3;
    ctx.beginPath();
    const yBase = 18 + (w * 9) % 94;
    const phase = rng() * Math.PI * 2;
    for (let px = 0; px <= 512; px += 16) {
      const py = yBase + Math.sin(px * 0.032 + phase) * 18 + Math.cos(px * 0.017 - phase) * 9;
      if (px === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Stylized tropical leaf silhouettes across the wall
  for (let lf = 0; lf < 36; lf++) {
    const lx = rng() * 512;
    const ly = 20 + rng() * 92;
    const rx = 10 + rng() * 14;
    const ry = 4 + rng() * 6;
    const ang = (rng() - 0.5) * 1.4;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang);
    ctx.fillStyle = lf % 3 === 0 ? '#69b88a' : lf % 3 === 1 ? '#307e66' : '#85c998';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle vertical weathered concrete expansion seams
  ctx.strokeStyle = 'rgba(18, 34, 28, 0.36)';
  ctx.lineWidth = 2;
  for (let sx = 64; sx < 512; sx += 64) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeSolarPanelTexture(aniso = 16) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep photovoltaic silicon navy-blue cells with thin silver busbars & aluminum frames
  ctx.fillStyle = '#132033';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 4;
  const rows = 8;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#182b47' : '#14243d';
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);
      ctx.strokeStyle = 'rgba(164, 186, 212, 0.28)';
      ctx.lineWidth = 1;
      ctx.strokeRect(c * cw + 2.5, r * ch + 2.5, cw - 5, ch - 5);
    }
  }
  ctx.strokeStyle = '#9aa6b4';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeStripedCurbTexture(colorA, colorB, aniso = 16) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeRibbedMetalTexture(aniso = 16) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bcc4cc';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = '#d3dae0';
    ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = '#98a2ac';
    ctx.fillRect(x + 2, 0, 2, 256);
  }
  for (let y = 0; y < 256; y += 64) {
    ctx.fillStyle = 'rgba(72, 80, 90, 0.22)';
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeTropicalTree(seedStr, scale = 1.0, materials) {
  const rng = mulberry32(hashString(seedStr));
  const g = new THREE.Group();
  const h = (7.2 + rng() * 3.4) * scale;
  const rTrunk = 0.28 * scale;

  addMesh(g, new THREE.CylinderGeometry(rTrunk * 0.65, rTrunk * 1.15, h * 0.56, 6), materials.trunk, 0, h * 0.22, 0);

  const leafMats = [materials.leafDark, materials.leafMid, materials.leafHi];
  const crownCount = 5 + Math.floor(rng() * 3);
  for (let i = 0; i < crownCount; i++) {
    const a = (i / crownCount) * Math.PI * 2 + rng() * 0.5;
    const rad = (i === 0 ? 0.2 : 1.1 + rng() * 1.4) * scale;
    const cr = (1.8 + rng() * 1.15) * scale;
    const cy = h * (0.56 + (i === 0 ? 0.26 : 0.08 + rng() * 0.2));
    const puff = addMesh(
      g,
      new THREE.IcosahedronGeometry(cr, 1),
      leafMats[i % leafMats.length],
      Math.cos(a) * rad,
      cy,
      Math.sin(a) * rad,
      rng() * 0.4,
      rng() * Math.PI,
      0
    );
    puff.scale.set(1.18 + rng() * 0.22, 0.66 + rng() * 0.16, 1.12 + rng() * 0.22);
  }
  return g;
}

function make3DTextMesh(text, size, depth, materials, curveSegments = 4) {
  const geo = new TextGeometry(text, {
    font: getBoldFont(),
    size,
    depth,
    curveSegments,
    bevelEnabled: false,
  });
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const cx = (bb.min.x + bb.max.x) * 0.5;
  const cy = bb.min.y;
  geo.translate(-cx, -cy, -depth * 0.5);
  const mesh = new THREE.Mesh(geo, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.width = bb.max.x - bb.min.x;
  mesh.userData.height = bb.max.y - bb.min.y;
  return mesh;
}

function makeKai3DEmblem(heightM, depthM, blueMat, orangeMat) {
  // Sculpted 3D "KAI" emblem matching photo #06 & #07:
  // cobalt-blue K, vibrant orange A with forward-leaning diagonal speed swoosh, cobalt-blue I
  const g = new THREE.Group();
  const s = heightM;
  const d = depthM;

  // 3D "K" (cobalt blue)
  const kGrp = new THREE.Group();
  kGrp.position.x = -s * 0.92;
  addMesh(kGrp, new THREE.BoxGeometry(s * 0.24, s * 0.96, d), blueMat, -s * 0.24, s * 0.48, 0);
  addMesh(kGrp, new THREE.BoxGeometry(s * 0.22, s * 0.64, d), blueMat, s * 0.06, s * 0.70, 0, 0, 0, -0.70);
  addMesh(kGrp, new THREE.BoxGeometry(s * 0.22, s * 0.64, d), blueMat, s * 0.08, s * 0.26, 0, 0, 0, 0.68);
  g.add(kGrp);

  // 3D "A" (orange + signature diagonal KAI speed slash cutting across!)
  const aGrp = new THREE.Group();
  aGrp.position.x = 0.0;
  addMesh(aGrp, new THREE.BoxGeometry(s * 0.23, s * 0.98, d), orangeMat, -s * 0.20, s * 0.48, 0, 0, 0, -0.24);
  addMesh(aGrp, new THREE.BoxGeometry(s * 0.23, s * 0.98, d), orangeMat, s * 0.20, s * 0.48, 0, 0, 0, 0.24);
  addMesh(aGrp, new THREE.BoxGeometry(s * 0.54, s * 0.16, d * 1.04), orangeMat, 0, s * 0.34, 0);
  // Signature sweeping KAI speed-bar slash rising left-to-right across A
  addMesh(aGrp, new THREE.BoxGeometry(s * 1.15, s * 0.11, d * 1.16), orangeMat, s * 0.05, s * 0.44, d * 0.04, 0, 0, 0.56);
  g.add(aGrp);

  // 3D "I" (cobalt blue)
  addMesh(g, new THREE.BoxGeometry(s * 0.26, s * 0.96, d), blueMat, s * 0.78, s * 0.48, 0);

  return g;
}

function pushQuadBuf(pos, norm, uv, a, b, c, d, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const nl = Math.hypot(nx, ny, nz) || 1;
  nx /= nl; ny /= nl; nz /= nl;
  pos.push(
    a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
    a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]
  );
  for (let k = 0; k < 6; k++) norm.push(nx, ny, nz);
  if (uv) uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
}

function buildBufMesh(pos, norm, uv, mat, name, castShadow = true) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  if (uv && uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

// ===========================================================================
// PUBLIC BUILDER: BAGIAN 2 — PURWOKERTO BARAT TIER A LANDMARKS
// ===========================================================================

export function buildPurwokertoBaratLandmarks(bespokeShapes, pbPayload, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'purwokerto-barat-landmarks';
  const aniso = textures?.maxAnisotropy || 16;

  // Resolve exact polygons for the 3 upgraded Stasiun structures from pbPayload or fallbacks
  const pbBldgById = new Map();
  for (const b of pbPayload?.buildings || []) {
    if (PURWOKERTO_BARAT_UPGRADED_IDS.has(b.id)) pbBldgById.set(b.id, b);
  }
  const getPbRing = (id) => pbBldgById.get(id)?.r || PB_FALLBACK_RINGS[id];

  // --- Shared Architectural Materials ---
  const whiteWallMat = new THREE.MeshStandardMaterial({ color: '#eceae3', roughness: 0.72 });
  const brightWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.64 });
  const creamWallMat = new THREE.MeshStandardMaterial({ color: '#ede5d4', roughness: 0.76 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b4b5b2', roughness: 0.86 });
  const concreteLightMat = new THREE.MeshStandardMaterial({ color: '#cacbc8', roughness: 0.82 });
  const concreteDarkMat = new THREE.MeshStandardMaterial({ color: '#7a7d80', roughness: 0.88 });
  const slateSteelMat = new THREE.MeshStandardMaterial({ color: '#454e57', roughness: 0.54, metalness: 0.36 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#1b242c', roughness: 0.85 });
  const blueGlassMat = new THREE.MeshStandardMaterial({ color: '#2b5573', roughness: 0.24, metalness: 0.34 });
  const spiderGlassMat = new THREE.MeshStandardMaterial({
    color: '#4f85a6',
    roughness: 0.18,
    metalness: 0.26,
    transparent: true,
    opacity: 0.84,
  });
  const darkRoofCharcoalMat = new THREE.MeshStandardMaterial({ color: '#3b4248', roughness: 0.76 });
  const woodEaveMat = new THREE.MeshStandardMaterial({ color: '#6b4931', roughness: 0.84 });
  const acpSilverMat = new THREE.MeshStandardMaterial({ color: '#c8cfd6', roughness: 0.42, metalness: 0.38 });
  const acpDarkGreyMat = new THREE.MeshStandardMaterial({ color: '#767b80', roughness: 0.64, metalness: 0.16 });
  const ribbedMetalMat = new THREE.MeshStandardMaterial({
    map: makeRibbedMetalTexture(aniso),
    color: '#cfd6dc',
    roughness: 0.50,
    metalness: 0.32,
  });
  const solarPanelMat = new THREE.MeshStandardMaterial({
    map: makeSolarPanelTexture(aniso),
    color: '#ffffff',
    roughness: 0.26,
    metalness: 0.52,
  });
  const batuKaliMat = new THREE.MeshStandardMaterial({
    map: makeBatuKaliTexture(aniso),
    color: '#d8d4cc',
    roughness: 0.92,
  });
  const darkPlinthStoneMat = new THREE.MeshStandardMaterial({
    map: makeBatuKaliTexture(aniso),
    color: '#737678',
    roughness: 0.94,
  });
  const kaiCobaltMat = new THREE.MeshStandardMaterial({ color: '#1d449c', roughness: 0.40, metalness: 0.14 });
  const kaiNavyTotemMat = new THREE.MeshStandardMaterial({ color: '#18326b', roughness: 0.42, metalness: 0.12 });
  const kaiOrangeMat = new THREE.MeshStandardMaterial({ color: '#ef661c', roughness: 0.42, metalness: 0.10 });
  const exitRedMat = new THREE.MeshStandardMaterial({
    color: '#cc2924',
    emissive: '#6e110e',
    emissiveIntensity: 0.08,
    roughness: 0.42,
  });
  const signWhiteFrontMat = new THREE.MeshStandardMaterial({
    color: '#f7f7f4',
    emissive: '#e9eef5',
    emissiveIntensity: 0.08,
    roughness: 0.44,
  });
  const fenceGreenMat = new THREE.MeshStandardMaterial({ color: '#1b5a36', roughness: 0.56, metalness: 0.28 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#2b3036', roughness: 0.54, metalness: 0.42 });
  const yellowTactileMat = new THREE.MeshStandardMaterial({ color: '#dfa922', roughness: 0.68 });
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: '#c99c36', roughness: 0.36, metalness: 0.58 });
  const terracottaTileMat = new THREE.MeshStandardMaterial({
    map: textures?.roofTileNeutral || null,
    color: '#b64a2c',
    roughness: 0.80,
  });
  const asphaltParkMat = new THREE.MeshStandardMaterial({
    map: textures?.asphalt || null,
    color: '#52575d',
    roughness: 0.90,
  });
  const curbBlackYellowMat = new THREE.MeshStandardMaterial({
    map: makeStripedCurbTexture('#242628', '#e4b322', aniso),
    roughness: 0.84,
  });
  const curbBlackWhiteMat = new THREE.MeshStandardMaterial({
    map: makeStripedCurbTexture('#26282a', '#ecebe6', aniso),
    roughness: 0.84,
  });
  const muralWallMat = new THREE.MeshStandardMaterial({
    map: makeGreenMuralTexture(aniso),
    roughness: 0.86,
  });
  const barrierOrangeMat = new THREE.MeshStandardMaterial({ color: '#ef5a1d', roughness: 0.52 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: '#ffd480',
    emissiveIntensity: 0.16,
    roughness: 0.3,
  });
  const treeMats = {
    trunk: new THREE.MeshStandardMaterial({ color: '#543c29', roughness: 0.94 }),
    leafDark: new THREE.MeshStandardMaterial({ color: '#1f5423', roughness: 0.88 }),
    leafMid: new THREE.MeshStandardMaterial({ color: '#2f722e', roughness: 0.86 }),
    leafHi: new THREE.MeshStandardMaterial({ color: '#458c38', roughness: 0.84 }),
  };

  const stationContext = {
    addMesh, minTerrainAlongRing, getPbRing, makeTropicalTree, make3DTextMesh, makeKai3DEmblem,
    whiteWallMat,
    brightWhiteMat,
    creamWallMat,
    concreteMat,
    concreteLightMat,
    concreteDarkMat,
    slateSteelMat,
    darkRecessMat,
    blueGlassMat,
    spiderGlassMat,
    darkRoofCharcoalMat,
    woodEaveMat,
    acpSilverMat,
    acpDarkGreyMat,
    ribbedMetalMat,
    solarPanelMat,
    batuKaliMat,
    darkPlinthStoneMat,
    kaiCobaltMat,
    kaiNavyTotemMat,
    kaiOrangeMat,
    exitRedMat,
    signWhiteFrontMat,
    fenceGreenMat,
    darkIronMat,
    yellowTactileMat,
    goldAccentMat,
    terracottaTileMat,
    asphaltParkMat,
    curbBlackYellowMat,
    muralWallMat,
    barrierOrangeMat,
    lampGlowMat,
    treeMats,
  };
  root.add(buildStasiunPurwokerto(bespokeShapes, pbPayload?.roads, sampler, stationContext));

  // =========================================================================
  // 2. TUGU GADA RUJAK POLO ([-1214.5, -22.3], Photos #01 & #02)
  //    Golden sculpted Gada Rujak Polo (~13.4 m) + charcoal-black drum w/ bright
  //    red horizontal ring & trim + 8 radial upright Banyumas Kudi (dark-brown
  //    handles + curved silver-grey blades) + ~23 m slate-grey stone circular
  //    fountain basin w/ perimeter water jets + 8 angled stone planters w/ lush
  //    green & red-orange shrubs + stepped circular concrete curb!
  // =========================================================================
  {
    const tx = -1214.5;
    const tz = -22.3;
    const ty = sampler.getTerrainHeight(tx, tz);
    const tuguGrp = new THREE.Group();
    tuguGrp.name = 'landmark-tugu-gada-rujak-polo';
    tuguGrp.position.set(tx, ty, tz);

    const gadaGoldMat = new THREE.MeshStandardMaterial({ color: '#cfa034', roughness: 0.34, metalness: 0.62 });
    const gadaBronzeMat = new THREE.MeshStandardMaterial({ color: '#9c7322', roughness: 0.44, metalness: 0.56 });
    const drumBlackMat = new THREE.MeshStandardMaterial({ color: '#1f2225', roughness: 0.62, metalness: 0.14 });
    const drumRedMat = new THREE.MeshStandardMaterial({ color: '#d82622', roughness: 0.42, metalness: 0.08 });
    const kudiHandleMat = new THREE.MeshStandardMaterial({ color: '#5c3b22', roughness: 0.72 });
    const kudiBladeMat = new THREE.MeshStandardMaterial({ color: '#d6dade', roughness: 0.34, metalness: 0.48 });
    const basinStoneMat = new THREE.MeshStandardMaterial({ color: '#787d7d', roughness: 0.88 });
    const basinTrimMat = new THREE.MeshStandardMaterial({ color: '#9ca09e', roughness: 0.82 });
    const fountainWaterMat = new THREE.MeshStandardMaterial({
      color: '#347d82',
      roughness: 0.16,
      metalness: 0.22,
    });
    const waterJetMat = new THREE.MeshStandardMaterial({
      color: '#eef8fa',
      roughness: 0.25,
      transparent: true,
      opacity: 0.78,
    });
    const shrubRedMat = new THREE.MeshStandardMaterial({ color: '#9e3b2e', roughness: 0.84 });

    // (2A) True smooth concentric circular island apron (64 segments), aligned
    //      to the centimeter with @streets-signals asphalt ring (R_in = 12.50 m,
    //      R_out = 21.50 m, outer sidewalk curb R = 21.50–23.10 m).
    const islandOuterR = 12.50;
    const islandSkirt = addMesh(tuguGrp, new THREE.CylinderGeometry(12.58, 12.66, 0.90, 64), concreteMat, 0, -0.22, 0);
    islandSkirt.name = 'tugu-island-foundation-skirt';
    const islandStep1 = addMesh(tuguGrp, new THREE.CylinderGeometry(islandOuterR, 12.52, 0.36, 64), concreteLightMat, 0, 0.36, 0);
    islandStep1.name = 'tugu-island-outer-ring';
    // Smooth concentric black-and-white inner kerb ring flush at R = 12.50 m (photo #01!)
    const curbBwBandMat = curbBlackWhiteMat.clone();
    if (curbBwBandMat.map) {
      curbBwBandMat.map = curbBlackWhiteMat.map.clone();
      curbBwBandMat.map.repeat.set(22, 1);
      curbBwBandMat.map.needsUpdate = true;
    }
    addMesh(tuguGrp, new THREE.CylinderGeometry(islandOuterR + 0.015, islandOuterR + 0.015, 0.22, 64, 1, true), curbBwBandMat, 0, 0.44, 0);
    const islandStep2 = addMesh(tuguGrp, new THREE.CylinderGeometry(11.45, 11.55, 0.28, 64), concreteMat, 0, 0.68, 0);
    islandStep2.name = 'tugu-island-step-2';

    // (2B) Smooth concentric circular vertical-ribbed slate-grey stone fountain basin (R = 9.05 m)
    const basinMesh = addMesh(tuguGrp, new THREE.CylinderGeometry(9.05, 9.15, 1.38, 64), basinStoneMat, 0, 1.50, 0);
    basinMesh.name = 'tugu-fountain-basin';
    // Crisp 64-seg concrete coping ring around top of fountain basin
    addMesh(tuguGrp, new THREE.TorusGeometry(8.90, 0.24, 10, 64), basinTrimMat, 0, 2.20, 0, Math.PI / 2, 0, 0);
    // Subtle vertical stone panel ribs around outer fountain drum (#01!)
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      addMesh(tuguGrp, new THREE.BoxGeometry(0.12, 1.32, 0.14), concreteDarkMat, Math.cos(a) * 9.12, 1.50, Math.sin(a) * 9.12, 0, -a, 0);
    }

    // Clear teal-blue fountain water surface (64-seg) + concentric rings of perimeter spray jets (#01!)
    addMesh(tuguGrp, new THREE.CylinderGeometry(8.70, 8.70, 0.12, 64), fountainWaterMat, 0, 2.04, 0);
    for (let j = 0; j < 24; j++) {
      const a = (j / 24) * Math.PI * 2;
      const jx = Math.cos(a) * 6.95;
      const jz = Math.sin(a) * 6.95;
      addMesh(tuguGrp, new THREE.CylinderGeometry(0.055, 0.13, 1.08, 6), waterJetMat, jx, 2.50, jz, Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26);
    }
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
      addMesh(tuguGrp, new THREE.CylinderGeometry(0.05, 0.11, 0.85, 6), waterJetMat, Math.cos(a) * 4.55, 2.40, Math.sin(a) * 4.55, Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
    }

    // (2C) 8 Crisp Curved-Back Trapezoidal Slate-Stone Planters w/ Dense Green & Red Shrubs (#01!)
    const planterShape = new THREE.Shape();
    planterShape.moveTo(8.98, -0.92);
    planterShape.lineTo(10.85, -1.32);
    planterShape.lineTo(10.85, 1.32);
    planterShape.lineTo(8.98, 0.92);
    planterShape.closePath();
    const planterBodyGeo = new THREE.ExtrudeGeometry(planterShape, { depth: 0.92, bevelEnabled: false });
    planterBodyGeo.rotateX(Math.PI / 2);
    const planterRimGeo = new THREE.ExtrudeGeometry(planterShape, { depth: 0.14, bevelEnabled: false });
    planterRimGeo.rotateX(Math.PI / 2);
    const plantRng = mulberry32(hashString('pb-tugu-planters-v1'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pGrp = new THREE.Group();
      pGrp.rotation.y = -a;
      const body = new THREE.Mesh(planterBodyGeo, basinStoneMat);
      body.position.y = 1.72;
      body.castShadow = true;
      body.receiveShadow = true;
      pGrp.add(body);
      const rim = new THREE.Mesh(planterRimGeo, basinTrimMat);
      rim.scale.set(1.015, 1.0, 1.05);
      rim.position.y = 1.84;
      rim.castShadow = true;
      rim.receiveShadow = true;
      pGrp.add(rim);
      // Lush multi-lobe tropical shrubs (green & warm reddish croton accents matching #01!)
      const isLargeBush = i % 2 === 0;
      const bushR = isLargeBush ? 1.12 : 0.86;
      const bushH = isLargeBush ? 1.22 : 0.84;
      for (let k = 0; k < 4; k++) {
        const ba = (k / 4) * Math.PI * 2 + plantRng() * 0.6;
        const br = (k === 0 ? 0.1 : 0.52) * bushR;
        const sMat = k === 3 && i % 3 === 0 ? shrubRedMat : k % 2 === 0 ? treeMats.leafDark : treeMats.leafHi;
        const puff = addMesh(
          pGrp,
          new THREE.IcosahedronGeometry((0.52 + plantRng() * 0.32) * bushR, 1),
          sMat,
          9.95 + Math.cos(ba) * br,
          2.02 + (k === 0 ? 0.38 : 0.16) * bushH,
          Math.sin(ba) * br
        );
        puff.scale.set(1.12, 0.78, 1.12);
      }
      tuguGrp.add(pGrp);
    }

    // (2D) Central Stepped Stone Plinth + Charcoal-Black Drum Pedestal w/ Bright RED Ring (#01!)
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.85, 4.05, 1.15, 64), basinStoneMat, 0, 2.38, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.98, 3.98, 0.18, 64), basinTrimMat, 0, 3.00, 0);
    // Charcoal-black pedestal drum
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.64, 2.72, 2.85, 64), drumBlackMat, 0, 4.50, 0);
    // Bright RED lower base trim collar & bold BRIGHT RED horizontal mid-ring (#01!)
    addMesh(tuguGrp, new THREE.TorusGeometry(2.74, 0.13, 10, 64), drumRedMat, 0, 3.22, 0, Math.PI / 2, 0, 0);
    addMesh(tuguGrp, new THREE.TorusGeometry(2.72, 0.22, 12, 64), drumRedMat, 0, 4.82, 0, Math.PI / 2, 0, 0);
    // Stepped charcoal upper bowl collar crowning the black drum
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.96, 2.60, 0.52, 64), drumBlackMat, 0, 5.95, 0);

    // (2E) 8 Radial Upright Banyumas Kudi (Dark-Brown Vertical Handles + Curved Silver-Grey Blades — #01!)
    // Build authentic Banyumas Kudi curved blade shape once and instance radially x8
    const kudiShape = new THREE.Shape();
    kudiShape.moveTo(0.0, 0.0);
    kudiShape.lineTo(0.56, 0.0);
    kudiShape.quadraticCurveTo(0.92, 1.15, 0.72, 2.15);
    kudiShape.quadraticCurveTo(0.55, 2.85, 0.18, 3.18);
    kudiShape.quadraticCurveTo(0.32, 2.45, 0.10, 1.65);
    kudiShape.lineTo(0.0, 0.0);
    const kudiBladeGeo = new THREE.ExtrudeGeometry(kudiShape, { depth: 0.18, bevelEnabled: false });
    kudiBladeGeo.translate(-0.12, 0, -0.09);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const kGrp = new THREE.Group();
      kGrp.rotation.y = a;
      // Tall dark-brown upright wooden handle pillar (#01!)
      addMesh(kGrp, new THREE.CylinderGeometry(0.24, 0.28, 4.25, 10), kudiHandleMat, 2.72, 5.18, 0);
      addMesh(kGrp, new THREE.CylinderGeometry(0.29, 0.24, 0.35, 10), gadaBronzeMat, 2.72, 7.26, 0);
      addMesh(kGrp, new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8), kudiHandleMat, 2.72, 7.56, 0);
      // Curved silver-grey Banyumas Kudi blade sweeping right beside the handle (#01!)
      const blade = new THREE.Mesh(kudiBladeGeo, kudiBladeMat);
      blade.position.set(2.38, 3.12, 0.26);
      blade.rotation.y = 0.22;
      blade.castShadow = true;
      blade.receiveShadow = true;
      kGrp.add(blade);
      tuguGrp.add(kGrp);
    }

    // (2F) Sculpted ~13.5 m Golden Gada Rujak Polo Mace & Top Spire (#01!)
    // Custom LatheGeometry profile recreating the stacked expanding golden lotus-mace & rounded crown
    const gadaProfile = [
      new THREE.Vector2(0.01, 0.00),
      new THREE.Vector2(0.76, 0.00),
      new THREE.Vector2(0.56, 0.35),
      new THREE.Vector2(0.42, 0.95), // lower shaft grip
      new THREE.Vector2(0.58, 1.35), // collar 1
      new THREE.Vector2(0.46, 1.55),
      new THREE.Vector2(0.76, 2.10), // expanding ornate segment 1
      new THREE.Vector2(0.60, 2.35),
      new THREE.Vector2(0.96, 2.95), // expanding ornate segment 2
      new THREE.Vector2(0.76, 3.22),
      new THREE.Vector2(1.16, 3.88), // expanding ornate segment 3
      new THREE.Vector2(0.96, 4.18),
      new THREE.Vector2(1.36, 4.92), // expanding upper lotus body
      new THREE.Vector2(1.48, 5.55), // wide rounded ornamental mace crown
      new THREE.Vector2(1.42, 6.18),
      new THREE.Vector2(1.12, 6.68), // crown dome shoulder
      new THREE.Vector2(0.55, 7.02),
      new THREE.Vector2(0.22, 7.22), // finial collar
      new THREE.Vector2(0.10, 7.65),
      new THREE.Vector2(0.03, 8.35), // slender golden top spire
      new THREE.Vector2(0.00, 8.55),
    ];
    const gadaGeo = new THREE.LatheGeometry(gadaProfile, 48);
    const gadaMesh = addMesh(tuguGrp, gadaGeo, gadaGoldMat, 0, 5.95, 0);
    gadaMesh.name = 'tugu-gada-rujak-polo-sculpture';

    // Carved bronze-gold decorative relief bands & vertical fluted crown ribs on the Gada (#01!)
    for (const [ry, rad] of [[7.32, 0.59], [8.10, 0.77], [8.96, 0.97], [9.88, 1.18], [10.88, 1.38], [12.05, 1.44]]) {
      addMesh(tuguGrp, new THREE.TorusGeometry(rad, 0.08, 8, 48), gadaBronzeMat, 0, ry, 0, Math.PI / 2, 0, 0);
    }
    for (let fl = 0; fl < 12; fl++) {
      const a = (fl / 12) * Math.PI * 2;
      addMesh(
        tuguGrp,
        new THREE.BoxGeometry(0.11, 1.55, 0.18),
        gadaBronzeMat,
        Math.cos(a) * 1.42,
        11.65,
        Math.sin(a) * 1.42,
        0,
        -a,
        0
      );
    }

    // Outer roundabout curb (R = 21.50-23.10 m) is built as a smooth 48-seg ring in
    // district-builder.js; omit outer embankment guardrail so no segment clips w749670389.

    root.add(tuguGrp);
  }

  // =========================================================================
  // 3. JEMBATAN KALI BANJARAN (w189171478, [-1176.2,-33.7] -> [-1069.6,-17.1])
  //    Clean architectural enhancement around buildRiverBridges() deck:
  //    neutral concrete outer fascia, hammerhead river piers, abutment wing-walls,
  //    upper steel-grey tubular pedestrian guardrails, and bridge streetlamps.
  // =========================================================================
  {
    const ax = -1176.2, az = -33.7;
    const bx = -1069.6, bz = -17.1;
    const brLen = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / brLen;
    const uz = (bz - az) / brLen;
    const nx = -uz;
    const nz = ux;
    const brAng = -Math.atan2(bz - az, bx - ax);

    const brGrp = new THREE.Group();
    brGrp.name = 'landmark-jembatan-kali-banjaran';

    const halfW = 7.45; // sits cleanly outside buildRiverBridges 14.7 m deck (+/-7.35 m)

    // Stepped outer fascia beams + upper concrete coping along both bridge flanks
    const segs = 12;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const tm = (t0 + t1) * 0.5;
      const sl = brLen / segs;
      const mx = ax + (bx - ax) * tm;
      const mz = az + (bz - az) * tm;
      const y0 = sampler.getTerrainHeight(ax + (bx - ax) * t0, az + (bz - az) * t0);
      const y1 = sampler.getTerrainHeight(ax + (bx - ax) * t1, az + (bz - az) * t1);
      const ym = (y0 + y1) * 0.5;
      const pitch = Math.atan2(y1 - y0, sl);

      for (const side of [-1, 1]) {
        const fx = mx + nx * side * halfW;
        const fz = mz + nz * side * halfW;
        // Neutral architectural outer bridge fascia beam & parapet cap
        addMesh(brGrp, new THREE.BoxGeometry(sl + 0.15, 0.95, 0.34), concreteLightMat, fx, ym - 0.18, fz, 0, brAng, pitch);
        addMesh(brGrp, new THREE.BoxGeometry(sl + 0.15, 0.22, 0.52), concreteMat, fx, ym + 1.22, fz, 0, brAng, pitch);
        // Clean neutral steel-grey upper tubular pedestrian guardrails (two horizontal bars)
        addMesh(brGrp, new THREE.BoxGeometry(sl + 0.08, 0.08, 0.08), slateSteelMat, fx, ym + 1.66, fz, 0, brAng, pitch);
        addMesh(brGrp, new THREE.BoxGeometry(sl + 0.08, 0.06, 0.06), slateSteelMat, fx, ym + 1.44, fz, 0, brAng, pitch);
      }
    }

    // Rhythmic handrail stanchion posts + 6 pairs of bridge streetlamps
    const postCount = Math.round(brLen / 4.5);
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const py = sampler.getTerrainHeight(px, pz);
      for (const side of [-1, 1]) {
        const sx = px + nx * side * halfW;
        const sz = pz + nz * side * halfW;
        addMesh(brGrp, new THREE.BoxGeometry(0.11, 0.52, 0.11), slateSteelMat, sx, py + 1.46, sz, 0, brAng, 0);
        // Streetlamp poles every 4th post (6 balanced pairs across the 108 m bridge)
        if (i > 0 && i < postCount && i % 4 === 0) {
          addMesh(brGrp, new THREE.BoxGeometry(0.46, 0.55, 0.46), concreteMat, sx, py + 1.15, sz, 0, brAng, 0);
          addMesh(brGrp, new THREE.CylinderGeometry(0.09, 0.13, 5.4, 6), slateSteelMat, sx, py + 3.9, sz);
          const armX = sx - nx * side * 0.85;
          const armZ = sz - nz * side * 0.85;
          addMesh(brGrp, new THREE.BoxGeometry(0.12, 0.10, 1.7), slateSteelMat, (sx + armX) * 0.5, py + 6.55, (sz + armZ) * 0.5, 0, brAng, 0);
          addMesh(brGrp, new THREE.BoxGeometry(0.42, 0.14, 0.65), lampGlowMat, armX, py + 6.46, armZ, 0, brAng, 0);
        }
      }
    }

    // 4 concrete hammerhead river piers straddling Kali Banjaran (channel at t ≈ 0.367)
    for (const t of [0.22, 0.34, 0.47, 0.68]) {
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      const py = sampler.getTerrainHeight(px, pz);
      // Hammerhead concrete pier cap spanning under deck
      addMesh(brGrp, new THREE.BoxGeometry(1.5, 1.1, 13.6), concreteDarkMat, px, py - 1.05, pz, 0, brAng, 0);
      // Twin cylindrical concrete pier shafts descending 6.5 m into channel bed
      for (const off of [-4.2, 4.2]) {
        addMesh(brGrp, new THREE.CylinderGeometry(0.75, 0.88, 6.8, 10), concreteMat, px + nx * off, py - 4.7, pz + nz * off);
      }
    }

    // Concrete abutment wing-walls cleanly anchoring west & east bridge ends
    for (const [t, dirSign] of [[0.0, -1], [1.0, 1]]) {
      const ex = ax + (bx - ax) * t;
      const ez = az + (bz - az) * t;
      const ey = sampler.getTerrainHeight(ex, ez);
      for (const side of [-1, 1]) {
        const wx = ex + nx * side * (halfW + 0.35) + ux * dirSign * 1.4;
        const wz = ez + nz * side * (halfW + 0.35) + uz * dirSign * 1.4;
        addMesh(brGrp, new THREE.BoxGeometry(3.2, 2.8, 0.65), concreteDarkMat, wx, ey - 0.1, wz, 0, brAng, 0);
      }
    }

    root.add(brGrp);
  }

  // =========================================================================
  // 3B. JEMBATAN SORJEM (w190006884, Jl. Pemuda over Kali Banjaran w189808494)
  //     Clean enhancement AROUND buildRiverBridges() 11.7 m deck (zero z-fighting):
  //     outer fascia, underside girders, twin guardrails, 2 piers straddling the
  //     active river crossing (t ≈ 0.647), abutments, and 3D plaque ("17-8-1967";
  //     suspicious "+390 M" deliberately omitted as unverified).
  //     Warung layout & truss/arch underside remain UNKNOWN (no fabrication).
  // =========================================================================
  {
    const ax = -1250.0, az = -581.5;
    const bx = -1212.9, bz = -598.1;
    const brLen = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / brLen;
    const uz = (bz - az) / brLen;
    const nx = -uz;
    const nz = ux;
    const brAng = -Math.atan2(bz - az, bx - ax);

    const sjGrp = new THREE.Group();
    sjGrp.name = 'landmark-jembatan-sorjem';
    const halfW = 6.02; // sits cleanly outside buildRiverBridges 11.7 m deck (+/-5.85 m)
    const segs = 6;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs, tm = (t0 + t1) * 0.5;
      const sl = brLen / segs;
      const mx = ax + (bx - ax) * tm, mz = az + (bz - az) * tm;
      const y0 = sampler.getTerrainHeight(ax + (bx - ax) * t0, az + (bz - az) * t0);
      const y1 = sampler.getTerrainHeight(ax + (bx - ax) * t1, az + (bz - az) * t1);
      const ym = (y0 + y1) * 0.5;
      const pitch = Math.atan2(y1 - y0, sl);
      for (const side of [-1, 1]) {
        const fx = mx + nx * side * halfW, fz = mz + nz * side * halfW;
        addMesh(sjGrp, new THREE.BoxGeometry(sl + 0.12, 0.78, 0.30), concreteLightMat, fx, ym - 0.16, fz, 0, brAng, pitch);
        addMesh(sjGrp, new THREE.BoxGeometry(sl + 0.12, 0.20, 0.44), concreteMat, fx, ym + 1.22, fz, 0, brAng, pitch);
        addMesh(sjGrp, new THREE.BoxGeometry(sl + 0.06, 0.07, 0.07), slateSteelMat, fx, ym + 1.66, fz, 0, brAng, pitch);
        addMesh(sjGrp, new THREE.BoxGeometry(sl + 0.06, 0.05, 0.05), slateSteelMat, fx, ym + 1.44, fz, 0, brAng, pitch);
      }
      // 4 underside concrete girder beams spanning below deck
      for (const gOff of [-4.2, -1.4, 1.4, 4.2]) {
        addMesh(sjGrp, new THREE.BoxGeometry(sl + 0.1, 0.65, 0.38), concreteDarkMat, mx + nx * gOff, ym - 0.72, mz + nz * gOff, 0, brAng, pitch);
      }
    }

    const postCount = Math.round(brLen / 4.5);
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      const py = sampler.getTerrainHeight(px, pz);
      for (const side of [-1, 1]) {
        addMesh(sjGrp, new THREE.BoxGeometry(0.10, 0.50, 0.10), slateSteelMat, px + nx * side * halfW, py + 1.45, pz + nz * side * halfW, 0, brAng, 0);
      }
    }

    // 2 slim concrete piers straddling Kali Banjaran flow (channel crosses at t ≈ 0.647)
    for (const t of [0.28, 0.88]) {
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      const py = sampler.getTerrainHeight(px, pz);
      addMesh(sjGrp, new THREE.BoxGeometry(1.1, 0.9, 10.6), concreteDarkMat, px, py - 1.15, pz, 0, brAng, 0);
      for (const off of [-3.4, 3.4]) {
        addMesh(sjGrp, new THREE.CylinderGeometry(0.55, 0.65, 5.2, 8), concreteMat, px + nx * off, py - 4.1, pz + nz * off);
      }
    }

    // Concrete abutment wing-walls at both bridge ends
    for (const [t, dirSign] of [[0.0, -1], [1.0, 1]]) {
      const ex = ax + (bx - ax) * t, ez = az + (bz - az) * t;
      const ey = sampler.getTerrainHeight(ex, ez);
      for (const side of [-1, 1]) {
        addMesh(sjGrp, new THREE.BoxGeometry(2.2, 2.2, 0.52), concreteDarkMat,
          ex + nx * side * (halfW + 0.25) + ux * dirSign * 0.9, ey - 0.1, ez + nz * side * (halfW + 0.25) + uz * dirSign * 0.9, 0, brAng, 0);
      }
    }

    // 3D relief plaque on west parapet end-post (17-8-1967 historical inscription; no "+390 M")
    const ey0 = sampler.getTerrainHeight(ax, az);
    const plaque = new THREE.Group();
    plaque.name = 'jembatan-sorjem-plaque';
    plaque.position.set(ax + nx * halfW - ux * 0.4, ey0 + 1.12, az + nz * halfW - uz * 0.4);
    plaque.rotation.y = brAng - Math.PI / 2;
    addMesh(plaque, new THREE.BoxGeometry(1.45, 0.72, 0.28), concreteDarkMat, 0, 0.36, 0);
    const l1 = make3DChannelSign('JEMBATAN SORJEM', 0.085, 0.025, concreteLightMat);
    l1.position.set(0, 0.44, 0.16);
    plaque.add(l1);
    const l2 = make3DChannelSign('17-8-1967', 0.085, 0.025, concreteLightMat);
    l2.position.set(0, 0.20, 0.16);
    plaque.add(l2);
    sjGrp.add(plaque);

    root.add(sjGrp);
  }

  // =========================================================================
  // 4. UNDERPASS JENDERAL SOEDIRMAN (w749670387/w749670388, x=-1328..-1307, z=180..192)
  //    Shared exact 11-point centerline & 9.2 m cut / -6.0 m depth contract (#26/#28):
  //    - Precast Multiblock concrete retaining walls (inner +/-8.8 m, outer +/-9.8 m,
  //      top coping +/-8.65..10.3 m cleanly overlapping the 9.2 m terrain cut rim!).
  //    - Subtle recessed architectural concrete relief bays (neutral concrete grey —
  //      ZERO unverified bright paint or flat portrait stickers per #25!).
  //    - Top steel safety railings, sunken inner walkways, central Jersey median.
  //    - Concrete box tunnel (21.5 m long, 5.0 m clear headroom, 1.0 m top slab beneath
  //      active Cirebon-Kroya rails w1218571677/w1218571678) + east/west portals w/
  //      clean neutral 3D channel "UNDERPASS JENDERAL SOEDIRMAN" lettering.
  //    - 4.2 m height-limiter portal gantries on BOTH east & west approaches (#25!).
  //    - Warm LED tunnel ceiling fixtures & approach streetlamps.
  // =========================================================================
  {
    const upGrp = new THREE.Group();
    upGrp.name = 'landmark-underpass-jenderal-soedirman';

    // Photo-verified palette (DJKN Kemenkeu 2021; Telkom University Purwokerto Okt 2025):
    // dark-grey concrete portal, orange name lettering, green retaining-wall panels with
    // red/gold tree-of-life + gold Soedirman portrait reliefs, yellow-black height gantry.
    const upPortalDarkMat = new THREE.MeshStandardMaterial({ color: '#3d4145', roughness: 0.88 });
    const upOrangeSignMat = new THREE.MeshStandardMaterial({ color: '#f2760a', roughness: 0.42, emissive: '#7a3400', emissiveIntensity: 0.18 });
    const upWallGreenMat = new THREE.MeshStandardMaterial({ color: '#245c3f', roughness: 0.84, side: THREE.DoubleSide });
    const upPanelGreenMat = new THREE.MeshStandardMaterial({ color: '#1d6b45', roughness: 0.78 });
    const upPanelRedMat = new THREE.MeshStandardMaterial({ color: '#8e2f26', roughness: 0.78 });
    const upYellowMat = new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.55 });
    const upBlackMat = new THREE.MeshStandardMaterial({ color: '#191b1d', roughness: 0.7 });
    const upWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.6 });
    const upShrubMat = new THREE.MeshStandardMaterial({ color: '#2e7d46', roughness: 0.9 });

    // Dense resampled spine (~6 m intervals) for razor-smooth curved retaining walls, coping & median
    const samples = [];
    for (let i = 0; i < UNDERPASS_TRENCH_SPINE.length - 1; i++) {
      const a = UNDERPASS_TRENCH_SPINE[i];
      const b = UNDERPASS_TRENCH_SPINE[i + 1];
      const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const steps = Math.max(2, Math.ceil(segLen / 5.5));
      const s0 = UNDERPASS_CUM_DIST[i];
      const s1 = UNDERPASS_CUM_DIST[i + 1];
      for (let st = 0; st < steps; st++) {
        const t = st / steps;
        const x = a[0] + (b[0] - a[0]) * t;
        const z = a[1] + (b[1] - a[1]) * t;
        const s = s0 + (s1 - s0) * t;
        samples.push({ x, z, s, depth: underpassDepthAtArcS(s) });
      }
    }
    const lastPt = UNDERPASS_TRENCH_SPINE[UNDERPASS_TRENCH_SPINE.length - 1];
    samples.push({ x: lastPt[0], z: lastPt[1], s: UNDERPASS_TOTAL_S, depth: 0 });

    // Compute smooth tangents & unit normals along resampled spine
    for (let i = 0; i < samples.length; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      samples[i].tx = dx / len;
      samples[i].tz = dz / len;
      samples[i].nx = -dz / len;
      samples[i].nz = dx / len;
      samples[i].groundY = sampler.getTerrainHeight(samples[i].x, samples[i].z);
    }

    // Build merged curved concrete geometry for retaining walls, coping cap, sidewalks & median
    const wallPos = [], wallNorm = [], wallUv = [];
    const capPos = [], capNorm = [], capUv = [];
    const walkPos = [], walkNorm = [], walkUv = [];
    const medPos = [], medNorm = [], medUv = [];
    const railPos = [], railNorm = [];

    const innerWallHW = 8.8;
    const outerWallHW = 9.95; // overlaps 9.2 m terrain cut by 0.75 m
    const capOuterHW = 10.45; // top parapet coping lip overlaps cut by 1.25 m -> ZERO gap!
    const walkInnerHW = 7.75;
    const medHW = 0.42;

    for (let i = 0; i < samples.length - 1; i++) {
      const p0 = samples[i];
      const p1 = samples[i + 1];
      const ds = p1.s - p0.s;
      const u0 = p0.s / 6.0;
      const u1 = p1.s / 6.0;

      // Ground & sunken floor elevations at endpoints
      const floor0 = p0.groundY - p0.depth;
      const floor1 = p1.groundY - p1.depth;
      const isBoxSeg = p0.s >= UNDERPASS_EAST_PORTAL_S - 0.5 && p1.s <= UNDERPASS_WEST_PORTAL_S + 0.5;

      for (const side of [-1, 1]) {
        const g0 = sampler.getTerrainHeight(p0.x + p0.nx * side * outerWallHW, p0.z + p0.nz * side * outerWallHW);
        const g1 = sampler.getTerrainHeight(p1.x + p1.nx * side * outerWallHW, p1.z + p1.nz * side * outerWallHW);
        const top0 = Math.max(g0, p0.groundY) + 0.34;
        const top1 = Math.max(g1, p1.groundY) + 0.34;
        const bot0 = floor0 - 0.65;
        const bot1 = floor1 - 0.65;

        const ix0 = p0.x + p0.nx * side * innerWallHW, iz0 = p0.z + p0.nz * side * innerWallHW;
        const ix1 = p1.x + p1.nx * side * innerWallHW, iz1 = p1.z + p1.nz * side * innerWallHW;
        const ox0 = p0.x + p0.nx * side * capOuterHW, oz0 = p0.z + p0.nz * side * capOuterHW;
        const ox1 = p1.x + p1.nx * side * capOuterHW, oz1 = p1.z + p1.nz * side * capOuterHW;

        // Inner vertical precast retaining wall face (facing inward toward carriageway)
        if (side > 0) {
          pushQuadBuf(wallPos, wallNorm, wallUv, [ix0, bot0, iz0], [ix1, bot1, iz1], [ix1, top1, iz1], [ix0, top0, iz0], u0, u1, 0, 1);
          pushQuadBuf(capPos, capNorm, capUv, [ix0, top0, iz0], [ix1, top1, iz1], [ox1, top1, oz1], [ox0, top0, oz0], u0, u1, 0, 1);
          pushQuadBuf(wallPos, wallNorm, wallUv, [ox0, top0, oz0], [ox1, top1, oz1], [ox1, g1 - 1.2, oz1], [ox0, g0 - 1.2, oz0], u0, u1, 0, 1);
        } else {
          pushQuadBuf(wallPos, wallNorm, wallUv, [ix1, bot1, iz1], [ix0, bot0, iz0], [ix0, top0, iz0], [ix1, top1, iz1], u0, u1, 0, 1);
          pushQuadBuf(capPos, capNorm, capUv, [ix1, top1, iz1], [ix0, top0, iz0], [ox0, top0, oz0], [ox1, top1, oz1], u0, u1, 0, 1);
          pushQuadBuf(wallPos, wallNorm, wallUv, [ox1, top1, oz1], [ox0, top0, oz0], [ox0, g0 - 1.2, oz0], [ox1, g1 - 1.2, oz1], u0, u1, 0, 1);
        }

        // Sunken inner concrete walkway curb along bottom of retaining wall
        const wx0 = p0.x + p0.nx * side * walkInnerHW, wz0 = p0.z + p0.nz * side * walkInnerHW;
        const wx1 = p1.x + p1.nx * side * walkInnerHW, wz1 = p1.z + p1.nz * side * walkInnerHW;
        const wyTop0 = floor0 + 0.56, wyTop1 = floor1 + 0.56;
        const wyBot0 = floor0 + 0.05, wyBot1 = floor1 + 0.05;
        if (side > 0) {
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx0, wyTop0, wz0], [wx1, wyTop1, wz1], [ix1, wyTop1, iz1], [ix0, wyTop0, iz0], u0, u1, 0, 1);
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx0, wyBot0, wz0], [wx1, wyBot1, wz1], [wx1, wyTop1, wz1], [wx0, wyTop0, wz0], u0, u1, 0, 1);
        } else {
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx1, wyTop1, wz1], [wx0, wyTop0, wz0], [ix0, wyTop0, iz0], [ix1, wyTop1, iz1], u0, u1, 0, 1);
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx1, wyBot1, wz1], [wx0, wyBot0, wz0], [wx0, wyTop0, wz0], [wx1, wyTop1, wz1], u0, u1, 0, 1);
        }

        // Continuous neutral steel top guardrail along open-cut ramp walls (not across rail deck!)
        if (!isBoxSeg && (p0.depth > 0.35 || p1.depth > 0.35)) {
          const rx0 = p0.x + p0.nx * side * (innerWallHW + 0.35);
          const rz0 = p0.z + p0.nz * side * (innerWallHW + 0.35);
          const rx1 = p1.x + p1.nx * side * (innerWallHW + 0.35);
          const rz1 = p1.z + p1.nz * side * (innerWallHW + 0.35);
          const rBarH = 0.09;
          for (const hOff of [0.58, 1.02]) {
            pushQuadBuf(
              railPos, railNorm, null,
              [rx0, top0 + hOff - rBarH, rz0], [rx1, top1 + hOff - rBarH, rz1],
              [rx1, top1 + hOff + rBarH, rz1], [rx0, top0 + hOff + rBarH, rz0]
            );
            pushQuadBuf(
              railPos, railNorm, null,
              [rx1, top1 + hOff - rBarH, rz1], [rx0, top0 + hOff - rBarH, rz0],
              [rx0, top0 + hOff + rBarH, rz0], [rx1, top1 + hOff + rBarH, rz1]
            );
          }
        }
      }

      // Central concrete Jersey median barrier separating the two one-way lanes
      if (p0.depth > 0.25 || p1.depth > 0.25) {
        const ml0x = p0.x + p0.nx * medHW, ml0z = p0.z + p0.nz * medHW;
        const ml1x = p1.x + p1.nx * medHW, ml1z = p1.z + p1.nz * medHW;
        const mr0x = p0.x - p0.nx * medHW, mr0z = p0.z - p0.nz * medHW;
        const mr1x = p1.x - p1.nx * medHW, mr1z = p1.z - p1.nz * medHW;
        const mb0 = floor0 + 0.10, mb1 = floor1 + 0.10;
        const mt0 = floor0 + 0.96, mt1 = floor1 + 0.96;
        pushQuadBuf(medPos, medNorm, medUv, [ml0x, mt0, ml0z], [ml1x, mt1, ml1z], [mr1x, mt1, mr1z], [mr0x, mt0, mr0z], u0, u1, 0, 1);
        pushQuadBuf(medPos, medNorm, medUv, [ml0x, mb0, ml0z], [ml1x, mb1, ml1z], [ml1x, mt1, ml1z], [ml0x, mt0, ml0z], u0, u1, 0, 1);
        pushQuadBuf(medPos, medNorm, medUv, [mr1x, mb1, mr1z], [mr0x, mb0, mr0z], [mr0x, mt0, mr0z], [mr1x, mt1, mr1z], u0, u1, 0, 1);
      }
      void ds;
    }

    upGrp.add(buildBufMesh(wallPos, wallNorm, wallUv, upWallGreenMat, 'underpass-retaining-walls', true));
    upGrp.add(buildBufMesh(capPos, capNorm, capUv, concreteLightMat, 'underpass-top-coping', true));
    upGrp.add(buildBufMesh(walkPos, walkNorm, walkUv, concreteLightMat, 'underpass-sunken-walkways', true));
    upGrp.add(buildBufMesh(medPos, medNorm, medUv, concreteLightMat, 'underpass-central-median', true));
    if (railPos.length > 0) {
      const railMatDouble = new THREE.MeshStandardMaterial({
        color: '#505962',
        roughness: 0.52,
        metalness: 0.42,
        side: THREE.DoubleSide,
      });
      upGrp.add(buildBufMesh(railPos, railNorm, null, railMatDouble, 'underpass-top-railings', true));
    }

    // Rhythmic vertical guardrail stanchions, recessed precast Multiblock concrete relief panels,
    // and warm LED approach streetlamp posts along the open-cut ramp walls
    for (let i = 1; i < samples.length - 1; i++) {
      const p = samples[i];
      const isBox = p.s >= UNDERPASS_EAST_PORTAL_S - 1.5 && p.s <= UNDERPASS_WEST_PORTAL_S + 1.5;
      if (isBox || p.depth < 0.55) continue;
      const segAng = -Math.atan2(p.tz, p.tx);
      const wallH = p.depth + 0.25;

      for (const side of [-1, 1]) {
        const topY = Math.max(
          sampler.getTerrainHeight(p.x + p.nx * side * outerWallHW, p.z + p.nz * side * outerWallHW),
          p.groundY
        ) + 0.34;
        // Top railing vertical post
        const rx = p.x + p.nx * side * (innerWallHW + 0.35);
        const rz = p.z + p.nz * side * (innerWallHW + 0.35);
        addMesh(upGrp, new THREE.BoxGeometry(0.11, 1.12, 0.11), slateSteelMat, rx, topY + 0.56, rz, 0, segAng, 0);

        // Subtle recessed precast Multiblock concrete relief panel & architectural vertical pilaster
        // on exposed retaining wall where depth >= 2.2 m (neutral architectural concrete only per #25!)
        if (p.depth >= 2.2) {
          const px = p.x + p.nx * side * (innerWallHW - 0.14);
          const pz = p.z + p.nz * side * (innerWallHW - 0.14);
          const midY = (p.groundY - p.depth) + Math.min(wallH * 0.54, 2.8);
          addMesh(upGrp, new THREE.BoxGeometry(0.45, Math.min(wallH - 0.4, 4.6), 0.32), concreteLightMat, px, midY, pz, 0, segAng, 0);
          if (i % 2 === 0) {
            const relH = Math.min(2.6, wallH - 1.2);
            if (relH > 0.7) {
              // Gold-trimmed green/red relief panel; alternating tree-of-life and
              // gold Soedirman portrait relief, all procedural geometry (no photo texture).
              const portrait = (i / 2) % 2 === 0;
              addMesh(upGrp, new THREE.BoxGeometry(3.6, relH, 0.22), goldAccentMat, px, midY + 0.15, pz, 0, segAng, 0);
              addMesh(upGrp, new THREE.BoxGeometry(3.34, relH - 0.26, 0.26), portrait ? upPanelRedMat : upPanelGreenMat, px, midY + 0.15, pz, 0, segAng, 0);
              const ox = p.x + p.nx * side * (innerWallHW - 0.42);
              const oz = p.z + p.nz * side * (innerWallHW - 0.42);
              const oy = midY + 0.15;
              if (portrait) {
                const head = addMesh(upGrp, new THREE.SphereGeometry(0.42, 10, 8), goldAccentMat, ox, oy + relH * 0.18, oz, 0, segAng, 0);
                head.scale.set(0.82, 1.12, 0.38);
                addMesh(upGrp, new THREE.BoxGeometry(0.95, 0.16, 0.3), goldAccentMat, ox, oy + relH * 0.42, oz, 0, segAng, 0);
                addMesh(upGrp, new THREE.BoxGeometry(1.5, relH * 0.34, 0.3), goldAccentMat, ox, oy - relH * 0.3, oz, 0, segAng, 0);
              } else {
                addMesh(upGrp, new THREE.BoxGeometry(0.2, relH * 0.62, 0.3), upPanelRedMat, ox, oy - relH * 0.12, oz, 0, segAng, 0);
                for (const [dx, dy, r] of [[0, 0.34, 0.62], [-0.62, 0.14, 0.44], [0.62, 0.14, 0.44], [-0.34, -0.02, 0.36], [0.34, -0.02, 0.36]]) {
                  const cx = ox + p.tx * dx;
                  const cz = oz + p.tz * dx;
                  const blob = addMesh(upGrp, new THREE.SphereGeometry(r, 9, 7), (dx === 0 ? goldAccentMat : upPanelRedMat), cx, oy + relH * dy, cz, 0, segAng, 0);
                  blob.scale.set(1, 1, 0.34);
                }
              }
            }
          }
        }

        // Approach streetlamp posts every 3rd station along ramp top coping
        if (i % 3 === 0) {
          const lx = p.x + p.nx * side * (innerWallHW + 0.85);
          const lz = p.z + p.nz * side * (innerWallHW + 0.85);
          addMesh(upGrp, new THREE.CylinderGeometry(0.08, 0.12, 5.2, 6), slateSteelMat, lx, topY + 2.6, lz);
          const ax = lx - p.nx * side * 0.95;
          const az = lz - p.nz * side * 0.95;
          addMesh(upGrp, new THREE.BoxGeometry(0.11, 0.10, 1.85), slateSteelMat, (lx + ax) * 0.5, topY + 5.15, (lz + az) * 0.5, 0, segAng, 0);
          addMesh(upGrp, new THREE.BoxGeometry(0.45, 0.14, 0.72), lampGlowMat, ax, topY + 5.06, az, 0, segAng, 0);
        }
      }
    }

    // Black-white median kerb blocks, small planters and yellow direction chevrons
    for (let i = 1; i < samples.length - 1; i++) {
      const p = samples[i];
      if (p.depth < 0.4) continue;
      const segAng = -Math.atan2(p.tz, p.tx);
      const floorY = p.groundY - p.depth;
      for (const side of [-1, 1]) {
        const kx = p.x + p.nx * side * 0.52;
        const kz = p.z + p.nz * side * 0.52;
        addMesh(upGrp, new THREE.BoxGeometry(2.6, 0.34, 0.2), i % 2 ? upBlackMat : upWhiteMat, kx, floorY + 0.62, kz, 0, segAng, 0);
      }
      if (i % 3 === 0) {
        addMesh(upGrp, new THREE.BoxGeometry(1.7, 0.42, 0.78), concreteDarkMat, p.x, floorY + 1.16, p.z, 0, segAng, 0);
        const shrub = addMesh(upGrp, new THREE.SphereGeometry(0.62, 9, 7), upShrubMat, p.x, floorY + 1.62, p.z, 0, segAng, 0);
        shrub.scale.set(1.5, 0.62, 0.72);
      }
      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const lx = p.x + p.nx * side * 4.1;
          const lz = p.z + p.nz * side * 4.1;
          const dir = side > 0 ? 1 : -1;
          for (const wing of [-1, 1]) {
            const wx = lx + p.tx * dir * 0.1 + p.nx * wing * 0.55;
            const wz = lz + p.tz * dir * 0.1 + p.nz * wing * 0.55;
            addMesh(upGrp, new THREE.BoxGeometry(1.5, 0.05, 0.34), upYellowMat, wx, floorY + 0.4, wz, 0, segAng + dir * wing * 0.62, 0);
          }
        }
      }
    }

    // -----------------------------------------------------------------------
    // (4B) Concrete Box Tunnel (East Portal -> West Portal) & Overhead Railway Bridge
    //      Spans x = -1307.2..-1328.1, z ≈ 186.3 beneath active rails w1218571677/w1218571678.
    //      Top deck at groundY + 0.14 m cleanly supports rails (groundY + 0.28..0.38 m);
    //      1.0 m thick top structural slab leaves ~5.0 m clear headroom down to floor (-6.0 m)!
    // -----------------------------------------------------------------------
    {
      const ep = UNDERPASS_TRENCH_SPINE[4]; // [-1307.2, 187.6]
      const wp = UNDERPASS_TRENCH_SPINE[6]; // [-1328.1, 185.1]
      const bx = (ep[0] + wp[0]) * 0.5;
      const bz = (ep[1] + wp[1]) * 0.5;
      const boxLen = Math.hypot(wp[0] - ep[0], wp[1] - ep[1]) + 1.8; // ~22.8 m
      const boxAng = -Math.atan2(wp[1] - ep[1], wp[0] - ep[0]);
      const boxGroundY = sampler.getTerrainHeight(bx, bz);

      const boxGrp = new THREE.Group();
      boxGrp.name = 'underpass-concrete-box-and-rail-bridge';
      boxGrp.position.set(bx, boxGroundY, bz);
      boxGrp.rotation.y = boxAng;

      // Reinforced concrete box top deck / railway bridge slab (thickness 1.0 m, top at +0.14 m!)
      const { deckTop, deckThickness } = UNDERPASS_LEVELS;
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, deckThickness, 21.0), concreteMat, 0, deckTop - deckThickness / 2, 0);
      // Heavy outer box structural side walls flanking the tunnel
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, 6.2, 1.35), concreteDarkMat, 0, -3.1, -9.6);
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, 6.2, 1.35), concreteDarkMat, 0, -3.1, 9.6);
      // Central structural concrete box divider pier separating north & south carriageways
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen - 0.8, 5.2, 0.92), concreteLightMat, 0, -3.45, 0);

      // Steel-grey railway bridge ballast containment parapets flanking twin overhead tracks
      // Twin tracks cross perpendicular (along local Z, centered around local X = -0.5..+2.0)
      for (const railSideX of [-9.2, 9.2]) {
        addMesh(boxGrp, new THREE.BoxGeometry(0.55, 1.15, 21.2), slateSteelMat, railSideX, 0.72, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(0.72, 0.18, 21.4), concreteLightMat, railSideX, 1.34, 0);
      }

      // Warm LED tunnel ceiling lighting strips in BOTH carriageways
      for (const czOff of [-4.4, 4.4]) {
        for (const cxOff of [-7.0, 0.0, 7.0]) {
          addMesh(boxGrp, new THREE.BoxGeometry(3.4, 0.14, 0.42), lampGlowMat, cxOff, -0.94, czOff);
        }
      }

      // East & West Concrete Portal Frames + Neutral 3D "UNDERPASS JENDERAL SOEDIRMAN" Lettering
      // (Verified text from Sep 2025 repaint; neutral off-white/slate palette since paint color is UNKNOWN)
      for (const endSign of [-1, 1]) {
        const px = endSign * (boxLen * 0.5);
        // Dark-grey concrete portal fascia (photo-verified) with orange 3D name
        // lettering and three official emblems below it above the tunnel mouth.
        addMesh(boxGrp, new THREE.BoxGeometry(1.15, 2.9, 21.4), upPortalDarkMat, px, 0.35, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(1.35, 0.24, 21.8), goldAccentMat, px, 1.86, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(1.25, 6.4, 1.45), upPortalDarkMat, px, -3.05, -9.6);
        addMesh(boxGrp, new THREE.BoxGeometry(1.25, 6.4, 1.45), upPortalDarkMat, px, -3.05, 9.6);
        const signMesh = make3DChannelSign('UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO', 0.44, 0.18, upOrangeSignMat, upPortalDarkMat);
        signMesh.name = 'underpass-portal-name-sign';
        signMesh.position.set(px + endSign * 0.62, 0.62, 0);
        signMesh.rotation.y = endSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        boxGrp.add(signMesh);
        const emblemMats = [goldAccentMat, upPanelRedMat, upPanelGreenMat];
        emblemMats.forEach((mat, ei) => {
          const ez = (ei - 1) * 2.3;
          const disc = addMesh(boxGrp, new THREE.CylinderGeometry(0.52, 0.52, 0.22, 20), mat, px + endSign * 0.68, -0.28, ez, 0, 0, Math.PI / 2);
          disc.name = 'underpass-portal-emblem';
          addMesh(boxGrp, new THREE.CylinderGeometry(0.3, 0.3, 0.28, 16), upWhiteMat, px + endSign * 0.7, -0.28, ez, 0, 0, Math.PI / 2);
        });
      }

      upGrp.add(boxGrp);
    }

    // -----------------------------------------------------------------------
    // (4C) 4.2 m Height-Limiter Portal Gantries on BOTH East & West Approaches (#25!)
    //      Clean neutral galvanized steel gantries spanning wall-to-wall with
    //      4.2 m clear vertical clearance above the sunken road surface!
    // -----------------------------------------------------------------------
    const placeHeightGantry = (sampleIdx) => {
      const p = samples[sampleIdx];
      if (!p) return;
      const gAng = -Math.atan2(p.tz, p.tx);
      const floorY = p.groundY - p.depth + 0.34;
      const gGrp = new THREE.Group();
      gGrp.position.set(p.x, floorY, p.z);
      gGrp.rotation.y = gAng;

      const spanW = 16.4;
      const clearH = 4.25;
      gGrp.name = 'underpass-height-gantry-4-2m';
      // Yellow-black striped columns and crossbeam (photo-verified)
      for (const colZ of [-spanW * 0.5, spanW * 0.5]) {
        for (let band = 0; band < 6; band++) {
          addMesh(gGrp, new THREE.BoxGeometry(0.42, (clearH + 1.0) / 6, 0.42), band % 2 ? upBlackMat : upYellowMat, 0, ((band + 0.5) * (clearH + 1.0)) / 6, colZ);
        }
      }
      const stripeN = 14;
      for (let si = 0; si < stripeN; si++) {
        const sz = -spanW * 0.5 + ((si + 0.5) * spanW) / stripeN;
        addMesh(gGrp, new THREE.BoxGeometry(0.5, 0.62, spanW / stripeN + 0.02), si % 2 ? upBlackMat : upYellowMat, 0, clearH + 0.72, sz);
      }
      addMesh(gGrp, new THREE.BoxGeometry(0.24, 0.22, spanW - 0.8), upYellowMat, 0, clearH + 0.12, 0);
      // Hanging lamps under the limiter bar
      for (const hz of [-5.2, -1.8, 1.8, 5.2]) {
        addMesh(gGrp, new THREE.BoxGeometry(0.08, 0.42, 0.08), upBlackMat, 0, clearH + 0.36, hz);
        addMesh(gGrp, new THREE.BoxGeometry(0.42, 0.16, 0.66), lampGlowMat, 0, clearH + 0.08, hz);
      }
      // Round 4.2 m height-limit sign facing both approaches
      for (const faceSign of [-1, 1]) {
        const disc = addMesh(gGrp, new THREE.CylinderGeometry(0.78, 0.78, 0.12, 24), upWhiteMat, faceSign * 0.34, clearH + 0.72, 0, 0, 0, Math.PI / 2);
        disc.name = 'underpass-height-sign-4-2m';
        addMesh(gGrp, new THREE.TorusGeometry(0.66, 0.1, 8, 24), exitRedMat, faceSign * 0.42, clearH + 0.72, 0, 0, Math.PI / 2, 0);
        const badge = make3DChannelSign('4.2M', 0.34, 0.08, upBlackMat);
        badge.position.set(faceSign * 0.46, clearH + 0.55, 0);
        badge.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        gGrp.add(badge);
      }

      upGrp.add(gGrp);
    };

    // East approach gantry (around x ≈ -1278, z ≈ 190) & West approach gantry (around x ≈ -1346, z ≈ 179)
    const eastGantryIdx = samples.findIndex((p) => p.s >= UNDERPASS_EAST_PORTAL_S * 0.56);
    const westGantryIdx = samples.findIndex((p) => p.s >= UNDERPASS_WEST_PORTAL_S + (UNDERPASS_TOTAL_S - UNDERPASS_WEST_PORTAL_S) * 0.34);
    if (eastGantryIdx > 0) placeHeightGantry(eastGantryIdx);
    if (westGantryIdx > 0) placeHeightGantry(westGantryIdx);

    root.add(upGrp);
  }

  function setDuskGlow(intensity) {
    const t = clamp(intensity || 0, 0, 1);
    lampGlowMat.emissiveIntensity = 0.16 + t * 1.15;
    signWhiteFrontMat.emissiveIntensity = 0.08 + t * 0.48;
    exitRedMat.emissiveIntensity = 0.08 + t * 0.55;
  }

  return { group: root, setDuskGlow };
}
