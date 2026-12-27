import * as THREE from 'three';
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
 *   1. Stasiun Purwokerto (operating complex only — matching all 5 station photos
 *      #03, #04, #05, #06, #07 in bahan/stasiun-tugu/ + OSM footprints):
 *      - Main white/cream station building (w190400100 + w1573340747 + east concourse)
 *        with dark batu kali plinth, columned porch, cantilevered grey eave canopy,
 *        recessed >=0.55 m 3D windows/doors, low-pitched ribbed grey metal roof,
 *        and dark blue-black photovoltaic solar panel arrays (NO red clay tiles!).
 *      - Long ~265 m ribbed light-grey metal overcapping canopy (w1573340746) spanning
 *        active tracks 1-5 with raised 1.0 m concrete platforms, yellow tactile edges,
 *        steel H-columns, roof trusses, and ridge skylight/vent strips.
 *      - Hall Timur (w867542859) with dark charcoal roof, warm brown eaves, gold-trimmed
 *        arched entrance, and curved white entry canopy.
 *      - TWO bridges: (a) North Glass Skybridge (w874773228) over Jl. Stasiun access
 *        drive with grounded lift/escalator cores; (b) South Covered Footbridge
 *        (w1573340772) spanning active tracks to Pintu Barat (w1573340770).
 *      - Jl. Kober 3D "KAI Purwokerto" monument sign (cobalt-blue + orange KAI + 3D
 *        white-front/cobalt-blue-side Purwokerto) atop river-stone masonry wall +
 *        black-yellow curb + white gable annex behind (#06).
 *      - Gerbang Timur Jl. Kober (#07): flat silver-grey ACP canopy on two grey stone
 *        piers w/ dark timber slats, central guard/boom island, tall curved-top navy-blue
 *        KAI pylon totem, dark-green iron fence w/ white spear finials, and Masjid Al Ikhlas
 *        mushola (w255666186) with traditional two-tiered terracotta red clay-tile roof.
 *      - Jl. Pemuda east iron picket fence with concrete globe-finial pillars, interior
 *        asphalt parking lot, and lush roadside trees (#05).
 *      - Jl. Stasiun Exit Gate (#04): grey concrete portal arch with bold RED 3D
 *        "PINTU KELUAR" channel letters, long green-teal procedural wave/foliage mural
 *        wall, overhanging shade tree, motorcycle parking bay, and orange-white water
 *        barrier mini-roundabout.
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

  // =========================================================================
  // 1. STASIUN PURWOKERTO (Operating Complex Only — Photos #03..#07)
  // =========================================================================
  {
    const mainRing = getShapeRing(bespokeShapes, 'w190400100');
    const hallRing = getShapeRing(bespokeShapes, 'w867542859');
    const skyRing = getShapeRing(bespokeShapes, 'w874773228');
    const westRing = getShapeRing(bespokeShapes, 'w1573340770');
    const northWingRing = getPbRing('w1573340747');
    const musholaRing = getPbRing('w255666186');

    const baseY = sampler.getTerrainHeight(-1376.8, -547.4);
    const groundY = baseY + 0.36;
    const railAng = 0.136; // exact OSM track alignment (+7.8 deg: +Z -> +X)

    const stGrp = new THREE.Group();
    stGrp.name = 'landmark-stasiun-purwokerto';

    // -----------------------------------------------------------------------
    // (1A) Main Station Building (w190400100 + w1573340747 + south concourse)
    //      Photo #05: crisp white wall, ~1.1 m dark batu kali plinth, columned
    //      east porch, grey cantilevered eave canopy, recessed >=0.55 m 3D windows
    //      & AC condensers, LOW-PITCHED RIBBED GREY METAL ROOF + SOLAR PANELS!
    // -----------------------------------------------------------------------
    const mainMin = minTerrainAlongRing(mainRing, sampler);
    const mainBody = extrudePolygonMesh(mainRing, mainMin.minY - 1.2, (groundY + 7.2) - (mainMin.minY - 1.2), whiteWallMat, 0.45, 14);
    if (mainBody) stGrp.add(mainBody);
    const mainPlinth = extrudePolygonMesh(mainRing, mainMin.minY - 1.2, (groundY + 1.15) - (mainMin.minY - 1.2), darkPlinthStoneMat, 0.30, 8);
    if (mainPlinth) stGrp.add(mainPlinth);

    // North main wing (w1573340747) connecting main building to North Skybridge
    const nwMin = minTerrainAlongRing(northWingRing, sampler);
    const nwBody = extrudePolygonMesh(northWingRing, nwMin.minY - 1.2, (groundY + 8.0) - (nwMin.minY - 1.2), whiteWallMat, 0.45, 14);
    if (nwBody) stGrp.add(nwBody);
    const nwPlinth = extrudePolygonMesh(northWingRing, nwMin.minY - 1.2, (groundY + 1.15) - (nwMin.minY - 1.2), darkPlinthStoneMat, 0.30, 8);
    if (nwPlinth) stGrp.add(nwPlinth);
    const nwRoof = extrudePolygonMesh(northWingRing, groundY + 7.9, 0.55, ribbedMetalMat, 0.25, 12);
    if (nwRoof) stGrp.add(nwRoof);

    // Aligned main-building east concourse, porch, recessed glazing, ribbed grey roof & solar panels
    const eastWingGrp = new THREE.Group();
    eastWingGrp.position.set(-1372.0, groundY, -518.0);
    eastWingGrp.rotation.y = railAng;

    // South concourse extension matching east side of w1573340746 (z_local = +14..+102)
    addMesh(eastWingGrp, new THREE.BoxGeometry(10.5, 6.6, 86.0), whiteWallMat, -1.6, 3.3, 56.0);
    addMesh(eastWingGrp, new THREE.BoxGeometry(10.8, 1.2, 86.4), darkPlinthStoneMat, -1.6, 0.55, 56.0);

    // East facade cantilevered porch canopy & white square columns facing Jl. Pemuda (+X)
    const eastFaceX = 3.85;
    addMesh(eastWingGrp, new THREE.BoxGeometry(2.8, 0.38, 174.0), acpDarkGreyMat, eastFaceX + 1.2, 4.45, 12.0);
    addMesh(eastWingGrp, new THREE.BoxGeometry(0.28, 0.62, 174.4), brightWhiteMat, eastFaceX + 2.55, 4.60, 12.0);
    // Low stone porch curb & rhythmic square white columns (matching photo #05)
    addMesh(eastWingGrp, new THREE.BoxGeometry(2.7, 0.42, 174.0), darkPlinthStoneMat, eastFaceX + 1.2, 0.18, 12.0);
    for (let lz = -72; lz <= 96; lz += 6.5) {
      addMesh(eastWingGrp, new THREE.BoxGeometry(0.38, 4.3, 0.38), brightWhiteMat, eastFaceX + 2.25, 2.35, lz);
      // Recessed (>=0.55 m deep) dark glazed windows & louver strips between columns
      if (lz <= 90) {
        const midZ = lz + 3.25;
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.32, 2.1, 3.6), darkRecessMat, eastFaceX - 0.15, 2.35, midZ);
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.18, 1.9, 3.4), blueGlassMat, eastFaceX - 0.08, 2.35, midZ);
        // Projecting concrete sill & lintel creating >=0.55 m crisp shadow reveal
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.68, 0.18, 3.9), brightWhiteMat, eastFaceX + 0.18, 3.46, midZ);
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.64, 0.16, 3.9), concreteMat, eastFaceX + 0.16, 1.26, midZ);
        // Subtle ventilation slits + mounted white AC condenser units under eaves (photo #05!)
        if (Math.abs(lz) % 13 < 6.6) {
          addMesh(eastWingGrp, new THREE.BoxGeometry(0.55, 0.72, 1.1), brightWhiteMat, eastFaceX + 0.42, 3.85, midZ - 0.8);
          addMesh(eastWingGrp, new THREE.BoxGeometry(0.12, 0.48, 0.52), darkRecessMat, eastFaceX + 0.71, 3.85, midZ - 0.8);
        }
      }
    }

    // Low-pitched ribbed light-grey metal roof (atap metal abu) sloping gently east toward Jl. Pemuda
    // + DARK BLUE-BLACK PHOTOVOLTAIC SOLAR PANEL ARRAYS (verified #05 & #03 — NOT red tiles!)
    const mainRoofW = 14.8;
    const mainRoofLen = 182.0;
    addMesh(eastWingGrp, new THREE.BoxGeometry(mainRoofW, 0.45, mainRoofLen), ribbedMetalMat, -0.6, 7.65, 11.0, 0, 0, -0.14);
    addMesh(eastWingGrp, new THREE.BoxGeometry(0.35, 0.72, mainRoofLen + 0.4), acpSilverMat, 6.65, 6.62, 11.0);
    // Longitudinal standing-seam roof ridges
    for (let rz = -76; rz <= 98; rz += 12) {
      addMesh(eastWingGrp, new THREE.BoxGeometry(mainRoofW - 0.4, 0.18, 0.22), acpDarkGreyMat, -0.6, 7.92, rz, 0, 0, -0.14);
    }
    // Dark blue-black Photovoltaic Solar Panel Arrays mounted flush along the east roof slope (#05)
    for (const [szStart, szLen] of [[-58, 38], [-12, 42], [38, 36]]) {
      const szMid = szStart + szLen * 0.5;
      // Upper bank of solar panels
      addMesh(eastWingGrp, new THREE.BoxGeometry(4.4, 0.14, szLen), solarPanelMat, -2.0, 8.18, szMid, 0, 0, -0.14);
      // Lower bank of solar panels
      addMesh(eastWingGrp, new THREE.BoxGeometry(4.4, 0.14, szLen), solarPanelMat, 2.9, 7.49, szMid, 0, 0, -0.14);
    }

    stGrp.add(eastWingGrp);

    // -----------------------------------------------------------------------
    // (1B) Long ~265 m Dual-Bay Ribbed Light-Grey Metal Overcapping Canopy
    //      & Raised Platforms spanning Active Tracks 1-5 (w1573340746, #03)
    //      Centered on active tracks at (-1396.5, -510) aligned railAng=+0.136.
    // -----------------------------------------------------------------------
    const ovGrp = new THREE.Group();
    const ovY = sampler.getTerrainHeight(-1396.5, -510.0) + 0.34;
    ovGrp.position.set(-1396.5, ovY, -510.0);
    ovGrp.rotation.y = railAng;

    const canopyLen = 266.0; // covers z ≈ -642 (north) to z ≈ -378 (south)
    // Raised 1.0 m concrete island platforms cleanly BETWEEN active tracks
    // Track X at z=-510: T1=-1384.0, T2=-1392.1, T3=-1399.7, T4=-1405.8, T5=-1412.8
    // Relative to ovGrp x=-1396.5: T1=+12.5, T2=+4.4, T3=-3.2, T4=-9.3, T5=-16.3
    const platforms = [
      { bx: 15.8, w: 3.4, len: canopyLen - 16 }, // East side platform (adjacent to main building)
      { bx: 8.4,  w: 4.3, len: canopyLen },      // Island Platform 1-2 (between T1 & T2)
      { bx: 0.6,  w: 3.9, len: canopyLen },      // Island Platform 2-3 (between T2 & T3)
      { bx: -6.3, w: 2.9, len: canopyLen - 12 }, // Island Platform 3-4 (between T3 & T4)
      { bx: -12.8, w: 3.4, len: canopyLen - 24 },// Island Platform 4-5 (between T4 & T5)
    ];
    for (const pf of platforms) {
      addMesh(ovGrp, new THREE.BoxGeometry(pf.w, 1.05, pf.len), concreteMat, pf.bx, 0.50, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(0.22, 0.05, pf.len), yellowTactileMat, pf.bx - pf.w * 0.44, 1.04, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(0.22, 0.05, pf.len), yellowTactileMat, pf.bx + pf.w * 0.44, 1.04, 0);
    }

    // Dual parallel pitched ribbed light-grey metal overcapping bays (#03 satellite match!)
    const bays = [
      { cx: 9.2, halfW: 9.6, len: canopyLen },       // East overcapping bay (Tracks 1-2 & east platform)
      { cx: -8.6, halfW: 9.2, len: canopyLen - 18 }, // West overcapping bay (Tracks 3-5)
    ];
    for (const bay of bays) {
      // Gently pitched twin roof slopes meeting at central ridge
      addMesh(
        ovGrp,
        new THREE.BoxGeometry(bay.halfW + 0.4, 0.34, bay.len),
        ribbedMetalMat,
        bay.cx - bay.halfW * 0.5,
        8.65,
        0,
        0,
        0,
        0.13
      );
      addMesh(
        ovGrp,
        new THREE.BoxGeometry(bay.halfW + 0.4, 0.34, bay.len),
        ribbedMetalMat,
        bay.cx + bay.halfW * 0.5,
        8.65,
        0,
        0,
        0,
        -0.13
      );
      // Continuous raised ridge skylight / clerestory vent strip (distinctive dark-slot row in #03!)
      addMesh(ovGrp, new THREE.BoxGeometry(2.6, 0.72, bay.len - 6), slateSteelMat, bay.cx, 9.48, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(3.2, 0.24, bay.len - 4), acpSilverMat, bay.cx, 9.90, 0);
      // Segmented skylight glazing slots along the ridge monitor
      for (let sz = -bay.len * 0.45; sz <= bay.len * 0.45; sz += 14) {
        addMesh(ovGrp, new THREE.BoxGeometry(2.75, 0.42, 7.5), darkRecessMat, bay.cx, 9.52, sz);
      }
      // Side steel fascia eaves
      addMesh(ovGrp, new THREE.BoxGeometry(0.32, 0.65, bay.len), acpDarkGreyMat, bay.cx - bay.halfW, 8.0, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(0.32, 0.65, bay.len), acpDarkGreyMat, bay.cx + bay.halfW, 8.0, 0);
    }

    // Structural steel H-columns & overhead roof trusses along platforms every 18 m
    const colXs = [15.8, 8.4, 0.6, -12.8];
    for (let pz = -124; pz <= 124; pz += 18) {
      for (const cx of colXs) {
        addMesh(ovGrp, new THREE.BoxGeometry(0.42, 7.6, 0.42), slateSteelMat, cx, 4.7, pz);
      }
      // Horizontal truss chords & roof struts spanning each bay
      addMesh(ovGrp, new THREE.BoxGeometry(18.6, 0.42, 0.32), slateSteelMat, 9.2, 8.15, pz);
      addMesh(ovGrp, new THREE.BoxGeometry(17.8, 0.42, 0.32), slateSteelMat, -8.6, 8.15, pz);
      // Platform overhead warm LED luminaire bar
      addMesh(ovGrp, new THREE.BoxGeometry(0.4, 0.14, 2.2), lampGlowMat, 8.4, 7.85, pz);
      addMesh(ovGrp, new THREE.BoxGeometry(0.4, 0.14, 2.2), lampGlowMat, 0.6, 7.85, pz);
    }

    stGrp.add(ovGrp);

    // -----------------------------------------------------------------------
    // (1C) Hall Timur (w867542859, [-1335.0, -610.3]) — Photos #03, #06, #07
    //      Crisp white walls, dark charcoal pitched roof w/ brown eaves,
    //      north-facing gold-framed arched glass doors & curved white canopy!
    // -----------------------------------------------------------------------
    {
      const hMin = minTerrainAlongRing(hallRing, sampler);
      const hY = hMin.meanY + 0.34;
      const hallB = ringBounds(hallRing);

      const hApron = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY - (hMin.minY - 1.0)) + 0.12, concreteLightMat, -1.6, 12);
      if (hApron) stGrp.add(hApron);
      const hWall = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY + 8.4) - (hMin.minY - 1.0), whiteWallMat, 0.55, 12);
      if (hWall) stGrp.add(hWall);
      const hPlinth = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY + 1.05) - (hMin.minY - 1.0), darkPlinthStoneMat, 0.40, 8);
      if (hPlinth) stGrp.add(hPlinth);

      // Pitched dark-charcoal hip/gable roof with warm brown wood eaves (visible left of #06 & #07!)
      const hRoofGrp = new THREE.Group();
      hRoofGrp.position.set(hallB.cx, hY + 8.4, hallB.cz);
      hRoofGrp.rotation.y = railAng;
      addMesh(hRoofGrp, new THREE.BoxGeometry(27.5, 0.42, 37.5), woodEaveMat, 0, 0.15, 0);
      const hipRoof = addMesh(hRoofGrp, new THREE.ConeGeometry(22.2, 4.4, 4), darkRoofCharcoalMat, 0, 2.45, 0, 0, Math.PI / 4, 0);
      hipRoof.scale.set(0.88, 1.0, 1.18);
      // North entrance facing Gerbang Timur (#07 left): recessed arched glazing w/ gold trim + curved white canopy
      addMesh(hRoofGrp, new THREE.BoxGeometry(15.2, 4.6, 0.8), darkRecessMat, 0, -5.8, -17.3);
      addMesh(hRoofGrp, new THREE.BoxGeometry(14.6, 4.3, 0.35), blueGlassMat, 0, -5.8, -17.5);
      for (const ax of [-4.6, 0, 4.6]) {
        addMesh(hRoofGrp, new THREE.TorusGeometry(1.75, 0.18, 6, 14, Math.PI), goldAccentMat, ax, -5.4, -17.72);
        addMesh(hRoofGrp, new THREE.BoxGeometry(0.24, 3.6, 0.32), goldAccentMat, ax - 1.75, -6.5, -17.72);
        addMesh(hRoofGrp, new THREE.BoxGeometry(0.24, 3.6, 0.32), goldAccentMat, ax + 1.75, -6.5, -17.72);
      }
      // Curved white drop-off canopy projecting north from Hall Timur (#07 left)
      const curveCanopy = addMesh(
        hRoofGrp,
        new THREE.CylinderGeometry(8.6, 8.6, 4.2, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56),
        brightWhiteMat,
        0,
        -5.15,
        -19.8,
        Math.PI / 2,
        0,
        0
      );
      curveCanopy.scale.set(1.0, 1.0, 0.22);
      addMesh(hRoofGrp, new THREE.BoxGeometry(16.6, 0.34, 4.2), brightWhiteMat, 0, -3.6, -19.8);
      for (const cx of [-7.4, -2.5, 2.5, 7.4]) {
        addMesh(hRoofGrp, new THREE.CylinderGeometry(0.18, 0.22, 4.8, 8), brightWhiteMat, cx, -6.0, -21.5);
      }
      // Recessed east & west glazing bays (>=0.55 m)
      for (const ez of [-10, -2, 6, 12]) {
        addMesh(hRoofGrp, new THREE.BoxGeometry(0.65, 3.4, 5.2), darkRecessMat, 12.6, -5.6, ez);
        addMesh(hRoofGrp, new THREE.BoxGeometry(0.28, 3.1, 4.8), blueGlassMat, 12.75, -5.6, ez);
      }
      stGrp.add(hRoofGrp);
    }

    // -----------------------------------------------------------------------
    // (1D) TWO BRIDGES:
    //      (i) North Glass Skybridge (w874773228, [-1365.6, -618.2])
    //      (ii) South Covered Footbridge (w1573340772, [-1416.6,-404.3]->[-1388.4,-407.9])
    // -----------------------------------------------------------------------
    {
      // (i) North Glass Skybridge over Jl. Stasiun access drive (w1573340749)
      const skyY = sampler.getTerrainHeight(-1365.6, -618.2) + 0.36;
      const skyDeck = extrudePolygonMesh(skyRing, skyY + 8.4, 0.72, concreteMat, 0.25, 10);
      if (skyDeck) stGrp.add(skyDeck);
      const skyGlass = extrudePolygonMesh(skyRing, skyY + 9.1, 3.7, spiderGlassMat, 0.65, 10);
      if (skyGlass) stGrp.add(skyGlass);
      const skyRoof = extrudePolygonMesh(skyRing, skyY + 12.8, 0.72, brightWhiteMat, 0.20, 10);
      if (skyRoof) stGrp.add(skyRoof);

      // Grounded Vertical Lift & Escalator Core Towers at BOTH ends
      for (const [tx, tz] of [[-1381.8, -616.5], [-1349.6, -620.2]]) {
        const ty = sampler.getTerrainHeight(tx, tz);
        addMesh(stGrp, new THREE.BoxGeometry(7.2, 15.2, 8.6), whiteWallMat, tx, ty + 6.4, tz, 0, railAng, 0);
        addMesh(stGrp, new THREE.BoxGeometry(5.6, 11.4, 8.9), blueGlassMat, tx, ty + 6.8, tz, 0, railAng, 0);
        addMesh(stGrp, new THREE.BoxGeometry(7.6, 0.92, 9.0), kaiCobaltMat, tx, ty + 14.1, tz, 0, railAng, 0);
      }
      // Structural white steel portal frames along skybridge span
      for (let s = 0; s <= 5; s++) {
        const t = s / 5;
        const sx = -1381.5 + t * 32.0;
        const sz = -616.2 - t * 4.0;
        addMesh(stGrp, new THREE.BoxGeometry(0.42, 4.6, 6.4), brightWhiteMat, sx, skyY + 11.0, sz, 0, railAng, 0);
      }

      // (ii) South Covered Footbridge across active rail yard to Pintu Barat (w1573340772, photo #03!)
      const sfAx = -1416.6, sfAz = -404.3;
      const sfBx = -1387.8, sfBz = -408.0;
      const sfCx = (sfAx + sfBx) * 0.5;
      const sfCz = (sfAz + sfBz) * 0.5;
      const sfLen = Math.hypot(sfBx - sfAx, sfBz - sfAz);
      const sfAng = -Math.atan2(sfBz - sfAz, sfBx - sfAx);
      const sfY = sampler.getTerrainHeight(sfCx, sfCz) + 0.34;

      const sfGrp = new THREE.Group();
      sfGrp.position.set(sfCx, sfY, sfCz);
      sfGrp.rotation.y = sfAng;
      // Elevated steel-concrete footbridge deck (clear 7.4 m over tracks!)
      addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 2.0, 0.68, 6.4), concreteMat, 0, 7.6, 0);
      // Recessed glazing & white cladding walls
      addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 1.2, 3.1, 5.4), whiteWallMat, 0, 9.45, 0);
      addMesh(sfGrp, new THREE.BoxGeometry(sfLen - 2.0, 1.55, 5.65), blueGlassMat, 0, 9.65, 0);
      // Light-grey ribbed metal pitched cover roof matching photo #03
      addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 2.4, 0.36, 7.2), ribbedMetalMat, 0, 11.2, 0);
      // Grounded vertical access stair/lift towers at west & east ends
      for (const sx of [-sfLen * 0.5, sfLen * 0.5]) {
        addMesh(sfGrp, new THREE.BoxGeometry(5.6, 12.6, 7.4), whiteWallMat, sx, 5.1, 0);
        addMesh(sfGrp, new THREE.BoxGeometry(4.2, 8.6, 7.65), blueGlassMat, sx, 5.6, 0);
        addMesh(sfGrp, new THREE.BoxGeometry(6.0, 0.55, 7.8), acpSilverMat, sx, 11.55, 0);
      }
      stGrp.add(sfGrp);
    }

    // -----------------------------------------------------------------------
    // (1E) Pintu Barat (w1573340770, [-1416.8, -376.0]) — Neutral verified build
    // -----------------------------------------------------------------------
    {
      const wMin = minTerrainAlongRing(westRing, sampler);
      const wY = wMin.meanY + 0.34;
      const westB = ringBounds(westRing);

      const wBody = extrudePolygonMesh(westRing, wMin.minY - 1.0, (wY + 7.6) - (wMin.minY - 1.0), whiteWallMat, 0.55, 12);
      if (wBody) stGrp.add(wBody);
      const wParapet = extrudePolygonRim(westRing, wY + 7.4, 0.95, 0.55, acpSilverMat, 0.50, 10);
      if (wParapet) stGrp.add(wParapet);
      const wRoof = extrudePolygonMesh(westRing, wY + 7.35, 0.32, ribbedMetalMat, 1.0, 10);
      if (wRoof) stGrp.add(wRoof);

      // Clean neutral drop-off plaza + Grab / Trans Banyumas passenger shelter bay on SW apron
      // (Exact colors/signage UNKNOWN per #25 -> clean neutral architectural white/grey!)
      const wbGrp = new THREE.Group();
      wbGrp.position.set(westB.cx, wY, westB.cz);
      wbGrp.rotation.y = railAng;
      // Recessed west glazed entrance bays (>=0.55 m)
      addMesh(wbGrp, new THREE.BoxGeometry(0.7, 4.4, 42.0), darkRecessMat, -5.8, 3.2, 0);
      addMesh(wbGrp, new THREE.BoxGeometry(0.32, 4.0, 40.5), blueGlassMat, -5.95, 3.2, 0);
      addMesh(wbGrp, new THREE.BoxGeometry(5.6, 0.40, 26.0), brightWhiteMat, -8.8, 4.9, 0);
      for (let z = -10; z <= 10; z += 5) {
        addMesh(wbGrp, new THREE.CylinderGeometry(0.20, 0.22, 4.9, 8), slateSteelMat, -11.2, 2.45, z);
      }
      // Paved drop-off & shelter apron west of Pintu Barat
      addMesh(wbGrp, new THREE.BoxGeometry(14.0, 0.28, 52.0), concreteLightMat, -13.0, -0.05, 0);
      // Clean neutral Grab / Trans Banyumas passenger drop-off shelter
      addMesh(wbGrp, new THREE.BoxGeometry(4.4, 0.32, 18.0), acpSilverMat, -15.8, 3.55, -6.0);
      addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, -13.5);
      addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, -6.0);
      addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, 1.5);
      addMesh(wbGrp, new THREE.BoxGeometry(0.85, 0.45, 12.0), concreteMat, -14.8, 0.28, -6.0);
      stGrp.add(wbGrp);
    }

    // -----------------------------------------------------------------------
    // (1F) 3D "KAI Purwokerto" Monument Sign on Jl. Kober (#06 Apr 2026)
    //      Location: x = -1315.8, z = -638.5 facing East (+X) onto Jl. Kober
    //      River-stone masonry wall + black-yellow curb + cobalt/orange KAI +
    //      3D title-case "Purwokerto" (white front, cobalt-blue side returns!)
    //      + crisp white gable-roofed annex directly behind (#06).
    // -----------------------------------------------------------------------
    {
      const kx = -1315.6;
      const kz = -634.8;
      const ky = sampler.getTerrainHeight(kx, kz);
      const kaiWallGrp = new THREE.Group();
      kaiWallGrp.name = 'stasiun-kai-purwokerto-sign';
      kaiWallGrp.position.set(kx, ky, kz);
      kaiWallGrp.rotation.y = Math.PI / 2; // +Z local faces East (+X) toward Jl. Kober!

      // Low river-stone (batu kali) retaining wall (~15.4 m long × 1.55 m tall above road)
      addMesh(kaiWallGrp, new THREE.BoxGeometry(15.4, 2.55, 1.35), batuKaliMat, 0, 0.28, 0);
      addMesh(kaiWallGrp, new THREE.BoxGeometry(15.7, 0.18, 1.55), concreteMat, 0, 1.60, 0);
      // Black-and-yellow striped roadside curb running directly in front along Jl. Kober
      addMesh(kaiWallGrp, new THREE.BoxGeometry(16.4, 0.42, 0.45), curbBlackYellowMat, 0, 0.16, 1.05);

      // Sculpted 3D "KAI" emblem on left side (south end, local -X)
      const kaiLogo = makeKai3DEmblem(1.95, 0.46, kaiCobaltMat, kaiOrangeMat);
      kaiLogo.position.set(-5.3, 1.68, 0.10);
      kaiWallGrp.add(kaiLogo);

      // Sculpted 3D Title-Case "Purwokerto": BRIGHT WHITE front face + COBALT-BLUE 3D side returns!
      const pwtWord = make3DTextMesh(
        'Purwokerto',
        1.56,
        0.46,
        [signWhiteFrontMat, kaiCobaltMat],
        5
      );
      pwtWord.position.set(1.55, 1.68, 0.10);
      kaiWallGrp.add(pwtWord);

      // Crisp white gable-roofed annex building directly behind the sign (visible in #06!)
      const annexGrp = new THREE.Group();
      annexGrp.position.set(-2.5, 0, -6.2);
      addMesh(annexGrp, new THREE.BoxGeometry(9.2, 5.0, 7.6), brightWhiteMat, 0, 1.9, 0);
      addMesh(annexGrp, new THREE.BoxGeometry(9.4, 0.85, 7.8), darkPlinthStoneMat, 0, 0.1, 0);
      // Gable roof slopes + triangular white gable pediment facing east (+Z local)
      const gShape = new THREE.Shape();
      gShape.moveTo(-4.6, 0);
      gShape.lineTo(4.6, 0);
      gShape.lineTo(0, 2.65);
      gShape.closePath();
      const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 7.6, bevelEnabled: false });
      gGeo.translate(0, 4.4, -3.8);
      const gMesh = new THREE.Mesh(gGeo, brightWhiteMat);
      gMesh.castShadow = true;
      gMesh.receiveShadow = true;
      annexGrp.add(gMesh);
      addMesh(annexGrp, new THREE.BoxGeometry(5.6, 0.24, 8.6), darkRoofCharcoalMat, -2.55, 5.72, 0, 0, 0, 0.52);
      addMesh(annexGrp, new THREE.BoxGeometry(5.6, 0.24, 8.6), darkRoofCharcoalMat, 2.55, 5.72, 0, 0, 0, -0.52);
      addMesh(annexGrp, new THREE.BoxGeometry(5.7, 0.16, 0.35), woodEaveMat, -2.55, 5.62, 4.2, 0, 0, 0.52);
      addMesh(annexGrp, new THREE.BoxGeometry(5.7, 0.16, 0.35), woodEaveMat, 2.55, 5.62, 4.2, 0, 0, -0.52);
      kaiWallGrp.add(annexGrp);

      // Decorative planter shrub strip behind KAI logo
      for (let sx = -7.2; sx <= 6.8; sx += 2.8) {
        const sh = addMesh(kaiWallGrp, new THREE.IcosahedronGeometry(0.65, 1), treeMats.leafMid, sx, 1.85, -1.05);
        sh.scale.set(1.2, 0.72, 0.9);
      }

      stGrp.add(kaiWallGrp);
    }

    // -----------------------------------------------------------------------
    // (1G) Gerbang Timur on Jl. Kober (#07 Apr 2024) + KAI Blue Pylon Totem +
    //      Dark-Green Fence w/ White Tips + Masjid Al Ikhlas Mushola (w255666186)
    // -----------------------------------------------------------------------
    {
      const gx = -1318.2;
      const gz = -651.2;
      const gy = sampler.getTerrainHeight(gx, gz);
      const gateGrp = new THREE.Group();
      gateGrp.name = 'stasiun-gerbang-timur-kober';
      gateGrp.position.set(gx, gy, gz);
      // Local +Z faces East (+X) toward Jl. Kober; local X runs along Jl. Kober (South=-X, North=+X)
      gateGrp.rotation.y = Math.PI / 2;

      // Two massive textured medium-grey stone rectangular piers flanking the wide driveway
      for (const sx of [-1, 1]) {
        const px = sx * 6.5;
        addMesh(gateGrp, new THREE.BoxGeometry(2.7, 6.2, 3.1), acpDarkGreyMat, px, 2.2, 0);
        // Dark-brown vertical slatted timber inner reveal facing the roadway (#07!)
        addMesh(gateGrp, new THREE.BoxGeometry(0.24, 4.9, 2.5), woodEaveMat, px - sx * 1.28, 2.55, 0);
        // Ground stone base skirt
        addMesh(gateGrp, new THREE.BoxGeometry(2.9, 0.7, 3.3), concreteDarkMat, px, 0.1, 0);
      }
      // Wide flat cantilevered silver-grey ACP canopy slab (matching #07!)
      addMesh(gateGrp, new THREE.BoxGeometry(17.8, 1.38, 5.6), acpSilverMat, 0, 5.72, 0.25);
      addMesh(gateGrp, new THREE.BoxGeometry(18.0, 0.16, 5.8), concreteLightMat, 0, 6.42, 0.25);
      // Subtle recessed panel joint trim along ACP fascia
      for (let fx = -6.5; fx <= 6.5; fx += 3.25) {
        addMesh(gateGrp, new THREE.BoxGeometry(0.08, 1.36, 5.66), concreteDarkMat, fx, 5.72, 0.25);
      }
      // Under-canopy warm LED soffit lights
      for (const lx of [-3.2, 0, 3.2]) {
        addMesh(gateGrp, new THREE.BoxGeometry(0.9, 0.10, 0.9), lampGlowMat, lx, 5.01, 0.25);
      }

      // Central guard/ticket island + parking boom gate barriers (#07)
      addMesh(gateGrp, new THREE.BoxGeometry(1.1, 0.36, 4.4), concreteMat, 0, 0.16, -0.4);
      addMesh(gateGrp, new THREE.BoxGeometry(0.55, 1.45, 0.55), kaiCobaltMat, 0, 0.95, 0.6);
      addMesh(gateGrp, new THREE.BoxGeometry(0.55, 1.45, 0.55), kaiOrangeMat, 0, 0.95, -1.4);
      // Boom arms extending across entry & exit lanes
      addMesh(gateGrp, new THREE.BoxGeometry(3.8, 0.11, 0.11), barrierOrangeMat, -2.1, 1.15, 0.55);
      addMesh(gateGrp, new THREE.BoxGeometry(3.8, 0.11, 0.11), barrierOrangeMat, 2.1, 1.15, -1.35);

      // Tall Curved-Top Navy-Blue KAI Pylon Totem standing North/Right of East Gate (#07!)
      const totem = new THREE.Group();
      totem.position.set(8.8, 0, 3.2);
      totem.rotation.y = -0.18; // slightly angled toward approaching Jl. Kober traffic
      // Base stepped plinth
      addMesh(totem, new THREE.BoxGeometry(2.15, 0.72, 0.85), darkIronMat, 0, 0.05, 0);
      // Main vertical navy-blue pylon body
      addMesh(totem, new THREE.BoxGeometry(1.85, 4.9, 0.52), kaiNavyTotemMat, 0, 2.85, 0);
      // Curved rounded crown top arching over +Y (matching #07 iconic rounded KAI totem silhouette!)
      const crown = addMesh(
        totem,
        new THREE.CylinderGeometry(0.925, 0.925, 0.52, 16, 1, false, Math.PI * 0.5, Math.PI),
        kaiNavyTotemMat,
        0,
        5.30,
        0,
        Math.PI / 2,
        0,
        0
      );
      crown.scale.set(1.0, 1.0, 0.58);
      // 3D KAI logo near top of totem (front +Z & back -Z)
      for (const fz of [0.29, -0.29]) {
        const dir = Math.sign(fz);
        const tLogo = makeKai3DEmblem(0.52, 0.12, brightWhiteMat, kaiOrangeMat);
        tLogo.position.set(0, 4.82, fz);
        if (dir < 0) tLogo.rotation.y = Math.PI;
        totem.add(tLogo);
        // Horizontal white divider stripe
        addMesh(totem, new THREE.BoxGeometry(1.62, 0.08, 0.06), brightWhiteMat, 0, 4.46, fz);
        // White "P+R" badge & directional circle icon
        addMesh(totem, new THREE.BoxGeometry(0.54, 0.62, 0.06), brightWhiteMat, -0.46, 3.82, fz);
        addMesh(totem, new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), brightWhiteMat, -0.46, 1.65, fz, Math.PI / 2, 0, 0);
        // Vertical white 3D channel "STASIUN PURWOKERTO" lettering along right column of totem
        const vText = make3DChannelSign('STASIUN', 0.24, 0.06, signWhiteFrontMat, null);
        vText.position.set(0.28, 3.25, fz);
        vText.rotation.z = Math.PI / 2;
        if (dir < 0) vText.rotation.y = Math.PI;
        totem.add(vText);
        // Bright orange diagonal base stripe (#07!)
        addMesh(totem, new THREE.BoxGeometry(1.92, 0.28, 0.08), kaiOrangeMat, 0, 0.72, fz, 0, 0, -0.22 * dir);
      }
      gateGrp.add(totem);

      // Dark-green wrought-iron fence with white pointed spear tips between white pillars (#07)
      // Running along Jl. Kober north of the gate (local X = +10.2 .. +25.0) and south to KAI wall (-10.2 .. -12.8)
      const buildGreenFenceRun = (xStart, xEnd, zLine) => {
        const span = Math.abs(xEnd - xStart);
        const dir = Math.sign(xEnd - xStart);
        const baysCnt = Math.max(1, Math.round(span / 3.4));
        const bayW = span / baysCnt;
        // Black-yellow striped curb along road edge
        addMesh(gateGrp, new THREE.BoxGeometry(span, 0.36, 0.42), curbBlackYellowMat, (xStart + xEnd) * 0.5, 0.14, zLine + 0.55);
        for (let b = 0; b <= baysCnt; b++) {
          const px = xStart + dir * b * bayW;
          // White square concrete pillar with stepped cap (#07)
          addMesh(gateGrp, new THREE.BoxGeometry(0.68, 2.35, 0.68), brightWhiteMat, px, 0.85, zLine);
          addMesh(gateGrp, new THREE.BoxGeometry(0.84, 0.18, 0.84), concreteLightMat, px, 2.08, zLine);
          if (b < baysCnt) {
            const mx = px + dir * bayW * 0.5;
            // Low concrete fence wall plinth
            addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.5, 0.55, 0.24), brightWhiteMat, mx, 0.22, zLine);
            // Dark-green horizontal rails
            addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.6, 0.09, 0.09), fenceGreenMat, mx, 1.72, zLine);
            addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.6, 0.09, 0.09), fenceGreenMat, mx, 0.72, zLine);
            // Dark-green vertical iron pickets with WHITE pointed tips (#07!)
            const pCount = 7;
            for (let k = 0; k < pCount; k++) {
              const kx = px + dir * (0.45 + ((bayW - 0.9) * k) / Math.max(1, pCount - 1));
              addMesh(gateGrp, new THREE.BoxGeometry(0.07, 1.38, 0.07), fenceGreenMat, kx, 1.24, zLine);
              addMesh(gateGrp, new THREE.ConeGeometry(0.06, 0.18, 4), brightWhiteMat, kx, 1.98, zLine);
            }
          }
        }
      };
      // North of Gerbang Timur along Jl. Kober (z = -661..-675) and South of KAI Purwokerto wall (z = -627..-613, matching #06 left!)
      buildGreenFenceRun(10.0, 23.6, 2.8);
      buildGreenFenceRun(-24.4, -38.0, 2.8);

      stGrp.add(gateGrp);

      // Masjid Al Ikhlas — Mushola inside-right of Gerbang Timur (w255666186, #07!)
      // Cream walls, recessed veranda arches, TWO-TIERED TERRACOTTA RED CLAY-TILE ROOF!
      const mMin = minTerrainAlongRing(musholaRing, sampler);
      const mY = mMin.meanY + 0.34;
      const mB = ringBounds(musholaRing);
      const mGrp = new THREE.Group();
      mGrp.name = 'stasiun-masjid-al-ikhlas';

      const mPlinth = extrudePolygonMesh(musholaRing, mMin.minY - 1.0, (mY + 0.75) - (mMin.minY - 1.0), concreteLightMat, -0.55, 10);
      if (mPlinth) mGrp.add(mPlinth);
      const mWall = extrudePolygonMesh(musholaRing, mY + 0.55, 4.35, creamWallMat, 0.75, 10);
      if (mWall) mGrp.add(mWall);

      // Oriented veranda arches & signature two-tiered terracotta red clay-tile roof (#07 right!)
      const mLocal = new THREE.Group();
      mLocal.position.set(mB.cx, mY, mB.cz);
      mLocal.rotation.y = 0.25; // matches exact w255666186 polygon orientation
      // Veranda columns & recessed dark shaded openings around south & east facades
      for (const sx of [-7.8, -3.9, 0, 3.9, 7.8]) {
        addMesh(mLocal, new THREE.BoxGeometry(0.45, 4.3, 0.45), creamWallMat, sx, 2.85, 7.6);
        addMesh(mLocal, new THREE.BoxGeometry(0.45, 4.3, 0.45), creamWallMat, sx, 2.85, -7.6);
      }
      addMesh(mLocal, new THREE.BoxGeometry(13.8, 3.4, 0.55), darkRecessMat, 0, 2.4, 6.8);
      addMesh(mLocal, new THREE.BoxGeometry(0.55, 3.4, 11.4), darkRecessMat, 8.6, 2.4, 0);
      // Lower skirt of two-tiered terracotta red clay-tile pyramidal roof
      const tier1 = addMesh(mLocal, new THREE.ConeGeometry(14.8, 3.4, 4), terracottaTileMat, 0, 6.55, 0, 0, Math.PI / 4, 0);
      tier1.scale.set(1.08, 1.0, 0.94);
      // Clerestory neck with dark louver vents between lower and upper red-tile tiers
      addMesh(mLocal, new THREE.BoxGeometry(9.2, 1.35, 8.0), creamWallMat, 0, 8.15, 0);
      addMesh(mLocal, new THREE.BoxGeometry(9.4, 0.65, 8.2), darkRecessMat, 0, 8.2, 0);
      // Upper pyramidal terracotta red clay-tile roof tier
      const tier2 = addMesh(mLocal, new THREE.ConeGeometry(8.2, 3.5, 4), terracottaTileMat, 0, 10.45, 0, 0, Math.PI / 4, 0);
      tier2.scale.set(1.06, 1.0, 0.94);
      // Subtle metallic dome mustaka finial at roof apex
      addMesh(mLocal, new THREE.SphereGeometry(0.62, 10, 8), acpSilverMat, 0, 12.45, 0);
      addMesh(mLocal, new THREE.CylinderGeometry(0.06, 0.14, 1.15, 6), acpSilverMat, 0, 13.35, 0);

      mGrp.add(mLocal);
      stGrp.add(mGrp);
    }

    // -----------------------------------------------------------------------
    // (1H) East Side Jl. Pemuda Parking Lot, Globe-Finial Pillar Fence & Trees (#05)
    // -----------------------------------------------------------------------
    {
      // Paved interior parking apron between station east porch & Jl. Pemuda
      const pCx = -1351.0, pCz = -492.0;
      const pY = sampler.getTerrainHeight(pCx, pCz) + 0.24;
      const parkGrp = new THREE.Group();
      parkGrp.position.set(pCx, pY, pCz);
      parkGrp.rotation.y = railAng;
      addMesh(parkGrp, new THREE.BoxGeometry(22.0, 0.18, 128.0), asphaltParkMat, 0, 0, 0);
      // Crisp painted parking stall divider lines
      for (let pz = -56; pz <= 56; pz += 4.2) {
        addMesh(parkGrp, new THREE.BoxGeometry(4.6, 0.04, 0.12), brightWhiteMat, -5.5, 0.11, pz);
        addMesh(parkGrp, new THREE.BoxGeometry(4.6, 0.04, 0.12), brightWhiteMat, 4.5, 0.11, pz);
      }
      // Deterministic parked miniature cars inside the parking lot (#05)
      const carRng = mulberry32(hashString('pb-stasiun-parked-cars'));
      const carPalette = ['#d8dde2', '#353a40', '#8f969e', '#2d4b73', '#a8342e', '#d6c656'];
      for (let pz = -48; pz <= 48; pz += 8.4) {
        if (carRng() > 0.35) {
          const cMat = new THREE.MeshStandardMaterial({
            color: carPalette[Math.floor(carRng() * carPalette.length)],
            roughness: 0.44,
            metalness: 0.22,
          });
          const cx = carRng() > 0.5 ? -5.5 : 4.5;
          addMesh(parkGrp, new THREE.BoxGeometry(4.1, 0.95, 1.75), cMat, cx, 0.62, pz + 2.1);
          addMesh(parkGrp, new THREE.BoxGeometry(2.1, 0.68, 1.52), darkRecessMat, cx - 0.15, 1.32, pz + 2.1);
        }
      }
      stGrp.add(parkGrp);

      // Jl. Pemuda iron picket fence with white concrete pillars & GLOBE FINIALS (#05!)
      const fencePts = [
        [-1340.5, -534.0],
        [-1341.2, -514.0],
        [-1340.4, -490.0],
        [-1339.4, -464.0],
        [-1338.8, -442.0],
      ];
      for (let i = 0; i < fencePts.length - 1; i++) {
        const [x0, z0] = fencePts[i];
        const [x1, z1] = fencePts[i + 1];
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        const segAng = -Math.atan2(z1 - z0, x1 - x0);
        const bays = Math.max(2, Math.round(segLen / 4.2));
        for (let b = 0; b <= bays; b++) {
          const t = b / bays;
          const px = x0 + (x1 - x0) * t;
          const pz = z0 + (z1 - z0) * t;
          const py = sampler.getTerrainHeight(px, pz);
          // Cream/white concrete pillar + GLOBE BALL FINIAL (#05!)
          addMesh(stGrp, new THREE.BoxGeometry(0.62, 2.35, 0.62), creamWallMat, px, py + 0.85, pz);
          addMesh(stGrp, new THREE.BoxGeometry(0.76, 0.16, 0.76), concreteLightMat, px, py + 2.06, pz);
          addMesh(stGrp, new THREE.SphereGeometry(0.24, 10, 8), concreteMat, px, py + 2.36, pz);

          if (b < bays) {
            const tMid = (b + 0.5) / bays;
            const mx = x0 + (x1 - x0) * tMid;
            const mz = z0 + (z1 - z0) * tMid;
            const my = sampler.getTerrainHeight(mx, mz);
            const bw = segLen / bays - 0.55;
            // Low stone-and-concrete wall curb + dark grey/black iron rails & pickets
            addMesh(stGrp, new THREE.BoxGeometry(bw, 0.65, 0.24), darkPlinthStoneMat, mx, my + 0.25, mz, 0, segAng, 0);
            addMesh(stGrp, new THREE.BoxGeometry(bw, 0.08, 0.08), darkIronMat, mx, my + 1.82, mz, 0, segAng, 0);
            addMesh(stGrp, new THREE.BoxGeometry(bw, 0.08, 0.08), darkIronMat, mx, my + 0.82, mz, 0, segAng, 0);
            for (let k = -3; k <= 3; k++) {
              const off = (k / 3.5) * (bw * 0.45);
              const ux = (x1 - x0) / segLen;
              const uz = (z1 - z0) / segLen;
              addMesh(stGrp, new THREE.BoxGeometry(0.06, 1.32, 0.06), darkIronMat, mx + ux * off, my + 1.32, mz + uz * off);
            }
          }
        }
      }

      // Lush roadside trees lining Jl. Pemuda & east parking strip (#05!)
      const pemudaTrees = [
        [-1343.2, -528.0, 1.05],
        [-1343.0, -508.0, 1.18],
        [-1342.4, -486.0, 1.10],
        [-1341.8, -462.0, 1.22],
        [-1341.4, -445.0, 1.02],
        [-1328.5, -524.0, 1.15],
        [-1327.0, -496.0, 1.24],
        [-1326.5, -468.0, 1.16],
        [-1326.8, -438.0, 1.10],
        [-1324.5, -605.0, 0.95],
      ];
      pemudaTrees.forEach(([tx, tz, sc], idx) => {
        const ty = sampler.getTerrainHeight(tx, tz);
        const tree = makeTropicalTree(`pb-pemuda-tree-${idx}`, sc, treeMats);
        tree.position.set(tx, ty - 0.15, tz);
        stGrp.add(tree);
      });
    }

    // -----------------------------------------------------------------------
    // (1I) Exit Gate "PINTU KELUAR" (Jl. Stasiun, #04 Apr 2026) +
    //      Green-Teal Wave/Foliage Mural Wall + Shade Tree + Orange Barriers!
    // -----------------------------------------------------------------------
    {
      // Portal arch spanning station exit driveway w211570895 at (-1350.6, -430.5)
      const ex = -1350.6;
      const ez = -430.5;
      const ey = sampler.getTerrainHeight(ex, ez);
      const exitGrp = new THREE.Group();
      exitGrp.name = 'stasiun-pintu-keluar-jl-stasiun';
      exitGrp.position.set(ex, ey, ez);
      exitGrp.rotation.y = railAng; // +Z local faces south down Jl. Stasiun toward photo #04 camera!

      // Two clean square medium-grey concrete pillars flanking exit lanes
      addMesh(exitGrp, new THREE.BoxGeometry(1.35, 5.6, 1.35), concreteMat, -5.8, 2.2, 0);
      addMesh(exitGrp, new THREE.BoxGeometry(1.35, 5.6, 1.35), concreteMat, 5.8, 2.2, 0);
      // Flat medium-grey concrete/ACP portal arch header beam
      addMesh(exitGrp, new THREE.BoxGeometry(14.2, 1.48, 1.85), concreteMat, 0, 5.35, 0);
      addMesh(exitGrp, new THREE.BoxGeometry(14.5, 0.22, 2.05), concreteLightMat, 0, 6.14, 0);
      // Compact central exit booth & boom arm inside portal
      addMesh(exitGrp, new THREE.BoxGeometry(1.25, 2.3, 1.65), brightWhiteMat, 0.4, 1.15, -0.3);
      addMesh(exitGrp, new THREE.BoxGeometry(3.4, 0.11, 0.11), barrierOrangeMat, -2.0, 1.12, 0.2);

      // BOLD RED 3D CHANNEL LETTERS "PINTU KELUAR" centered on portal beam (#04!)
      const redSignSouth = make3DTextMesh('PINTU KELUAR', 0.78, 0.24, exitRedMat, 4);
      redSignSouth.position.set(0, 4.92, 0.96);
      exitGrp.add(redSignSouth);
      const redSignNorth = make3DTextMesh('PINTU KELUAR', 0.78, 0.24, exitRedMat, 4);
      redSignNorth.position.set(0, 4.92, -0.96);
      redSignNorth.rotation.y = Math.PI;
      exitGrp.add(redSignNorth);

      stGrp.add(exitGrp);

      // Long GREEN-TEAL WAVE/FOLIAGE MURAL WALL along west edge of Jl. Stasiun (#04 left!)
      const mx = -1356.2;
      const mz = -412.5;
      const my = sampler.getTerrainHeight(mx, mz);
      const muralGrp = new THREE.Group();
      muralGrp.name = 'stasiun-green-mural-wall';
      muralGrp.position.set(mx, my, mz);
      muralGrp.rotation.y = railAng;

      // Structural concrete wall + procedural green-teal mural face on East (+X) street side
      addMesh(muralGrp, new THREE.BoxGeometry(0.45, 3.1, 32.0), concreteMat, 0, 1.0, 0);
      addMesh(muralGrp, new THREE.BoxGeometry(0.58, 0.18, 32.3), concreteLightMat, 0, 2.58, 0);
      const muralPlane = new THREE.Mesh(new THREE.PlaneGeometry(31.8, 2.35), muralWallMat);
      muralPlane.position.set(0.25, 1.32, 0);
      muralPlane.rotation.y = Math.PI / 2;
      muralPlane.receiveShadow = true;
      muralGrp.add(muralPlane);

      // Neat motorcycle parking bay lined up alongside the green mural wall (#04!)
      const motoRng = mulberry32(hashString('pb-stasiun-motorcycles'));
      const motoColors = ['#26292d', '#b82c26', '#264d8c', '#d8d9d4', '#383d42'];
      for (let mzOff = -10.5; mzOff <= 9.5; mzOff += 1.65) {
        const mc = new THREE.MeshStandardMaterial({
          color: motoColors[Math.floor(motoRng() * motoColors.length)],
          roughness: 0.48,
        });
        addMesh(muralGrp, new THREE.BoxGeometry(1.55, 0.72, 0.46), mc, 1.35, 0.42, mzOff, 0, -0.32, 0);
        addMesh(muralGrp, new THREE.BoxGeometry(0.32, 0.45, 0.52), darkIronMat, 1.95, 0.88, mzOff + 0.1, 0, -0.32, 0);
      }
      stGrp.add(muralGrp);

      // Large overhanging shade tree arching right over the mural wall (#04!)
      const bigTree = makeTropicalTree('pb-stasiun-mural-shade-tree', 1.48, treeMats);
      bigTree.position.set(-1357.2, sampler.getTerrainHeight(-1357.2, -415.0) - 0.15, -415.0);
      stGrp.add(bigTree);

      // Orange-and-white plastic water-barrier mini-roundabout island at Jl. Stasiun junction (#04 & #03!)
      const bx = -1345.2;
      const bz = -406.0;
      const by = sampler.getTerrainHeight(bx, bz) + 0.34;
      const barrierGrp = new THREE.Group();
      barrierGrp.name = 'stasiun-orange-barrier-island';
      barrierGrp.position.set(bx, by, bz);
      const bCount = 8;
      const bRad = 2.05;
      for (let i = 0; i < bCount; i++) {
        const a = (i / bCount) * Math.PI * 2;
        const bMat = i % 3 === 0 ? brightWhiteMat : barrierOrangeMat;
        addMesh(
          barrierGrp,
          new THREE.BoxGeometry(1.25, 0.88, 0.48),
          bMat,
          Math.cos(a) * bRad,
          0.44,
          Math.sin(a) * bRad,
          0,
          -a + Math.PI / 2,
          0
        );
      }
      // Small blue circular roundabout sign pole in center of orange barrier ring (#04!)
      addMesh(barrierGrp, new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), slateSteelMat, 0, 0.95, 0);
      addMesh(barrierGrp, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), kaiCobaltMat, 0, 1.85, 0, Math.PI / 2, 0, 0);
      stGrp.add(barrierGrp);

      // Line of alternating orange/white barriers edging the exit lane west shoulder (#04!)
      for (let k = 0; k < 5; k++) {
        const lx = -1353.2 + k * 0.25;
        const lz = -422.0 + k * 2.1;
        const ly = sampler.getTerrainHeight(lx, lz) + 0.34;
        addMesh(stGrp, new THREE.BoxGeometry(0.46, 0.82, 1.35), k % 2 === 0 ? barrierOrangeMat : brightWhiteMat, lx, ly + 0.41, lz, 0, railAng, 0);
      }
    }

    root.add(stGrp);
  }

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

    // (2A) Two-step circular pale-concrete outer roundabout curb (R = 11.4 m & 10.6 m, grounded -1.0 m)
    addMesh(tuguGrp, new THREE.CylinderGeometry(11.4, 11.6, 1.38, 36), concreteLightMat, 0, -0.22, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(10.6, 10.75, 0.38, 36), concreteMat, 0, 0.64, 0);

    // (2B) Circular elevated vertical-ribbed slate-grey stone fountain basin (R = 8.8 m, H = 1.35 m)
    addMesh(tuguGrp, new THREE.CylinderGeometry(8.85, 8.95, 1.38, 36), basinStoneMat, 0, 1.48, 0);
    // Crisp concrete coping ring around top of fountain basin
    addMesh(tuguGrp, new THREE.TorusGeometry(8.68, 0.24, 8, 36), basinTrimMat, 0, 2.20, 0, Math.PI / 2, 0, 0);
    // Subtle vertical stone panel ribs around outer fountain drum (#01!)
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      addMesh(tuguGrp, new THREE.BoxGeometry(0.14, 1.32, 0.16), concreteDarkMat, Math.cos(a) * 8.92, 1.48, Math.sin(a) * 8.92, 0, -a, 0);
    }

    // Clear teal-blue fountain water surface + ring of perimeter water spray jets (#01!)
    addMesh(tuguGrp, new THREE.CylinderGeometry(8.48, 8.48, 0.12, 32), fountainWaterMat, 0, 2.02, 0);
    for (let j = 0; j < 20; j++) {
      const a = (j / 20) * Math.PI * 2;
      const jx = Math.cos(a) * 6.8;
      const jz = Math.sin(a) * 6.8;
      // Subtle arching fountain jet columns spraying slightly inward
      addMesh(tuguGrp, new THREE.CylinderGeometry(0.06, 0.14, 1.05, 5), waterJetMat, jx, 2.48, jz, Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26);
    }

    // (2C) 8 Projecting Angled/Triangular Slate-Grey Stone Planters w/ Dense Green & Red Shrubs (#01!)
    const plantRng = mulberry32(hashString('pb-tugu-planters-v1'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pGrp = new THREE.Group();
      pGrp.rotation.y = -a;
      // Projecting angled triangular stone planter box jutting radially from R=8.7 to R=10.6 (#01!)
      const planterMesh = addMesh(pGrp, new THREE.CylinderGeometry(1.42, 1.52, 0.96, 3), basinStoneMat, 9.55, 1.24, 0, 0, Math.PI / 6, 0);
      planterMesh.scale.set(1.18, 1.0, 1.28);
      addMesh(pGrp, new THREE.CylinderGeometry(1.48, 1.48, 0.14, 3), basinTrimMat, 9.55, 1.76, 0, 0, Math.PI / 6, 0);
      // Lush multi-lobe tropical shrubs (green & warm reddish croton accents matching #01!)
      const isLargeBush = i % 2 === 0;
      const bushR = isLargeBush ? 1.15 : 0.86;
      const bushH = isLargeBush ? 1.25 : 0.85;
      for (let k = 0; k < 4; k++) {
        const ba = (k / 4) * Math.PI * 2 + plantRng() * 0.6;
        const br = (k === 0 ? 0.1 : 0.55) * bushR;
        const sMat = k === 3 && i % 3 === 0 ? shrubRedMat : k % 2 === 0 ? treeMats.leafDark : treeMats.leafHi;
        const puff = addMesh(
          pGrp,
          new THREE.IcosahedronGeometry((0.55 + plantRng() * 0.35) * bushR, 1),
          sMat,
          9.45 + Math.cos(ba) * br,
          1.98 + (k === 0 ? 0.38 : 0.16) * bushH,
          Math.sin(ba) * br
        );
        puff.scale.set(1.12, 0.78, 1.12);
      }
      tuguGrp.add(pGrp);
    }

    // (2D) Central Stepped Stone Plinth + Charcoal-Black Drum Pedestal w/ Bright RED Ring (#01!)
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.65, 3.85, 1.15, 24), basinStoneMat, 0, 2.38, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.78, 3.78, 0.18, 24), basinTrimMat, 0, 3.00, 0);
    // Charcoal-black pedestal drum
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.58, 2.66, 2.85, 24), drumBlackMat, 0, 4.50, 0);
    // Bright RED lower base trim collar & bold BRIGHT RED horizontal mid-ring (#01!)
    addMesh(tuguGrp, new THREE.TorusGeometry(2.68, 0.13, 8, 28), drumRedMat, 0, 3.22, 0, Math.PI / 2, 0, 0);
    addMesh(tuguGrp, new THREE.TorusGeometry(2.66, 0.22, 10, 28), drumRedMat, 0, 4.82, 0, Math.PI / 2, 0, 0);
    // Stepped charcoal upper bowl collar crowning the black drum
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.92, 2.55, 0.52, 24), drumBlackMat, 0, 5.95, 0);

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
    const gadaGeo = new THREE.LatheGeometry(gadaProfile, 28);
    const gadaMesh = addMesh(tuguGrp, gadaGeo, gadaGoldMat, 0, 5.95, 0);
    gadaMesh.name = 'tugu-gada-rujak-polo-sculpture';

    // Carved bronze-gold decorative relief bands & vertical fluted crown ribs on the Gada (#01!)
    for (const [ry, rad] of [[7.32, 0.59], [8.10, 0.77], [8.96, 0.97], [9.88, 1.18], [10.88, 1.38], [12.05, 1.44]]) {
      addMesh(tuguGrp, new THREE.TorusGeometry(rad, 0.08, 6, 24), gadaBronzeMat, 0, ry, 0, Math.PI / 2, 0, 0);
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

    // (2G) Outer Roundabout Perimeter Details (#01: black-white curb & western metal guardrail)
    const outerCurbR = 23.2;
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * 0.65 + (i / 10) * Math.PI * 0.55;
      addMesh(
        tuguGrp,
        new THREE.BoxGeometry(2.6, 0.36, 0.44),
        curbBlackWhiteMat,
        Math.cos(a) * outerCurbR,
        0.16,
        Math.sin(a) * outerCurbR,
        0,
        -a + Math.PI / 2,
        0
      );
    }
    // Western galvanized metal W-beam roadside guardrail (#01 left side!)
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.72 + (i / 9) * Math.PI * 0.42;
      const gx = Math.cos(a) * 24.4;
      const gz = Math.sin(a) * 24.4;
      addMesh(tuguGrp, new THREE.BoxGeometry(0.14, 0.85, 0.14), slateSteelMat, gx, 0.42, gz);
      addMesh(tuguGrp, new THREE.BoxGeometry(2.5, 0.24, 0.10), acpSilverMat, gx, 0.68, gz, 0, -a + Math.PI / 2, 0);
    }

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
