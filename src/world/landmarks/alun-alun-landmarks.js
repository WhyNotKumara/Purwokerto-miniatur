import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import ritaTypeface from 'three/examples/fonts/optimer_bold.typeface.json';
import { hashString, mulberry32 } from '../../core/math.js';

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

function makeBeringinSungsang(x, y, z) {
  const g = new THREE.Group();
  const rng = mulberry32(hashString('alun-beringin-sungsang-v2'));
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3726', roughness: 0.95 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#1c4c20', roughness: 0.88 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#2d6c2c', roughness: 0.85 });
  const leafHi = new THREE.MeshStandardMaterial({ color: '#3f8436', roughness: 0.84 });
  const planterMat = new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.82 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#463829', roughness: 0.96 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#2b3137', roughness: 0.55, metalness: 0.45 });

  // Stone ring planter ("ringin kurung") + dark iron perimeter guard
  addMesh(g, new THREE.CylinderGeometry(6.2, 6.5, 1.05, 12), planterMat, 0, 0.52, 0);
  addMesh(g, new THREE.CylinderGeometry(5.6, 5.6, 0.2, 12), soilMat, 0, 1.0, 0);
  addMesh(g, new THREE.TorusGeometry(6.0, 0.1, 6, 20), railMat, 0, 1.48, 0, Math.PI / 2, 0, 0);

  // Massive central trunk + banyan aerial roots
  addMesh(g, new THREE.CylinderGeometry(1.5, 2.5, 7.6, 10), trunkMat, 0, 4.4, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const rad = 2.0 + rng() * 1.4;
    addMesh(
      g,
      new THREE.CylinderGeometry(0.18, 0.34, 6.8, 5),
      trunkMat,
      Math.cos(a) * rad,
      4.1,
      Math.sin(a) * rad,
      Math.sin(a) * 0.16,
      0,
      -Math.cos(a) * 0.16
    );
  }

  // Rich multi-lobe beringin canopy
  const lobes = [
    [0, 11.2, 0, 7.6, 1.18, 0.74, 1.16, leafDark],
    [4.4, 9.8, 2.4, 5.6, 1.12, 0.72, 1.05, leafMid],
    [-4.5, 9.5, -2.1, 5.4, 1.08, 0.72, 1.08, leafMid],
    [2.2, 10.0, -4.4, 5.1, 1.05, 0.7, 1.05, leafDark],
    [-3.1, 10.2, 4.0, 5.0, 1.08, 0.72, 1.0, leafHi],
    [0.6, 13.8, -0.5, 5.2, 1.12, 0.62, 1.08, leafHi],
  ];
  for (const [lx, ly, lz, r, sx, sy, sz, m] of lobes) {
    const lobe = addMesh(g, new THREE.IcosahedronGeometry(r, 1), m, lx, ly, lz);
    lobe.scale.set(sx, sy, sz);
  }

  g.position.set(x, y, z);
  return g;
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
  const fountainLedMat = new THREE.MeshStandardMaterial({
    color: '#6ec4e8',
    emissive: '#38b6f2',
    emissiveIntensity: 0.12,
    roughness: 0.2,
    transparent: true,
    opacity: 0.82,
  });
  const videotronMat = new THREE.MeshStandardMaterial({
    color: '#22598a',
    emissive: '#4aa3e8',
    emissiveIntensity: 0.35,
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

  // =========================================================================
  // 1. ALUN-ALUN PURWOKERTO (w774902102) — 2024–2026 Revitalized Form
  // =========================================================================
  {
    const rawRing = getShapeRing(bespokeShapes, 'w774902102');
    const ring = rawRing;
    const b = ringBounds(ring);
    const { minY, maxY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 1.5;
    const deckTopY = maxY + 0.45;
    const deckH = Math.max(1.2, deckTopY - baseY);

    // Clean centroid-inset trapezoid for inner lawn (avoids chamfered corner miter flips!)
    const lawnPts = insetPolygonRing(ring, 0.7).map(([x, z]) => [
      b.cx + (x - b.cx) * 0.875,
      b.cz + (z - b.cz) * 0.885,
    ]).flat();
    const lawnCurbPts = insetPolygonRing(ring, 0.7).map(([x, z]) => [
      b.cx + (x - b.cx) * 0.888,
      b.cz + (z - b.cz) * 0.896,
    ]).flat();

    const grp = new THREE.Group();
    grp.name = 'landmark-alun-alun-purwokerto';

    // Exact trapezoidal paved outer walkway (inset 0.7 m from OSM perimeter)
    const outerWalk = extrudePolygonMesh(ring, baseY, deckH, pavingMat, 0.7, 10);
    if (outerWalk) grp.add(outerWalk);

    // Unified open manicured lawn sitting cleanly ABOVE paving on all 4 corners
    const lawn = extrudePolygonMesh(lawnPts, deckTopY + 0.04, 0.24, grassMat, 0, 14);
    if (lawn) grp.add(lawn);

    // Low crisp white curb edging the lawn
    const lawnCurb = extrudePolygonRim(lawnCurbPts, deckTopY + 0.02, 0.3, 0.42, concreteMat, 0, 8);
    if (lawnCurb) grp.add(lawnCurb);

    // Axial & diagonal paved pedestrian paths crossing the unified lawn
    const lawnTop = deckTopY + 0.30;
    addMesh(grp, new THREE.BoxGeometry(4.2, 0.08, 92), pavingMat, b.cx, lawnTop, b.cz - 2);
    addMesh(grp, new THREE.BoxGeometry(84, 0.08, 4.2), pavingMat, b.cx, lawnTop, b.cz - 8);
    addMesh(grp, new THREE.BoxGeometry(3.2, 0.08, 104), pavingMat, b.cx, lawnTop, b.cz - 4, 0, 0.68, 0);
    addMesh(grp, new THREE.BoxGeometry(3.2, 0.08, 104), pavingMat, b.cx, lawnTop, b.cz - 4, 0, -0.68, 0);

    // Low dark-iron perimeter fence, ornate lamps & Malioboro benches along the 4 edges
    const perimPts = insetPolygonRing(ring, 1.25);
    const walkPts = insetPolygonRing(ring, 4.2);
    for (let i = 0; i < perimPts.length; i++) {
      const p0 = perimPts[i];
      const p1 = perimPts[(i + 1) % perimPts.length];
      const dx = p1[0] - p0[0];
      const dz = p1[1] - p0[1];
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1.5) continue;
      const ang = Math.atan2(dx, dz);
      // Low top & mid iron rails (leaving clean pedestrian entry gaps at midpoints of long sides)
      if (segLen > 30) {
        for (const [t0, t1] of [[0.03, 0.43], [0.57, 0.97]]) {
          const sx = p0[0] + dx * ((t0 + t1) * 0.5);
          const sz = p0[1] + dz * ((t0 + t1) * 0.5);
          const partLen = segLen * (t1 - t0);
          addMesh(grp, new THREE.BoxGeometry(0.12, 0.1, partLen), darkIronMat, sx, deckTopY + 0.82, sz, 0, ang, 0);
          addMesh(grp, new THREE.BoxGeometry(0.08, 0.08, partLen), darkIronMat, sx, deckTopY + 0.42, sz, 0, ang, 0);
        }
        // Posts, ornate lamps, and Malioboro benches spaced along the 6 m promenade
        const postCount = Math.floor(segLen / 12);
        for (let k = 1; k < postCount; k++) {
          const t = k / postCount;
          if (Math.abs(t - 0.5) < 0.08) continue;
          const px = p0[0] + dx * t;
          const pz = p0[1] + dz * t;
          addMesh(grp, new THREE.BoxGeometry(0.18, 0.92, 0.18), darkIronMat, px, deckTopY + 0.46, pz);
          if (k % 2 === 1) {
            const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
            lamp.position.set(px + (b.cx - px) * 0.04, deckTopY, pz + (b.cz - pz) * 0.04);
            lamp.rotation.y = ang + Math.PI * 0.5;
            grp.add(lamp);
          } else {
            const bench = makeParkBench(woodMat, darkIronMat);
            bench.position.set(px + (b.cx - px) * 0.07, deckTopY, pz + (b.cz - pz) * 0.07);
            bench.rotation.y = ang + Math.PI * 0.5;
            grp.add(bench);
          }
        }
      }
    }
    // Corner lamp posts at inner walkway bends
    for (const [wx, wz] of walkPts.slice(0, 4)) {
      const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
      lamp.position.set(wx, deckTopY, wz);
      grp.add(lamp);
    }

    // Single primary replanted Beringin Sungsang on south / south-central lawn
    grp.add(makeBeringinSungsang(b.cx - 2.0, lawnTop, b.cz + 23.0));

    // Modern interactive dancing floor fountain toward north-northwest focal zone
    const fx = b.cx - 12.5;
    const fz = b.cz - 24.5;
    addMesh(grp, new THREE.CylinderGeometry(12.2, 12.6, 0.24, 28), pavingMat, fx, lawnTop + 0.08, fz);
    addMesh(grp, new THREE.CylinderGeometry(9.6, 9.8, 0.18, 28), slateMat, fx, lawnTop + 0.16, fz);
    addMesh(grp, new THREE.RingGeometry(8.8, 9.4, 28), fountainLedMat, fx, lawnTop + 0.27, fz, -Math.PI / 2, 0, 0);
    addMesh(grp, new THREE.RingGeometry(4.6, 5.1, 24), fountainLedMat, fx, lawnTop + 0.27, fz, -Math.PI / 2, 0, 0);
    // Concentric subtle vertical jet nozzles & dancing water plumes
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2;
      const r = 6.2;
      addMesh(grp, new THREE.CylinderGeometry(0.14, 0.18, 0.25, 6), silverSteelDomeMat, fx + Math.cos(a) * r, lawnTop + 0.34, fz + Math.sin(a) * r);
      addMesh(grp, new THREE.ConeGeometry(0.28, 2.3 + (j % 2) * 0.9, 6), fountainLedMat, fx + Math.cos(a) * r, lawnTop + 1.55, fz + Math.sin(a) * r);
    }
    addMesh(grp, new THREE.ConeGeometry(0.55, 4.2, 8), fountainLedMat, fx, lawnTop + 2.3, fz);

    // Ceremonial flagpole on northern axial plaza
    const flagX = b.cx + 1.0;
    const flagZ = b.cz - 42.0;
    addMesh(grp, new THREE.BoxGeometry(5.2, 0.55, 5.2), whiteMat, flagX, lawnTop + 0.27, flagZ);
    addMesh(grp, new THREE.BoxGeometry(3.2, 0.55, 3.2), creamMat, flagX, lawnTop + 0.82, flagZ);
    addMesh(grp, new THREE.CylinderGeometry(0.09, 0.22, 17.5, 8), brightWhiteMat, flagX, lawnTop + 9.6, flagZ);
    addMesh(grp, new THREE.SphereGeometry(0.24, 8, 8), goldMat, flagX, lawnTop + 18.4, flagZ);
    const flagRedMat = new THREE.MeshStandardMaterial({ color: '#c82626', roughness: 0.72 });
    addMesh(grp, new THREE.BoxGeometry(2.6, 0.85, 0.08), flagRedMat, flagX + 1.35, lawnTop + 17.55, flagZ);
    addMesh(grp, new THREE.BoxGeometry(2.6, 0.85, 0.08), brightWhiteMat, flagX + 1.35, lawnTop + 16.7, flagZ);

    // Dinkominfo Videotron at SE corner (facing W-NW toward plaza & Jl. Jend. Soedirman)
    const vx = -434.5;
    const vz = 90.5;
    const vGrp = new THREE.Group();
    vGrp.position.set(vx, deckTopY, vz);
    vGrp.rotation.y = -0.68;
    addMesh(vGrp, new THREE.BoxGeometry(3.6, 0.8, 2.2), concreteMat, 0, 0.4, 0);
    addMesh(vGrp, new THREE.CylinderGeometry(0.32, 0.38, 4.4, 8), darkIronMat, -1.1, 2.8, 0);
    addMesh(vGrp, new THREE.CylinderGeometry(0.32, 0.38, 4.4, 8), darkIronMat, 1.1, 2.8, 0);
    addMesh(vGrp, new THREE.BoxGeometry(7.6, 4.6, 0.65), darkIronMat, 0, 6.8, 0);
    addMesh(vGrp, new THREE.BoxGeometry(6.9, 3.9, 0.14), videotronMat, 0, 6.8, 0.34);
    grp.add(vGrp);

    // 3D Channel-Letter Identity Sign: "ALUN-ALUN PURWOKERTO" facing Jl. Jend. Soedirman (south)
    const signPlinth = new THREE.Group();
    signPlinth.position.set(b.cx - 4.0, deckTopY, 85.5);
    signPlinth.rotation.y = -0.22; // aligned with Jl. Jenderal Soedirman slant
    addMesh(signPlinth, new THREE.BoxGeometry(25.5, 1.05, 1.7), slateMat, 0, 0.52, 0);
    const alunSign = make3DChannelSign('ALUN-ALUN PURWOKERTO', 1.35, 0.38, signGoldMat, darkIronMat);
    alunSign.position.set(0, 1.02, 0.25);
    signPlinth.add(alunSign);
    grp.add(signPlinth);

    root.add(grp);
  }

  // =========================================================================
  // 2. MASJID AGUNG BAITUSSALAM (w193845415) — Verified 2-Dome Current State
  // =========================================================================
  {
    const ring = getShapeRing(bespokeShapes, 'w193845415');
    const b = ringBounds(ring);
    const { minY, meanY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const apronTop = meanY + 0.45;

    const grp = new THREE.Group();
    grp.name = 'landmark-masjid-baitussalam';

    // Exact OSM compound paved courtyard (inset 0.8 m clearing Jl. Masjid!)
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.7, apronTop - baseY), pavingMat, 0.8, 10);
    if (apron) grp.add(apron);

    // Low compound wall & ceremonial east gate facing Alun-alun (Jl. Masjid)
    const wallRim = extrudePolygonRim(ring, apronTop, 1.15, 0.45, creamMat, 0.9, 8);
    if (wallRim) grp.add(wallRim);
    // East entrance gate portal piers at x = -545.2, z = 42.5
    addMesh(grp, new THREE.BoxGeometry(1.1, 4.2, 1.1), whiteMat, -545.2, apronTop + 2.1, 38.2);
    addMesh(grp, new THREE.BoxGeometry(1.1, 4.2, 1.1), whiteMat, -545.2, apronTop + 2.1, 46.8);
    addMesh(grp, new THREE.BoxGeometry(1.4, 0.9, 10.2), greenTrimMat, -545.2, apronTop + 4.5, 42.5);
    addMesh(grp, new THREE.BoxGeometry(1.6, 0.35, 10.6), goldMat, -545.2, apronTop + 5.1, 42.5);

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
    const { minY, meanY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const apronTop = meanY + 0.45;
    const cx = -474.6;

    const grp = new THREE.Group();
    grp.name = 'landmark-pendopo-si-panji';

    // Ceremonial paved courtyard facing Jl. Kabupaten (south of w190870205, staying strictly clear of adjacent Setda buildings & Jl. Kabupaten)
    addMesh(grp, new THREE.BoxGeometry(30.0, Math.max(0.7, apronTop - baseY), 50.0), pavingMat, cx, (baseY + apronTop) * 0.5, -59.0);
    // Flanking manicured lawn strips along the axial approach
    addMesh(grp, new THREE.BoxGeometry(8.5, 0.18, 36.0), grassMat, cx - 10.0, apronTop + 0.09, -60.0);
    addMesh(grp, new THREE.BoxGeometry(8.5, 0.18, 36.0), grassMat, cx + 10.0, apronTop + 0.09, -60.0);
    // Ceremonial gate facing Jl. Kabupaten (z = -35)
    addMesh(grp, new THREE.BoxGeometry(10.0, 1.3, 0.55), whiteMat, cx - 9.8, apronTop + 0.65, -35.0);
    addMesh(grp, new THREE.BoxGeometry(10.0, 1.3, 0.55), whiteMat, cx + 9.8, apronTop + 0.65, -35.0);
    addMesh(grp, new THREE.BoxGeometry(1.5, 3.8, 1.5), creamMat, cx - 4.8, apronTop + 1.9, -35.0);
    addMesh(grp, new THREE.BoxGeometry(1.5, 3.8, 1.5), creamMat, cx + 4.8, apronTop + 1.9, -35.0);
    addMesh(grp, new THREE.ConeGeometry(1.3, 1.1, 4), tileDarkMat, cx - 4.8, apronTop + 4.35, -35.0, 0, Math.PI / 4, 0);
    addMesh(grp, new THREE.ConeGeometry(1.3, 1.1, 4), tileDarkMat, cx + 4.8, apronTop + 4.35, -35.0, 0, Math.PI / 4, 0);

    // Exact OSM building pad for Pendopo -> Pringgitan -> Dalem Ageng
    const pad = extrudePolygonMesh(ring, baseY, Math.max(0.7, apronTop - baseY), creamMat, 0.6, 10);
    if (pad) grp.add(pad);

    // (A) PENDOPO SI PANJI (South, z = -101): Banyumasan Joglo Tajug + 36 Teakwood Columns
    const pz = -101.0;
    const pFloorY = apronTop + 0.95;
    addMesh(grp, new THREE.BoxGeometry(22.5, 0.95, 22.5), creamMat, cx, apronTop + 0.47, pz);
    // 4 central soko guru teak columns with gold base/capital collars
    for (const sx of [-3.4, 3.4]) {
      for (const sz of [-3.4, 3.4]) {
        addMesh(grp, new THREE.BoxGeometry(0.56, 5.8, 0.56), teakDarkMat, cx + sx, pFloorY + 2.9, pz + sz);
        addMesh(grp, new THREE.BoxGeometry(0.68, 0.32, 0.68), goldMat, cx + sx, pFloorY + 5.5, pz + sz);
      }
    }
    // Carved tumpang sari ceiling core between soko guru
    addMesh(grp, new THREE.BoxGeometry(7.2, 1.1, 7.2), teakDarkMat, cx, pFloorY + 6.1, pz);
    // 12 middle soko penanggap + 20 outer soko penitih teakwood columns (total 36 columns)
    const midRing = [-6.8, -2.3, 2.3, 6.8];
    for (const rx of midRing) {
      for (const rz of midRing) {
        if (Math.abs(rx) < 6 && Math.abs(rz) < 6) continue;
        addMesh(grp, new THREE.CylinderGeometry(0.2, 0.24, 4.6, 8), woodMat, cx + rx, pFloorY + 2.3, pz + rz);
      }
    }
    const outerRing = [-10.0, -6.0, -2.0, 2.0, 6.0, 10.0];
    for (const rx of outerRing) {
      for (const rz of outerRing) {
        if (Math.abs(rx) < 9.5 && Math.abs(rz) < 9.5) continue;
        addMesh(grp, new THREE.CylinderGeometry(0.16, 0.2, 3.8, 6), woodMat, cx + rx, pFloorY + 1.9, pz + rz);
      }
    }
    // Authentic Banyumasan Joglo Tajug (Masjidan Lawakan) multi-inflection roof:
    // 1) Broad gently flared lower empyak skirt
    addMesh(grp, new THREE.ConeGeometry(18.6, 3.1, 4), tileMat, cx, pFloorY + 5.3, pz, 0, Math.PI / 4, 0);
    // 2) Mid penanggap roof tier
    addMesh(grp, new THREE.ConeGeometry(12.2, 3.4, 4), tileDarkMat, cx, pFloorY + 7.5, pz, 0, Math.PI / 4, 0);
    // 3) Steep Tajug brunjung crown + terracotta mustaka finial
    addMesh(grp, new THREE.ConeGeometry(6.8, 5.4, 4), tileDarkMat, cx, pFloorY + 11.4, pz, 0, Math.PI / 4, 0);
    addMesh(grp, new THREE.CylinderGeometry(0.16, 0.42, 1.3, 6), goldMat, cx, pFloorY + 14.5, pz);

    // EAST-FACING KUNCUNGAN ENTRANCE CANOPY (1937 verified orientation, projecting East!)
    const kx = cx + 13.8; // -460.8 (matches w190870205 east projection, clear of Setda)
    addMesh(grp, new THREE.BoxGeometry(5.6, 0.55, 8.2), creamMat, kx, apronTop + 0.28, pz);
    for (const dkx of [-2.1, 2.1]) {
      for (const dkz of [-3.2, 3.2]) {
        addMesh(grp, new THREE.CylinderGeometry(0.17, 0.21, 3.9, 6), teakDarkMat, kx + dkx, apronTop + 2.45, pz + dkz);
      }
    }
    // Flared East Kuncungan limasan clay-tile canopy roof
    addMesh(grp, new THREE.ConeGeometry(5.6, 2.3, 4), tileMat, kx, apronTop + 5.45, pz, 0, Math.PI / 4, 0);
    addMesh(grp, new THREE.BoxGeometry(0.5, 0.4, 3.2), tileDarkMat, kx, apronTop + 6.45, pz);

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
    const { minY, meanY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 1.0;
    const groundY = meanY + 0.35;
    const mallH = 20.0; // 4-5 above-ground retail/CGV floors (~20 m)
    const roofY = groundY + mallH;

    const grp = new THREE.Group();
    grp.name = 'landmark-rita-supermall';

    // Perimeter paved apron strictly inside w196614979 (inset 0.65 m; clears Jl. Pereng & Jl. Jend. Soedirman!)
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.8, groundY - baseY), pavingMat, 0.65, 10);
    if (apron) grp.add(apron);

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
    // North edge runs roughly [-494.6, 136.9] -> [-429.5, 142.9] (~-8.6 deg)
    const northAng = -0.15;
    const entX = -460.5;
    const entZ = 141.6;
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

    // The front sign is open-mounted red serif lettering and a blue/red crest.
    const ritaSignNorth = new THREE.Group();
    ritaSignNorth.name = 'rita-north-channel-sign';
    const signGeo = new TextGeometry('RITA SuperMall', {
      font: new FontLoader().parse(ritaTypeface), size: 3, depth: 0.35, curveSegments: 5,
    });
    signGeo.computeBoundingBox();
    const signWidth = signGeo.boundingBox.max.x - signGeo.boundingBox.min.x;
    const signRed = new THREE.MeshStandardMaterial({ color: '#c92824', roughness: 0.37, metalness: 0.12 });
    addMesh(ritaSignNorth, signGeo, signRed, -signWidth * 0.5 + 2, 0.25, 0.16);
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

    // RICH 5TH FACADE (ROOFTOP at roofY — NOT a blank white slab!)
    // 1) Textured flat concrete roof deck inside exact polygon
    const roofDeck = extrudePolygonMesh(ring, roofY - 0.15, 0.25, roofDeckMat, 1.95, 12);
    if (roofDeck) grp.add(roofDeck);
    // 2) Raised concrete parapet rim (1.35 m high) tracing the exact 14-vertex polygon
    const parapet = extrudePolygonRim(ring, roofY, 1.35, 0.72, concreteMat, 1.35, 10);
    if (parapet) grp.add(parapet);

    // Rooftop program group aligned to mall's -8.6° axis inside the central-east/west roof clearings
    const rGrp = new THREE.Group();
    rGrp.position.set(-454.0, roofY + 0.12, 185.0);
    rGrp.rotation.y = northAng;

    // 3) Central pitched glass atrium skylight with steel mullions
    addMesh(rGrp, new THREE.BoxGeometry(28.0, 1.1, 15.0), concreteMat, 4.0, 0.55, -4.0);
    addMesh(rGrp, new THREE.BoxGeometry(26.2, 1.8, 13.4), spiderGlassMat, 4.0, 1.8, -4.0);
    addMesh(rGrp, new THREE.BoxGeometry(26.4, 0.25, 7.2), spiderGlassMat, 4.0, 3.35, -7.2, -0.34, 0, 0);
    addMesh(rGrp, new THREE.BoxGeometry(26.4, 0.25, 7.2), spiderGlassMat, 4.0, 3.35, -0.8, 0.34, 0, 0);
    addMesh(rGrp, new THREE.BoxGeometry(26.6, 0.32, 0.36), darkIronMat, 4.0, 4.5, -4.0);
    for (let mx = -8.0; mx <= 16.0; mx += 4.0) {
      addMesh(rGrp, new THREE.BoxGeometry(0.32, 2.1, 13.8), darkIronMat, mx, 2.0, -4.0);
    }

    // 4) Open rooftop culinary & entertainment terrace with timber deck & shaded pergolas (north/west overlooking Alun-alun & Slamet)
    const deckWoodMat = new THREE.MeshStandardMaterial({ color: '#8d6645', roughness: 0.84 });
    addMesh(rGrp, new THREE.BoxGeometry(36.0, 0.25, 18.0), deckWoodMat, 6.0, 0.14, -24.5);
    addMesh(rGrp, new THREE.BoxGeometry(24.0, 0.25, 22.0), deckWoodMat, -36.0, 0.14, 8.0);
    // Shaded architectural pergolas on rooftop terrace
    for (const [px, pz, pw, pd] of [[6.0, -25.0, 24.0, 8.5], [-36.0, 8.0, 16.0, 9.0]]) {
      for (const cxp of [-pw * 0.45, 0, pw * 0.45]) {
        for (const czp of [-pd * 0.42, pd * 0.42]) {
          addMesh(rGrp, new THREE.BoxGeometry(0.32, 3.2, 0.32), darkIronMat, px + cxp, 1.65, pz + czp);
        }
      }
      addMesh(rGrp, new THREE.BoxGeometry(pw, 0.22, pd), woodMat, px, 3.3, pz);
      for (let lx = -pw * 0.42; lx <= pw * 0.42; lx += 2.6) {
        addMesh(rGrp, new THREE.BoxGeometry(0.24, 0.24, pd + 0.4), teakDarkMat, px + lx, 3.45, pz);
      }
    }

    // 5) Sky garden green planters & ornamental rooftop trees
    const skyLeafMat = new THREE.MeshStandardMaterial({ color: '#336e30', roughness: 0.86 });
    const skyPlanters = [
      [-14.0, -24.0, 12.0, 5.5],
      [29.0, -22.0, 14.0, 6.0],
      [-52.0, 12.0, 11.0, 14.0],
      [-16.0, 16.0, 18.0, 6.5],
      [36.0, 12.0, 14.0, 7.5],
    ];
    for (const [gx, gz, gw, gd] of skyPlanters) {
      addMesh(rGrp, new THREE.BoxGeometry(gw, 0.72, gd), whiteMat, gx, 0.36, gz);
      addMesh(rGrp, new THREE.BoxGeometry(gw - 0.8, 0.25, gd - 0.8), grassMat, gx, 0.68, gz);
      const tCount = Math.max(2, Math.floor(gw / 5.5));
      for (let k = 0; k < tCount; k++) {
        const tx = gx - gw * 0.32 + (k / Math.max(1, tCount - 1)) * gw * 0.64;
        addMesh(rGrp, new THREE.CylinderGeometry(0.14, 0.18, 1.6, 5), woodMat, tx, 1.5, gz);
        addMesh(rGrp, new THREE.IcosahedronGeometry(1.55, 1), skyLeafMat, tx, 2.75, gz).scale.set(1.1, 0.78, 1.1);
      }
    }

    // 6) Neat screened MEP / service enclosure on SE roof zone (exact MEP layout UNKNOWN; NO helipad!)
    addMesh(rGrp, new THREE.BoxGeometry(22.0, 3.2, 13.0), slateMat, 40.0, 1.65, -2.0);
    addMesh(rGrp, new THREE.BoxGeometry(22.4, 0.35, 13.4), concreteMat, 40.0, 3.3, -2.0);
    for (const ux of [33.5, 40.0, 46.5]) {
      addMesh(rGrp, new THREE.BoxGeometry(3.8, 2.2, 4.4), concreteMat, ux, 1.15, 15.0);
    }

    grp.add(rGrp);
    root.add(grp);
  }

  // =========================================================================
  // 5. MENARA PANDANG TERATAI (Jl. Bung Karno, [-202.4, 812.7], 114 m)
  // =========================================================================
  {
    const cx = -202.4;
    const cz = 812.7;
    const y = sampler.getTerrainHeight(cx, cz) + 0.35;
    const grp = new THREE.Group();
    grp.name = 'landmark-menara-teratai';

    // Landscaped stepped plaza on Jl. Bung Karno
    addMesh(grp, new THREE.CylinderGeometry(31.5, 33.5, 1.2, 24), pavingMat, 0, 0.6, 0);
    addMesh(grp, new THREE.CylinderGeometry(23.0, 24.0, 0.45, 24), concreteMat, 0, 1.4, 0);
    // Ornamental green ring beds around plaza rim
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      addMesh(grp, new THREE.CylinderGeometry(4.2, 4.5, 0.55, 10), grassMat, Math.cos(a) * 26.5, 1.45, Math.sin(a) * 26.5);
    }

    // 2-story stepped podium (L1 lobby/gallery + L2 café, 0..11.5 m) with recessed glass (>= 0.55 m)
    addMesh(grp, new THREE.CylinderGeometry(16.0, 17.5, 5.6, 16), blueGlassMat, 0, 4.4, 0);
    addMesh(grp, new THREE.CylinderGeometry(17.4, 17.8, 0.9, 16), whiteMat, 0, 7.2, 0);
    addMesh(grp, new THREE.CylinderGeometry(13.2, 14.5, 4.4, 16), blueGlassMat, 0, 9.6, 0);
    addMesh(grp, new THREE.CylinderGeometry(14.6, 14.6, 0.9, 16), whiteMat, 0, 12.0, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addMesh(grp, new THREE.BoxGeometry(0.8, 10.6, 1.4), whiteMat, Math.cos(a) * 16.6, 6.8, Math.sin(a) * 16.6, 0, -a, 0);
    }

    // Tapered central reinforced-concrete shaft rising through L5 crown (y = 12..100 m)
    addMesh(grp, new THREE.CylinderGeometry(4.0, 7.2, 86.0, 16), brightWhiteMat, 0, 55.0, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addMesh(grp, new THREE.BoxGeometry(0.95, 84.0, 1.6), concreteMat, Math.cos(a) * 5.2, 54.0, Math.sin(a) * 5.2, 0, -a, 0);
    }

    // L3 (~74-78 m): Indoor observation deck + cantilevered transparent GLASS BRIDGE (jembatan kaca)
    addMesh(grp, new THREE.CylinderGeometry(11.8, 9.4, 4.4, 24), blueGlassMat, 0, 74.5, 0);
    addMesh(grp, new THREE.CylinderGeometry(12.6, 12.6, 0.85, 24), whiteMat, 0, 72.1, 0);
    addMesh(grp, new THREE.CylinderGeometry(12.8, 12.8, 0.85, 24), whiteMat, 0, 77.0, 0);
    // Cantilevered transparent glass bridge extending north (-Z toward Alun-alun & Gunung Slamet)
    addMesh(grp, new THREE.BoxGeometry(4.4, 0.35, 7.5), glassBridgeMat, 0, 72.5, -14.8);
    addMesh(grp, new THREE.BoxGeometry(0.22, 1.35, 7.5), glassBridgeMat, -2.1, 73.3, -14.8);
    addMesh(grp, new THREE.BoxGeometry(0.22, 1.35, 7.5), glassBridgeMat, 2.1, 73.3, -14.8);
    addMesh(grp, new THREE.BoxGeometry(4.6, 0.22, 0.35), brightWhiteMat, 0, 72.3, -18.4);

    // L4 (~82-89 m): 360° semi-open viewing deck ringed by symmetrical vertical steel columns
    addMesh(grp, new THREE.CylinderGeometry(14.2, 13.0, 1.0, 24), whiteMat, 0, 82.2, 0);
    addMesh(grp, new THREE.CylinderGeometry(14.0, 14.0, 1.0, 24), whiteMat, 0, 89.2, 0);
    addMesh(grp, new THREE.CylinderGeometry(8.2, 8.2, 6.4, 16), blueGlassMat, 0, 85.7, 0);
    addMesh(grp, new THREE.CylinderGeometry(13.7, 13.7, 1.15, 24, 1, true), glassBridgeMat, 0, 83.25, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      addMesh(grp, new THREE.CylinderGeometry(0.28, 0.32, 6.8, 6), brightWhiteMat, Math.cos(a) * 13.4, 85.7, Math.sin(a) * 13.4);
    }

    // L5 (~94-98 m): Open rooftop crown deck + central finial spire reaching 114 m
    addMesh(grp, new THREE.CylinderGeometry(9.6, 11.4, 1.1, 20), whiteMat, 0, 94.5, 0);
    addMesh(grp, new THREE.CylinderGeometry(5.6, 6.2, 3.8, 16), blueGlassMat, 0, 96.8, 0);
    addMesh(grp, new THREE.CylinderGeometry(0.28, 0.95, 16.0, 8), goldMat, 0, 106.0, 0);

    // 8 UNIFIED CURVED WHITE STEEL LOTUS PETALS/RIBS sweeping around L3-L5 to 112-114 m!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pGrp = new THREE.Group();
      pGrp.rotation.y = a;

      // Twin curved outer white steel ribs forming each lotus petal silhouette
      for (const side of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.4, 64.0, 6.8),
          new THREE.Vector3(side * 3.4, 74.5, 13.8),
          new THREE.Vector3(side * 4.1, 86.0, 15.3),
          new THREE.Vector3(side * 3.1, 98.0, 12.6),
          new THREE.Vector3(side * 1.2, 107.5, 7.6),
          new THREE.Vector3(0.0, 113.2, 4.4),
        ]);
        const ribGeo = new THREE.TubeGeometry(curve, 18, 0.42, 6, false);
        const rib = new THREE.Mesh(ribGeo, brightWhiteMat);
        rib.castShadow = true;
        pGrp.add(rib);
      }

      // Central lotus petal spine & luminous curved infill tiers
      const spineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 66.0, 7.2),
        new THREE.Vector3(0, 76.0, 14.3),
        new THREE.Vector3(0, 87.0, 15.8),
        new THREE.Vector3(0, 99.0, 12.9),
        new THREE.Vector3(0, 113.2, 4.4),
      ]);
      const spine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 16, 0.34, 6, false), lotusPetalMat);
      pGrp.add(spine);

      // Luminous sculpted petal blades bridging the ribs above L4/L5
      const bladeUpper = addMesh(pGrp, new THREE.BoxGeometry(5.2, 13.5, 0.38), lotusPetalMat, 0, 103.5, 9.8, -0.44, 0, 0);
      bladeUpper.scale.set(0.88, 1.0, 1.0);
      addMesh(pGrp, new THREE.BoxGeometry(6.6, 10.5, 0.35), lotusPetalMat, 0, 93.2, 14.2, -0.22, 0, 0);

      grp.add(pGrp);
    }

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // =========================================================================
  // 6. STASIUN PURWOKERTO (w190400100, w867542859, w874773228, w1573340770)
  // =========================================================================
  {
    const mainRing = getShapeRing(bespokeShapes, 'w190400100');
    const hallRing = getShapeRing(bespokeShapes, 'w867542859');
    const skyRing = getShapeRing(bespokeShapes, 'w874773228');
    const westRing = getShapeRing(bespokeShapes, 'w1573340770');

    const baseY = sampler.getTerrainHeight(-1377.2, -547.4);
    const groundY = baseY + 0.38;
    const railAng = 0.136; // exact OSM track alignment (~+7.8 deg)

    const grp = new THREE.Group();
    grp.name = 'landmark-stasiun-purwokerto';

    // (A) Bangunan Utama (w190400100) — exact OSM footprint, modernized white/grey facade + recessed glazing
    const mainBase = extrudePolygonMesh(mainRing, baseY - 0.8, 9.2, whiteMat, 0.6, 12);
    if (mainBase) grp.add(mainBase);
    const mainParapet = extrudePolygonRim(mainRing, groundY + 8.0, 1.15, 0.65, concreteMat, 0.55, 10);
    if (mainParapet) grp.add(mainParapet);
    const mainRoof = extrudePolygonMesh(mainRing, groundY + 7.9, 0.3, roofDeckMat, 1.15, 10);
    if (mainRoof) grp.add(mainRoof);

    // Recessed glazed facade bays + drop-off canopy along Bangunan Utama
    const mainGrp = new THREE.Group();
    mainGrp.position.set(-1376.8, groundY, -547.4);
    mainGrp.rotation.y = railAng;
    addMesh(mainGrp, new THREE.BoxGeometry(0.8, 5.2, 74.0), darkRecessMat, -5.2, 4.0, 0);
    addMesh(mainGrp, new THREE.BoxGeometry(0.4, 4.8, 72.0), blueGlassMat, -5.3, 4.0, 0);
    addMesh(mainGrp, new THREE.BoxGeometry(6.5, 0.45, 34.0), whiteMat, -9.2, 5.4, 2.0);
    for (let z = -14; z <= 18; z += 8) {
      addMesh(mainGrp, new THREE.CylinderGeometry(0.22, 0.25, 5.4, 6), slateMat, -12.0, 2.7, z);
    }
    // 3D "STASIUN PURWOKERTO" channel-letter signage on main building parapet
    const stSign = make3DChannelSign('STASIUN PURWOKERTO', 1.45, 0.38, signGlowWhiteMat, ritaBlueMat);
    stSign.position.set(-5.8, 8.8, 0);
    stSign.rotation.y = -Math.PI / 2;
    mainGrp.add(stSign);
    grp.add(mainGrp);

    // (B) Extended 300 m Steel-Framed Overcapping Platform Canopies (2024–Dec 2025 upgrade!)
    // Spans tracks 1-5 (~300 m long × ~30 m wide) with real raised platforms, H-columns & steel roof bays
    const ovGrp = new THREE.Group();
    ovGrp.position.set(-1358.5, groundY, -536.0);
    ovGrp.rotation.y = railAng;
    const canopyLen = 300.0;
    const canopyRoofMat = new THREE.MeshStandardMaterial({ color: '#586673', roughness: 0.56, metalness: 0.38 });
    const bayOffsets = [-11.5, 0.0, 11.5];
    for (const bx of bayOffsets) {
      // Raised passenger platform (2024-2025 elevated peron)
      addMesh(ovGrp, new THREE.BoxGeometry(4.4, 0.95, canopyLen), concreteMat, bx, 0.48, 0);
      // Yellow safety tactile edge lines
      addMesh(ovGrp, new THREE.BoxGeometry(0.24, 0.06, canopyLen), goldMat, bx - 2.0, 0.98, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(0.24, 0.06, canopyLen), goldMat, bx + 2.0, 0.98, 0);
      // Pitched steel-framed overcapping canopy bay
      addMesh(ovGrp, new THREE.BoxGeometry(11.4, 0.38, canopyLen), canopyRoofMat, bx, 7.6, 0);
      addMesh(ovGrp, new THREE.BoxGeometry(3.2, 0.45, canopyLen - 4.0), spiderGlassMat, bx, 7.95, 0);
      // Real structural steel columns spaced every 20 m along the 300 m platform
      for (let pz = -140; pz <= 140; pz += 20) {
        addMesh(ovGrp, new THREE.BoxGeometry(0.45, 7.2, 0.45), slateMat, bx, 4.1, pz);
        addMesh(ovGrp, new THREE.BoxGeometry(9.8, 0.35, 0.32), slateMat, bx, 7.3, pz);
      }
    }
    grp.add(ovGrp);

    // (C) Hall Timur / Zone 2 (w867542859) — Minimalist white/glass transparent waiting hall + Jl. Stasiun plaza
    const hallB = ringBounds(hallRing);
    const hallApron = extrudePolygonMesh(hallRing, baseY - 0.8, 1.2, pavingMat, -1.8, 10);
    if (hallApron) grp.add(hallApron);
    // Recessed transparent blue glass hall (inset 1.2 m)
    const hallGlass = extrudePolygonMesh(hallRing, groundY, 10.6, spiderGlassMat, 1.2, 14);
    if (hallGlass) grp.add(hallGlass);
    // Crisp white steel roof slab & parapet overhanging by 0.6 m (creating >= 0.6 m glass recess)
    const hallRoofRim = extrudePolygonRim(hallRing, groundY + 10.2, 1.45, 1.0, brightWhiteMat, 0.6, 10);
    if (hallRoofRim) grp.add(hallRoofRim);
    const hallRoofDeck = extrudePolygonMesh(hallRing, groundY + 10.4, 0.35, roofDeckMat, 1.5, 10);
    if (hallRoofDeck) grp.add(hallRoofDeck);
    // Vertical steel mullions around Hall Timur perimeter
    const hallPts = insetPolygonRing(hallRing, 0.85);
    for (let i = 0; i < hallPts.length; i++) {
      const p0 = hallPts[i];
      const p1 = hallPts[(i + 1) % hallPts.length];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
      const len = Math.hypot(dx, dz);
      if (len < 3) continue;
      const cnt = Math.max(2, Math.floor(len / 5.5));
      for (let k = 0; k <= cnt; k++) {
        addMesh(grp, new THREE.BoxGeometry(0.42, 10.6, 0.42), brightWhiteMat, p0[0] + dx * (k / cnt), groundY + 5.3, p0[1] + dz * (k / cnt));
      }
    }
    // Jl. Stasiun east drop-off canopy + 3D signage facing east
    const hallSign = make3DChannelSign('STASIUN PURWOKERTO', 1.25, 0.35, signGlowWhiteMat, ritaBlueMat);
    hallSign.position.set(hallB.maxX + 0.4, groundY + 10.5, hallB.cz);
    hallSign.rotation.y = Math.PI / 2 - railAng;
    grp.add(hallSign);

    // (D) 36 × 6 m Elevated Glass Skybridge (w874773228) anchored by vertical lift/escalator cores at BOTH ends!
    const skyB = ringBounds(skyRing);
    const skyDeck = extrudePolygonMesh(skyRing, groundY + 8.6, 0.7, concreteMat, 0.3, 10);
    if (skyDeck) grp.add(skyDeck);
    const skyGlass = extrudePolygonMesh(skyRing, groundY + 9.3, 3.6, spiderGlassMat, 0.65, 10);
    if (skyGlass) grp.add(skyGlass);
    const skyRoof = extrudePolygonMesh(skyRing, groundY + 12.9, 0.75, brightWhiteMat, 0.25, 10);
    if (skyRoof) grp.add(skyRoof);
    // Vertical Lift & Escalator Core Towers anchoring West end (-1382, -616) and East end (-1349.5, -620)
    for (const [tx, tz] of [[-1381.8, -616.5], [-1349.6, -620.2]]) {
      addMesh(grp, new THREE.BoxGeometry(7.2, 14.2, 8.6), whiteMat, tx, groundY + 7.1, tz, 0, railAng, 0);
      addMesh(grp, new THREE.BoxGeometry(5.6, 11.4, 8.8), blueGlassMat, tx, groundY + 6.8, tz, 0, railAng, 0);
      addMesh(grp, new THREE.BoxGeometry(7.6, 0.9, 9.0), ritaBlueMat, tx, groundY + 14.2, tz, 0, railAng, 0);
    }
    // Skybridge structural steel truss frames
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      const sx = -1381.5 + t * 32.0;
      const sz = -616.2 - t * 4.0;
      addMesh(grp, new THREE.BoxGeometry(0.4, 4.4, 6.4), brightWhiteMat, sx, groundY + 11.1, sz, 0, railAng, 0);
    }

    // (E) Pintu Barat (w1573340770) — Jl. Kober access + Trans Banyumas bus integration bay
    const westBase = extrudePolygonMesh(westRing, baseY - 0.8, 8.2, whiteMat, 0.6, 12);
    if (westBase) grp.add(westBase);
    const westParapet = extrudePolygonRim(westRing, groundY + 7.0, 1.0, 0.6, concreteMat, 0.55, 10);
    if (westParapet) grp.add(westParapet);
    const westRoof = extrudePolygonMesh(westRing, groundY + 6.9, 0.28, roofDeckMat, 1.1, 10);
    if (westRoof) grp.add(westRoof);
    const westB = ringBounds(westRing);
    // Jl. Kober drop-off & Trans Banyumas bus bay plaza west of Pintu Barat
    addMesh(grp, new THREE.BoxGeometry(16.0, 0.35, 52.0), pavingMat, westB.cx - 11.5, groundY + 0.15, westB.cz, 0, railAng, 0);
    // Trans Banyumas passenger shelter canopy
    addMesh(grp, new THREE.BoxGeometry(4.2, 0.32, 16.0), ritaBlueMat, westB.cx - 15.0, groundY + 3.6, westB.cz - 8.0, 0, railAng, 0);
    addMesh(grp, new THREE.BoxGeometry(0.35, 3.5, 0.35), brightWhiteMat, westB.cx - 15.0, groundY + 1.8, westB.cz - 14.0);
    addMesh(grp, new THREE.BoxGeometry(0.35, 3.5, 0.35), brightWhiteMat, westB.cx - 15.0, groundY + 1.8, westB.cz - 2.0);
    // Recessed glazing strip on Pintu Barat
    addMesh(grp, new THREE.BoxGeometry(0.65, 4.2, 42.0), blueGlassMat, westB.minX + 0.4, groundY + 3.6, westB.cz, 0, railAng, 0);
    addMesh(grp, new THREE.BoxGeometry(5.5, 0.42, 24.0), brightWhiteMat, westB.minX - 2.2, groundY + 4.8, westB.cz, 0, railAng, 0);

    // Silence unused variable warning cleanly
    void skyB;

    root.add(grp);
  }

  // =========================================================================
  // 7. GOR SATRIA PURWOKERTO (w194870438) — 2024–2025 Renovation
  //    Gravel running track, red & blue single seats, WEST-ONLY roof canopy!
  // =========================================================================
  {
    const ring = getShapeRing(bespokeShapes, 'w194870438');
    const b = ringBounds(ring);
    const { minY, meanY } = minTerrainAlongRing(ring, sampler);
    const baseY = minY - 0.8;
    const groundY = meanY + 0.4;
    const stadiumAng = -0.154; // matches exact OSM oval orientation

    const grp = new THREE.Group();
    grp.name = 'landmark-gor-satria';

    // Exact OSM oval perimeter apron (inset 0.6 m)
    const apron = extrudePolygonMesh(ring, baseY, Math.max(0.7, groundY - baseY), pavingMat, 0.6, 14);
    if (apron) grp.add(apron);

    // Rotated inner stadium assembly fitted cleanly inside w194870438
    const bowlGrp = new THREE.Group();
    bowlGrp.position.set(b.cx, groundY, b.cz);
    bowlGrp.rotation.y = stadiumAng;

    // Outer stadium facade wall with concrete buttresses
    const outerWall = addMesh(bowlGrp, new THREE.CylinderGeometry(68.0, 71.0, 10.6, 36, 1, true), creamMat, 0, 5.3, 0);
    outerWall.scale.set(1.0, 1.0, 1.34);
    const outerRim = addMesh(bowlGrp, new THREE.TorusGeometry(68.2, 0.9, 8, 36), concreteMat, 0, 10.6, 0, Math.PI / 2, 0, 0);
    outerRim.scale.set(1.0, 1.34, 1.0);

    // Muted earthy gravel / sand-earth running track (NOT red tartan!)
    const gravelTrackMat = new THREE.MeshStandardMaterial({ color: '#9a8b74', roughness: 0.96 });
    const track = addMesh(bowlGrp, new THREE.CylinderGeometry(54.0, 54.0, 0.45, 36), gravelTrackMat, 0, 0.22, 0);
    track.scale.set(1.0, 1.0, 1.38);

    // Striped green football pitch (68 m × 105 m) + crisp white markings
    const pitchLightMat = new THREE.MeshStandardMaterial({ color: '#458335', roughness: 0.92 });
    const pitchDarkMat = new THREE.MeshStandardMaterial({ color: '#39732c', roughness: 0.92 });
    const pitchLineMat = new THREE.MeshBasicMaterial({ color: '#f3f3ee' });
    for (let s = 0; s < 10; s++) {
      const sz = -47.25 + s * 10.5;
      addMesh(bowlGrp, new THREE.BoxGeometry(66.0, 0.55, 10.5), s % 2 === 0 ? pitchLightMat : pitchDarkMat, 0, 0.3, sz);
    }
    // White touchlines, halfway line, center circle & penalty boxes
    const lineY = 0.6;
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, -50.5);
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, 50.5);
    addMesh(bowlGrp, new THREE.BoxGeometry(0.45, 0.04, 101.0), pitchLineMat, -32.0, lineY, 0);
    addMesh(bowlGrp, new THREE.BoxGeometry(0.45, 0.04, 101.0), pitchLineMat, 32.0, lineY, 0);
    addMesh(bowlGrp, new THREE.BoxGeometry(64.0, 0.04, 0.45), pitchLineMat, 0, lineY, 0);
    addMesh(bowlGrp, new THREE.RingGeometry(8.7, 9.2, 24), pitchLineMat, 0, lineY + 0.02, 0, -Math.PI / 2, 0, 0);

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
      // Concrete terrace ring
      const ringWall = addMesh(bowlGrp, new THREE.CylinderGeometry(tr.r, tr.r + 2.2, tr.h, 36, 1, true), concreteMat, 0, tr.h * 0.5, 0);
      ringWall.scale.set(1.0, 1.0, 1.35);
      // Colored single-seat top band (West, East & South sectors — North remains open concrete terrace)
      const seatTop = addMesh(bowlGrp, new THREE.RingGeometry(tr.r - 0.1, tr.r + 2.5, 36, 1, Math.PI * 0.65, Math.PI * 1.7), tr.mat, 0, tr.h + 0.04, 0, -Math.PI / 2, 0, 0);
      seatTop.scale.set(1.0, 1.35, 1.0);
    }
    // North open concrete stand cap
    const northCap = addMesh(bowlGrp, new THREE.RingGeometry(55.6, 68.4, 24, 1, Math.PI * 0.35, Math.PI * 0.3), concreteMat, 0, 9.25, 0, -Math.PI / 2, 0, 0);
    northCap.scale.set(1.0, 1.35, 1.0);

    // PERMANENT CANTILEVERED ROOF CANOPY — STRICTLY WEST (VIP/VVIP) STAND ONLY!
    // East, North & South stands remain 100% open concrete terraces per verified research.
    const westCanopyMat = new THREE.MeshStandardMaterial({ color: '#e9edf0', roughness: 0.48, metalness: 0.25 });
    addMesh(bowlGrp, new THREE.BoxGeometry(20.5, 0.9, 108.0), westCanopyMat, -61.5, 16.4, 0, 0, 0, -0.09);
    addMesh(bowlGrp, new THREE.BoxGeometry(1.4, 1.5, 108.4), ritaBlueMat, -51.6, 17.3, 0);
    // Steel raker roof support columns behind West VIP/VVIP stand
    for (let kz = -48; kz <= 48; kz += 12) {
      addMesh(bowlGrp, new THREE.BoxGeometry(0.9, 16.5, 0.9), slateMat, -69.5, 8.2, kz);
      addMesh(bowlGrp, new THREE.BoxGeometry(18.0, 0.55, 0.55), slateMat, -61.0, 15.8, kz, 0, 0, -0.09);
    }

    grp.add(bowlGrp);
    root.add(grp);
  }

  function setDuskGlow(intensity) {
    const t = Math.max(0, Math.min(1, intensity || 0));
    lotusPetalMat.emissiveIntensity = 0.08 + t * 0.82;
    lampGlowMat.emissiveIntensity = 0.18 + t * 1.15;
    fountainLedMat.emissiveIntensity = 0.12 + t * 0.95;
    videotronMat.emissiveIntensity = 0.35 + t * 0.9;
    signGlowWhiteMat.emissiveIntensity = 0.12 + t * 0.55;
    signGoldMat.emissiveIntensity = 0.1 + t * 0.45;
  }

  return { group: root, setDuskGlow };
}
