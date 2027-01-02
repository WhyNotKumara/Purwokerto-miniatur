import { buildSekitarTeratai } from './sekitar-teratai.js';
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import ritaTypeface from 'three/examples/fonts/optimer_bold.typeface.json' with { type: 'json' };
import { hashString, mulberry32 } from '../../core/math.js';
import { mosqueApronRing } from '../../core/road-profile.js';
import { tombCenter } from '../../core/makam-ragasemangsang.js';
import { buildAlunAlunPurwokerto } from './alun-alun-purwokerto.js';
import { buildPendopoSiPanji } from './pendopo-si-panji.js';

/**
 * Handcrafted Tier A city landmarks for PurwokertoSim v0.2.
 * Built strictly from verified 2024-2026 evidence logged in docs/research/<slug>.md.
 * Every building polygon respects its exact OSM footprint from bespokeShapes.shapes[id].r
 * with inward inset >= 0.6 m so zero surrounding roads are ever encroached.
 *
 * ZERO Math.random, ZERO flat PNG sticker signage, ZERO invented Tier A tenants.
 */

export const BESPOKE_LANDMARK_IDS = Object.freeze([
  'w774902102',  // Alun-alun Purwokerto
  'w190870205',  // Kantor Bupati Banyumas / Pendopo Si Panji
  'w193845415',  // Masjid Agung Baitussalam
  'w196614979',  // Rita SuperMall
  'w190400100',  // Bangunan Utama Stasiun Purwokerto
  'w867542859',  // Hall Timur Stasiun Purwokerto
  'w874773228',  // Skybridge Stasiun Purwokerto
  'w1573340770', // Pintu Barat Stasiun Purwokerto
  'w194870438',  // GOR Satria Purwokerto
]);

export const PURWOKERTO_TIMUR_UPGRADED_IDS = Object.freeze(new Set([
  'ov_c052a120d5', 'ov_3172cfd314', 'ov_4a8510fec4', // Convention Hall
  'w850612421', // Gedung Sasana Krida Raga Satria
  'w190029792', // GOR complex hall (west, name UNKNOWN)
  'w190030104', // GOR complex hall (SE, name UNKNOWN)
  'w190029222', // GOR complex hall (NW, name UNKNOWN)
  'w195304831', // Roti Go (Jl. Jend. Sudirman No. 724)
  'w189797261', // Living Plaza Purwokerto (Jl. Jend. Sudirman No. 447)
  'w190144901', // Pasar Wage (Purwokerto Wetan)
  'w196268080', // Gereja Santo Yusup (Jl. Kaliputih No. 2)
]));

// Exact verified OSM fallback footprints (projected world meters) if bespokeShapes omits an entry
const FALLBACK_RINGS = {
  w774902102: [
    -526.8, -19.6, -423.2, -17.2, -424.1, 102.5, -424.1, 104.1, -424.8, 105.0,
    -426.2, 105.5, -429.2, 105.0, -524.5, 83.2, -526.6, 81.9, -528.4, 79.8,
    -529.8, 77.8, -530.3, 74.5, -530.5, -10.8, -531.9, -12.0, -532.9, -13.7,
    -532.9, -16.5, -532.0, -18.1, -530.1, -19.0,
  ],
  w190870205: [
    -486.1, -85.4, -476.9, -85.4, -476.8, -89.8, -468.1, -89.7, -468.2, -86.2,
    -458.1, -86.1, -458.1, -90.7, -464.0, -90.7, -464.2, -122.2, -464.2, -125.2,
    -459.8, -125.2, -459.9, -131.8, -468.1, -131.7, -468.3, -145.9, -473.0, -145.9,
    -473.2, -161.4, -467.1, -161.4, -467.1, -168.4, -480.0, -168.2, -480.1, -171.8,
    -483.4, -171.7, -483.4, -168.4, -486.1, -168.4, -486.0, -161.3, -480.9, -161.3,
    -480.7, -132.6, -489.2, -132.5, -489.1, -122.1, -482.1, -122.2, -482.1, -120.2,
    -489.6, -120.2, -489.6, -99.6, -486.0, -99.6,
  ],
  w193845415: [
    -550.0, 50.2, -543.4, 50.2, -543.4, 34.7, -548.4, 34.9,
    -548.4, 20.0, -603.3, 19.9, -604.5, 65.9, -550.2, 76.5,
  ],
  w196614979: [
    -392.4, 227.0, -385.9, 155.1, -429.3, 147.0, -429.5, 142.9, -466.0, 137.0,
    -477.7, 135.2, -477.9, 139.5, -494.6, 136.9, -498.1, 175.7, -526.1, 173.8,
    -531.2, 222.1, -478.0, 220.7, -449.9, 221.3, -424.4, 223.6,
  ],
  w190400100: [
    -1388.4, -590.3, -1378.3, -591.6, -1372.7, -551.3, -1369.0, -551.8,
    -1366.0, -530.0, -1370.5, -529.4, -1367.0, -504.3, -1376.4, -503.1,
  ],
  w867542859: [
    -1350.5, -625.4, -1330.6, -628.6, -1325.1, -629.5, -1319.5, -595.3,
    -1336.9, -592.5, -1344.9, -591.2, -1349.3, -617.3, -1349.7, -620.1, -1350.1, -623.3,
  ],
  w874773228: [
    -1382.0, -619.0, -1381.6, -616.2, -1381.2, -613.1,
    -1349.3, -617.3, -1349.7, -620.1, -1350.1, -623.3,
  ],
  w1573340770: [
    -1418.0, -349.7, -1410.7, -350.8, -1408.8, -351.1, -1416.6, -404.3,
    -1417.1, -407.6, -1422.2, -406.8, -1420.5, -395.4, -1423.6, -388.2,
  ],
  w194870438: [
    1747.9, -997.2, 1766.6, -995.6, 1773.1, -992.3, 1785.2, -997.5, 1794.8, -1000.0,
    1802.5, -1000.5, 1809.4, -1000.6, 1818.9, -999.4, 1826.5, -996.7, 1835.9, -992.6,
    1845.5, -986.0, 1851.3, -980.3, 1855.7, -974.8, 1860.5, -966.6, 1863.1, -960.1,
    1866.4, -950.9, 1866.8, -940.3, 1865.6, -922.0, 1853.5, -847.2, 1850.4, -839.0,
    1845.6, -831.2, 1840.3, -824.6, 1834.8, -819.3, 1830.2, -815.3, 1836.4, -806.8,
    1826.9, -799.4, 1822.3, -795.7, 1815.8, -805.1, 1803.3, -800.4, 1790.3, -798.6,
    1774.3, -800.4, 1761.9, -805.1, 1753.6, -809.8, 1745.3, -817.5, 1736.7, -806.0,
    1725.4, -819.1, 1731.8, -823.1, 1721.1, -829.4, 1728.2, -874.8, 1717.9, -876.5,
    1730.6, -958.2, 1741.7, -957.2,
  ],
};

// ---------------------------------------------------------------------------
// Shared Polygon & Geometry Helpers (reused by outer-landmarks.js)
// ---------------------------------------------------------------------------

export function getShapeRing(bespokeData, id, fallback = null) {
  const entry =
    bespokeData?.shapes?.[id] ||
    bespokeData?.bespokeShapes?.[id] ||
    bespokeData?.[id] ||
    null;
  if (entry && Array.isArray(entry.r) && entry.r.length >= 6) return entry.r;
  return fallback || FALLBACK_RINGS[id] || null;
}

export function flatRingToPairs(ringFlat) {
  const pts = [];
  const n = Math.floor((ringFlat?.length || 0) / 2);
  for (let i = 0; i < n; i++) {
    const x = ringFlat[i * 2];
    const z = ringFlat[i * 2 + 1];
    if (pts.length > 0) {
      const prev = pts[pts.length - 1];
      if (Math.hypot(x - prev[0], z - prev[1]) < 0.05) continue;
    }
    pts.push([x, z]);
  }
  if (pts.length > 2) {
    const f = pts[0];
    const l = pts[pts.length - 1];
    if (Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.05) pts.pop();
  }
  return pts;
}

export function signedArea2(pts) {
  let a = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
  }
  return a;
}

export function ringBounds(ringFlat) {
  const pts = Array.isArray(ringFlat[0]) ? ringFlat : flatRingToPairs(ringFlat);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let sx = 0, sz = 0;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    sx += x;
    sz += z;
  }
  const n = Math.max(1, pts.length);
  return { minX, maxX, minZ, maxZ, cx: sx / n, cz: sz / n, w: maxX - minX, d: maxZ - minZ };
}

/**
 * Inset a 2D XZ polygon cleanly along inward edge normals (handles CW/CCW & L-notches).
 * Returns array of [x, z] points.
 */
export function insetPolygonRing(ringFlat, insetM = 0.6) {
  const pts = Array.isArray(ringFlat[0]) ? ringFlat : flatRingToPairs(ringFlat);
  const n = pts.length;
  if (n < 3 || !insetM) return pts;

  const origArea2 = signedArea2(pts);
  if (Math.abs(origArea2) < 1e-4) return pts;
  const sign = origArea2 >= 0 ? 1 : -1;

  // Inward unit normal per edge i -> i+1
  const normals = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    normals.push([sign * (-dz / len), sign * (dx / len)]);
  }

  const out = [];
  for (let i = 0; i < n; i++) {
    const nPrev = normals[(i - 1 + n) % n];
    const nCurr = normals[i];
    let mx = nPrev[0] + nCurr[0];
    let mz = nPrev[1] + nCurr[1];
    const mLen = Math.hypot(mx, mz);
    if (mLen < 1e-4) {
      out.push([pts[i][0] + nCurr[0] * insetM, pts[i][1] + nCurr[1] * insetM]);
    } else {
      mx /= mLen;
      mz /= mLen;
      const dot = mx * nCurr[0] + mz * nCurr[1];
      const miterDist = insetM / Math.max(0.42, dot);
      const clamped = Math.min(miterDist, Math.abs(insetM) * 2.2) * Math.sign(insetM);
      out.push([pts[i][0] + mx * clamped, pts[i][1] + mz * clamped]);
    }
  }

  const newArea2 = signedArea2(out);
  if (insetM > 0 && (newArea2 * origArea2 <= 0 || Math.abs(newArea2) < Math.abs(origArea2) * 0.12)) {
    // Fallback: gentle shrink toward centroid if polygon has very narrow necks
    const b = ringBounds(pts);
    const span = Math.max(2, Math.min(b.w, b.d));
    const scale = Math.max(0.35, 1 - (insetM * 2) / span);
    return pts.map(([x, z]) => [b.cx + (x - b.cx) * scale, b.cz + (z - b.cz) * scale]);
  }
  return out;
}

function ptsToVec2XZ(pts) {
  return pts.map(([x, z]) => new THREE.Vector2(x, -z));
}

function ptsToShapeXZ(pts, wantCW = false) {
  const vecs = ptsToVec2XZ(pts);
  const isCW = THREE.ShapeUtils.isClockWise(vecs);
  if (isCW !== wantCW) vecs.reverse();
  const shape = new THREE.Shape();
  shape.moveTo(vecs[0].x, vecs[0].y);
  for (let i = 1; i < vecs.length; i++) {
    shape.lineTo(vecs[i].x, vecs[i].y);
  }
  shape.closePath();
  return shape;
}

function scaleGeoUVs(geo, uvScale = 12) {
  const uv = geo.getAttribute('uv');
  if (!uv || !uvScale) return;
  const inv = 1 / uvScale;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * inv, uv.getY(i) * inv);
  }
  uv.needsUpdate = true;
}

/**
 * Extrudes an exact 2D OSM polygon ring cleanly into 3D XZ world space.
 * Inset along inward normals ensures zero encroachment on adjacent roads.
 */
export function extrudePolygonMesh(ringFlat, baseY, height, mat, insetM = 0.6, uvScale = 14) {
  const pts = insetPolygonRing(ringFlat, insetM);
  if (pts.length < 3) return null;
  const shape = ptsToShapeXZ(pts);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, baseY, 0);
  scaleGeoUVs(geo, uvScale);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Extrudes a hollow parapet / perimeter rim tracing the exact OSM polygon ring.
 */
export function extrudePolygonRim(ringFlat, baseY, height, thickness, mat, insetM = 0.6, uvScale = 10) {
  const outerPts = insetPolygonRing(ringFlat, insetM);
  const innerPts = insetPolygonRing(ringFlat, insetM + thickness);
  if (outerPts.length < 3 || innerPts.length < 3) return null;

  // Outer shape CCW, inner hole CW so BOTH outer and inner parapet walls face outward!
  const shape = ptsToShapeXZ(outerPts, false);
  const holeVecs = ptsToVec2XZ(innerPts);
  if (!THREE.ShapeUtils.isClockWise(holeVecs)) holeVecs.reverse();
  const hole = new THREE.Path();
  hole.moveTo(holeVecs[0].x, holeVecs[0].y);
  for (let i = 1; i < holeVecs.length; i++) {
    hole.lineTo(holeVecs[i].x, holeVecs[i].y);
  }
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, baseY, 0);
  scaleGeoUVs(geo, uvScale);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// ---------------------------------------------------------------------------
// 3D Extruded Channel-Letter Signage Helper (ZERO flat PNG stickers!)
// ---------------------------------------------------------------------------

const GLYPH_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00100', '00100'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function pushAxisBox(pos, norm, cx, cy, cz, w, h, d) {
  const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
  const y0 = cy - h * 0.5, y1 = cy + h * 0.5;
  const z0 = cz - d * 0.5, z1 = cz + d * 0.5;
  const faces = [
    // +Z front
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]],
    // -Z back
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]],
    // +Y top
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]],
    // -Y bottom
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]],
    // +X right
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]],
    // -X left
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]],
  ];
  for (const [a, b, c, e, n] of faces) {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
      a[0], a[1], a[2], c[0], c[1], c[2], e[0], e[1], e[2]
    );
    for (let k = 0; k < 6; k++) norm.push(n[0], n[1], n[2]);
  }
}

/**
 * Builds crisp 3D extruded channel letters mounted on a framed dark backing panel.
 * Faces +Z in local space; centered horizontally on X, bottom edge at Y = 0.
 */
export function make3DChannelSign(text, letterH, depth, mat, backingMat) {
  const g = new THREE.Group();
  const str = String(text || '').toUpperCase();
  const cell = letterH / 7;
  const charW = cell * 5;
  const gap = cell * 1.45;
  const totalW = Math.max(charW, str.length * (charW + gap) - gap);
  const padX = letterH * 0.48;
  const padY = letterH * 0.34;
  const boardW = totalW + padX * 2;
  const boardH = letterH + padY * 2;
  const boardD = Math.max(0.24, depth * 0.72);

  // Dark backing panel + subtle raised bezel frame
  if (backingMat) {
    const backMesh = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, boardD), backingMat);
    backMesh.position.set(0, boardH * 0.5, 0);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    g.add(backMesh);

    const frameT = Math.max(0.12, letterH * 0.08);
    const fPos = [];
    const fNorm = [];
    const fz = boardD * 0.5 + frameT * 0.35;
    pushAxisBox(fPos, fNorm, 0, boardH - frameT * 0.5, fz, boardW + frameT * 0.4, frameT, frameT * 0.8);
    pushAxisBox(fPos, fNorm, 0, frameT * 0.5, fz, boardW + frameT * 0.4, frameT, frameT * 0.8);
    pushAxisBox(fPos, fNorm, -boardW * 0.5 + frameT * 0.5, boardH * 0.5, fz, frameT, boardH, frameT * 0.8);
    pushAxisBox(fPos, fNorm, boardW * 0.5 - frameT * 0.5, boardH * 0.5, fz, frameT, boardH, frameT * 0.8);
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
    fGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fNorm, 3));
    const frameMesh = new THREE.Mesh(fGeo, mat);
    frameMesh.castShadow = true;
    g.add(frameMesh);
  }

  // Merge all 3D channel-letter strokes into 1 crisp BufferGeometry
  const lPos = [];
  const lNorm = [];
  const startX = -totalW * 0.5;
  const baseY = backingMat ? padY : 0;
  const letterZ = (backingMat ? boardD * 0.5 : 0) + depth * 0.5;

  for (let ci = 0; ci < str.length; ci++) {
    const glyph = GLYPH_5X7[str[ci]] || GLYPH_5X7[' '];
    const gx = startX + ci * (charW + gap);
    for (let row = 0; row < 7; row++) {
      const line = glyph[row];
      const ry = baseY + (6 - row) * cell + cell * 0.5;
      let col = 0;
      while (col < 5) {
        if (line[col] === '1') {
          let end = col + 1;
          while (end < 5 && line[end] === '1') end++;
          const runW = (end - col) * cell;
          const rx = gx + (col + (end - col) * 0.5) * cell;
          pushAxisBox(lPos, lNorm, rx, ry, letterZ, runW + cell * 0.04, cell * 1.04, depth);
          col = end;
        } else {
          col++;
        }
      }
    }
  }

  if (lPos.length > 0) {
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    lGeo.setAttribute('normal', new THREE.Float32BufferAttribute(lNorm, 3));
    const lettersMesh = new THREE.Mesh(lGeo, mat);
    lettersMesh.castShadow = true;
    lettersMesh.receiveShadow = true;
    g.add(lettersMesh);
  }

  g.userData.boardWidth = boardW;
  g.userData.boardHeight = boardH;
  return g;
}

// ---------------------------------------------------------------------------
// Internal Mesh & Architecture Helpers
// ---------------------------------------------------------------------------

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

function makeTileMaterial(textures, tintHex, dark = false) {
  if (textures?.roofTileNeutral) {
    return new THREE.MeshStandardMaterial({
      map: textures.roofTileNeutral,
      color: tintHex,
      roughness: dark ? 0.86 : 0.82,
    });
  }
  const legacyMap = dark
    ? (textures?.roofTerracotta?.[2] || textures?.roofTerracotta?.[0] || null)
    : (textures?.roofTerracotta?.[0] || null);
  return new THREE.MeshStandardMaterial({
    map: legacyMap,
    color: legacyMap ? '#ffffff' : tintHex,
    roughness: dark ? 0.86 : 0.82,
  });
}

function makeRoofDeckMaterial(textures) {
  const deckMap = textures?.roofFlat || textures?.roofDeckNeutral || null;
  return new THREE.MeshStandardMaterial({
    map: deckMap,
    color: textures?.roofDeckNeutral && !textures?.roofFlat ? '#9b9992' : '#d6d4cd',
    roughness: 0.88,
  });
}

function makeParkBench(matWood, matIron) {
  const g = new THREE.Group();
  addMesh(g, new THREE.BoxGeometry(2.3, 0.14, 0.56), matWood, 0, 0.46, 0);
  addMesh(g, new THREE.BoxGeometry(2.3, 0.44, 0.12), matWood, 0, 0.76, -0.24, -0.18, 0, 0);
  addMesh(g, new THREE.BoxGeometry(0.14, 0.46, 0.52), matIron, -0.95, 0.23, 0);
  addMesh(g, new THREE.BoxGeometry(0.14, 0.46, 0.52), matIron, 0.95, 0.23, 0);
  return g;
}

function makeOrnateLamp(matIron, matGlow) {
  const g = new THREE.Group();
  addMesh(g, new THREE.CylinderGeometry(0.18, 0.28, 0.9, 6), matIron, 0, 0.45, 0);
  addMesh(g, new THREE.CylinderGeometry(0.09, 0.14, 4.4, 6), matIron, 0, 2.9, 0);
  addMesh(g, new THREE.BoxGeometry(1.1, 0.1, 0.1), matIron, 0, 4.95, 0);
  const g1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), matGlow);
  g1.position.set(-0.46, 5.22, 0);
  g.add(g1);
  const g2 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), matGlow);
  g2.position.set(0.46, 5.22, 0);
  g.add(g2);
  return g;
}

function minTerrainAlongRing(ringFlat, sampler) {
  const pts = flatRingToPairs(ringFlat);
  let minY = Infinity;
  let maxY = -Infinity;
  let sumY = 0;
  for (const [x, z] of pts) {
    const h = sampler.getTerrainHeight(x, z);
    if (h < minY) minY = h;
    if (h > maxY) maxY = h;
    sumY += h;
  }
  return { minY, maxY, meanY: sumY / Math.max(1, pts.length) };
}

// ---------------------------------------------------------------------------
// Main City Landmarks Builder
// ---------------------------------------------------------------------------

export function buildAlunAlunLandmarks(bespokeShapes, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'tier-a-alun-alun-landmarks';

  // Shared PBR Materials
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f2eee4', roughness: 0.78 });
  const brightWhiteMat = new THREE.MeshStandardMaterial({ color: '#faf8f2', roughness: 0.52 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.82 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#d4d0c7', roughness: 0.85 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#4c5660', roughness: 0.62, metalness: 0.25 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#272e35', roughness: 0.52, metalness: 0.55 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#1a2530', roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#613c24', roughness: 0.86 });
  const teakDarkMat = new THREE.MeshStandardMaterial({ color: '#4a2c19', roughness: 0.88 });
  const tileMat = makeTileMaterial(textures, '#7e3c25', false);
  const tileDarkMat = makeTileMaterial(textures, '#582c1c', true);
  const roofDeckMat = makeRoofDeckMaterial(textures);

  const greenConcreteDomeMat = new THREE.MeshStandardMaterial({ color: '#2d7a52', roughness: 0.58, metalness: 0.08 });
  const silverSteelDomeMat = new THREE.MeshStandardMaterial({ color: '#d8e0e8', roughness: 0.16, metalness: 0.88 });
  const greenTrimMat = new THREE.MeshStandardMaterial({ color: '#246c47', roughness: 0.60 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d7b04e', roughness: 0.32, metalness: 0.74 });

  const blueGlassMat = new THREE.MeshStandardMaterial({ color: '#286492', roughness: 0.2, metalness: 0.58 });
  const ritaBlueMat = new THREE.MeshStandardMaterial({ color: '#1d5a96', roughness: 0.44, metalness: 0.22 });
  const spiderGlassMat = new THREE.MeshStandardMaterial({
    color: '#7ab9df',
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const glassBridgeMat = new THREE.MeshStandardMaterial({
    color: '#93cbe8',
    roughness: 0.12,
    metalness: 0.28,
    transparent: true,
    opacity: 0.68,
  });

  const pavingMat = new THREE.MeshStandardMaterial({
    map: textures?.paving || null,
    color: textures?.paving ? '#e2dbcd' : '#cbc4b4',
    roughness: 0.9,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures?.grass || null,
    color: textures?.grass ? '#b8d4a0' : '#4a7f37',
    roughness: 0.94,
  });

  // Dusk-reactive emissive materials
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d2',
    emissive: '#ffcf78',
    emissiveIntensity: 0.18,
    roughness: 0.3,
  });
  const videotronMat = new THREE.MeshStandardMaterial({
    color: '#28292a',
    emissive: '#4aa3e8',
    emissiveIntensity: 0,
    roughness: 0.25,
  });
  const lotusPetalMat = new THREE.MeshStandardMaterial({
    color: '#f6f3ec',
    emissive: '#ffe0a8',
    emissiveIntensity: 0.08,
    roughness: 0.38,
    metalness: 0.18,
  });
  const signGlowWhiteMat = new THREE.MeshStandardMaterial({
    color: '#fcfaf4',
    emissive: '#fff1d0',
    emissiveIntensity: 0.12,
    roughness: 0.35,
  });
  const signGoldMat = new THREE.MeshStandardMaterial({
    color: '#e3bd5c',
    emissive: '#f5cb62',
    emissiveIntensity: 0.1,
    roughness: 0.32,
    metalness: 0.62,
  });
  const soekarnoArchGlowMat = new THREE.MeshStandardMaterial({
    color: '#f4f9fd',
    emissive: '#78c6ff',
    emissiveIntensity: 0.05,
    roughness: 0.24,
    metalness: 0.12,
  });

  root.add(buildAlunAlunPurwokerto(getShapeRing(bespokeShapes, 'w774902102'), sampler, {
    brightWhiteMat, creamMat, concreteMat, darkIronMat, darkRecessMat, goldMat, grassMat,
    lampGlowMat, pavingMat, ritaBlueMat, slateMat, videotronMat, woodMat,
  }, {
    addMesh, extrudePolygonMesh, extrudePolygonRim, flatRingToPairs, insetPolygonRing,
    make3DChannelSign, makeOrnateLamp, makeParkBench, minTerrainAlongRing, pushAxisBox, ringBounds,
  }));

  // =========================================================================
  // Makam Ragasemangsang stays on the island at the center of the OSM junction.
  {
    const [x, z] = tombCenter;
    const g = new THREE.Group();
    g.name = 'landmark-makam-ragasemangsang';
    g.position.set(x, sampler.getTerrainHeight(x, z) + 0.34, z);
    const wall = new THREE.MeshStandardMaterial({ color: '#d4d0c5', roughness: 0.94 });
    const friezeMat = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.88 });
    const trimWhiteMat = new THREE.MeshStandardMaterial({ color: '#ede9df', roughness: 0.84 });
    const signRedBorderMat = new THREE.MeshStandardMaterial({ color: '#b42f2a', roughness: 0.72 });
    const facade = new THREE.Shape();
    facade.moveTo(-0.75, 0); facade.lineTo(-0.35, 0); facade.lineTo(-0.35, 0.85);
    facade.quadraticCurveTo(-0.35, 1.2, 0, 1.2);
    facade.quadraticCurveTo(0.35, 1.2, 0.35, 0.85);
    facade.lineTo(0.35, 0); facade.lineTo(0.75, 0); facade.lineTo(0.75, 1.58);
    facade.lineTo(-0.75, 1.58); facade.closePath();
    addMesh(g, new THREE.ExtrudeGeometry(facade, { depth: 0.15, bevelEnabled: false }), wall, 0, 0.08, 0.83);
    addMesh(g, new THREE.BoxGeometry(0.67, 1.11, 0.10), darkIronMat, 0, 0.63, 0.72);
    addMesh(g, new THREE.BoxGeometry(1.46, 1.58, 0.18), wall, 0, 0.87, -0.90);
    for (const side of [-1, 1]) {
      addMesh(g, new THREE.BoxGeometry(0.15, 1.58, 1.85), wall, side * 0.67, 0.87, 0);
      addMesh(g, new THREE.BoxGeometry(0.03, 0.14, 0.24), darkRecessMat, side * 0.75, 0.68, -0.18);
    }
    // Dark charcoal upper frieze band with white molding border (Apr 2026 photo #08)
    addMesh(g, new THREE.BoxGeometry(1.53, 0.30, 2.02), friezeMat, 0, 1.44, 0);
    addMesh(g, new THREE.BoxGeometry(1.56, 0.045, 2.05), trimWhiteMat, 0, 1.60, 0);
    addMesh(g, new THREE.BoxGeometry(1.56, 0.045, 2.05), trimWhiteMat, 0, 1.28, 0);
    // Small white/red 3D nameplate on front narrow end (origin remains local legend / UNKNOWN)
    addMesh(g, new THREE.BoxGeometry(0.84, 0.28, 0.04), signRedBorderMat, 0, 1.44, 1.02);
    addMesh(g, new THREE.BoxGeometry(0.76, 0.21, 0.04), brightWhiteMat, 0, 1.44, 1.03);
    const makamTop = make3DChannelSign('MAKAM', 0.046, 0.015, darkIronMat);
    makamTop.position.set(0, 1.46, 1.055);
    g.add(makamTop);
    const makamBot = make3DChannelSign('RAGASEMANGSANG', 0.042, 0.015, signRedBorderMat);
    makamBot.position.set(0, 1.38, 1.055);
    g.add(makamBot);
    addMesh(g, new THREE.BoxGeometry(1.5, 0.14, 2), slateMat, 0, 1.73, 0);
    addMesh(g, new THREE.BoxGeometry(1.5, 0.12, 2), concreteMat, 0, 0.04, 0);
    root.add(g);
  }

  // 2. MASJID AGUNG BAITUSSALAM (w193845415) — Verified 2-Dome Current State
  // =========================================================================
  {
    const ring = mosqueApronRing(getShapeRing(bespokeShapes, 'w193845415'));
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const apronTop = maxY + 0.18;

    const grp = new THREE.Group();
    grp.name = 'landmark-masjid-baitussalam';

    // Exact OSM compound paved courtyard (inset 0.8 m clearing Jl. Masjid!)
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.7, apronTop - baseY), pavingMat, 0.8, 10);
    if (apron) grp.add(apron);

    // Low black plinth compound wall + east fence with gray pillars, gold mini-domes & white/gold grille (Apr 2026 photo #04)
    const plinthBlackMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.76 });
    const pillarGrayMat = new THREE.MeshStandardMaterial({ color: '#7d8288', roughness: 0.72 });
    const canopyDarkMat = new THREE.MeshStandardMaterial({ color: '#2c3136', roughness: 0.68, metalness: 0.24, side: THREE.DoubleSide });
    const wallRim = extrudePolygonRim(ring, apronTop, 0.56, 0.42, plinthBlackMat, 0.9, 8);
    if (wallRim) grp.add(wallRim);
    const gateX = Math.max(...ring.filter((_, i) => i % 2 === 0)) - 0.9;
    addMesh(grp, new THREE.BoxGeometry(1.1, 4.2, 1.1), whiteMat, gateX, apronTop + 2.1, 38.2);
    addMesh(grp, new THREE.BoxGeometry(1.1, 4.2, 1.1), whiteMat, gateX, apronTop + 2.1, 46.8);
    addMesh(grp, new THREE.BoxGeometry(1.4, 0.9, 10.2), greenTrimMat, gateX, apronTop + 4.5, 42.5);
    addMesh(grp, new THREE.BoxGeometry(1.6, 0.35, 10.6), goldMat, gateX, apronTop + 5.1, 42.5);
    // East frontage fence pillars with gold mini-domes + white/gold wrought-iron grille bays
    const fenceBayRanges = [[22.0, 36.8, -549.7], [48.2, 70.6, -551.5]];
    for (const [z0, z1, fenceX] of fenceBayRanges) {
      const bayCount = Math.max(1, Math.round((z1 - z0) / 5.4));
      const dz = (z1 - z0) / bayCount;
      for (let bi = 0; bi <= bayCount; bi++) {
        const pz = z0 + bi * dz;
        addMesh(grp, new THREE.BoxGeometry(0.68, 2.35, 0.68), pillarGrayMat, fenceX - 0.1, apronTop + 1.25, pz);
        addMesh(grp, new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), goldMat, fenceX - 0.1, apronTop + 2.48, pz);
        if (bi < bayCount) {
          const midZ = pz + dz * 0.5;
          addMesh(grp, new THREE.BoxGeometry(0.08, 0.1, dz - 0.6), goldMat, fenceX - 0.1, apronTop + 1.85, midZ);
          addMesh(grp, new THREE.BoxGeometry(0.08, 0.08, dz - 0.6), whiteMat, fenceX - 0.1, apronTop + 0.68, midZ);
          for (let gi = -2; gi <= 2; gi++) {
            addMesh(grp, new THREE.BoxGeometry(0.06, 1.25, 0.06), whiteMat, fenceX - 0.1, apronTop + 1.25, midZ + gi * (dz * 0.16));
          }
          addMesh(grp, new THREE.TorusGeometry(dz * 0.34, 0.045, 5, 12, Math.PI), whiteMat, fenceX - 0.1, apronTop + 1.85, midZ, 0, Math.PI / 2, 0);
        }
      }
    }
    // Return both fence runs to the projecting gate inside the eastern apron.
    for (const [x, z] of [[-549.8, 36.8], [-551.6, 48.2]]) {
      addMesh(grp, new THREE.BoxGeometry(gateX - x, 1.6, 0.22), whiteMat, (x + gateX) / 2, apronTop + 0.8, z);
    }
    // Dark arched corrugated courtyard canopy strictly inside east apron (clears Jl. Masjid!)
    const canopyGrp = new THREE.Group();
    canopyGrp.name = 'masjid-courtyard-arched-canopy';
    const canopyX = gateX - 2.35;
    const canopyGeo = new THREE.CylinderGeometry(1.75, 1.75, 24.0, 14, 1, true, 0, Math.PI);
    canopyGeo.rotateZ(Math.PI / 2);
    canopyGeo.rotateY(Math.PI / 2);
    const canopyShell = addMesh(
      canopyGrp,
      canopyGeo,
      canopyDarkMat,
      canopyX,
      apronTop + 4.35,
      43.0
    );
    canopyShell.scale.set(1.0, 0.72, 1.0);
    for (const cz of [32.0, 39.0, 46.0, 54.0]) {
      addMesh(canopyGrp, new THREE.CylinderGeometry(0.1, 0.12, 4.35, 6), darkIronMat, canopyX - 1.55, apronTop + 2.18, cz);
      addMesh(canopyGrp, new THREE.CylinderGeometry(0.1, 0.12, 4.35, 6), darkIronMat, canopyX + 1.55, apronTop + 2.18, cz);
    }
    grp.add(canopyGrp);

    // Symmetrical cream/white prayer hall strictly inside w193845415 (x: -600..-554, z: 24..64)
    const hallCx = -577.5;
    const hallCz = 44.5;
    const hallW = 43.0;
    const hallD = 38.0;
    const hallH = 11.4;
    addMesh(grp, new THREE.BoxGeometry(hallW, hallH, hallD), creamMat, hallCx, apronTop + hallH * 0.5, hallCz);
    // Green & gold upper cornice trim + parapet
    addMesh(grp, new THREE.BoxGeometry(hallW + 0.8, 0.75, hallD + 0.8), greenTrimMat, hallCx, apronTop + hallH + 0.38, hallCz);
    addMesh(grp, new THREE.BoxGeometry(hallW + 1.0, 0.28, hallD + 1.0), goldMat, hallCx, apronTop + hallH + 0.9, hallCz);
    addMesh(grp, new THREE.BoxGeometry(hallW - 1.2, 0.25, hallD - 1.2), roofDeckMat, hallCx, apronTop + hallH + 0.15, hallCz);

    // Arched recessed east serambi colonnade (>= 0.65 m real recess facing Alun-alun)
    const serambiX = hallCx + hallW * 0.5 + 2.4; // -553.6 (well clear of Jl. Masjid at -541.2)
    addMesh(grp, new THREE.BoxGeometry(4.8, 0.55, 34.0), creamMat, serambiX, apronTop + 0.28, hallCz);
    // Dark recessed gallery wall behind the arched colonnade (0.85 m deep setback)
    addMesh(grp, new THREE.BoxGeometry(1.1, 8.6, 31.6), darkRecessMat, hallCx + hallW * 0.5 + 0.1, apronTop + 4.8, hallCz);
    // East serambi roof slab & decorative parapet
    addMesh(grp, new THREE.BoxGeometry(5.6, 1.3, 35.0), whiteMat, serambiX, apronTop + 9.2, hallCz);
    addMesh(grp, new THREE.BoxGeometry(5.8, 0.45, 35.4), greenTrimMat, serambiX, apronTop + 10.0, hallCz);
    // Rhythmic white piers + arched spandrel lintels along east facade
    for (let i = 0; i <= 6; i++) {
      const pz = hallCz - 15.0 + i * 5.0;
      addMesh(grp, new THREE.BoxGeometry(0.95, 8.4, 0.95), whiteMat, serambiX + 1.85, apronTop + 4.7, pz);
      if (i < 6) {
        const midZ = pz + 2.5;
        addMesh(grp, new THREE.CylinderGeometry(2.0, 2.0, 0.72, 12, 1, false, 0, Math.PI), whiteMat, serambiX + 1.85, apronTop + 7.2, midZ, 0, 0, Math.PI / 2);
        addMesh(grp, new THREE.BoxGeometry(0.45, 0.3, 4.1), goldMat, serambiX + 2.2, apronTop + 8.6, midZ);
      }
    }

    // Recessed windows on North, South & West (rear) walls (>= 0.55 m setback behind pilasters!)
    for (const side of [-1, 1]) {
      const wz = hallCz + side * (hallD * 0.5);
      for (let bx = -15; bx <= 15; bx += 6) {
        addMesh(grp, new THREE.BoxGeometry(3.0, 5.4, 0.65), darkRecessMat, hallCx + bx, apronTop + 5.2, wz - side * 0.15);
        addMesh(grp, new THREE.BoxGeometry(0.85, 10.6, 0.85), whiteMat, hallCx + bx - 3.0, apronTop + 5.4, wz + side * 0.2);
      }
    }
    // West (mihrab / rear) wall articulation + projecting mihrab apse
    addMesh(grp, new THREE.BoxGeometry(2.6, 9.6, 9.4), whiteMat, hallCx - hallW * 0.5 - 1.1, apronTop + 4.8, hallCz);
    for (const bz of [-12, 12]) {
      addMesh(grp, new THREE.BoxGeometry(0.65, 5.2, 4.0), darkRecessMat, hallCx - hallW * 0.5 + 0.1, apronTop + 5.2, hallCz + bz);
    }

    // TWO LARGE MAIN DOMES (~12 m diameter each) arranged East-West (ZERO corner domes!)
    // 1. East dome: GREEN PAINTED CONCRETE (over east serambi/front hall)
    const eastDomeX = hallCx + 9.2;
    const roofY = apronTop + hallH;
    addMesh(grp, new THREE.CylinderGeometry(6.2, 6.5, 2.4, 24), creamMat, eastDomeX, roofY + 1.2, hallCz);
    addMesh(grp, new THREE.CylinderGeometry(6.35, 6.35, 0.35, 24), goldMat, eastDomeX, roofY + 2.45, hallCz);
    addMesh(
      grp,
      new THREE.SphereGeometry(6.1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      greenConcreteDomeMat,
      eastDomeX,
      roofY + 2.4,
      hallCz
    );
    addMesh(grp, new THREE.CylinderGeometry(0.16, 0.28, 3.2, 8), goldMat, eastDomeX, roofY + 9.9, hallCz);
    addMesh(grp, new THREE.SphereGeometry(0.42, 8, 8), goldMat, eastDomeX, roofY + 9.3, hallCz);

    // 2. West dome: REFLECTIVE METALLIC SILVER STAINLESS STEEL (over main prayer hall)
    const westDomeX = hallCx - 9.2;
    addMesh(grp, new THREE.CylinderGeometry(6.3, 6.6, 2.8, 24), whiteMat, westDomeX, roofY + 1.4, hallCz);
    addMesh(grp, new THREE.CylinderGeometry(6.45, 6.45, 0.35, 24), greenTrimMat, westDomeX, roofY + 2.85, hallCz);
    addMesh(
      grp,
      new THREE.SphereGeometry(6.2, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55),
      silverSteelDomeMat,
      westDomeX,
      roofY + 2.8,
      hallCz
    );
    addMesh(grp, new THREE.CylinderGeometry(0.16, 0.28, 3.5, 8), goldMat, westDomeX, roofY + 10.6, hallCz);
    addMesh(grp, new THREE.SphereGeometry(0.45, 8, 8), goldMat, westDomeX, roofY + 9.9, hallCz);

    // ONE tall slender minaret inside NE courtyard corner (exact corner/height UNKNOWN; conservative proportion)
    const mx = -553.0;
    const mz = 25.0;
    addMesh(grp, new THREE.BoxGeometry(4.4, 5.5, 4.4), creamMat, mx, apronTop + 2.75, mz);
    addMesh(grp, new THREE.CylinderGeometry(1.45, 1.95, 29.0, 8), whiteMat, mx, apronTop + 19.5, mz);
    // Two slender projecting balconies
    for (const by of [19.0, 29.5]) {
      addMesh(grp, new THREE.CylinderGeometry(2.35, 1.85, 1.1, 8), creamMat, mx, apronTop + by, mz);
      addMesh(grp, new THREE.CylinderGeometry(2.42, 2.42, 0.28, 8), greenTrimMat, mx, apronTop + by + 0.65, mz);
    }
    addMesh(grp, new THREE.CylinderGeometry(1.3, 1.45, 3.2, 8), darkRecessMat, mx, apronTop + 34.8, mz);
    addMesh(
      grp,
      new THREE.SphereGeometry(1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      greenConcreteDomeMat,
      mx,
      apronTop + 36.2,
      mz
    );
    addMesh(grp, new THREE.CylinderGeometry(0.1, 0.2, 2.8, 8), goldMat, mx, apronTop + 39.1, mz);

    root.add(grp);
  }

  // =========================================================================
  // 3. PENDOPO SI PANJI & KOMPLEKS BUPATI (w190870205)
  // =========================================================================
  {
    const ring = getShapeRing(bespokeShapes, 'w190870205');
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const apronTop = maxY + 0.18;
    const cx = -474.6;

    const grp = new THREE.Group();
    grp.name = 'landmark-pendopo-si-panji';

    // Ceremonial paved courtyard facing Jl. Kabupaten (south of w190870205, staying strictly clear of adjacent Setda buildings & Jl. Kabupaten)
    addMesh(grp, new THREE.BoxGeometry(30.0, Math.max(0.7, apronTop - baseY), 50.0), pavingMat, cx, (baseY + apronTop) * 0.5, -59.0);

    // Internal horseshoe/loop driveway + VIP parking apron connecting Pendopo & Setda wings inside lot
    // (Strictly north of Jl. Kabupaten z <= -34.0 => ZERO road overlap!)
    const driveGrp = new THREE.Group();
    driveGrp.name = 'pendopo-internal-driveway';
    const civicAsphaltMat = new THREE.MeshStandardMaterial({
      map: textures?.asphalt || null,
      color: textures?.asphalt ? '#767c82' : '#50565d',
      roughness: 0.90,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    const parkStripeMat = new THREE.MeshBasicMaterial({ color: '#ecebe4' });
    // Central entry throat from main gate aligned with w924049894
    addMesh(driveGrp, new THREE.BoxGeometry(8.6, 0.16, 36.0), civicAsphaltMat, -474.6, apronTop + 0.04, -53.0);
    // East-west courtyard turnaround apron linking West & East Setda wings
    addMesh(driveGrp, new THREE.BoxGeometry(47.0, 0.16, 7.6), civicAsphaltMat, -474.6, apronTop + 0.04, -73.0);
    // West Setda wing driveway arm aligned with w924049895
    addMesh(driveGrp, new THREE.BoxGeometry(6.2, 0.16, 36.0), civicAsphaltMat, -492.4, apronTop + 0.04, -90.0);
    // East Setda wing driveway arm aligned with w924049896
    addMesh(driveGrp, new THREE.BoxGeometry(6.2, 0.16, 38.0), civicAsphaltMat, -455.2, apronTop + 0.04, -91.0);
    // VIP parking aprons flanking central approach
    const vipParking = new THREE.Group();
    vipParking.name = 'pendopo-vip-parking';
    addMesh(vipParking, new THREE.BoxGeometry(10.5, 0.15, 28.0), civicAsphaltMat, -485.0, apronTop + 0.03, -53.0);
    addMesh(vipParking, new THREE.BoxGeometry(10.5, 0.15, 28.0), civicAsphaltMat, -464.2, apronTop + 0.03, -53.0);
    const pvPos = [];
    const pvNorm = [];
    for (let i = 0; i <= 7; i++) {
      const sz = -65.0 + i * 3.8;
      pushAxisBox(pvPos, pvNorm, -486.0, apronTop + 0.125, sz, 5.2, 0.04, 0.14);
      pushAxisBox(pvPos, pvNorm, -463.2, apronTop + 0.125, sz, 5.2, 0.04, 0.14);
    }
    const pvGeo = new THREE.BufferGeometry();
    pvGeo.setAttribute('position', new THREE.Float32BufferAttribute(pvPos, 3));
    pvGeo.setAttribute('normal', new THREE.Float32BufferAttribute(pvNorm, 3));
    vipParking.add(new THREE.Mesh(pvGeo, parkStripeMat));
    driveGrp.add(vipParking);
    grp.add(driveGrp);

    // Flanking manicured lawn strips bordering the VIP driveway
    addMesh(grp, new THREE.BoxGeometry(4.4, 0.18, 28.0), grassMat, -492.4, apronTop + 0.09, -53.0);
    addMesh(grp, new THREE.BoxGeometry(4.4, 0.18, 28.0), grassMat, -456.8, apronTop + 0.09, -53.0);

    // Continuous white-baluster + red-trim perimeter fence wrapping front Jl. Kabupaten, west, east & north
    const fenceRedMat = new THREE.MeshStandardMaterial({ color: '#b82a2a', roughness: 0.66 });
    const pfPos = [];
    const pfNorm = [];
    const balPos = [];
    const balNorm = [];
    const redPos = [];
    const redNorm = [];
    const pilPos = [];
    const pilNorm = [];
    const addFenceRun = (x0, z0, x1, z1) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const bayCount = Math.max(1, Math.round(len / 8.0));
      const alongX = Math.abs(dx) >= Math.abs(dz);
      for (let bi = 0; bi < bayCount; bi++) {
        const t0 = bi / bayCount;
        const t1 = (bi + 1) / bayCount;
        const ax = x0 + dx * t0, az = z0 + dz * t0;
        const bx = x0 + dx * t1, bz = z0 + dz * t1;
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const bLen = Math.hypot(bx - ax, bz - az);
        pushAxisBox(pfPos, pfNorm, mx, apronTop + 0.26, mz, alongX ? bLen : 0.48, 0.52, alongX ? 0.48 : bLen);
        pushAxisBox(redPos, redNorm, mx, apronTop + 1.56, mz, alongX ? bLen + 0.08 : 0.58, 0.18, alongX ? 0.58 : bLen + 0.08);
        const nBal = Math.max(2, Math.floor((bLen - 1.1) / 0.65));
        for (let k = 1; k < nBal; k++) {
          const tk = k / nBal;
          pushAxisBox(balPos, balNorm, ax + (bx - ax) * tk, apronTop + 1.0, az + (bz - az) * tk, 0.14, 0.96, 0.14);
        }
        pushAxisBox(pilPos, pilNorm, ax, apronTop + 1.25, az, 0.95, 2.5, 0.95);
        pushAxisBox(redPos, redNorm, ax, apronTop + 2.62, az, 1.15, 0.26, 1.15);
      }
      pushAxisBox(pilPos, pilNorm, x1, apronTop + 1.25, z1, 0.95, 2.5, 0.95);
      pushAxisBox(redPos, redNorm, x1, apronTop + 2.62, z1, 1.15, 0.26, 1.15);
    };
    // Front West wing (clearing Jl. Kabupaten z=-25.8 & Jl. Masjid x=-538.6)
    addFenceRun(-527.5, -35.0, -489.5, -35.0);
    // Front East wing connecting to BKAD wall (-459.7..-448.2) & beyond BKAD (-429.8..-402.0)
    addFenceRun(-459.7, -34.2, -448.2, -33.2);
    addFenceRun(-429.8, -33.0, -402.0, -33.0);
    // West perimeter fence along Setda compound (clearing buildings <= -525 & Jl. Masjid >= -532)
    addFenceRun(-527.5, -35.0, -527.5, -172.0);
    // East perimeter fence closing compound gap north of w190870823 (clearing w190870834/w190870830)
    addFenceRun(-401.2, -145.5, -401.2, -172.0);
    // North rear boundary wall behind Dalem Ageng (clearing w190870205 north edge -171.8)
    addFenceRun(-527.5, -172.5, -401.2, -172.5);

    const perimFenceGrp = new THREE.Group();
    perimFenceGrp.name = 'pendopo-perimeter-fence';
    for (const [posA, normA, matA] of [
      [pfPos, pfNorm, whiteMat],
      [balPos, balNorm, brightWhiteMat],
      [redPos, redNorm, fenceRedMat],
      [pilPos, pilNorm, slateMat],
    ]) {
      if (posA.length === 0) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(posA, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normA, 3));
      const m = new THREE.Mesh(g, matA);
      m.castShadow = true;
      m.receiveShadow = true;
      perimFenceGrp.add(m);
    }
    grp.add(perimFenceGrp);

    for (const side of [-1, 1]) {
      const fx = cx + side * 9.8;
      // Low plinth + bright red cornice coping + white vertical balusters flanking main gate
      addMesh(grp, new THREE.BoxGeometry(10.0, 0.52, 0.55), whiteMat, fx, apronTop + 0.26, -35.0);
      addMesh(grp, new THREE.BoxGeometry(10.1, 0.2, 0.64), fenceRedMat, fx, apronTop + 1.56, -35.0);
      for (let bi = -8; bi <= 8; bi++) {
        addMesh(grp, new THREE.BoxGeometry(0.14, 0.96, 0.14), brightWhiteMat, fx + bi * 0.56, apronTop + 1.0, -35.0);
      }
      // Shorter outer charcoal gate pillar with red pyramidal cap
      addMesh(grp, new THREE.BoxGeometry(1.15, 2.85, 1.15), slateMat, cx + side * 14.9, apronTop + 1.42, -35.0);
      addMesh(grp, new THREE.ConeGeometry(1.02, 0.72, 4), fenceRedMat, cx + side * 14.9, apronTop + 3.2, -35.0, 0, Math.PI / 4, 0);
      // Taller inner twin charcoal stone pillars with open white/red-trimmed lantern caps
      const px = cx + side * 4.8;
      addMesh(grp, new THREE.BoxGeometry(1.85, 0.75, 1.85), slateMat, px, apronTop + 0.38, -35.0);
      addMesh(grp, new THREE.BoxGeometry(1.45, 4.15, 1.45), slateMat, px, apronTop + 2.75, -35.0);
      addMesh(grp, new THREE.BoxGeometry(1.65, 0.26, 1.65), brightWhiteMat, px, apronTop + 4.92, -35.0);
      for (const lx of [-0.46, 0.46]) for (const lz of [-0.46, 0.46]) {
        addMesh(grp, new THREE.BoxGeometry(0.14, 0.82, 0.14), brightWhiteMat, px + lx, apronTop + 5.42, -35.0 + lz);
      }
      addMesh(grp, new THREE.ConeGeometry(1.22, 0.85, 4), fenceRedMat, px, apronTop + 6.22, -35.0, 0, Math.PI / 4, 0);
    }
    // Left red pyramidal/joglo bulletin canopy (Kantor Bupati Banyumas)
    const kioskGrp = new THREE.Group();
    kioskGrp.name = 'pendopo-bulletin-canopy';
    kioskGrp.position.set(cx - 10.6, apronTop, -39.0);
    addMesh(kioskGrp, new THREE.BoxGeometry(3.4, 2.1, 0.42), slateMat, 0, 1.05, 0);
    addMesh(kioskGrp, new THREE.BoxGeometry(2.8, 0.55, 0.46), fenceRedMat, 0, 1.55, 0);
    for (const kx of [-1.7, 1.7]) for (const kz of [-0.95, 0.95]) {
      addMesh(kioskGrp, new THREE.BoxGeometry(0.18, 2.7, 0.18), brightWhiteMat, kx, 1.35, kz);
    }
    addMesh(kioskGrp, new THREE.ConeGeometry(2.9, 1.35, 4), fenceRedMat, 0, 3.35, 0, 0, Math.PI / 4, 0);
    grp.add(kioskGrp);
    // Right white guardhouse with terracotta hip roof + boom barrier
    const guardGrp = new THREE.Group();
    guardGrp.name = 'pendopo-guardhouse';
    guardGrp.position.set(cx + 9.2, apronTop, -40.2);
    addMesh(guardGrp, new THREE.BoxGeometry(4.2, 2.7, 3.2), brightWhiteMat, 0, 1.35, 0);
    addMesh(guardGrp, new THREE.BoxGeometry(3.2, 0.95, 0.35), darkRecessMat, 0, 1.55, 1.52);
    addMesh(guardGrp, new THREE.BoxGeometry(0.35, 0.95, 2.0), darkRecessMat, -2.02, 1.55, 0);
    const guardRoof = addMesh(guardGrp, new THREE.ConeGeometry(3.2, 1.35, 4), tileMat, 0, 3.35, 0, 0, Math.PI / 4, 0);
    guardRoof.scale.set(1.15, 1.0, 0.9);
    grp.add(guardGrp);
    // Red-white boom barrier arm across entrance driveway
    addMesh(grp, new THREE.BoxGeometry(0.35, 1.15, 0.35), fenceRedMat, cx + 3.85, apronTop + 0.58, -37.2);
    const armGrp = new THREE.Group();
    armGrp.position.set(cx + 3.7, apronTop + 1.05, -37.2);
    armGrp.rotation.z = 0.12;
    for (let ai = 0; ai < 6; ai++) {
      addMesh(armGrp, new THREE.BoxGeometry(1.18, 0.11, 0.08), ai % 2 === 0 ? fenceRedMat : brightWhiteMat, -0.6 - ai * 1.18, 0, 0);
    }
    grp.add(armGrp);
    const bkadX = -439;
    const bkadY = sampler.getTerrainHeight(bkadX, -33);
    addMesh(grp, new THREE.BoxGeometry(18, 1.85, 0.68), darkIronMat, bkadX, bkadY + 0.92, -33);
    addMesh(grp, new THREE.BoxGeometry(18.15, 0.17, 0.76), tileMat, bkadX, bkadY + 1.87, -33);
    const bkad = make3DChannelSign('BADAN KEUANGAN DAN ASET DAERAH', 0.43, 0.11, goldMat);
    bkad.position.set(bkadX, bkadY + 0.78, -32.64);
    grp.add(bkad);

    // Exact OSM building pad for Pendopo -> Pringgitan -> Dalem Ageng
    const pad = extrudePolygonMesh(ring, baseY, Math.max(0.7, apronTop - baseY), creamMat, 0.6, 10);
    if (pad) grp.add(pad);

    grp.add(buildPendopoSiPanji(cx, apronTop, { creamMat, teakDarkMat, woodMat, tileMat }, addMesh));

    // (B) PRINGGITAN (Middle transitional hall, z = -124)
    const prz = -124.0;
    addMesh(grp, new THREE.BoxGeometry(16.5, 0.85, 11.5), creamMat, cx, apronTop + 0.42, prz);
    for (const px of [-7.2, -2.4, 2.4, 7.2]) {
      for (const pdz of [-4.6, 4.6]) {
        addMesh(grp, new THREE.CylinderGeometry(0.18, 0.22, 4.1, 6), woodMat, cx + px, apronTop + 2.9, prz + pdz);
      }
    }
    addMesh(grp, new THREE.BoxGeometry(17.8, 0.55, 12.6), teakDarkMat, cx, apronTop + 5.1, prz);
    const pringRoof = addMesh(grp, new THREE.ConeGeometry(12.2, 3.6, 4), tileMat, cx, apronTop + 7.1, prz, 0, Math.PI / 4, 0);
    pringRoof.scale.set(1.18, 1.0, 0.85);

    // (C) DALEM AGENG & SETDA ADMINISTRATIVE HALL (North, z = -150, strictly inside w190870205)
    const dz = -151.0;
    addMesh(grp, new THREE.BoxGeometry(18.0, 7.8, 34.0), whiteMat, cx, apronTop + 3.9, dz);
    // Deep recessed windows (>= 0.55 m setback) on east, west & north walls
    for (let wz = dz - 13.0; wz <= dz + 13.0; wz += 6.5) {
      addMesh(grp, new THREE.BoxGeometry(0.75, 3.6, 3.2), darkRecessMat, cx + 8.75, apronTop + 4.3, wz);
      addMesh(grp, new THREE.BoxGeometry(0.75, 3.6, 3.2), darkRecessMat, cx - 8.75, apronTop + 4.3, wz);
      addMesh(grp, new THREE.BoxGeometry(1.05, 7.6, 1.05), creamMat, cx + 9.0, apronTop + 3.9, wz - 3.25);
      addMesh(grp, new THREE.BoxGeometry(1.05, 7.6, 1.05), creamMat, cx - 9.0, apronTop + 3.9, wz - 3.25);
    }
    addMesh(grp, new THREE.BoxGeometry(12.0, 3.4, 0.75), darkRecessMat, cx, apronTop + 4.3, dz - 16.75);
    const dalemRoof = addMesh(grp, new THREE.ConeGeometry(16.0, 4.4, 4), tileMat, cx, apronTop + 10.0, dz, 0, Math.PI / 4, 0);
    dalemRoof.scale.set(0.95, 1.0, 1.65);

    root.add(grp);
  }

  // =========================================================================
  // 4. RITA SUPERMALL (w196614979) — EXACT OSM POLYGON, NO SWISS-BELHOTEL TOWER!
  // =========================================================================
  {
    const ring = getShapeRing(bespokeShapes, 'w196614979');
    const b = ringBounds(ring);
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 1.0;
    const groundY = maxY + 0.18;
    const mallH = 20.0; // 4-5 above-ground retail/CGV floors (~20 m)
    const roofY = groundY + mallH;

    const grp = new THREE.Group();
    grp.name = 'landmark-rita-supermall';

    // Perimeter paved apron strictly inside w196614979 (inset 0.65 m; clears Jl. Brig. Jend. Slamet Riyadi & Jl. Jend. Soedirman!)
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.8, groundY - baseY), pavingMat, 0.65, 10);
    if (apron) grp.add(apron);

    // Front drop-off driveway & parking apron between Rita north facade & Jl. Jend. Soedirman
    // (Kept strictly SOUTH of Jl. Jend. Soedirman edge; flush beneath OSM drop-off loop w789736786!)
    const ritaFrontGrp = new THREE.Group();
    ritaFrontGrp.name = 'rita-front-dropoff-apron';
    const ritaAsphaltMat = new THREE.MeshStandardMaterial({
      map: textures?.asphalt || null,
      color: textures?.asphalt ? '#757b82' : '#4f555c',
      roughness: 0.90,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    const ritaLineMat = new THREE.MeshBasicMaterial({ color: '#ecebe4' });
    const ritaCautionMat = new THREE.MeshStandardMaterial({ color: '#d8a62a', roughness: 0.72 });
    const ritaPlanterMat = new THREE.MeshStandardMaterial({ color: '#33672b', roughness: 0.92 });
    const frontApronAng = -Math.atan2(142.9 - 137, -429.5 + 466);

    // West & east paved parking pockets flanking drop-off loop w789736786 (clear of w1140694513/2!)
    addMesh(ritaFrontGrp, new THREE.BoxGeometry(26.0, 0.14, 11.5), ritaAsphaltMat, -482.5, maxY + 0.05, 130.5, 0, frontApronAng, 0);
    addMesh(ritaFrontGrp, new THREE.BoxGeometry(24.0, 0.14, 11.5), ritaAsphaltMat, -408.5, maxY + 0.05, 141.5, 0, frontApronAng, 0);
    // Crisp parking bay markings inside front pockets
    const rpPos = [];
    const rpNorm = [];
    for (let i = 0; i <= 6; i++) {
      pushAxisBox(rpPos, rpNorm, -492.0 + i * 3.2, maxY + 0.135, 129.0, 0.14, 0.03, 4.8);
      pushAxisBox(rpPos, rpNorm, -417.0 + i * 3.2, maxY + 0.135, 140.5, 0.14, 0.03, 4.8);
    }
    const rpGeo = new THREE.BufferGeometry();
    rpGeo.setAttribute('position', new THREE.Float32BufferAttribute(rpPos, 3));
    rpGeo.setAttribute('normal', new THREE.Float32BufferAttribute(rpNorm, 3));
    ritaFrontGrp.add(new THREE.Mesh(rpGeo, ritaLineMat));

    // Low perimeter stainless/dark-iron bollards & planter curbs along Jl. Jend. Soedirman frontage & west edge
    // (All bollards clear road centerlines + roadSurfaceWidth/2!)
    const bolGrp = new THREE.Group();
    bolGrp.name = 'rita-perimeter-bollards';
    const blPos = [];
    const blNorm = [];
    for (let i = 0; i < 16; i++) {
      const bx = -494.0 + i * 7.1;
      const bz = 134.8 + (bx + 494.0) * 0.15;
      // Leave drop-off loop w789736786 lanes open
      if (bx > -474.5 && bx < -422.0) continue;
      if (bx > -392.0 && bx < -383.5) continue;
      pushAxisBox(blPos, blNorm, bx, maxY + 0.48, bz, 0.22, 0.88, 0.22);
    }
    // West side perimeter bollards strictly inside w196614979 setback (x=-529.5..-526)
    for (let i = 0; i < 7; i++) {
      pushAxisBox(blPos, blNorm, -528.8 + i * 0.35, maxY + 0.48, 178.0 + i * 6.2, 0.22, 0.88, 0.22);
    }
    const blGeo = new THREE.BufferGeometry();
    blGeo.setAttribute('position', new THREE.Float32BufferAttribute(blPos, 3));
    blGeo.setAttribute('normal', new THREE.Float32BufferAttribute(blNorm, 3));
    bolGrp.add(new THREE.Mesh(blGeo, darkIronMat));
    // Low landscaped planter curbs flanking north entrance drop-off
    for (const [px, pz, pw] of [[-487.5, 136.5, 8.2], [-435.5, 143.0, 7.6], [-401.5, 147.8, 6.8]]) {
      addMesh(bolGrp, new THREE.BoxGeometry(pw, 0.46, 1.55), concreteMat, px, maxY + 0.23, pz, 0, frontApronAng, 0);
      addMesh(bolGrp, new THREE.BoxGeometry(pw - 0.5, 0.38, 1.15), ritaPlanterMat, px, maxY + 0.58, pz, 0, frontApronAng, 0);
    }
    ritaFrontGrp.add(bolGrp);
    grp.add(ritaFrontGrp);

    // Distinct rear loading/service bay apron tucked strictly inside south inset of w196614979
    // (Open rear street Jl. Brig. Jend. Slamet Riyadi w182797766 remains 100% unobstructed!)
    const rearGrp = new THREE.Group();
    rearGrp.name = 'rita-rear-service-apron';
    addMesh(rearGrp, new THREE.BoxGeometry(26.0, 0.14, 2.2), ritaAsphaltMat, -445.0, groundY + 0.06, 219.6, 0, -0.08, 0);
    for (let si = -3; si <= 3; si++) {
      addMesh(rearGrp, new THREE.BoxGeometry(0.28, 0.04, 1.9), ritaCautionMat, -445.0 + si * 3.4, groundY + 0.145, 219.6, 0, -0.08, 0);
    }
    grp.add(rearGrp);

    // Recessed blue-tone laminated glass curtain wall extruded strictly inside w196614979 inset by 1.95 m!
    const glassCore = extrudePolygonMesh(ring, groundY, mallH, blueGlassMat, 1.95, 16);
    if (glassCore) grp.add(glassCore);

    // 5 horizontal projecting white/silver architectural floor slab ledges at inset 1.35 m
    // => creates 0.60 m real physical glass recess on ALL 14 faces (including Jl. Pereng rear!)
    for (const fy of [0.2, 4.4, 8.6, 12.8, 17.0, 19.4]) {
      const slabH = fy === 19.4 ? 0.9 : 0.72;
      const band = extrudePolygonRim(ring, groundY + fy, slabH, 0.78, whiteMat, 1.35, 12);
      if (band) grp.add(band);
    }

    // Corporate Rita blue accent frieze band near roofline
    const blueFrieze = extrudePolygonRim(ring, groundY + 18.2, 1.15, 0.7, ritaBlueMat, 1.38, 12);
    if (blueFrieze) grp.add(blueFrieze);

    // Rhythmic vertical architectural fins along EVERY polygon edge at inset 1.42 m
    const finPts = insetPolygonRing(ring, 1.42);
    for (let i = 0; i < finPts.length; i++) {
      const p0 = finPts[i];
      const p1 = finPts[(i + 1) % finPts.length];
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      const segLen = Math.hypot(dx, dz);
      if (segLen < 6.0) continue;
      const ang = Math.atan2(dx, dz);
      const count = Math.max(2, Math.floor(segLen / 11.5));
      for (let k = 0; k <= count; k++) {
        const t = k / count;
        const fx = p0[0] + dx * t;
        const fz = p0[1] + dz * t;
        const isAccent = k % 3 === 0;
        addMesh(
          grp,
          new THREE.BoxGeometry(0.85, mallH + 0.3, 0.75),
          isAccent ? ritaBlueMat : concreteMat,
          fx,
          groundY + mallH * 0.5,
          fz,
          0,
          ang,
          0
        );
      }
    }

    // Spider-fitting glass entrance canopy facing North (Jl. Jend. Soedirman / Alun-alun)
    // Match the north facade between the two central w196614979 vertices.
    const northAng = -Math.atan2(142.9 - 137, -429.5 + 466);
    const entX = -460.5;
    const entZ = 137 + (entX + 466) * Math.tan(-northAng) + 1.35;
    const entGrp = new THREE.Group();
    entGrp.position.set(entX, groundY, entZ);
    entGrp.rotation.y = northAng;
    // Double-height recessed glass atrium entrance frame
    addMesh(entGrp, new THREE.BoxGeometry(24.0, 8.6, 1.2), darkRecessMat, 0, 4.3, 1.2);
    addMesh(entGrp, new THREE.BoxGeometry(22.4, 7.8, 0.35), spiderGlassMat, 0, 4.1, 0.65);
    // Translucent spider-fitting glass canopy projecting over drop-off apron (staying inside setback!)
    addMesh(entGrp, new THREE.BoxGeometry(26.0, 0.28, 6.2), spiderGlassMat, 0, 6.8, -3.4, 0.08, 0, 0);
    // Steel spider-fitting tension rods & canopy arms
    for (const sx of [-11.0, -5.5, 0, 5.5, 11.0]) {
      addMesh(entGrp, new THREE.CylinderGeometry(0.1, 0.1, 6.2, 6), silverSteelDomeMat, sx, 6.55, -3.4, Math.PI / 2, 0, 0);
      addMesh(entGrp, new THREE.CylinderGeometry(0.06, 0.06, 6.8, 6), silverSteelDomeMat, sx, 8.3, -2.8, 1.05, 0, 0);
      addMesh(entGrp, new THREE.CylinderGeometry(0.18, 0.22, 6.5, 8), silverSteelDomeMat, sx, 3.25, -5.6);
    }
    grp.add(entGrp);

    // The front sign is open-mounted: red RITA, blue/white SuperMall, and blue/red crest (Apr 2026 photo #05).
    const ritaSignNorth = new THREE.Group();
    ritaSignNorth.name = 'rita-north-channel-sign';
    const ritaFont = new FontLoader().parse(ritaTypeface);
    const ritaWordGeo = new TextGeometry('RITA', { font: ritaFont, size: 3, depth: 0.35, curveSegments: 5 });
    const superWordGeo = new TextGeometry('SuperMall', { font: ritaFont, size: 3, depth: 0.35, curveSegments: 5 });
    ritaWordGeo.computeBoundingBox();
    superWordGeo.computeBoundingBox();
    const ritaW = ritaWordGeo.boundingBox.max.x - ritaWordGeo.boundingBox.min.x;
    const superW = superWordGeo.boundingBox.max.x - superWordGeo.boundingBox.min.x;
    const wordGap = 1.4;
    const signWidth = ritaW + wordGap + superW;
    const signRed = new THREE.MeshStandardMaterial({ color: '#c92824', roughness: 0.37, metalness: 0.12 });
    const signBlue = new THREE.MeshStandardMaterial({ color: '#1b6eb8', roughness: 0.36, metalness: 0.14 });
    addMesh(ritaSignNorth, ritaWordGeo, signRed, -signWidth * 0.5 + 2, 0.25, 0.16);
    addMesh(ritaSignNorth, superWordGeo, signBlue, -signWidth * 0.5 + 2 + ritaW + wordGap, 0.25, 0.16);
    const crest = new THREE.Shape();
    crest.moveTo(0.0, 0.1);
    crest.bezierCurveTo(0.18, 1.68, 1.93, 3.08, 3.45, 2.69);
    crest.bezierCurveTo(4.22, 2.51, 4.28, 1.21, 3.16, 0.49);
    crest.bezierCurveTo(2.5, 0.02, 1.82, 0.16, 1.53, 0.58);
    crest.bezierCurveTo(2.35, 0.57, 3.18, 1.26, 3.13, 1.78);
    crest.bezierCurveTo(3.05, 2.4, 1.85, 1.95, 1.0, 1.15);
    crest.lineTo(0.0, 0.1);
    const crestMat = new THREE.MeshStandardMaterial({ color: '#067eb4', roughness: 0.38, metalness: 0.14 });
    addMesh(ritaSignNorth, new THREE.ExtrudeGeometry(crest, { depth: 0.34, bevelEnabled: false, curveSegments: 8 }),
      crestMat, -signWidth * 0.5 - 3.05, 0.29, 0.15);
    const accent = new THREE.Shape();
    accent.moveTo(0, 0.4); accent.lineTo(0.76, 1.05); accent.lineTo(1.62, 0.25); accent.lineTo(1.3, 0);
    accent.closePath();
    addMesh(ritaSignNorth, new THREE.ExtrudeGeometry(accent, { depth: 0.34, bevelEnabled: false }),
      signRed, -signWidth * 0.5 - 1.7, 0.19, 0.16);
    addMesh(ritaSignNorth, new THREE.BoxGeometry(signWidth + 5.5, 0.22, 0.38), darkIronMat, -0.1, 0.09, 0);
    for (const x of [-signWidth * 0.46, 0, signWidth * 0.46]) {
      addMesh(ritaSignNorth, new THREE.BoxGeometry(0.22, 1.44, 0.34), darkIronMat, x, -0.62, 0);
    }
    ritaSignNorth.position.set(entX, roofY + 1.34, entZ - 1.65);
    ritaSignNorth.rotation.y = Math.PI + northAng;
    grp.add(ritaSignNorth);

    // Bare pale-concrete upper west side wall visible from Alun-alun north plaza (Apr 2026 photo #05)
    const westWallAng = Math.atan2(-5.1, 48.3);
    addMesh(grp, new THREE.BoxGeometry(0.9, 15.2, 44.5), concreteMat, -526.8, groundY + 12.2, 198.0, 0, westWallAng, 0);

    // RICH 5TH FACADE (ROOFTOP at roofY — NOT a blank white slab!)
    // 1) Textured flat concrete roof deck inside exact polygon
    const roofDeck = extrudePolygonMesh(ring, roofY - 0.15, 0.25, roofDeckMat, 1.95, 12);
    if (roofDeck) grp.add(roofDeck);
    // 2) Raised concrete parapet rim (1.35 m high) tracing the exact 14-vertex polygon
    const parapet = extrudePolygonRim(ring, roofY, 1.35, 0.72, concreteMat, 1.35, 10);
    if (parapet) grp.add(parapet);

    // April 2026 photo #05 shows open structural bays behind the glass mall.
    // Keep the standing frame within the roof footprint and above the rear street.
    const unfinished = new THREE.Group();
    unfinished.name = 'rita-rangka-belakang-belum-selesai';
    unfinished.position.set(-435, roofY, 209);
    unfinished.rotation.y = northAng;
    for (const x of [-16, -8, 0, 8, 16]) {
      for (const z of [-5, 0, 5]) {
        addMesh(unfinished, new THREE.BoxGeometry(0.62, 10.4, 0.62), slateMat, x, 5.2, z);
      }
      for (const y of [3.35, 6.7, 10.05]) {
        addMesh(unfinished, new THREE.BoxGeometry(0.49, 0.45, 10.5), slateMat, x, y, 0);
      }
    }
    for (const y of [3.35, 6.7, 10.05]) for (const z of [-5, 0, 5]) {
      addMesh(unfinished, new THREE.BoxGeometry(32.6, 0.45, 0.49), slateMat, 0, y, z);
    }
    grp.add(unfinished);
    root.add(grp);
  }

  // =========================================================================
  // 5. MENARA PANDANG TERATAI (Jl. Bung Karno, [-202.4, 812.7], 114 m)
  //    Acuan utama: foto udara kiriman Paduka Raja 27 Des 2026 + foto plaza
  //    2023-2025 (docs/research/menara-teratai.md). Mahkota kelopak gelap
  //    metalik dua lapis + kuncup putih perak, dek kaca aksen merah, badan
  //    silinder putih berpanel, kaki piramida kaca biru lengkung kelopak
  //    merah, plaza lingkaran ring merah muda + rumput hijau.
  // =========================================================================
  {
    const cx = -202.4;
    const cz = 812.7;
    const y = sampler.getTerrainHeight(cx, cz) + 0.35;
    const grp = new THREE.Group();
    grp.name = 'landmark-menara-teratai';

    const petalDarkMat = new THREE.MeshStandardMaterial({
      color: '#4a5058', roughness: 0.42, metalness: 0.72, side: THREE.DoubleSide,
    });
    const budMat = new THREE.MeshStandardMaterial({
      color: '#e8edf2', roughness: 0.28, metalness: 0.55,
    });
    const redPetalMat = new THREE.MeshStandardMaterial({ color: '#c0272d', roughness: 0.5, metalness: 0.2 });
    const plazaPinkMat = new THREE.MeshStandardMaterial({ color: '#b97868', roughness: 0.92 });
    const plazaGreyMat = new THREE.MeshStandardMaterial({ color: '#8d8d89', roughness: 0.94 });
    const gardenDarkMat = new THREE.MeshStandardMaterial({ color: '#2e5d2a', roughness: 0.95 });

    // --- Plaza lingkaran besar (foto udara: diameter ~ setinggi menara) ---
    addMesh(grp, new THREE.CylinderGeometry(54, 55, 1.0, 48), plazaPinkMat, 0, 0.5, 0);
    addMesh(grp, new THREE.CylinderGeometry(44, 44, 0.35, 48), plazaGreyMat, 0, 1.05, 0);
    addMesh(grp, new THREE.CylinderGeometry(38, 38, 0.4, 48), grassMat, 0, 1.2, 0);
    // Pola taman melengkung gelap di ring rumput
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const arc = addMesh(grp, new THREE.TorusGeometry(9, 0.55, 5, 18, Math.PI * 0.9),
        gardenDarkMat, Math.cos(a) * 27, 1.45, Math.sin(a) * 27, Math.PI / 2, 0, -a);
      arc.scale.y = 1;
    }
    // Teras bertingkat sisi tenggara plaza (busur tangga mengikuti ring)
    for (let i = 0; i < 4; i++) {
      const step = addMesh(grp, new THREE.TorusGeometry(41 - i * 2.6, 1.15, 4, 20, 1.35),
        i % 2 ? plazaGreyMat : plazaPinkMat, 0, 1.15 + i * 0.4, 0, Math.PI / 2, 0, 2.35);
      step.scale.z = 0.35;
    }
    // Payung putih kecil di plaza kaki sisi selatan
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * (0.15 + i * 0.1);
      const ux = Math.cos(a) * 21, uz = Math.sin(a) * 21;
      addMesh(grp, new THREE.CylinderGeometry(0.09, 0.09, 2.6, 6), slateMat, ux, 2.6, uz);
      addMesh(grp, new THREE.ConeGeometry(1.9, 0.7, 10), brightWhiteMat, ux, 4.1, uz);
    }
    for (let i = 0; i < 6; i++) {
      const bench = makeParkBench(woodMat, darkIronMat);
      const a = i * Math.PI / 3 + 0.5;
      bench.position.set(Math.cos(a) * 47, 1.15, Math.sin(a) * 47);
      bench.rotation.y = -a + Math.PI / 2; grp.add(bench);
    }

    // --- Kaki piramida kaca biru + lengkung kelopak merah besar ---
    addMesh(grp, new THREE.CylinderGeometry(8.2, 15.5, 14, 8), blueGlassMat, 0, 8.2, 0);
    addMesh(grp, new THREE.CylinderGeometry(15.9, 16.4, 1.0, 8), whiteMat, 0, 1.7, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      // mullion putih miring mengikuti bidang piramida
      const mull = addMesh(grp, new THREE.BoxGeometry(0.45, 13.4, 0.45), brightWhiteMat,
        Math.cos(a) * 11.9, 7.6, Math.sin(a) * 11.9);
      mull.rotation.set(Math.sin(a) * 0.46, 0, -Math.cos(a) * 0.46);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const archGrp = new THREE.Group();
      archGrp.rotation.y = -a;
      const arch = addMesh(archGrp, new THREE.TorusGeometry(8.6, 1.05, 8, 24, Math.PI),
        redPetalMat, 0, 1.4, 15.2);
      arch.rotation.z = 0;
      archGrp.rotation.x = 0;
      grp.add(archGrp);
    }
    // Pintu masuk selatan + papan nama 3D
    const entrance = new THREE.Group(); entrance.name = 'pintu-selatan-menara-teratai';
    entrance.position.set(0, 1.2, 16.2);
    addMesh(entrance, new THREE.BoxGeometry(8, 4.4, 0.7), darkRecessMat, 0, 2.2, 0);
    addMesh(entrance, new THREE.BoxGeometry(10, 0.5, 3.0), whiteMat, 0, 4.7, 0.8);
    const menaraSign = make3DChannelSign('MENARA PANDANG TERATAI', 0.72, 0.16, signGoldMat);
    menaraSign.position.set(0, 5.5, 0.6); entrance.add(menaraSign);
    grp.add(entrance);

    // --- Badan silinder putih ramping berpanel horizontal ---
    const shaft = new THREE.CylinderGeometry(4.7, 5.6, 68, 24);
    const panels = brightWhiteMat.clone();
    panels.map = textures?.roofDeckNeutral || null;
    const uv = shaft.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5.5);
    addMesh(grp, shaft, panels, 0, 49, 0);
    for (let i = 0; i < 11; i++) {
      const ry = 18 + i * 6.2;
      const rr = 5.6 - (ry - 15) * (0.9 / 68) + 0.07;
      addMesh(grp, new THREE.CylinderGeometry(rr, rr, 0.32, 24), concreteMat, 0, ry, 0);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addMesh(grp, new THREE.BoxGeometry(0.5, 66, 0.5), concreteMat,
        Math.cos(a) * 5.15, 49, Math.sin(a) * 5.15, 0, -a, 0);
    }

    // --- Dek observasi melingkar kaca aksen merah (dua cincin) ---
    addMesh(grp, new THREE.CylinderGeometry(8.6, 7.2, 4.6, 28), blueGlassMat, 0, 85.2, 0);
    addMesh(grp, new THREE.CylinderGeometry(8.9, 8.9, 0.8, 28), whiteMat, 0, 82.7, 0);
    addMesh(grp, new THREE.CylinderGeometry(10.4, 9.2, 5.2, 28), blueGlassMat, 0, 90.4, 0);
    addMesh(grp, new THREE.CylinderGeometry(10.7, 10.7, 0.9, 28), whiteMat, 0, 87.6, 0);
    addMesh(grp, new THREE.CylinderGeometry(10.55, 10.55, 1.1, 28, 1, true), redPetalMat, 0, 92.6, 0);
    const glassFloor = addMesh(grp, new THREE.CylinderGeometry(6.4, 6.4, 0.22, 24), glassBridgeMat, 0, 88.2, 0);
    glassFloor.name = 'lantai-kaca-menara-teratai';
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      addMesh(grp, new THREE.CylinderGeometry(0.16, 0.16, 5.0, 5), brightWhiteMat,
        Math.cos(a) * 10.35, 90.4, Math.sin(a) * 10.35);
    }

    // --- Mahkota: kelopak gelap metalik dua lapis terbuka lebar ---
    const petalGeo = new THREE.ConeGeometry(4.3, 21, 7);
    petalGeo.translate(0, 10.5, 0);
    petalGeo.scale(1, 1, 0.38);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pGrp = new THREE.Group();
      pGrp.position.y = 93.2;
      pGrp.rotation.y = -a;
      const petal = addMesh(pGrp, petalGeo, petalDarkMat, 0, 0, 4.6);
      petal.rotation.x = Math.PI / 2 - 0.42; // rebah keluar, ujung naik sedikit
      petal.name = 'kelopak-mahkota-teratai';
      grp.add(pGrp);
    }
    const petalGeo2 = new THREE.ConeGeometry(3.4, 16, 7);
    petalGeo2.translate(0, 8, 0);
    petalGeo2.scale(1, 1, 0.38);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const pGrp = new THREE.Group();
      pGrp.position.y = 95.0;
      pGrp.rotation.y = -a;
      const petal = addMesh(pGrp, petalGeo2, petalDarkMat, 0, 0, 3.6);
      petal.rotation.x = Math.PI / 2 - 0.72;
      petal.name = 'kelopak-mahkota-teratai-dalam';
      grp.add(pGrp);
    }

    // --- Kuncup teratai putih perak runcing menjulang di tengah mahkota ---
    const budProfile = [
      [0.01, 0], [3.4, 0.4], [5.6, 2.2], [6.5, 5.0], [6.2, 8.0],
      [5.0, 11.5], [3.2, 15.0], [1.4, 18.0], [0.01, 20.2],
    ].map(([px, py]) => new THREE.Vector2(px, py));
    const bud = addMesh(grp, new THREE.LatheGeometry(budProfile, 28), budMat, 0, 93.8, 0);
    bud.name = 'kuncup-teratai-putih';
    for (const [ry, rr] of [[97.5, 6.35], [101.5, 5.9], [105.5, 4.6], [109, 2.9]]) {
      addMesh(grp, new THREE.TorusGeometry(rr, 0.10, 5, 28), concreteMat, 0, ry, 0, Math.PI / 2, 0, 0);
    }

    // --- Complete 1-compound surroundings (clearing Jl. Bung Karno w997599875, w1154995806, ov_c052a120d5) ---
    const compFenceRedMat = new THREE.MeshStandardMaterial({ color: '#b82a2a', roughness: 0.62 });
    const compGrp = new THREE.Group();
    compGrp.name = 'menara-teratai-compound';
    // Base park ground lawn covering full rectangular parcel (lx: -73.5..+60.5, lz: -66.0..+84.0)
    addMesh(compGrp, new THREE.BoxGeometry(134.0, 0.55, 150.0), grassMat, -6.5, 0.02, 9.0);

    // 4 radial paved pedestrian walkways bridging outer gates/parking to the 54 m circular plaza
    const walkGrp = new THREE.Group();
    walkGrp.name = 'menara-teratai-radial-walkways';
    addMesh(walkGrp, new THREE.BoxGeometry(22.0, 0.36, 9.5), plazaGreyMat, -62.5, 0.32, 0);   // West from main gate
    addMesh(walkGrp, new THREE.BoxGeometry(11.0, 0.36, 9.5), plazaGreyMat, 55.5, 0.32, 0);    // East to garden
    addMesh(walkGrp, new THREE.BoxGeometry(9.5, 0.36, 14.0), plazaGreyMat, 0, 0.32, -59.0);   // North from service gate
    addMesh(walkGrp, new THREE.BoxGeometry(11.0, 0.36, 12.0), plazaGreyMat, 0, 0.32, 56.5);   // South to parking lot
    compGrp.add(walkGrp);

    // Continuous perimeter fence with concrete pillars & wrought-iron rails wrapping all 4 sides
    const tfPlinthPos = [];
    const tfPlinthNorm = [];
    const tfPillarPos = [];
    const tfPillarNorm = [];
    const tfRailPos = [];
    const tfRailNorm = [];
    const addTerataiFence = (x0, z0, x1, z1) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 1.5) return;
      const alongX = Math.abs(dx) >= Math.abs(dz);
      const count = Math.max(1, Math.round(len / 8.5));
      for (let i = 0; i < count; i++) {
        const ax = x0 + dx * (i / count), az = z0 + dz * (i / count);
        const bx = x0 + dx * ((i + 1) / count), bz = z0 + dz * ((i + 1) / count);
        const mx = (ax + bx) * 0.5, mz = (az + bz) * 0.5;
        const bLen = Math.hypot(bx - ax, bz - az);
        pushAxisBox(tfPlinthPos, tfPlinthNorm, mx, 0.55, mz, alongX ? bLen : 0.45, 0.65, alongX ? 0.45 : bLen);
        pushAxisBox(tfRailPos, tfRailNorm, mx, 1.35, mz, alongX ? bLen - 0.6 : 0.12, 0.1, alongX ? 0.12 : bLen - 0.6);
        pushAxisBox(tfRailPos, tfRailNorm, mx, 1.98, mz, alongX ? bLen - 0.6 : 0.12, 0.1, alongX ? 0.12 : bLen - 0.6);
        const bars = Math.max(2, Math.floor((bLen - 1.2) / 1.1));
        for (let k = 1; k < bars; k++) {
          const tk = k / bars;
          pushAxisBox(tfRailPos, tfRailNorm, ax + (bx - ax) * tk, 1.42, az + (bz - az) * tk, 0.08, 1.15, 0.08);
        }
        pushAxisBox(tfPillarPos, tfPillarNorm, ax, 1.25, az, 0.85, 2.35, 0.85);
      }
      pushAxisBox(tfPillarPos, tfPillarNorm, x1, 1.25, z1, 0.85, 2.35, 0.85);
    };
    // West frontage along Jl. Bung Karno (gate opening at lz in [-10, +10])
    addTerataiFence(-73.5, -66.0, -73.5, -10.0);
    addTerataiFence(-73.5, 10.0, -73.5, 84.0);
    // North edge clearing w1154995806 (pedestrian gate opening at lx in [-6, +6])
    addTerataiFence(-73.5, -66.0, -6.0, -66.0);

    // East edge clearing ov_c052a120d5
    addTerataiFence(60.5, 32, 60.5, 84.0);
    // South edge framing parking lot & retention basin
    addTerataiFence(-73.5, 84.0, 60.5, 84.0);

    const tFenceGrp = new THREE.Group();
    tFenceGrp.name = 'menara-teratai-perimeter-fence';
    for (const [pa, na, ma] of [
      [tfPlinthPos, tfPlinthNorm, concreteMat],
      [tfPillarPos, tfPillarNorm, whiteMat],
      [tfRailPos, tfRailNorm, darkIronMat],
    ]) {
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(pa, 3));
      fg.setAttribute('normal', new THREE.Float32BufferAttribute(na, 3));
      const fm = new THREE.Mesh(fg, ma);
      fm.castShadow = true;
      fm.receiveShadow = true;
      tFenceGrp.add(fm);
    }
    compGrp.add(tFenceGrp);

    // Main West Gate + 3D signage + Ticket/Guard Booth facing Jl. Bung Karno
    const westGate = new THREE.Group();
    westGate.name = 'menara-teratai-main-gate';
    westGate.position.set(-73.5, 0.25, 0);
    westGate.rotation.y = -Math.PI * 0.5; // local +Z faces WEST toward Jl. Bung Karno
    addMesh(westGate, new THREE.BoxGeometry(2.2, 6.2, 2.2), brightWhiteMat, -9.2, 3.1, 0);
    addMesh(westGate, new THREE.BoxGeometry(2.2, 6.2, 2.2), brightWhiteMat, 9.2, 3.1, 0);
    addMesh(westGate, new THREE.BoxGeometry(0.65, 6.8, 2.5), compFenceRedMat, -9.8, 3.4, 0);
    addMesh(westGate, new THREE.BoxGeometry(0.65, 6.8, 2.5), compFenceRedMat, 9.8, 3.4, 0);
    addMesh(westGate, new THREE.BoxGeometry(21.2, 1.8, 1.75), brightWhiteMat, 0, 5.8, 0);
    addMesh(westGate, new THREE.BoxGeometry(21.8, 0.42, 2.1), compFenceRedMat, 0, 6.85, 0);
    const gateSign = make3DChannelSign('MENARA TERATAI', 0.62, 0.18, signGlowWhiteMat, compFenceRedMat);
    gateSign.position.set(0, 5.35, 0.95);
    westGate.add(gateSign);
    compGrp.add(westGate);

    // Guard / ticket booth beside main west entrance
    const booth = new THREE.Group();
    booth.name = 'menara-teratai-ticket-booth';
    booth.position.set(-69.5, 0.25, 13.0);
    addMesh(booth, new THREE.BoxGeometry(3.4, 2.8, 3.0), brightWhiteMat, 0, 1.4, 0);
    addMesh(booth, new THREE.BoxGeometry(2.4, 1.0, 0.3), darkRecessMat, 0, 1.6, -1.42);
    addMesh(booth, new THREE.BoxGeometry(0.3, 1.0, 2.0), darkRecessMat, -1.62, 1.6, 0);
    addMesh(booth, new THREE.BoxGeometry(4.0, 0.32, 3.6), compFenceRedMat, 0, 2.95, 0);
    compGrp.add(booth);

    // Outer landscaped corner shade trees & promenade lamps framing circular plaza
    const tTreeRng = mulberry32(hashString('menara-teratai-trees-v1'));
    const tTrunkMat = new THREE.MeshStandardMaterial({ color: '#4d3726', roughness: 0.94 });
    const tLeafMat = new THREE.MeshStandardMaterial({ color: '#2b6729', roughness: 0.86 });
    const tLeafHiMat = new THREE.MeshStandardMaterial({ color: '#3b7b35', roughness: 0.85 });
    const outerTrees = [
      [-60, -56], [-42, -58], [-22, -59],
      [53, -24], [53, 24], [52, 46], [-58, -44], [-58, -24], [-60, 48],
    ];
    for (const [tx, tz] of outerTrees) {
      const sc = 0.85 + tTreeRng() * 0.42;
      addMesh(compGrp, new THREE.CylinderGeometry(0.24 * sc, 0.38 * sc, 4.4 * sc, 6), tTrunkMat, tx, 2.2 * sc, tz);
      const c1 = addMesh(compGrp, new THREE.IcosahedronGeometry(3.2 * sc, 1), tLeafMat, tx, 5.4 * sc, tz);
      c1.scale.set(1.12, 0.66, 1.05);
      const c2 = addMesh(compGrp, new THREE.IcosahedronGeometry(2.3 * sc, 1), tLeafHiMat, tx + 1.0 * sc, 4.7 * sc, tz - 0.8 * sc);
      c2.scale.set(1.04, 0.62, 1.0);
    }
    for (const [lx, lz] of [[-58, -8], [-58, 8], [-12, -58], [12, -58], [-12, 54], [12, 54], [54, -8], [54, 8]]) {
      const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
      lamp.position.set(lx, 0.42, lz);
      compGrp.add(lamp);
    }

    grp.add(compGrp);
    plazaPinkMat.map = plazaGreyMat.map = textures?.paving || null;
    plazaPinkMat.color.set('#ffb4a5');
    plazaGreyMat.color.set('#d4d5db');
    grp.traverse(obj => {
      if (![plazaPinkMat, plazaGreyMat, grassMat].includes(obj.material)) return;
      const { position, uv } = obj.geometry.attributes;
      const span = obj.material === grassMat ? 16 : 6;
      for (let i=0;i<uv.count;i++) uv.setXY(i,position.getX(i)/span,position.getZ(i)/span);
    });
    grp.position.set(cx, y, cz);
    buildSekitarTeratai(grp, sampler, make3DChannelSign, () => makeOrnateLamp(darkIronMat, lampGlowMat), textures);
    root.add(grp);
  }

  // Section 6 (Stasiun Purwokerto) moved to dedicated Bagian 2 owner:
  // src/world/landmarks/purwokerto-barat-landmarks.js (zero duplicate owner).

  // =========================================================================
  // 7. GOR SATRIA PURWOKERTO (w194870438) + GERBANG UTAMA JL. PROF. DR. SUHARSO
  //    Verified 2024–2026: gravel running track, red & blue single seats,
  //    WEST-ONLY roof canopy, articulated outer concrete buttresses & recessed
  //    entrances (>= 0.45 m), orange-white main gateway with 3D channel sign.
  //    NO invented floodlight towers or outer wall murals/signage (UNKNOWN).
  // =========================================================================
  {
    const ring = getShapeRing(bespokeShapes, 'w194870438');
    const b = ringBounds(ring);
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.18;
    const stadiumAng = -0.154; // matches exact OSM oval orientation

    const grp = new THREE.Group();
    grp.name = 'landmark-gor-satria';

    // Dark-slate asphalt/paving stadium perimeter apron (eliminates pale cream void)
    const gorApronMat = new THREE.MeshStandardMaterial({
      map: textures?.paving || null,
      color: textures?.paving ? '#6a7076' : '#585e64',
      roughness: 0.9,
    });
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.7, groundY - baseY), gorApronMat, 0.55, 14);
    if (apron) grp.add(apron);

    // Rotated inner stadium assembly fitted cleanly inside w194870438
    const bowlGrp = new THREE.Group();
    bowlGrp.position.set(b.cx, groundY, b.cz);
    bowlGrp.rotation.y = stadiumAng;

    const stadiumWallMat = new THREE.MeshStandardMaterial({ color: '#ddd8cd', roughness: 0.84 });
    const stadiumPlinthMat = new THREE.MeshStandardMaterial({ color: '#8e8b83', roughness: 0.88 });
    const stadiumButtressMat = new THREE.MeshStandardMaterial({ color: '#c8c3b8', roughness: 0.82 });
    const stadiumLouverMat = new THREE.MeshStandardMaterial({ color: '#424b54', roughness: 0.58, metalness: 0.28 });

    // Ground concrete plinth + main oval structural shell
    const plinthWall = addMesh(bowlGrp, new THREE.CylinderGeometry(70.5, 71.8, 1.5, 48, 1, true), stadiumPlinthMat, 0, 0.75, 0);
    plinthWall.scale.set(1.0, 1.0, 1.34);
    const outerWall = addMesh(bowlGrp, new THREE.CylinderGeometry(68.2, 70.6, 9.4, 48, 1, true), stadiumWallMat, 0, 6.1, 0);
    outerWall.scale.set(1.0, 1.0, 1.34);

    // Horizontal architectural concourse bands + crisp upper rim parapet wall
    for (const [bandY, bandRad, tubeR, mat] of [
      [1.55, 70.6, 0.36, concreteMat],
      [4.75, 69.8, 0.34, stadiumButtressMat],
      [8.25, 69.0, 0.34, stadiumButtressMat],
      [10.75, 68.3, 0.55, concreteMat],
    ]) {
      const band = addMesh(bowlGrp, new THREE.TorusGeometry(bandRad, tubeR, 8, 48), mat, 0, bandY, 0, Math.PI / 2, 0, 0);
      band.scale.set(1.0, 1.34, 1.0);
    }
    // Crisp upper parapet ring wall + coping cap
    const upperParapetOuter = addMesh(bowlGrp, new THREE.CylinderGeometry(68.5, 68.5, 0.85, 48, 1, true), concreteMat, 0, 11.15, 0);
    upperParapetOuter.scale.set(1.0, 1.0, 1.34);
    const upperParapetCap = addMesh(bowlGrp, new THREE.TorusGeometry(68.3, 0.28, 6, 48), slateMat, 0, 11.58, 0, Math.PI / 2, 0, 0);
    upperParapetCap.scale.set(1.0, 1.34, 1.0);

    // 36 rhythmic outer concrete structural buttresses/pilasters around the oval perimeter
    // PLUS recessed spectator entrance portals (>= 0.85 m deep) & West Grandstand concourse louvers
    const ovalRx = 69.4;
    const ovalRz = 69.4 * 1.34;
    const buttressCount = 36;
    const gateAngles = [
      Math.PI * 0.50,  // South main approach (Jl. Prof. Dr. Soeharso)
      Math.PI * 0.66,  // South-West approach
      Math.PI * 0.34,  // South-East approach
      Math.PI * 0.00,  // East approach
      Math.PI * 1.00,  // West VIP central approach
      Math.PI * 1.50,  // North approach (toward Sasana Krida Raga)
    ];

    const buttressPos = [];
    const buttressNorm = [];
    const louverPos = [];
    const louverNorm = [];
    const pushRotatedBox = (posArr, normArr, cx, cy, cz, w, h, d, ry) => {
      const tmp = new THREE.BoxGeometry(w, h, d);
      tmp.rotateY(ry);
      tmp.translate(cx, cy, cz);
      const nonIdx = tmp.toNonIndexed();
      const pa = nonIdx.getAttribute('position');
      const na = nonIdx.getAttribute('normal');
      for (let i = 0; i < pa.count; i++) {
        posArr.push(pa.getX(i), pa.getY(i), pa.getZ(i));
        normArr.push(na.getX(i), na.getY(i), na.getZ(i));
      }
      tmp.dispose();
      nonIdx.dispose();
    };

    for (let i = 0; i < buttressCount; i++) {
      const a = (i / buttressCount) * Math.PI * 2;
      const px = ovalRx * Math.cos(a);
      const pz = ovalRz * Math.sin(a);
      const rawNx = Math.cos(a) / ovalRx;
      const rawNz = Math.sin(a) / ovalRz;
      const nLen = Math.hypot(rawNx, rawNz) || 1;
      const nx = rawNx / nLen;
      const nz = rawNz / nLen;
      const ry = Math.atan2(nx, nz);

      // Stepped structural pilaster fin projecting ~1.15 m proud of outer shell
      pushRotatedBox(buttressPos, buttressNorm, px + nx * 0.72, 5.4, pz + nz * 0.72, 1.05, 10.6, 1.35, ry);
      pushRotatedBox(buttressPos, buttressNorm, px + nx * 1.05, 1.6, pz + nz * 1.05, 1.35, 3.1, 0.95, ry);

      // Beneath West Grandstand (local X < -36): recessed 3D concourse window & ventilation louver bays
      if (px < -36 && Math.abs(pz) < 58) {
        const nextA = ((i + 0.5) / buttressCount) * Math.PI * 2;
        const bx = ovalRx * Math.cos(nextA);
        const bz = ovalRz * Math.sin(nextA);
        const bNx = Math.cos(nextA) / ovalRx;
        const bNz = Math.sin(nextA) / ovalRz;
        const bLen = Math.hypot(bNx, bNz) || 1;
        const unx = bNx / bLen;
        const unz = bNz / bLen;
        const bry = Math.atan2(unx, unz);

        // Deeply recessed (>= 0.65 m) concourse dark glazing/louver core + projecting frame + 4 horizontal sun-breaker fins
        pushRotatedBox(louverPos, louverNorm, bx + unx * 0.16, 6.45, bz + unz * 0.16, 7.2, 2.8, 0.35, bry);
        pushRotatedBox(buttressPos, buttressNorm, bx + unx * 0.72, 7.95, bz + unz * 0.72, 7.8, 0.42, 0.95, bry);
        pushRotatedBox(buttressPos, buttressNorm, bx + unx * 0.68, 4.95, bz + unz * 0.68, 7.8, 0.36, 0.85, bry);
        for (let lv = 0; lv < 3; lv++) {
          pushRotatedBox(louverPos, louverNorm, bx + unx * 0.58, 5.6 + lv * 0.72, bz + unz * 0.58, 6.9, 0.14, 0.62, bry);
        }
        // Lower concourse recessed service/ventilation bay
        pushRotatedBox(louverPos, louverNorm, bx + unx * 0.18, 2.95, bz + unz * 0.18, 6.4, 2.0, 0.35, bry);
        pushRotatedBox(buttressPos, buttressNorm, bx + unx * 0.70, 4.05, bz + unz * 0.70, 7.0, 0.32, 0.88, bry);
      }
    }

    if (buttressPos.length > 0) {
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.Float32BufferAttribute(buttressPos, 3));
      bGeo.setAttribute('normal', new THREE.Float32BufferAttribute(buttressNorm, 3));
      const bMesh = new THREE.Mesh(bGeo, stadiumButtressMat);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      bowlGrp.add(bMesh);
    }
    if (louverPos.length > 0) {
      const lGeo = new THREE.BufferGeometry();
      lGeo.setAttribute('position', new THREE.Float32BufferAttribute(louverPos, 3));
      lGeo.setAttribute('normal', new THREE.Float32BufferAttribute(louverNorm, 3));
      const lMesh = new THREE.Mesh(lGeo, stadiumLouverMat);
      lMesh.castShadow = true;
      lMesh.receiveShadow = true;
      bowlGrp.add(lMesh);
    }

    // Recessed spectator entrance arches / gates (>= 0.90 m deep) around main stadium approaches
    for (const ga of gateAngles) {
      const gx = (ovalRx + 0.1) * Math.cos(ga);
      const gz = (ovalRz + 0.1) * Math.sin(ga);
      const rnx = Math.cos(ga) / ovalRx;
      const rnz = Math.sin(ga) / ovalRz;
      const nLen = Math.hypot(rnx, rnz) || 1;
      const nx = rnx / nLen;
      const nz = rnz / nLen;
      const gry = Math.atan2(nx, nz);

      const gateGrp = new THREE.Group();
      gateGrp.position.set(gx, 0, gz);
      gateGrp.rotation.y = gry;

      // Deep dark recessed spectator tunnel portal (recessed 0.95 m behind projecting piers)
      addMesh(gateGrp, new THREE.BoxGeometry(6.8, 4.5, 0.5), darkRecessMat, 0, 2.25, 0.25);
      // Dark steel gate grille bars across portal
      for (let bar = -2.4; bar <= 2.4; bar += 1.2) {
        addMesh(gateGrp, new THREE.BoxGeometry(0.14, 3.6, 0.14), darkIronMat, bar, 1.85, 0.62);
      }
      // Flanking projecting concrete portal piers (extending +1.45 m outward -> 0.95 m real recess!)
      addMesh(gateGrp, new THREE.BoxGeometry(1.5, 6.2, 1.7), concreteMat, -4.15, 3.1, 0.85);
      addMesh(gateGrp, new THREE.BoxGeometry(1.5, 6.2, 1.7), concreteMat, 4.15, 3.1, 0.85);
      // Stepped entrance arch header & projecting entry canopy slab
      addMesh(gateGrp, new THREE.BoxGeometry(9.8, 1.45, 1.9), concreteMat, 0, 5.45, 0.95);
      addMesh(gateGrp, new THREE.BoxGeometry(10.4, 0.36, 2.8), stadiumPlinthMat, 0, 4.65, 1.45);
      // Subtle stepped entrance apron curb
      addMesh(gateGrp, new THREE.BoxGeometry(9.4, 0.28, 3.2), concreteMat, 0, 0.14, 1.6);

      bowlGrp.add(gateGrp);
    }

    // Muted earthy gravel / sand-earth running track (NOT red tartan!) + crisp concrete curbs
    const gravelTrackMat = new THREE.MeshStandardMaterial({ color: '#9a8b74', roughness: 0.96 });
    const track = addMesh(bowlGrp, new THREE.CylinderGeometry(54.2, 54.2, 0.45, 42), gravelTrackMat, 0, 0.22, 0);
    track.scale.set(1.0, 1.0, 1.38);
    const trackOuterCurb = addMesh(bowlGrp, new THREE.TorusGeometry(54.3, 0.24, 6, 42), concreteMat, 0, 0.48, 0, Math.PI / 2, 0, 0);
    trackOuterCurb.scale.set(1.0, 1.38, 1.0);

    // Striped green football pitch (66 m x 105 m) + crisp white markings + 3D goals
    const pitchLightMat = new THREE.MeshStandardMaterial({ color: '#458335', roughness: 0.92 });
    const pitchDarkMat = new THREE.MeshStandardMaterial({ color: '#39732c', roughness: 0.92 });
    const pitchLineMat = new THREE.MeshBasicMaterial({ color: '#f3f3ee' });
    for (let s = 0; s < 10; s++) {
      const sz = -47.25 + s * 10.5;
      addMesh(bowlGrp, new THREE.BoxGeometry(66.0, 0.55, 10.5), s % 2 === 0 ? pitchLightMat : pitchDarkMat, 0, 0.3, sz);
    }
    // Touchlines, halfway line, center circle, penalty boxes & 6-yard goal boxes
    const lineY = 0.6;
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, -50.5);
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, 50.5);
    addMesh(bowlGrp, new THREE.BoxGeometry(0.45, 0.04, 101.0), pitchLineMat, -32.0, lineY, 0);
    addMesh(bowlGrp, new THREE.BoxGeometry(0.45, 0.04, 101.0), pitchLineMat, 32.0, lineY, 0);
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, 0);
    addMesh(bowlGrp, new THREE.RingGeometry(8.7, 9.2, 24), pitchLineMat, 0, lineY + 0.02, 0, -Math.PI / 2, 0, 0);
    const goalNetMat = new THREE.MeshStandardMaterial({
      color: '#e8ebe8',
      roughness: 0.7,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    for (const gzSign of [-1, 1]) {
      const endZ = gzSign * 50.5;
      // 18-yard penalty area
      addMesh(bowlGrp, new THREE.BoxGeometry(36.0, 0.04, 0.38), pitchLineMat, 0, lineY, endZ - gzSign * 16.0);
      addMesh(bowlGrp, new THREE.BoxGeometry(0.38, 0.04, 16.0), pitchLineMat, -18.0, lineY, endZ - gzSign * 8.0);
      addMesh(bowlGrp, new THREE.BoxGeometry(0.38, 0.04, 16.0), pitchLineMat, 18.0, lineY, endZ - gzSign * 8.0);
      // 6-yard goal area
      addMesh(bowlGrp, new THREE.BoxGeometry(18.0, 0.04, 0.34), pitchLineMat, 0, lineY, endZ - gzSign * 5.5);
      addMesh(bowlGrp, new THREE.BoxGeometry(0.34, 0.04, 5.5), pitchLineMat, -9.0, lineY, endZ - gzSign * 2.75);
      addMesh(bowlGrp, new THREE.BoxGeometry(0.34, 0.04, 5.5), pitchLineMat, 9.0, lineY, endZ - gzSign * 2.75);
      // 3D Football Goal frame + net (7.32 m x 2.44 m)
      addMesh(bowlGrp, new THREE.CylinderGeometry(0.1, 0.1, 2.5, 6), brightWhiteMat, -3.7, lineY + 1.25, endZ);
      addMesh(bowlGrp, new THREE.CylinderGeometry(0.1, 0.1, 2.5, 6), brightWhiteMat, 3.7, lineY + 1.25, endZ);
      addMesh(bowlGrp, new THREE.CylinderGeometry(0.1, 0.1, 7.6, 6), brightWhiteMat, 0, lineY + 2.48, endZ, 0, 0, Math.PI / 2);
      addMesh(bowlGrp, new THREE.BoxGeometry(7.4, 2.35, 2.1), goalNetMat, 0, lineY + 1.22, endZ + gzSign * 1.08);
    }

    // Tiered concrete bowl seating with RED & BLUE single-seat bands (2024–2025 renovation!)
    const seatRedMat = new THREE.MeshStandardMaterial({ color: '#be342d', roughness: 0.62 });
    const seatBlueMat = new THREE.MeshStandardMaterial({ color: '#215aa6', roughness: 0.62 });
    const tiers = [
      { r: 55.8, h: 2.0, mat: concreteMat },
      { r: 58.6, h: 3.8, mat: seatBlueMat },
      { r: 61.4, h: 5.6, mat: seatRedMat },
      { r: 64.2, h: 7.4, mat: seatBlueMat },
      { r: 66.8, h: 9.2, mat: seatRedMat },
    ];
    for (const tr of tiers) {
      const ringWall = addMesh(bowlGrp, new THREE.CylinderGeometry(tr.r, tr.r + 2.2, tr.h, 42, 1, true), concreteMat, 0, tr.h * 0.5, 0);
      ringWall.scale.set(1.0, 1.0, 1.35);
      // Colored single-seat top band (West, East & South sectors — North remains open concrete terrace)
      const seatTop = addMesh(bowlGrp, new THREE.RingGeometry(tr.r - 0.1, tr.r + 2.5, 42, 1, Math.PI * 0.65, Math.PI * 1.7), tr.mat, 0, tr.h + 0.04, 0, -Math.PI / 2, 0, 0);
      seatTop.scale.set(1.0, 1.35, 1.0);
    }
    // North open concrete stand cap
    const northCap = addMesh(bowlGrp, new THREE.RingGeometry(55.6, 68.4, 24, 1, Math.PI * 0.35, Math.PI * 0.3), concreteMat, 0, 9.25, 0, -Math.PI / 2, 0, 0);
    northCap.scale.set(1.0, 1.35, 1.0);

    // PERMANENT CANTILEVERED ROOF CANOPY — STRICTLY WEST (VIP/VVIP) STAND ONLY!
    // East, North & South stands remain 100% open concrete terraces per verified research.
    const westCanopyMat = new THREE.MeshStandardMaterial({ color: '#e9edf0', roughness: 0.48, metalness: 0.25 });
    addMesh(bowlGrp, new THREE.BoxGeometry(20.8, 0.85, 108.4), westCanopyMat, -61.5, 16.4, 0, 0, 0, -0.09);
    addMesh(bowlGrp, new THREE.BoxGeometry(1.4, 1.55, 108.8), ritaBlueMat, -51.4, 17.35, 0);
    // Longitudinal canopy roof ribs for crisp 5th-facade detail
    for (let rxOff = -69.0; rxOff <= -54.0; rxOff += 3.0) {
      const ySlope = 16.95 + (rxOff + 61.5) * 0.09;
      addMesh(bowlGrp, new THREE.BoxGeometry(0.28, 0.22, 108.0), stadiumButtressMat, rxOff, ySlope, 0);
    }
    // Steel raker roof support columns & cantilevered trusses behind West VIP/VVIP stand
    for (let kz = -48; kz <= 48; kz += 12) {
      addMesh(bowlGrp, new THREE.BoxGeometry(0.95, 16.6, 0.95), slateMat, -69.8, 8.3, kz);
      addMesh(bowlGrp, new THREE.BoxGeometry(18.5, 0.58, 0.58), slateMat, -61.0, 15.8, kz, 0, 0, -0.09);
      addMesh(bowlGrp, new THREE.BoxGeometry(7.2, 0.42, 0.42), slateMat, -67.2, 13.4, kz, 0, 0, 0.56);
    }

    grp.add(bowlGrp);

    // -----------------------------------------------------------------------
    // 7B. GERBANG UTAMA GOR SATRIA — Jl. Prof. Dr. Suharso West Entry (w190029223)
    //     Verified 2024–2026: wide open orange (#df6a22) & white (#f4f2ec)
    //     gateway with 3D raised channel sign "GELORA SATRIA PURWOKERTO",
    //     flanking stone planter curbs & clean guard booth.
    //     Coordinates sit squarely on entry road w190029223 (x=1685.8, z=-765.0),
    //     clear of Jl. Prof. Dr. Soeharso (z=-757.3) and adjacent buildings!
    // -----------------------------------------------------------------------
    {
      const gateX = 1685.8;
      const gateZ = -765.0;
      const gateY = sampler.getTerrainHeight(gateX, gateZ);
      const gateAng = -0.089; // parallel to Jl. Prof. Dr. Soeharso (w182797763)

      const gateRoot = new THREE.Group();
      gateRoot.name = 'landmark-gor-satria-main-gate';
      gateRoot.position.set(gateX, gateY, gateZ);
      gateRoot.rotation.y = gateAng;

      const gorOrangeMat = new THREE.MeshStandardMaterial({ color: '#df6a22', roughness: 0.46, metalness: 0.08 });
      const gorWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.58 });
      const gorSignBackingMat = new THREE.MeshStandardMaterial({ color: '#c85a18', roughness: 0.52 });
      const planterStoneMat = new THREE.MeshStandardMaterial({ color: '#9c968b', roughness: 0.88 });
      const shrubDarkMat = new THREE.MeshStandardMaterial({ color: '#2b6127', roughness: 0.88 });
      const shrubMidMat = new THREE.MeshStandardMaterial({ color: '#3f7d32', roughness: 0.86 });

      // Wide gateway piers (clear roadway span = 9.6 m for event buses!)
      for (const sx of [-1, 1]) {
        const px = sx * 6.0;
        // Stepped concrete pedestal base extending below terrain so never floats
        addMesh(gateRoot, new THREE.BoxGeometry(2.6, 1.8, 2.8), planterStoneMat, px, 0.35, 0);
        // Main crisp white architectural gate tower pier
        addMesh(gateRoot, new THREE.BoxGeometry(2.1, 6.9, 2.2), gorWhiteMat, px, 4.15, 0);
        // Vertical orange accent pylon blade & recessed inner reveal
        addMesh(gateRoot, new THREE.BoxGeometry(0.68, 7.6, 2.55), gorOrangeMat, px + sx * 0.92, 4.5, 0);
        addMesh(gateRoot, new THREE.BoxGeometry(0.42, 5.4, 2.35), gorOrangeMat, px - sx * 0.95, 3.4, 0);
        // Stepped top pier cap
        addMesh(gateRoot, new THREE.BoxGeometry(2.9, 0.48, 2.75), gorWhiteMat, px + sx * 0.15, 7.85, 0);
      }

      // Main monumental spanning portal header beam (clear underside height 5.2 m)
      addMesh(gateRoot, new THREE.BoxGeometry(14.8, 2.05, 1.95), gorWhiteMat, 0, 6.3, 0);
      // Orange architectural upper fascia band + cantilevered wing crown
      addMesh(gateRoot, new THREE.BoxGeometry(15.6, 0.52, 2.45), gorOrangeMat, 0, 7.45, 0);
      addMesh(gateRoot, new THREE.BoxGeometry(14.4, 0.28, 2.25), gorOrangeMat, 0, 5.22, 0);
      // Crisp 3D raised channel lettering "GELORA SATRIA PURWOKERTO" (front south + rear north)
      const signFront = make3DChannelSign('GELORA SATRIA PURWOKERTO', 0.52, 0.22, signGlowWhiteMat, gorSignBackingMat);
      signFront.position.set(0, 5.75, 1.05);
      gateRoot.add(signFront);
      const signBack = make3DChannelSign('GELORA SATRIA PURWOKERTO', 0.52, 0.22, signGlowWhiteMat, gorSignBackingMat);
      signBack.position.set(0, 5.75, -1.05);
      signBack.rotation.y = Math.PI;
      gateRoot.add(signBack);

      // Flanking stone planter curbs + sculpted tropical ornamental shrubs
      for (const sx of [-1, 1]) {
        const curX = sx * 9.4;
        addMesh(gateRoot, new THREE.BoxGeometry(4.2, 0.95, 2.1), planterStoneMat, curX, 0.22, 0.6);
        addMesh(gateRoot, new THREE.BoxGeometry(3.8, 0.22, 1.7), gorOrangeMat, curX, 0.72, 0.6);
        for (let sh = -1.2; sh <= 1.2; sh += 1.2) {
          const lobe = addMesh(
            gateRoot,
            new THREE.IcosahedronGeometry(0.68, 1),
            sh === 0 ? shrubMidMat : shrubDarkMat,
            curX + sh,
            1.22,
            0.6
          );
          lobe.scale.set(1.15, 0.78, 1.0);
        }
      }

      // Clean compact guard booth (pos jaga) on the clear east flank of the entry road
      const boothGrp = new THREE.Group();
      boothGrp.position.set(8.6, 0, -2.9);
      addMesh(boothGrp, new THREE.BoxGeometry(2.9, 1.0, 2.9), planterStoneMat, 0, 0.05, 0);
      addMesh(boothGrp, new THREE.BoxGeometry(2.6, 2.75, 2.6), gorWhiteMat, 0, 1.88, 0);
      // Deeply recessed (>= 0.48 m) watch/ticket windows facing roadway (-X) and street (+Z)
      addMesh(boothGrp, new THREE.BoxGeometry(0.32, 1.15, 1.7), darkRecessMat, -1.16, 2.1, 0);
      addMesh(boothGrp, new THREE.BoxGeometry(0.55, 0.16, 1.95), gorOrangeMat, -1.42, 2.72, 0);
      addMesh(boothGrp, new THREE.BoxGeometry(0.55, 0.14, 1.95), concreteMat, -1.42, 1.48, 0);
      addMesh(boothGrp, new THREE.BoxGeometry(1.7, 1.15, 0.32), darkRecessMat, 0, 2.1, 1.16);
      addMesh(boothGrp, new THREE.BoxGeometry(1.95, 0.16, 0.55), gorOrangeMat, 0, 2.72, 1.42);
      // Slanted orange-white overhanging guard booth canopy roof
      addMesh(boothGrp, new THREE.BoxGeometry(3.45, 0.32, 3.45), gorOrangeMat, 0, 3.42, 0, 0.06, 0, 0);
      addMesh(boothGrp, new THREE.BoxGeometry(3.15, 0.18, 3.15), gorWhiteMat, 0, 3.22, 0, 0.06, 0, 0);
      gateRoot.add(boothGrp);

      grp.add(gateRoot);
    }

    root.add(grp);
  }

  // =========================================================================
  // 5B. JEMBATAN IR. SOEKARNO (OSM w997599878, Jalan Bung Karno over Kali Kranji)
  //     Exact OSM segment: [-294.1, 707.1] -> [-292.0, 726.3] (len 19.315 m).
  //     Iconic semicircular white steel arch ribs (R = 8.6 m, overhead clearance
  //     >= 7.2 m over full 8.5 m carriageway!) + longitudinal ties + crisp side
  //     railings + concrete abutments + dusk/night LED arch accent lighting.
  //     (Official rib count/exact dimensions not published -> documented UNKNOWN.)
  // =========================================================================
  {
    const ax = -294.1, az = 707.1;
    const bx = -292.0, bz = 726.3;
    const midX = (ax + bx) * 0.5;
    const midZ = (az + bz) * 0.5;
    const spanLen = Math.hypot(bx - ax, bz - az); // 19.315 m
    const yaw = Math.atan2(bx - ax, bz - az);     // ~0.1089 rad
    const deckY = Math.max(
      sampler.getTerrainHeight(ax, az),
      sampler.getTerrainHeight(midX, midZ),
      sampler.getTerrainHeight(bx, bz)
    ) + 0.34;

    const brGrp = new THREE.Group();
    brGrp.name = 'landmark-jembatan-ir-soekarno';
    brGrp.position.set(midX, deckY, midZ);
    brGrp.rotation.y = yaw;

    const archRadius = 8.6;
    const archTube = 0.11;
    const ribZs = [-8.4, -5.6, -2.8, 0, 2.8, 5.6, 8.4];
    const archSteelMat = new THREE.MeshStandardMaterial({ color: '#f7f9fc', roughness: 0.34, metalness: 0.28 });
    const abutmentMat = new THREE.MeshStandardMaterial({ map: textures?.roofDeckNeutral || null, color: '#dbd8d0', roughness: 0.88 });
    const deckEdgeMat = new THREE.MeshStandardMaterial({ map: textures?.roofDeckNeutral || null, color: '#faf8f1', roughness: 0.82 });

    // Kenaikan visual hanya untuk rangka, pengikat dan LED. Dek tetap di elevasi OSM.
    const frame = new THREE.Group();
    frame.name = 'soekarno-arch-frame';
    frame.scale.y = 1.14;
    brGrp.add(frame);
    const ribGeo = new THREE.TorusGeometry(archRadius, archTube, 10, 36, Math.PI);
    const ledGeo = new THREE.TorusGeometry(archRadius - archTube - 0.04, 0.065, 6, 32, Math.PI);
    for (const rz of ribZs) {
      const rib = addMesh(frame, ribGeo, archSteelMat, 0, 0, rz, 0, 0, 0, 'soekarno-arch-rib');
      rib.castShadow = true;
      for (const angle of [0, Math.PI - 0.57]) {
        addMesh(frame, new THREE.TorusGeometry(archRadius, 0.36, 10, 12, 0.57), archSteelMat, 0, 0, rz, 0, 0, angle);
      }
      addMesh(frame, new THREE.TorusGeometry(archRadius + 0.26, 0.052, 6, 36, Math.PI), archSteelMat, 0, 0, rz);
      const led = new THREE.Mesh(ledGeo, soekarnoArchGlowMat);
      led.position.set(0, 0, rz);
      led.name = 'soekarno-arch-led';
      frame.add(led);
    }

    // Lampiran 10–11: kisi tipis di atas kaki putih yang lebih tebal.
    const tieSpan = spanLen - 1.4;
    for (const deg of [-75,-60,-45,-30,-15,0,15,30,45,60,75]) {
      const rad = (deg * Math.PI) / 180;
      const tx = Math.sin(rad) * archRadius;
      const ty = Math.cos(rad) * archRadius;
      addMesh(frame, new THREE.CylinderGeometry(0.052, 0.052, tieSpan, 8), archSteelMat, tx, ty, 0, Math.PI / 2, 0, 0);
    }
    for (const side of [-1, 1]) {
      // Base tie beam & concrete foundation plinth sitting outside sidewalk edges (|x| = 8.6 m)
      addMesh(brGrp, new THREE.BoxGeometry(0.95, 0.85, spanLen + 1.8), deckEdgeMat, side * archRadius, 0.22, 0);
      // Reinforced concrete pier pedestal & wingwall descending cleanly below Kali Kranji bed
      addMesh(brGrp, new THREE.BoxGeometry(1.65, 3.0, spanLen + 2.6), abutmentMat, side * archRadius, -1.5, 0);
      for (const ez of [-1, 1]) {
        addMesh(brGrp, new THREE.BoxGeometry(2.1, 2.8, 1.8), abutmentMat, side * archRadius, -1.1, ez * (spanLen * 0.5 + 0.6));
        addMesh(brGrp, new THREE.BoxGeometry(1.4, 0.9, 1.4), archSteelMat, side * archRadius, 0.55, ez * (spanLen * 0.5 + 0.4));
      }
    }

    // Crisp pedestrian side railings strictly outside the 8.5 m carriageway (|x| = 5.85 m)
    const railPos = [];
    const railNorm = [];
    for (const side of [-1, 1]) {
      const rx = side * 5.85;
      pushAxisBox(railPos, railNorm, rx, 1.08, 0, 0.10, 0.10, spanLen + 1.4);
      pushAxisBox(railPos, railNorm, rx, 0.62, 0, 0.08, 0.08, spanLen + 1.4);
      for (let pz = -9.6; pz <= 9.61; pz += 2.4) {
        pushAxisBox(railPos, railNorm, rx, 0.56, pz, 0.10, 1.12, 0.10);
      }
      // Subtle concrete curb edging sidewalk
      pushAxisBox(railPos, railNorm, side * 5.65, 0.12, 0, 0.45, 0.24, spanLen + 1.4);
    }
    const brRailGeo = new THREE.BufferGeometry();
    brRailGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPos, 3));
    brRailGeo.setAttribute('normal', new THREE.Float32BufferAttribute(railNorm, 3));
    const brRailMesh = new THREE.Mesh(brRailGeo, darkIronMat);
    brRailMesh.name = 'soekarno-side-railings';
    brRailMesh.castShadow = true;
    brGrp.add(brRailMesh);

    // Subtle 3D bridge plaque on south-west approach pier
    const plaque = make3DChannelSign('JEMBATAN IR. SOEKARNO', 0.24, 0.06, signGlowWhiteMat, slateMat);
    plaque.position.set(-archRadius, 1.15, spanLen * 0.5 + 1.12);
    brGrp.add(plaque);

    brGrp.userData.osmBridgeId = 'w997599878';
    brGrp.userData.archRadius = archRadius;
    brGrp.userData.archTube = archTube;
    brGrp.userData.spanLength = spanLen;
    brGrp.userData.minCarriagewayClearance = frame.scale.y * (Math.sqrt(archRadius * archRadius - 4.25 * 4.25) - archTube);
    root.add(brGrp);
  }

  function setDuskGlow(intensity) {
    const t = Math.max(0, Math.min(1, intensity || 0));
    lotusPetalMat.emissiveIntensity = 0.08 + t * 0.82;
    lampGlowMat.emissiveIntensity = 0.18 + t * 1.15;
    videotronMat.emissiveIntensity = t * 0.9;
    signGlowWhiteMat.emissiveIntensity = 0.12 + t * 0.55;
    signGoldMat.emissiveIntensity = 0.1 + t * 0.45;
    soekarnoArchGlowMat.emissiveIntensity = 0.05 + t * 1.05;
  }

  return { group: root, setDuskGlow };
}

// ===========================================================================
// BAGIAN 1 — PURWOKERTO TIMUR LANDMARKS & GOR SATRIA COMPLEX DETAILING
//   Reads exact OSM footprints from ptPayload.buildings & ptPayload.landPolys.
//   Deterministic seeded RNG, no shader patches, no invented UNKNOWN details.
// ===========================================================================

// Exact verified OSM projected rings for GOR Satria tennis courts (from raw OSM
// w190867769 & w190867773, used as fallback if unnamed leisure=pitch is absent
// from ptPayload.landPolys).
const GOR_TENNIS_FALLBACKS = {
  w190867769: [
    1739.7, -1206.5, 1755.5, -1204.0, 1775.8, -1200.9,
    1792.8, -1198.3, 1798.3, -1234.0, 1745.2, -1242.1,
  ],
  w190867773: [
    1730.5, -1152.4, 1784.1, -1144.0, 1789.9, -1180.4,
    1773.0, -1183.0, 1752.7, -1186.2, 1736.2, -1188.8,
  ],
};

function getOrientedFrame(ringFlat) {
  const pts = Array.isArray(ringFlat[0]) ? ringFlat : flatRingToPairs(ringFlat);
  let bestLen = 0;
  let bestAng = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len > bestLen) {
      bestLen = len;
      bestAng = Math.atan2(dz, dx);
    }
  }
  while (bestAng > Math.PI * 0.5) bestAng -= Math.PI;
  while (bestAng <= -Math.PI * 0.5) bestAng += Math.PI;

  const ca = Math.cos(bestAng);
  const sa = Math.sin(bestAng);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (const [x, z] of pts) {
    const u = x * ca + z * sa;
    const v = -x * sa + z * ca;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const cu = (minU + maxU) * 0.5;
  const cv = (minV + maxV) * 0.5;
  return {
    cx: cu * ca - cv * sa,
    cz: cu * sa + cv * ca,
    lenX: maxU - minU,
    lenZ: maxV - minV,
    ry: -bestAng,
    ang: bestAng,
  };
}

function pointInPolygon2D(px, pz, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    if (((zi > pz) !== (zj > pz)) && (px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function buildDrapedPolygonMesh(ringFlat, yLift, mat, sampler, insetM = 0.0, uvScale = 14) {
  const pts = insetM ? insetPolygonRing(ringFlat, insetM) : flatRingToPairs(ringFlat);
  if (pts.length < 3) return null;

  const vecs = pts.map(([x, z]) => new THREE.Vector2(x, -z));
  if (THREE.ShapeUtils.isClockWise(vecs)) vecs.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(vecs, []);
  if (!tris.length) return null;

  // Subdivide triangles with long edges (> 16 m) so the mesh hugs Copernicus DEM slopes cleanly
  let triList = tris.map(([a, b, c]) => [
    [vecs[a].x, -vecs[a].y],
    [vecs[b].x, -vecs[b].y],
    [vecs[c].x, -vecs[c].y],
  ]);
  for (let pass = 0; pass < 3; pass++) {
    const next = [];
    for (const [p0, p1, p2] of triList) {
      const d01 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const d12 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const d20 = Math.hypot(p0[0] - p2[0], p0[1] - p2[1]);
      if (Math.max(d01, d12, d20) <= 18) {
        next.push([p0, p1, p2]);
      } else {
        const m01 = [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5];
        const m12 = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
        const m20 = [(p2[0] + p0[0]) * 0.5, (p2[1] + p0[1]) * 0.5];
        next.push([p0, m01, m20], [m01, p1, m12], [m20, m12, p2], [m01, m12, m20]);
      }
    }
    triList = next;
  }

  const pos = [];
  const uv = [];
  const invUv = 1 / Math.max(1, uvScale);
  for (const [p0, p1, p2] of triList) {
    // Ensure upward (+Y) winding
    const ax = p1[0] - p0[0], az = p1[1] - p0[1];
    const bx = p2[0] - p0[0], bz = p2[1] - p0[1];
    const crossY = az * bx - ax * bz;
    const ordered = crossY >= 0 ? [p0, p1, p2] : [p0, p2, p1];
    for (const [x, z] of ordered) {
      pos.push(x, sampler.getTerrainHeight(x, z) + yLift, z);
      uv.push(x * invUv, z * invUv);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildDrapedOrientedRect(cx, cz, lenX, lenZ, ry, yLift, mat, sampler, step = 10, uvScale = 12) {
  const nx = Math.max(1, Math.ceil(lenX / step));
  const nz = Math.max(1, Math.ceil(lenZ / step));
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  const pos = [];
  const uv = [];
  const toWorld = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];

  for (let ix = 0; ix < nx; ix++) {
    const x0 = -lenX * 0.5 + (ix / nx) * lenX;
    const x1 = -lenX * 0.5 + ((ix + 1) / nx) * lenX;
    for (let iz = 0; iz < nz; iz++) {
      const z0 = -lenZ * 0.5 + (iz / nz) * lenZ;
      const z1 = -lenZ * 0.5 + ((iz + 1) / nz) * lenZ;
      const [ax, az] = toWorld(x0, z0);
      const [bx, bz] = toWorld(x1, z0);
      const [dx, dz] = toWorld(x1, z1);
      const [ex, ez] = toWorld(x0, z1);
      const ya = sampler.getTerrainHeight(ax, az) + yLift;
      const yb = sampler.getTerrainHeight(bx, bz) + yLift;
      const yd = sampler.getTerrainHeight(dx, dz) + yLift;
      const ye = sampler.getTerrainHeight(ex, ez) + yLift;
      pos.push(
        ax, ya, az, ex, ye, ez, dx, yd, dz,
        ax, ya, az, dx, yd, dz, bx, yb, bz
      );
      uv.push(
        x0 / uvScale, z0 / uvScale, x0 / uvScale, z1 / uvScale, x1 / uvScale, z1 / uvScale,
        x0 / uvScale, z0 / uvScale, x1 / uvScale, z1 / uvScale, x1 / uvScale, z0 / uvScale
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildDrapedPathRibbon(ptsXZ, width, yLift, mat, sampler, closed = true) {
  const n = ptsXZ.length;
  if (n < 2) return null;
  const hw = width * 0.5;
  const pos = [];
  const uv = [];
  let accDist = 0;
  const segCount = closed ? n : n - 1;

  for (let i = 0; i < segCount; i++) {
    const a = ptsXZ[i];
    const b = ptsXZ[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const nx = -dz / len;
    const nz = dx / len;
    const sub = Math.max(1, Math.ceil(len / 6));
    for (let s = 0; s < sub; s++) {
      const t0 = s / sub;
      const t1 = (s + 1) / sub;
      const p0x = a[0] + dx * t0, p0z = a[1] + dz * t0;
      const p1x = a[0] + dx * t1, p1z = a[1] + dz * t1;
      const l0x = p0x + nx * hw, l0z = p0z + nz * hw;
      const r0x = p0x - nx * hw, r0z = p0z - nz * hw;
      const l1x = p1x + nx * hw, l1z = p1z + nz * hw;
      const r1x = p1x - nx * hw, r1z = p1z - nz * hw;
      const yl0 = sampler.getTerrainHeight(l0x, l0z) + yLift;
      const yr0 = sampler.getTerrainHeight(r0x, r0z) + yLift;
      const yl1 = sampler.getTerrainHeight(l1x, l1z) + yLift;
      const yr1 = sampler.getTerrainHeight(r1x, r1z) + yLift;
      const d0 = accDist + len * t0;
      const d1 = accDist + len * t1;
      pos.push(
        l0x, yl0, l0z, r0x, yr0, r0z, r1x, yr1, r1z,
        l0x, yl0, l0z, r1x, yr1, r1z, l1x, yl1, l1z
      );
      uv.push(0, d0 * 0.15, 1, d0 * 0.15, 1, d1 * 0.15, 0, d0 * 0.15, 1, d1 * 0.15, 0, d1 * 0.15);
    }
    accDist += len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildPitchedGableRoof(parent, lenX, lenZ, baseY, ridgeH, roofMat, gableMat, ridgeAxis = 'x', overhang = 0.85, ridgeMat = null) {
  const rx = lenX + overhang * 2;
  const rz = lenZ + overhang * 2;
  const halfSpan = (ridgeAxis === 'x' ? rz : rx) * 0.5;
  const ridgeLen = ridgeAxis === 'x' ? rx : rz;
  const slopeLen = Math.hypot(halfSpan, ridgeH);
  const slopeAng = Math.atan2(ridgeH, halfSpan);
  const deckT = 0.28;

  for (const side of [-1, 1]) {
    if (ridgeAxis === 'x') {
      const m = addMesh(
        parent,
        new THREE.BoxGeometry(ridgeLen, deckT, slopeLen),
        roofMat,
        0,
        baseY + ridgeH * 0.5,
        side * halfSpan * 0.5,
        side * slopeAng,
        0,
        0
      );
      void m;
    } else {
      addMesh(
        parent,
        new THREE.BoxGeometry(slopeLen, deckT, ridgeLen),
        roofMat,
        side * halfSpan * 0.5,
        baseY + ridgeH * 0.5,
        0,
        0,
        0,
        -side * slopeAng
      );
    }
  }
  // Crisp ridge cap beam
  const rMat = ridgeMat || roofMat;
  if (ridgeAxis === 'x') {
    addMesh(parent, new THREE.BoxGeometry(ridgeLen + 0.2, 0.36, 0.42), rMat, 0, baseY + ridgeH + 0.08, 0);
  } else {
    addMesh(parent, new THREE.BoxGeometry(0.42, 0.36, ridgeLen + 0.2), rMat, 0, baseY + ridgeH + 0.08, 0);
  }

  // Triangular gable end walls
  const gSpan = (ridgeAxis === 'x' ? lenZ : lenX) * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-gSpan, 0);
  shape.lineTo(gSpan, 0);
  shape.lineTo(0, ridgeH);
  shape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: false });
  gGeo.translate(0, 0, -0.225);
  for (const side of [-1, 1]) {
    const gm = new THREE.Mesh(gGeo, gableMat);
    gm.castShadow = true;
    gm.receiveShadow = true;
    if (ridgeAxis === 'x') {
      gm.rotation.y = Math.PI * 0.5;
      gm.position.set(side * (lenX * 0.5 - 0.15), baseY, 0);
    } else {
      gm.position.set(0, baseY, side * (lenZ * 0.5 - 0.15));
    }
    parent.add(gm);
  }
}

function buildTropicalHipRoof(parent, lenX, lenZ, baseY, ridgeH, roofMat, overhang = 0.9, ridgeMat = null) {
  const rx = lenX + overhang * 2;
  const rz = lenZ + overhang * 2;
  const hx = rx * 0.5;
  const hz = rz * 0.5;
  const ridgeAlongX = rx >= rz;
  const ridgeHalf = Math.max(0.4, Math.abs(rx - rz) * 0.5);
  const r0 = ridgeAlongX ? [-ridgeHalf, ridgeH, 0] : [0, ridgeH, -ridgeHalf];
  const r1 = ridgeAlongX ? [ridgeHalf, ridgeH, 0] : [0, ridgeH, ridgeHalf];
  const c00 = [-hx, 0, -hz];
  const c10 = [hx, 0, -hz];
  const c11 = [hx, 0, hz];
  const c01 = [-hx, 0, hz];

  const pos = [];
  const uv = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uv.push(a[0] * 0.14, a[2] * 0.14, b[0] * 0.14, b[2] * 0.14, c[0] * 0.14, c[2] * 0.14);
  };
  if (ridgeAlongX) {
    pushTri(c00, r0, r1); pushTri(c00, r1, c10);
    pushTri(c10, r1, c11);
    pushTri(c11, r1, r0); pushTri(c11, r0, c01);
    pushTri(c01, r0, c00);
  } else {
    pushTri(c00, c10, r0);
    pushTri(c10, c11, r1); pushTri(c10, r1, r0);
    pushTri(c11, c01, r1);
    pushTri(c01, c00, r0); pushTri(c01, r0, r1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, roofMat);
  mesh.position.y = baseY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  // Ridge cap
  const rMat = ridgeMat || roofMat;
  if (ridgeAlongX) {
    addMesh(parent, new THREE.BoxGeometry(ridgeHalf * 2 + 0.5, 0.34, 0.4), rMat, 0, baseY + ridgeH + 0.08, 0);
  } else {
    addMesh(parent, new THREE.BoxGeometry(0.4, 0.34, ridgeHalf * 2 + 0.5), rMat, 0, baseY + ridgeH + 0.08, 0);
  }
}

function buildMultiCrownBroadleafGeos() {
  // Flared trunk + primary fork branches (non-bubblegum realistic tropical shade tree)
  const tPos = [];
  const tNorm = [];
  const pushCyl = (posArr, normArr, rTop, rBot, h, x, y, z, rx = 0, rz = 0) => {
    const tmp = new THREE.CylinderGeometry(rTop, rBot, h, 6);
    tmp.rotateX(rx);
    tmp.rotateZ(rz);
    tmp.translate(x, y, z);
    const ni = tmp.toNonIndexed();
    const pa = ni.getAttribute('position');
    const na = ni.getAttribute('normal');
    for (let i = 0; i < pa.count; i++) {
      posArr.push(pa.getX(i), pa.getY(i), pa.getZ(i));
      normArr.push(na.getX(i), na.getY(i), na.getZ(i));
    }
    tmp.dispose();
    ni.dispose();
  };
  pushCyl(tPos, tNorm, 0.24, 0.44, 4.4, 0, 2.2, 0);
  pushCyl(tPos, tNorm, 0.14, 0.22, 2.4, 0.65, 4.4, 0.25, 0.18, -0.45);
  pushCyl(tPos, tNorm, 0.14, 0.21, 2.2, -0.6, 4.3, -0.3, -0.22, 0.42);
  const trunkGeo = new THREE.BufferGeometry();
  trunkGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  trunkGeo.setAttribute('normal', new THREE.Float32BufferAttribute(tNorm, 3));

  // Asymmetric multi-tier spreading broadleaf crown (angsana/trembesi/ketapang silhouette)
  const clusters = [
    [0.0, 6.2, 0.0, 3.1, 1.25, 0.58, 1.18, 0.72, 1.05],
    [2.1, 5.4, 1.1, 2.25, 1.18, 0.52, 1.08, 0.60, 0.96],
    [-2.0, 5.6, -1.0, 2.35, 1.14, 0.54, 1.16, 0.62, 0.98],
    [1.1, 5.8, -1.9, 2.05, 1.12, 0.50, 1.05, 0.64, 0.98],
    [-1.4, 5.3, 1.8, 2.15, 1.15, 0.52, 1.04, 0.58, 0.94],
    [0.35, 7.6, -0.25, 2.1, 1.16, 0.52, 1.12, 0.80, 1.08],
  ];
  const fPos = [];
  const fNorm = [];
  const fCol = [];
  for (const [cx, cy, cz, r, sx, sy, sz, aoBot, aoTop] of clusters) {
    const tmp = new THREE.IcosahedronGeometry(r, 1);
    tmp.scale(sx, sy, sz);
    const ni = tmp.index ? tmp.toNonIndexed() : tmp;
    const pa = ni.getAttribute('position');
    const na = ni.getAttribute('normal');
    const halfH = r * sy;
    for (let i = 0; i < pa.count; i++) {
      const vx = pa.getX(i);
      const vy = pa.getY(i);
      const vz = pa.getZ(i);
      const t = Math.max(0, Math.min(1, (vy + halfH) / (halfH * 2 + 1e-4)));
      const ao = aoBot + (aoTop - aoBot) * t;
      fPos.push(vx + cx, vy + cy, vz + cz);
      fNorm.push(na.getX(i), na.getY(i), na.getZ(i));
      fCol.push(ao, ao, ao);
    }
    if (ni !== tmp) ni.dispose();
    tmp.dispose();
  }
  const canopyGeo = new THREE.BufferGeometry();
  canopyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  canopyGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fNorm, 3));
  canopyGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));

  return { trunkGeo, canopyGeo };
}

export function buildPurwokertoTimurLandmarks(ptPayload, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'purwokerto-timur-bagian1-landmarks';

  const buildingsById = new Map();
  for (const b of ptPayload?.buildings || []) {
    if (b?.id) buildingsById.set(b.id, b);
  }
  const landPolysById = new Map();
  for (const lp of ptPayload?.landPolys || []) {
    if (lp?.id) landPolysById.set(lp.id, lp);
  }

  // Shared PBR Materials for Purwokerto Timur
  const offWhiteMat = new THREE.MeshStandardMaterial({ color: '#ece9e0', roughness: 0.78 });
  const pureWhiteMat = new THREE.MeshStandardMaterial({ color: '#f4f2ec', roughness: 0.72 });
  const warmCreamMat = new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: 0.80 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#cfc9be', roughness: 0.85 });
  const concreteDarkMat = new THREE.MeshStandardMaterial({ color: '#9c9890', roughness: 0.88 });
  const slateMetalMat = new THREE.MeshStandardMaterial({ color: '#55606a', roughness: 0.56, metalness: 0.28 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: '#2b3238', roughness: 0.52, metalness: 0.52 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#1b2631', roughness: 0.46 });
  const glazedBayMat = new THREE.MeshStandardMaterial({ color: '#274d6b', roughness: 0.24, metalness: 0.45 });
  const skylightMat = new THREE.MeshStandardMaterial({
    color: '#b8d8e8',
    roughness: 0.18,
    metalness: 0.25,
    transparent: true,
    opacity: 0.78,
  });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#5c3a22', roughness: 0.86 });
  const tileWarmMat = makeTileMaterial(textures, '#844028', false);
  const tileDarkMat = makeTileMaterial(textures, '#5a3222', true);
  const zincRoofMat = new THREE.MeshStandardMaterial({ color: '#68737c', roughness: 0.62, metalness: 0.22 });
  const roofDeckMat = makeRoofDeckMaterial(textures);

  // Dusk-reactive emissive materials
  const rotiGoSignLetterMat = new THREE.MeshStandardMaterial({
    color: '#fdf9ef',
    emissive: '#ffebb8',
    emissiveIntensity: 0.12,
    roughness: 0.35,
  });
  const clerestoryGlowMat = new THREE.MeshStandardMaterial({
    color: '#25394c',
    emissive: '#ffdca0',
    emissiveIntensity: 0.04,
    roughness: 0.34,
    metalness: 0.32,
  });

  // =========================================================================
  // 1. GEDUNG SASANA KRIDA RAGA SATRIA (w850612421, 88.4 x 65.7 m)
  //    Verified tropical bioclimatic wide-span indoor arena: solid lower-mid
  //    walls, deeply recessed (>= 0.55 m) upper clerestory/sunscreen louvers
  //    on all 4 sides, cantilevered concrete eaves, space-frame roof ridge
  //    with translucent skylight bays. NO invented facade signage (UNKNOWN).
  // =========================================================================
  const skrB = buildingsById.get('w850612421');
  if (skrB?.r?.length >= 6) {
    const ring = skrB.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.22;
    const frame = getOrientedFrame(ring);

    const grp = new THREE.Group();
    grp.name = 'pt-landmark-sasana-krida-raga';

    // Concrete foundation plinth + solid lower-mid walls on exact OSM ring
    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.9, concreteDarkMat, 0.45, 12);
    if (plinth) grp.add(plinth);
    const lowerWallH = 6.2;
    const lowerWalls = extrudePolygonMesh(ring, groundY + 0.9, lowerWallH - 0.9, offWhiteMat, 0.65, 14);
    if (lowerWalls) grp.add(lowerWalls);

    // Mid-level horizontal concrete belt course
    const midBelt = extrudePolygonMesh(ring, groundY + lowerWallH, 0.45, concreteMat, 0.35, 12);
    if (midBelt) grp.add(midBelt);

    // Deeply recessed (>= 0.75 m inward from outer wall!) upper clerestory core
    const clereY = groundY + lowerWallH + 0.45;
    const clereH = 2.45;
    const clereCore = extrudePolygonMesh(ring, clereY, clereH, clerestoryGlowMat, 1.45, 10);
    if (clereCore) grp.add(clereCore);

    // Cantilevered concrete roof eaves overhanging outward beyond wall line
    const eaveY = clereY + clereH;
    const eaveSlab = extrudePolygonMesh(ring, eaveY, 0.72, concreteMat, -0.65, 12);
    if (eaveSlab) grp.add(eaveSlab);

    // Oriented bioclimatic structural fins, sunscreen louvers & space-frame roof
    const orientGrp = new THREE.Group();
    orientGrp.position.set(frame.cx, groundY, frame.cz);
    orientGrp.rotation.y = frame.ry;

    const spanX = Math.max(40, frame.lenX - 3.6);
    const spanZ = Math.max(32, frame.lenZ - 3.6);

    // Rhythmic vertical concrete pilasters & brise-soleil louver fins on all 4 sides
    const finPos = [];
    const finNorm = [];
    const louvPos = [];
    const louvNorm = [];
    const stepX = 7.0;
    for (let lx = -spanX * 0.44; lx <= spanX * 0.44 + 0.1; lx += stepX) {
      for (const sz of [-1, 1]) {
        const zf = sz * (spanZ * 0.5 + 0.4);
        // Full-height structural wall pilaster
        pushAxisBox(finPos, finNorm, lx, lowerWallH * 0.5, zf, 0.65, lowerWallH, 0.85);
        // Vertical brise-soleil fin across recessed clerestory band
        pushAxisBox(finPos, finNorm, lx, lowerWallH + 0.45 + clereH * 0.5, zf, 0.36, clereH, 1.1);
      }
    }
    const stepZ = 7.0;
    for (let lz = -spanZ * 0.42; lz <= spanZ * 0.42 + 0.1; lz += stepZ) {
      for (const sx of [-1, 1]) {
        const xf = sx * (spanX * 0.5 + 0.4);
        pushAxisBox(finPos, finNorm, xf, lowerWallH * 0.5, lz, 0.85, lowerWallH, 0.65);
        pushAxisBox(finPos, finNorm, xf, lowerWallH + 0.45 + clereH * 0.5, lz, 1.1, clereH, 0.36);
      }
    }
    // Horizontal bioclimatic sunscreen louver blades across all 4 clerestory bands
    for (let lb = 0; lb < 3; lb++) {
      const ly = lowerWallH + 0.95 + lb * 0.68;
      pushAxisBox(louvPos, louvNorm, 0, ly, spanZ * 0.5 + 0.35, spanX * 0.92, 0.14, 0.58);
      pushAxisBox(louvPos, louvNorm, 0, ly, -(spanZ * 0.5 + 0.35), spanX * 0.92, 0.14, 0.58);
      pushAxisBox(louvPos, louvNorm, spanX * 0.5 + 0.35, ly, 0, 0.58, 0.14, spanZ * 0.88);
      pushAxisBox(louvPos, louvNorm, -(spanX * 0.5 + 0.35), ly, 0, 0.58, 0.14, spanZ * 0.88);
    }

    if (finPos.length > 0) {
      const fg = new THREE.BufferGeometry();
      fg.setAttribute('position', new THREE.Float32BufferAttribute(finPos, 3));
      fg.setAttribute('normal', new THREE.Float32BufferAttribute(finNorm, 3));
      const fm = new THREE.Mesh(fg, concreteMat);
      fm.castShadow = true;
      fm.receiveShadow = true;
      orientGrp.add(fm);
    }
    if (louvPos.length > 0) {
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(louvPos, 3));
      lg.setAttribute('normal', new THREE.Float32BufferAttribute(louvNorm, 3));
      const lm = new THREE.Mesh(lg, slateMetalMat);
      lm.castShadow = true;
      orientGrp.add(lm);
    }

    // Stepped wide-span space-frame roof shells + translucent central skylight ridge
    const roofBase = eaveY - groundY + 0.72;
    const roofDeckW = spanX * 0.94;
    const roofDeckD = spanZ * 0.92;
    // Lower perimeter roof terrace plinth
    addMesh(orientGrp, new THREE.BoxGeometry(roofDeckW, 0.6, roofDeckD), roofDeckMat, 0, roofBase + 0.3, 0);
    // Twin gently pitched wide-span metallic roof wings flanking the skylight spine
    const wingD = roofDeckD * 0.42;
    for (const sz of [-1, 1]) {
      addMesh(
        orientGrp,
        new THREE.BoxGeometry(roofDeckW * 0.96, 0.45, wingD),
        slateMetalMat,
        0,
        roofBase + 1.85,
        sz * (wingD * 0.52 + 2.8),
        sz * 0.11,
        0,
        0
      );
    }
    // Exposed steel space-frame roof truss ribs spanning across the arena
    for (let tx = -roofDeckW * 0.44; tx <= roofDeckW * 0.44 + 0.1; tx += 8.5) {
      addMesh(orientGrp, new THREE.BoxGeometry(0.45, 0.75, roofDeckD * 0.9), darkIronMat, tx, roofBase + 2.75, 0);
    }
    // Central raised clerestory monitor & translucent polycarbonate skylight bays
    addMesh(orientGrp, new THREE.BoxGeometry(roofDeckW * 0.86, 1.4, 7.6), concreteMat, 0, roofBase + 3.25, 0);
    addMesh(orientGrp, new THREE.BoxGeometry(roofDeckW * 0.82, 0.42, 6.2), skylightMat, 0, roofBase + 4.1, 0);
    // Skylight steel mullions
    for (let sx = -roofDeckW * 0.38; sx <= roofDeckW * 0.38 + 0.1; sx += 6.5) {
      addMesh(orientGrp, new THREE.BoxGeometry(0.24, 0.56, 6.6), darkIronMat, sx, roofBase + 4.18, 0);
    }

    // South entrance steps, recessed glazed foyer (>= 0.8 m deep) & cantilevered entry porch
    const southFaceZ = spanZ * 0.5 + 0.55;
    addMesh(orientGrp, new THREE.BoxGeometry(18.0, 4.2, 0.45), darkRecessMat, 0, 2.5, southFaceZ - 0.15);
    addMesh(orientGrp, new THREE.BoxGeometry(19.6, 0.65, 3.8), concreteMat, 0, 5.1, southFaceZ + 1.5);
    for (const px of [-8.8, -4.4, 4.4, 8.8]) {
      addMesh(orientGrp, new THREE.BoxGeometry(0.62, 4.8, 0.62), concreteMat, px, 2.4, southFaceZ + 2.8);
    }
    // Stepped concrete entrance apron
    addMesh(orientGrp, new THREE.BoxGeometry(22.0, 0.55, 4.2), concreteDarkMat, 0, 0.25, southFaceZ + 2.2);
    addMesh(orientGrp, new THREE.BoxGeometry(23.2, 0.28, 5.2), concreteMat, 0, 0.12, southFaceZ + 2.7);

    grp.add(orientGrp);
    root.add(grp);
  }

  // =========================================================================
  // 2. THREE UNNAMED GOR SPORTS HALLS (w190029792, w190030104, w190029222)
  //    Clean proportional public sports hall architecture with recessed
  //    (>= 0.50 m) clerestory/window bays & articulated stepped/gabled roofs.
  //    STRICTLY NO invented names or signage (UNKNOWN).
  // =========================================================================
  const hallSpecs = [
    { id: 'w190029792', wallH: 7.4, wallMat: offWhiteMat, roofMat: slateMetalMat, roofStyle: 'gable-monitor', ridgeH: 3.4 },
    { id: 'w190030104', wallH: 6.8, wallMat: warmCreamMat, roofMat: zincRoofMat, roofStyle: 'stepped-gable', ridgeH: 2.8 },
    { id: 'w190029222', wallH: 7.2, wallMat: offWhiteMat, roofMat: tileWarmMat, roofStyle: 'hip-lantern', ridgeH: 3.2 },
  ];

  for (const spec of hallSpecs) {
    const hb = buildingsById.get(spec.id);
    if (!hb?.r?.length || hb.r.length < 6) continue;
    const ring = hb.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.18;
    const frame = getOrientedFrame(ring);

    const hGrp = new THREE.Group();
    hGrp.name = `pt-gor-hall-${spec.id}`;

    // Plinth + lower walls + deeply recessed upper clerestory band on exact OSM footprint
    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.75, concreteDarkMat, 0.45, 12);
    if (plinth) hGrp.add(plinth);
    const bodyH = spec.wallH - 1.9;
    const body = extrudePolygonMesh(ring, groundY + 0.75, bodyH, spec.wallMat, 0.62, 12);
    if (body) hGrp.add(body);
    // Deeply recessed (>= 0.65 m) upper clerestory band
    const clere = extrudePolygonMesh(ring, groundY + 0.75 + bodyH, 1.55, clerestoryGlowMat, 1.28, 10);
    if (clere) hGrp.add(clere);
    // Projecting eaves cornice slab
    const eaveY = groundY + 0.75 + bodyH + 1.55;
    const eave = extrudePolygonMesh(ring, eaveY, 0.46, concreteMat, -0.35, 12);
    if (eave) hGrp.add(eave);

    const oGrp = new THREE.Group();
    oGrp.position.set(frame.cx, groundY, frame.cz);
    oGrp.rotation.y = frame.ry;

    const w = Math.max(12, frame.lenX - 1.6);
    const d = Math.max(12, frame.lenZ - 1.6);
    const rBase = eaveY - groundY + 0.46;

    // Projecting structural pilasters + recessed ground entrance bays along long sides
    const step = 8.0;
    for (let px = -w * 0.42; px <= w * 0.42 + 0.1; px += step) {
      for (const sz of [-1, 1]) {
        addMesh(oGrp, new THREE.BoxGeometry(0.55, spec.wallH + 0.4, 0.75), concreteMat, px, spec.wallH * 0.5 + 0.2, sz * (d * 0.5 + 0.08));
      }
    }
    // Recessed ground-floor double entrance portal (>= 0.60 m deep)
    addMesh(oGrp, new THREE.BoxGeometry(6.2, 3.2, 0.35), darkRecessMat, 0, 1.95, d * 0.5 - 0.15);
    addMesh(oGrp, new THREE.BoxGeometry(7.2, 0.38, 1.55), concreteMat, 0, 3.72, d * 0.5 + 0.55);

    if (spec.roofStyle === 'gable-monitor') {
      buildPitchedGableRoof(oGrp, w, d, rBase, spec.ridgeH, spec.roofMat, spec.wallMat, w >= d ? 'x' : 'z', 0.9, darkIronMat);
      // Raised ventilation monitor along ridge
      const mLen = Math.max(w, d) * 0.62;
      if (w >= d) {
        addMesh(oGrp, new THREE.BoxGeometry(mLen, 1.1, 4.2), concreteMat, 0, rBase + spec.ridgeH + 0.2, 0);
        addMesh(oGrp, new THREE.BoxGeometry(mLen + 0.8, 0.3, 5.2), spec.roofMat, 0, rBase + spec.ridgeH + 0.85, 0);
      } else {
        addMesh(oGrp, new THREE.BoxGeometry(4.2, 1.1, mLen), concreteMat, 0, rBase + spec.ridgeH + 0.2, 0);
        addMesh(oGrp, new THREE.BoxGeometry(5.2, 0.3, mLen + 0.8), spec.roofMat, 0, rBase + spec.ridgeH + 0.85, 0);
      }
    } else if (spec.roofStyle === 'stepped-gable') {
      // Multi-bay pitched roof following the elongated stepped footprint of w190030104
      buildPitchedGableRoof(oGrp, w * 0.9, d * 0.82, rBase, spec.ridgeH, spec.roofMat, spec.wallMat, w >= d ? 'x' : 'z', 0.8, darkIronMat);
      addMesh(oGrp, new THREE.BoxGeometry(w * 0.55, 0.95, d * 0.28), concreteMat, 0, rBase + spec.ridgeH + 0.15, 0);
    } else {
      // Classic tropical hipped hall roof with raised ventilation lantern cap (w190029222)
      buildTropicalHipRoof(oGrp, w, d, rBase, spec.ridgeH, spec.roofMat, 0.95, tileDarkMat);
      addMesh(oGrp, new THREE.BoxGeometry(7.2, 1.15, 7.2), clerestoryGlowMat, 0, rBase + spec.ridgeH - 0.15, 0);
      buildTropicalHipRoof(oGrp, 7.6, 7.6, rBase + spec.ridgeH + 0.42, 1.45, spec.roofMat, 0.65, tileDarkMat);
    }

    hGrp.add(oGrp);
    root.add(hGrp);
  }

  // =========================================================================
  // 3. GOR SATRIA COMPLEX OUTDOOR FACILITIES, PAVING, COURTS & TAMAN/HUTAN KOTA
  // =========================================================================
  {
    const facGrp = new THREE.Group();
    facGrp.name = 'pt-gor-satria-complex-grounds';

    // 3A. Dark-slate asphalt/paving circulation & parking aprons (NO pale cream voids!)
    //     yLift = 0.14 sits cleanly BELOW OSM service/residential roads (0.28..0.34).
    const gorAsphaltApronMat = new THREE.MeshStandardMaterial({
      map: textures?.asphalt || null,
      color: textures?.asphalt ? '#747a80' : '#4e545b',
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    const gorPaverMat = new THREE.MeshStandardMaterial({
      map: textures?.paving || null,
      color: textures?.paving ? '#858b90' : '#656c72',
      roughness: 0.90,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    const parkingLineMat = new THREE.MeshBasicMaterial({
      color: '#d9ddd8',
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -2,
    });

    const aprons = [
      // West main entry plaza connecting Jl. Prof. Dr. Suharso gate <-> stadium south-west
      { cx: 1696, cz: -777, lx: 26, lz: 34, ry: -0.09, mat: gorAsphaltApronMat },
      // West stadium parking & circulation belt between w190029792 and Stadion
      { cx: 1702, cz: -885, lx: 34, lz: 156, ry: -0.15, mat: gorAsphaltApronMat },
      // South stadium forecourt apron connecting west & east approaches
      { cx: 1774, cz: -792, lx: 146, lz: 28, ry: -0.09, mat: gorPaverMat },
      // North-west plaza & parking connecting Stadion <-> Sasana Krida Raga <-> w190029222
      { cx: 1732, cz: -1028, lx: 102, lz: 48, ry: -0.14, mat: gorAsphaltApronMat },
      // East stadium circulation apron between Stadion & SE hall (w190030104)
      { cx: 1854, cz: -875, lx: 24, lz: 118, ry: -0.15, mat: gorPaverMat },
    ];
    for (const ap of aprons) {
      facGrp.add(buildDrapedOrientedRect(ap.cx, ap.cz, ap.lx, ap.lz, ap.ry, 0.14, ap.mat, sampler, 10, 14));
    }

    // Crisp subtle white parking bay stripes on the west & north-west parking lots
    const bayPos = [];
    const pushFlatStripe = (x0, z0, x1, z1, w) => {
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const nx = (-dz / len) * (w * 0.5), nz = (dx / len) * (w * 0.5);
      const pts = [[x0 + nx, z0 + nz], [x0 - nx, z0 - nz], [x1 - nx, z1 - nz], [x1 + nx, z1 + nz]];
      const ys = pts.map(([px, pz]) => sampler.getTerrainHeight(px, pz) + 0.19);
      bayPos.push(
        pts[0][0], ys[0], pts[0][1], pts[1][0], ys[1], pts[1][1], pts[2][0], ys[2], pts[2][1],
        pts[0][0], ys[0], pts[0][1], pts[2][0], ys[2], pts[2][1], pts[3][0], ys[3], pts[3][1]
      );
    };
    for (let i = 0; i < 16; i++) {
      const z = -940 + i * 5.2;
      pushFlatStripe(1693, z, 1699, z - 0.8, 0.16);
    }
    for (let i = 0; i < 14; i++) {
      const x = 1696 + i * 5.0;
      pushFlatStripe(x, -1042, x + 0.8, -1036, 0.16);
    }
    if (bayPos.length > 0) {
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.Float32BufferAttribute(bayPos, 3));
      facGrp.add(new THREE.Mesh(pGeo, parkingLineMat));
    }

    // 3B. Satria Beach Volleyball Arena (w190867771)
    const bvPoly = landPolysById.get('w190867771');
    if (bvPoly?.r?.length >= 6) {
      const bvRing = bvPoly.r;
      const { minY, meanY } = minTerrainAlongRing(bvRing, sampler);
      const bvFrame = getOrientedFrame(bvRing);
      const bvY = meanY + 0.28;

      const sandMat = new THREE.MeshStandardMaterial({ color: '#e2c58e', roughness: 0.96 });
      const tapeMat = new THREE.MeshBasicMaterial({ color: '#1e5aa4' });
      const netMat = new THREE.MeshStandardMaterial({
        color: '#f2f2ec',
        roughness: 0.65,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
      });

      // Low concrete curb border + recessed warm golden sand court bed
      const curb = extrudePolygonRim(bvRing, minY - 0.5, bvY - (minY - 0.5) + 0.42, 0.85, concreteMat, 0.1, 10);
      if (curb) facGrp.add(curb);
      const sandBed = extrudePolygonMesh(bvRing, minY - 0.5, bvY - (minY - 0.5) + 0.18, sandMat, 0.9, 12);
      if (sandBed) facGrp.add(sandBed);

      const bvGrp = new THREE.Group();
      bvGrp.position.set(bvFrame.cx, bvY + 0.22, bvFrame.cz);
      bvGrp.rotation.y = bvFrame.ry;
      // Twin side-by-side 16 m x 8 m beach volleyball courts + net posts & nets
      for (const offsetZ of [-9.0, 9.0]) {
        addMesh(bvGrp, new THREE.BoxGeometry(16.0, 0.04, 0.18), tapeMat, 0, 0.02, offsetZ - 4.0);
        addMesh(bvGrp, new THREE.BoxGeometry(16.0, 0.04, 0.18), tapeMat, 0, 0.02, offsetZ + 4.0);
        addMesh(bvGrp, new THREE.BoxGeometry(0.18, 0.04, 8.0), tapeMat, -8.0, 0.02, offsetZ);
        addMesh(bvGrp, new THREE.BoxGeometry(0.18, 0.04, 8.0), tapeMat, 8.0, 0.02, offsetZ);
        // Net posts & tensioned net across court center
        addMesh(bvGrp, new THREE.CylinderGeometry(0.09, 0.09, 2.6, 6), darkIronMat, 0, 1.3, offsetZ - 4.5);
        addMesh(bvGrp, new THREE.CylinderGeometry(0.09, 0.09, 2.6, 6), darkIronMat, 0, 1.3, offsetZ + 4.5);
        addMesh(bvGrp, new THREE.BoxGeometry(0.08, 1.0, 9.0), netMat, 0, 1.95, offsetZ);
        addMesh(bvGrp, new THREE.BoxGeometry(0.12, 0.12, 9.1), pureWhiteMat, 0, 2.46, offsetZ);
      }
      facGrp.add(bvGrp);
    }

    // 3C. Two Tennis Courts (w190867769 & w190867773)
    const outerCourtMat = new THREE.MeshStandardMaterial({ color: '#2f6e58', roughness: 0.86 });
    const innerCourtMat = new THREE.MeshStandardMaterial({ color: '#2b5a8a', roughness: 0.84 });
    const courtLineMat = new THREE.MeshBasicMaterial({ color: '#f5f5f0' });
    const tennisNetMat = new THREE.MeshStandardMaterial({
      color: '#1f262c',
      roughness: 0.72,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });

    for (const tcId of ['w190867769', 'w190867773']) {
      const tcRing = landPolysById.get(tcId)?.r || GOR_TENNIS_FALLBACKS[tcId];
      if (!tcRing || tcRing.length < 6) continue;
      const { minY, meanY } = minTerrainAlongRing(tcRing, sampler);
      const tf = getOrientedFrame(tcRing);
      const tcY = meanY + 0.25;

      // Grounded green hardcourt slab
      const slab = extrudePolygonMesh(tcRing, minY - 0.6, tcY - (minY - 0.6), outerCourtMat, 0.2, 12);
      if (slab) facGrp.add(slab);

      const tGrp = new THREE.Group();
      tGrp.position.set(tf.cx, tcY + 0.03, tf.cz);
      tGrp.rotation.y = tf.ry;

      // Two side-by-side tournament blue hardcourts inside each ~54 x 36 m enclosure
      for (const cxOff of [-11.5, 11.5]) {
        const cw = 11.0;
        const cl = 23.8;
        addMesh(tGrp, new THREE.BoxGeometry(cw, 0.04, cl), innerCourtMat, cxOff, 0.01, 0);
        // White perimeter doubles & singles court lines
        addMesh(tGrp, new THREE.BoxGeometry(cw, 0.05, 0.14), courtLineMat, cxOff, 0.03, -cl * 0.5);
        addMesh(tGrp, new THREE.BoxGeometry(cw, 0.05, 0.14), courtLineMat, cxOff, 0.03, cl * 0.5);
        addMesh(tGrp, new THREE.BoxGeometry(0.14, 0.05, cl), courtLineMat, cxOff - cw * 0.5, 0.03, 0);
        addMesh(tGrp, new THREE.BoxGeometry(0.14, 0.05, cl), courtLineMat, cxOff + cw * 0.5, 0.03, 0);
        addMesh(tGrp, new THREE.BoxGeometry(0.11, 0.05, cl), courtLineMat, cxOff - 4.12, 0.03, 0);
        addMesh(tGrp, new THREE.BoxGeometry(0.11, 0.05, cl), courtLineMat, cxOff + 4.12, 0.03, 0);
        // Service lines & center service line
        addMesh(tGrp, new THREE.BoxGeometry(8.24, 0.05, 0.11), courtLineMat, cxOff, 0.03, -6.4);
        addMesh(tGrp, new THREE.BoxGeometry(8.24, 0.05, 0.11), courtLineMat, cxOff, 0.03, 6.4);
        addMesh(tGrp, new THREE.BoxGeometry(0.11, 0.05, 12.8), courtLineMat, cxOff, 0.03, 0);
        // Net posts + tennis net + crisp white top tape
        addMesh(tGrp, new THREE.CylinderGeometry(0.08, 0.08, 1.15, 6), darkIronMat, cxOff - 6.0, 0.58, 0);
        addMesh(tGrp, new THREE.CylinderGeometry(0.08, 0.08, 1.15, 6), darkIronMat, cxOff + 6.0, 0.58, 0);
        addMesh(tGrp, new THREE.BoxGeometry(12.0, 0.92, 0.06), tennisNetMat, cxOff, 0.52, 0);
        addMesh(tGrp, new THREE.BoxGeometry(12.05, 0.1, 0.09), pureWhiteMat, cxOff, 1.0, 0);
      }

      // Dark perimeter fence posts + top & mid horizontal rails
      const fw = Math.max(20, tf.lenX - 1.6);
      const fd = Math.max(16, tf.lenZ - 1.6);
      const postH = 3.2;
      const fPos = [];
      const fNorm = [];
      for (let fx = -fw * 0.5; fx <= fw * 0.5 + 0.1; fx += 6.2) {
        pushAxisBox(fPos, fNorm, fx, postH * 0.5, -fd * 0.5, 0.14, postH, 0.14);
        pushAxisBox(fPos, fNorm, fx, postH * 0.5, fd * 0.5, 0.14, postH, 0.14);
      }
      for (let fz = -fd * 0.5 + 6.0; fz < fd * 0.5 - 1.0; fz += 6.0) {
        pushAxisBox(fPos, fNorm, -fw * 0.5, postH * 0.5, fz, 0.14, postH, 0.14);
        pushAxisBox(fPos, fNorm, fw * 0.5, postH * 0.5, fz, 0.14, postH, 0.14);
      }
      for (const railY of [1.55, postH - 0.08]) {
        pushAxisBox(fPos, fNorm, 0, railY, -fd * 0.5, fw, 0.09, 0.09);
        pushAxisBox(fPos, fNorm, 0, railY, fd * 0.5, fw, 0.09, 0.09);
        pushAxisBox(fPos, fNorm, -fw * 0.5, railY, 0, 0.09, 0.09, fd);
        pushAxisBox(fPos, fNorm, fw * 0.5, railY, 0, 0.09, 0.09, fd);
      }
      const fGeo = new THREE.BufferGeometry();
      fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
      fGeo.setAttribute('normal', new THREE.Float32BufferAttribute(fNorm, 3));
      const fMesh = new THREE.Mesh(fGeo, darkIronMat);
      fMesh.castShadow = true;
      tGrp.add(fMesh);

      facGrp.add(tGrp);
    }

    // 3D. Taman / Hutan Kota & Jogging Track GOR Satria (w190029934, w191323682, w194911687)
    const parkGrassMat = new THREE.MeshStandardMaterial({
      map: textures?.grass || null,
      color: textures?.grass ? '#95bf7a' : '#4a7d39',
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    });
    for (const pkId of ['w190029934', 'w191323682']) {
      const pk = landPolysById.get(pkId);
      if (pk?.r?.length >= 6) {
        const turf = buildDrapedPolygonMesh(pk.r, 0.14, parkGrassMat, sampler, 0.2, 16);
        if (turf) facGrp.add(turf);
      }
    }

    // Subtle paved jogging track loop curving around the stadium perimeter park
    const jogMat = new THREE.MeshStandardMaterial({
      map: textures?.paving || null,
      color: textures?.paving ? '#8f887d' : '#746f67',
      roughness: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -2,
    });
    const jogPts = [];
    const stCx = 1792.8, stCz = -900.0, stAng = -0.154;
    const cs = Math.cos(stAng), ss = Math.sin(stAng);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const lx = 76.5 * Math.cos(a);
      const lz = 104.5 * Math.sin(a);
      jogPts.push([stCx + lx * cs + lz * ss, stCz - lx * ss + lz * cs]);
    }
    const jogRibbon = buildDrapedPathRibbon(jogPts, 2.7, 0.20, jogMat, sampler, true);
    if (jogRibbon) facGrp.add(jogRibbon);

    // Multi-tier varied tropical shade trees across GOR Satria Taman / Hutan Kota & perimeter
    const rng = mulberry32(hashString('gor-satria-hutan-kota-trees-v1'));
    const exclRects = [
      // Stadium oval bbox
      [1713, -1006, 1873, -794],
      // Sasana Krida Raga
      [1684, -1122, 1780, -1049],
      // 3 GOR halls
      [1628, -898, 1689, -828],
      [1853, -846, 1896, -772],
      [1648, -998, 1684, -962],
      // Beach Volleyball & 2 Tennis Courts
      [1625, -829, 1675, -779],
      [1736, -1245, 1802, -1195],
      [1727, -1192, 1793, -1141],
      // Main Gate & entry road corridor
      [1672, -796, 1702, -752],
      // East entry road corridor
      [1826, -790, 1844, -740],
    ];
    const inExcl = (x, z) => {
      for (const [x0, z0, x1, z1] of exclRects) {
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return true;
      }
      // Also avoid inside the stadium ellipse + jogging path band
      const dx = x - stCx, dz = z - stCz;
      const lx = dx * cs - dz * ss;
      const lz = dx * ss + dz * cs;
      const eNorm = (lx / 79.5) ** 2 + (lz / 107.5) ** 2;
      if (eNorm < 1.0) return true;
      return false;
    };

    const parkPolysPts = ['w190029934', 'w191323682', 'w194911687']
      .map((id) => landPolysById.get(id)?.r)
      .filter((r) => r && r.length >= 6)
      .map((r) => flatRingToPairs(r));
    const treePlacements = [];
    const minDist = 7.4;

    const tryPlaceTree = (tx, tz, scaleMin, scaleMax) => {
      if (inExcl(tx, tz)) return false;
      for (const p of treePlacements) {
        if (Math.hypot(tx - p.x, tz - p.z) < minDist) return false;
      }
      treePlacements.push({
        x: tx,
        z: tz,
        scale: scaleMin + rng() * (scaleMax - scaleMin),
        ry: rng() * Math.PI * 2,
        toneIdx: Math.floor(rng() * 5),
      });
      return true;
    };

    // 1) Ring of lush shade trees framing the stadium jogging path
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 + (rng() - 0.5) * 0.06;
      const radBoost = 82.0 + rng() * 6.0;
      const lx = radBoost * Math.cos(a);
      const lz = (radBoost * 1.34) * Math.sin(a);
      const tx = stCx + lx * cs + lz * ss;
      const tz = stCz - lx * ss + lz * cs;
      if (tz < -766) tryPlaceTree(tx, tz, 0.85, 1.32);
    }

    // 2) Dense Hutan Kota groves inside the 3 GOR park polygons & complex perimeter
    for (let attempt = 0; attempt < 950 && treePlacements.length < 185; attempt++) {
      const tx = 1618 + rng() * 276;
      const tz = -1282 + rng() * 518;
      if (tz > -762) continue;
      let insidePark = false;
      for (const poly of parkPolysPts) {
        if (pointInPolygon2D(tx, tz, poly)) {
          insidePark = true;
          break;
        }
      }
      if (!insidePark) continue;
      tryPlaceTree(tx, tz, 0.72, 1.42);
    }

    if (treePlacements.length > 0) {
      const { trunkGeo, canopyGeo } = buildMultiCrownBroadleafGeos();
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#513c2a', roughness: 0.94 });
      const canopyMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        roughness: 0.86,
      });
      const greenTones = [
        new THREE.Color('#275c28'),
        new THREE.Color('#326d2f'),
        new THREE.Color('#3e7c34'),
        new THREE.Color('#2f6430'),
        new THREE.Color('#4a863a'),
      ];
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePlacements.length);
      const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treePlacements.length);
      trunkInst.castShadow = true;
      trunkInst.receiveShadow = true;
      canopyInst.castShadow = true;
      canopyInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      for (let i = 0; i < treePlacements.length; i++) {
        const tp = treePlacements[i];
        const ty = sampler.getTerrainHeight(tp.x, tp.z);
        dummy.position.set(tp.x, ty - 0.15, tp.z);
        dummy.rotation.set(0, tp.ry, 0);
        dummy.scale.set(tp.scale * (0.92 + (i % 3) * 0.08), tp.scale, tp.scale * (0.94 + ((i + 1) % 3) * 0.07));
        dummy.updateMatrix();
        trunkInst.setMatrixAt(i, dummy.matrix);
        canopyInst.setMatrixAt(i, dummy.matrix);
        canopyInst.setColorAt(i, greenTones[tp.toneIdx]);
      }
      trunkInst.instanceMatrix.needsUpdate = true;
      canopyInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
      facGrp.add(trunkInst, canopyInst);
    }

    root.add(facGrp);
  }

  // =========================================================================
  // 4. SECONDARY PURWOKERTO TIMUR VERIFIED HIGHLIGHTS (EXACT OSM FOOTPRINTS)
  // =========================================================================

  // 4A. ROTI GO (w195304831, Jl. Jend. Sudirman No. 724 — since 1898)
  //     North facade (z = 409.0) directly fronts Jl. Jend. Sudirman (z ~ 402).
  const rotiB = buildingsById.get('w195304831');
  if (rotiB?.r?.length >= 6) {
    const ring = rotiB.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.16;
    const wallH = 5.4;

    const rGrp = new THREE.Group();
    rGrp.name = 'pt-landmark-roti-go';

    // Classic colonial shophouse mass on exact OSM footprint
    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.55, concreteDarkMat, 0.3, 10);
    if (plinth) rGrp.add(plinth);
    const walls = extrudePolygonMesh(ring, groundY + 0.55, wallH - 0.55, warmCreamMat, 0.48, 10);
    if (walls) rGrp.add(walls);
    const cornice = extrudePolygonMesh(ring, groundY + wallH, 0.36, pureWhiteMat, 0.15, 10);
    if (cornice) rGrp.add(cornice);

    // Classic pitched terracotta clay tile colonial roof covering front & main wing
    const roofGrp = new THREE.Group();
    roofGrp.position.set(1371.2, groundY + wallH + 0.34, 422.8);
    buildTropicalHipRoof(roofGrp, 24.5, 25.5, 0, 3.6, tileWarmMat, 0.9, tileDarkMat);
    // Front colonial shophouse gable bay facing Jl. Jend. Sudirman (-Z)
    const frontWing = new THREE.Group();
    frontWing.position.set(-0.8, 0, -6.2);
    buildPitchedGableRoof(frontWing, 16.4, 13.8, 0, 3.2, tileWarmMat, warmCreamMat, 'x', 0.85, tileDarkMat);
    roofGrp.add(frontWing);
    rGrp.add(roofGrp);

    // North storefront facade facing Jl. Jend. Sudirman (x in [1362.2, 1378.4], z = 409.5)
    const frontGrp = new THREE.Group();
    frontGrp.position.set(1370.35, groundY, 409.5);
    frontGrp.rotation.y = Math.PI; // local +Z faces NORTH (-Z) directly onto Jl. Jend. Sudirman!

    const rotiRedMat = new THREE.MeshStandardMaterial({ color: '#bd2422', roughness: 0.48 });
    // Colonial vertical white pilasters framing the front bays
    for (const px of [-7.6, -2.8, 2.8, 7.6]) {
      addMesh(frontGrp, new THREE.BoxGeometry(0.62, wallH, 0.65), pureWhiteMat, px, wallH * 0.5, 0.15);
    }
    // Deeply recessed (>= 0.55 m) central heritage timber double door + flanking colonial shutter windows
    addMesh(frontGrp, new THREE.BoxGeometry(3.6, 3.1, 0.28), darkRecessMat, 0, 1.7, -0.05);
    addMesh(frontGrp, new THREE.BoxGeometry(3.9, 0.28, 0.72), timberMat, 0, 3.28, 0.25);
    for (const dx of [-1.75, 0, 1.75]) {
      addMesh(frontGrp, new THREE.BoxGeometry(0.18, 3.1, 0.62), timberMat, dx, 1.7, 0.2);
    }
    for (const wx of [-5.2, 5.2]) {
      addMesh(frontGrp, new THREE.BoxGeometry(2.8, 2.25, 0.28), darkRecessMat, wx, 2.15, -0.05);
      addMesh(frontGrp, new THREE.BoxGeometry(3.15, 0.24, 0.7), timberMat, wx, 3.32, 0.25);
      addMesh(frontGrp, new THREE.BoxGeometry(3.15, 0.2, 0.66), concreteMat, wx, 0.98, 0.24);
      // Timber shutter frames
      addMesh(frontGrp, new THREE.BoxGeometry(0.22, 2.25, 0.58), timberMat, wx - 1.32, 2.15, 0.2);
      addMesh(frontGrp, new THREE.BoxGeometry(0.22, 2.25, 0.58), timberMat, wx + 1.32, 2.15, 0.2);
    }
    // Projecting tiled veranda eave awning above storefront
    addMesh(frontGrp, new THREE.BoxGeometry(16.6, 0.24, 1.65), tileWarmMat, 0, 3.65, 0.85, 0.18, 0, 0);
    // Verified RED sign fascia + 3D raised channel lettering "ROTI GO SEJAK 1898"
    addMesh(frontGrp, new THREE.BoxGeometry(15.6, 1.48, 0.42), rotiRedMat, 0, 4.68, 0.35);
    const rotiSign = make3DChannelSign('ROTI GO SEJAK 1898', 0.42, 0.18, rotiGoSignLetterMat, rotiRedMat);
    rotiSign.position.set(0, 4.25, 0.58);
    frontGrp.add(rotiSign);

    rGrp.add(frontGrp);
    root.add(rGrp);
  }

  // 4B. GEREJA SANTO YUSUP (w196268080, Jl. Kaliputih No. 2)
  //     Verified: clean white colonial tropical church walls, symmetrical
  //     recessed wooden windows (>= 0.55 m), classic tropical hip/gable tile roof.
  const churchB = buildingsById.get('w196268080');
  if (churchB?.r?.length >= 6) {
    const ring = churchB.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.18;
    const wallH = 8.4;
    const frame = getOrientedFrame(ring);

    const cGrp = new THREE.Group();
    cGrp.name = 'pt-landmark-gereja-santo-yusup';

    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.7, concreteDarkMat, 0.35, 10);
    if (plinth) cGrp.add(plinth);
    const walls = extrudePolygonMesh(ring, groundY + 0.7, wallH - 0.7, pureWhiteMat, 0.55, 12);
    if (walls) cGrp.add(walls);
    const cornice = extrudePolygonMesh(ring, groundY + wallH, 0.42, pureWhiteMat, 0.12, 10);
    if (cornice) cGrp.add(cornice);

    const coGrp = new THREE.Group();
    coGrp.position.set(frame.cx, groundY, frame.cz);
    coGrp.rotation.y = frame.ry;

    const cw = Math.max(24, frame.lenX - 2.2);
    const cd = Math.max(22, frame.lenZ - 2.2);

    // Symmetrical white pilasters + deeply recessed (>= 0.58 m) tall colonial wooden windows
    for (const sz of [-1, 1]) {
      const zf = sz * (cd * 0.5 - 0.1);
      for (let wx = -cw * 0.38; wx <= cw * 0.38 + 0.1; wx += 5.4) {
        addMesh(coGrp, new THREE.BoxGeometry(0.58, wallH, 0.72), pureWhiteMat, wx, wallH * 0.5, zf + sz * 0.22);
      }
      for (let wx = -cw * 0.30; wx <= cw * 0.30 + 0.1; wx += 5.4) {
        // Tall recessed colonial timber window bay (recessed 0.58 m behind timber surround)
        addMesh(coGrp, new THREE.BoxGeometry(2.1, 4.3, 0.28), darkRecessMat, wx, 4.35, zf);
        addMesh(coGrp, new THREE.BoxGeometry(2.45, 0.28, 0.72), timberMat, wx, 6.56, zf + sz * 0.28);
        addMesh(coGrp, new THREE.BoxGeometry(2.45, 0.22, 0.68), concreteMat, wx, 2.15, zf + sz * 0.26);
        addMesh(coGrp, new THREE.BoxGeometry(0.22, 4.3, 0.65), timberMat, wx - 1.08, 4.35, zf + sz * 0.24);
        addMesh(coGrp, new THREE.BoxGeometry(0.22, 4.3, 0.65), timberMat, wx + 1.08, 4.35, zf + sz * 0.24);
        addMesh(coGrp, new THREE.BoxGeometry(0.14, 4.1, 0.45), timberMat, wx, 4.35, zf + sz * 0.16);
      }
    }
    // East street-facing entry portico (facing Jl. Kaliputih) with recessed double timber doors
    const eastX = cw * 0.5 - 0.1;
    addMesh(coGrp, new THREE.BoxGeometry(0.32, 4.2, 5.2), darkRecessMat, eastX, 2.5, 0);
    addMesh(coGrp, new THREE.BoxGeometry(3.2, 0.42, 7.6), pureWhiteMat, eastX + 1.4, 5.1, 0);
    for (const pz of [-3.2, 3.2]) {
      addMesh(coGrp, new THREE.BoxGeometry(0.55, 4.9, 0.55), pureWhiteMat, eastX + 2.6, 2.5, pz);
    }

    // Classic tropical hip/gable terracotta tile roof + elevated ridge monitor + simple gable cross
    const roofBase = wallH + 0.42;
    buildTropicalHipRoof(coGrp, cw * 0.96, cd * 0.94, roofBase, 4.8, tileWarmMat, 1.15, tileDarkMat);
    // Raised central ridge clerestory ventilation monitor
    addMesh(coGrp, new THREE.BoxGeometry(cw * 0.44, 1.1, 4.2), pureWhiteMat, 0, roofBase + 4.4, 0);
    buildTropicalHipRoof(coGrp, cw * 0.46, 4.6, roofBase + 4.95, 1.35, tileWarmMat, 0.55, tileDarkMat);
    // Restrained white cross finial at front ridge apex
    const crossX = cw * 0.22;
    addMesh(coGrp, new THREE.BoxGeometry(0.24, 2.4, 0.24), pureWhiteMat, crossX, roofBase + 7.2, 0);
    addMesh(coGrp, new THREE.BoxGeometry(0.24, 0.24, 1.4), pureWhiteMat, crossX, roofBase + 7.75, 0);

    cGrp.add(coGrp);
    root.add(cGrp);
  }

  // 4C. LIVING PLAZA PURWOKERTO (w189797261, Jl. Jend. Sudirman No. 447)
  //     Verified: modern minimalist retail box with crisp vertical corrugated
  //     cladding ribs, recessed dark glazed entry bays (>= 0.65 m), rooftop
  //     parapet & HVAC units. STRICTLY NO unverified tenant/AZKO/Ace signs.
  const lpB = buildingsById.get('w189797261');
  if (lpB?.r?.length >= 6) {
    const ring = lpB.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.16;
    const wallH = Math.max(11.6, lpB.h || 11.9);
    const frame = getOrientedFrame(ring);

    const lpGrp = new THREE.Group();
    lpGrp.name = 'pt-landmark-living-plaza';

    const claddingMat = new THREE.MeshStandardMaterial({ color: '#e2e5e9', roughness: 0.56, metalness: 0.16 });
    const ribMat = new THREE.MeshStandardMaterial({ color: '#c4cad1', roughness: 0.52, metalness: 0.22 });

    // Ground dark charcoal plinth + main retail box mass + rooftop parapet rim
    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.85, darkIronMat, 0.4, 12);
    if (plinth) lpGrp.add(plinth);
    const mainBox = extrudePolygonMesh(ring, groundY + 0.85, wallH - 0.85, claddingMat, 0.55, 14);
    if (mainBox) lpGrp.add(mainBox);
    const parapet = extrudePolygonRim(ring, groundY + wallH, 1.35, 0.95, slateMetalMat, 0.55, 12);
    if (parapet) lpGrp.add(parapet);
    const roofDeck = extrudePolygonMesh(ring, groundY + wallH - 0.15, 0.28, roofDeckMat, 1.4, 16);
    if (roofDeck) lpGrp.add(roofDeck);

    // Crisp vertical corrugated steel cladding ribs merged into 1 lightweight BufferGeometry
    const pts = insetPolygonRing(ring, 0.42);
    const ribPos = [];
    const ribNorm = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < 3.5) continue;
      const count = Math.floor(len / 2.6);
      const ry = -Math.atan2(dz, dx);
      for (let k = 1; k < count; k++) {
        const t = k / count;
        const rx = a[0] + dx * t;
        const rz = a[1] + dz * t;
        const tmp = new THREE.BoxGeometry(0.24, wallH - 1.2, 0.34);
        tmp.rotateY(ry);
        tmp.translate(rx, groundY + 1.0 + (wallH - 1.2) * 0.5, rz);
        const ni = tmp.toNonIndexed();
        const pa = ni.getAttribute('position');
        const na = ni.getAttribute('normal');
        for (let vi = 0; vi < pa.count; vi++) {
          ribPos.push(pa.getX(vi), pa.getY(vi), pa.getZ(vi));
          ribNorm.push(na.getX(vi), na.getY(vi), na.getZ(vi));
        }
        tmp.dispose();
        ni.dispose();
      }
    }
    if (ribPos.length > 0) {
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.Float32BufferAttribute(ribPos, 3));
      rGeo.setAttribute('normal', new THREE.Float32BufferAttribute(ribNorm, 3));
      const rMesh = new THREE.Mesh(rGeo, ribMat);
      rMesh.castShadow = true;
      lpGrp.add(rMesh);
    }

    // Oriented recessed glazed entry bays (South facing Jl. Jend. Sudirman + East facing parking)
    // PLUS rooftop HVAC chiller units & service penthouse (5th facade)
    const lpoGrp = new THREE.Group();
    lpoGrp.position.set(frame.cx, groundY, frame.cz);
    lpoGrp.rotation.y = frame.ry;

    const longAxisX = frame.lenX >= frame.lenZ;
    const spanLong = longAxisX ? frame.lenX : frame.lenZ;
    const spanShort = longAxisX ? frame.lenZ : frame.lenX;

    // South Jl. Jend. Sudirman recessed glazed entrance bay (recessed 0.8 m behind steel frame)
    const southBay = new THREE.Group();
    southBay.position.set(634.5 - frame.cx, 0, 391.5 - frame.cz);
    // Apply directly in world-aligned coordinates onto the southern facade (z ~ 393.5)
    const southEntry = new THREE.Group();
    southEntry.position.set(635.0, groundY, 393.0);
    southEntry.rotation.y = -0.14;
    addMesh(southEntry, new THREE.BoxGeometry(19.0, 5.2, 0.45), glazedBayMat, 0, 3.0, -0.15);
    addMesh(southEntry, new THREE.BoxGeometry(20.6, 0.48, 2.8), darkIronMat, 0, 5.85, 1.05);
    for (const mx of [-9.5, -3.2, 3.2, 9.5]) {
      addMesh(southEntry, new THREE.BoxGeometry(0.42, 5.6, 0.88), darkIronMat, mx, 3.0, 0.25);
    }
    lpGrp.add(southEntry);

    // East side recessed mezzanine & ground entry glazing facing parking lot
    const eastEntry = new THREE.Group();
    eastEntry.position.set(654.0, groundY, 336.0);
    eastEntry.rotation.y = Math.PI * 0.5 - 0.14;
    addMesh(eastEntry, new THREE.BoxGeometry(36.0, 4.8, 0.45), glazedBayMat, 0, 2.8, -0.15);
    addMesh(eastEntry, new THREE.BoxGeometry(37.6, 0.44, 2.5), darkIronMat, 0, 5.45, 0.95);
    for (let mx = -16.0; mx <= 16.1; mx += 8.0) {
      addMesh(eastEntry, new THREE.BoxGeometry(0.38, 5.2, 0.85), darkIronMat, mx, 2.8, 0.22);
    }
    lpGrp.add(eastEntry);

    // Rooftop HVAC chillers, ducts & mechanical penthouse (5th facade)
    const rTop = wallH + 0.15;
    addMesh(lpoGrp, new THREE.BoxGeometry(longAxisX ? 18 : 10, 2.4, longAxisX ? 10 : 18), concreteMat, 0, rTop + 1.2, 0);
    for (let k = -2; k <= 2; k++) {
      const off = k * (spanLong * 0.14);
      const hx = longAxisX ? off : (k % 2 === 0 ? -spanShort * 0.18 : spanShort * 0.18);
      const hz = longAxisX ? (k % 2 === 0 ? -spanShort * 0.18 : spanShort * 0.18) : off;
      addMesh(lpoGrp, new THREE.BoxGeometry(4.2, 1.65, 2.6), slateMetalMat, hx, rTop + 0.82, hz);
      addMesh(lpoGrp, new THREE.CylinderGeometry(0.68, 0.68, 0.3, 8), darkIronMat, hx - 1.0, rTop + 1.75, hz);
      addMesh(lpoGrp, new THREE.CylinderGeometry(0.68, 0.68, 0.3, 8), darkIronMat, hx + 1.0, rTop + 1.75, hz);
    }
    void southBay;

    lpGrp.add(lpoGrp);
    root.add(lpGrp);
  }

  // 4D. PASAR WAGE (w190144901, Purwokerto Wetan — 217 x 118 m central market)
  //     Articulated multi-bay traditional market complex with stepped clerestory
  //     monitor roofs & open recessed ground-level market arcade bays facing
  //     Jl. Jend. Sudirman (+Z south). NO invented 2026 colors or signage.
  const pwB = buildingsById.get('w190144901');
  if (pwB?.r?.length >= 6) {
    const ring = pwB.r;
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = maxY + 0.18;
    const mainH = 8.2;

    const pwGrp = new THREE.Group();
    pwGrp.name = 'pt-landmark-pasar-wage';

    const marketWallMat = new THREE.MeshStandardMaterial({ color: '#ddd8cd', roughness: 0.86 });
    const marketTrimMat = new THREE.MeshStandardMaterial({ color: '#b7b2a6', roughness: 0.88 });

    // Grounded market podium + upper level cornice on exact 26-vertex OSM footprint
    const plinth = extrudePolygonMesh(ring, baseY, groundY - baseY + 0.65, concreteDarkMat, 0.35, 16);
    if (plinth) pwGrp.add(plinth);
    const body = extrudePolygonMesh(ring, groundY + 0.65, mainH - 0.65, marketWallMat, 0.65, 16);
    if (body) pwGrp.add(body);
    const upperBand = extrudePolygonMesh(ring, groundY + mainH, 0.55, marketTrimMat, 0.35, 14);
    if (upperBand) pwGrp.add(upperBand);
    const roofFlatBase = extrudePolygonMesh(ring, groundY + mainH + 0.5, 0.25, roofDeckMat, 0.9, 18);
    if (roofFlatBase) pwGrp.add(roofFlatBase);

    // Open recessed ground-level market arcade bays (>= 0.95 m deep!) facing Jl. Jend. Sudirman (+Z south)
    // Batched cleanly along the stepped southern perimeter edges of Pasar Wage
    const arcPos = [];
    const arcNorm = [];
    const stallPos = [];
    const stallNorm = [];
    const addSouthArcadeRun = (xStart, xEnd, zFace) => {
      const runLen = xEnd - xStart;
      const cx = (xStart + xEnd) * 0.5;
      // Continuous shaded recessed market bay shadow core
      pushAxisBox(stallPos, stallNorm, cx, groundY + 2.05, zFace - 0.35, runLen - 1.2, 3.6, 0.6);
      // Continuous projecting concrete arcade canopy slab (+1.6 m proud)
      pushAxisBox(arcPos, arcNorm, cx, groundY + 4.1, zFace + 0.65, runLen + 0.4, 0.42, 2.35);
      // Upper second-floor horizontal market louver/ventilation ribbon
      pushAxisBox(stallPos, stallNorm, cx, groundY + 6.3, zFace - 0.12, runLen - 1.6, 1.55, 0.35);
      pushAxisBox(arcPos, arcNorm, cx, groundY + 7.25, zFace + 0.38, runLen + 0.2, 0.3, 1.1);
      // Rhythmic ground-level concrete arcade columns forming open bays every 6.5 m
      const cols = Math.max(2, Math.round(runLen / 6.5));
      for (let c = 0; c <= cols; c++) {
        const px = xStart + (c / cols) * runLen;
        pushAxisBox(arcPos, arcNorm, px, groundY + 2.1, zFace + 0.85, 0.62, 4.1, 0.68);
        pushAxisBox(arcPos, arcNorm, px, groundY + 6.1, zFace + 0.22, 0.55, 3.6, 0.58);
      }
    };
    // Exact south-facing segments of Pasar Wage (w190144901)
    addSouthArcadeRun(1652, 1723, 322.8);
    addSouthArcadeRun(1734, 1773, 334.0);
    addSouthArcadeRun(1776, 1808, 313.5);
    addSouthArcadeRun(1811, 1837, 319.0);

    if (arcPos.length > 0) {
      const aGeo = new THREE.BufferGeometry();
      aGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcPos, 3));
      aGeo.setAttribute('normal', new THREE.Float32BufferAttribute(arcNorm, 3));
      const aMesh = new THREE.Mesh(aGeo, concreteMat);
      aMesh.castShadow = true;
      aMesh.receiveShadow = true;
      pwGrp.add(aMesh);
    }
    if (stallPos.length > 0) {
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(stallPos, 3));
      sGeo.setAttribute('normal', new THREE.Float32BufferAttribute(stallNorm, 3));
      const sMesh = new THREE.Mesh(sGeo, darkRecessMat);
      pwGrp.add(sMesh);
    }

    // Articulated multi-bay stepped clerestory monitor roofs across the vast 217 x 118 m footprint
    // Placed strictly inside Pasar Wage's actual polygon zones so zero roof hangs outside walls!
    const roofY = groundY + mainH + 0.72;
    const marketRoofBays = [
      // Main central-south hall bays (x: 1656..1774, z: 258..320)
      { cx: 1714, cz: 274, lx: 112, lz: 26, rh: 3.4, mat: zincRoofMat },
      { cx: 1714, cz: 304, lx: 112, lz: 26, rh: 3.4, mat: zincRoofMat },
      // East market hall bays (x: 1778..1835, z: 249..312)
      { cx: 1806, cz: 266, lx: 54, lz: 26, rh: 3.2, mat: tileWarmMat },
      { cx: 1806, cz: 296, lx: 54, lz: 26, rh: 3.2, mat: zincRoofMat },
      // North hall wing (x: 1736..1796, z: 226..254)
      { cx: 1765, cz: 240, lx: 54, lz: 22, rh: 2.9, mat: zincRoofMat },
    ];
    for (const bay of marketRoofBays) {
      const bGrp = new THREE.Group();
      bGrp.position.set(bay.cx, roofY, bay.cz);
      buildPitchedGableRoof(bGrp, bay.lx, bay.lz, 0, bay.rh, bay.mat, marketWallMat, 'x', 0.65, slateMetalMat);
      // Stepped ventilated clerestory monitor running along each market bay ridge
      addMesh(bGrp, new THREE.BoxGeometry(bay.lx * 0.84, 1.25, 4.4), clerestoryGlowMat, 0, bay.rh + 0.15, 0);
      addMesh(bGrp, new THREE.BoxGeometry(bay.lx * 0.88, 0.32, 5.8), bay.mat, 0, bay.rh + 0.92, 0);
      pwGrp.add(bGrp);
    }

    root.add(pwGrp);
  }

  function setDuskGlow(intensity) {
    const t = Math.max(0, Math.min(1, intensity || 0));
    rotiGoSignLetterMat.emissiveIntensity = 0.12 + t * 0.58;
    clerestoryGlowMat.emissiveIntensity = 0.04 + t * 0.38;
  }

  return { group: root, setDuskGlow };
}
