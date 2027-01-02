import * as THREE from 'three';
import { clamp, hashString, mulberry32 } from '../../core/math.js';
import {
  UNDERPASS_CUM_DIST,
  UNDERPASS_EAST_PORTAL_S,
  UNDERPASS_LEVELS,
  UNDERPASS_TOTAL_S,
  UNDERPASS_TRENCH_SPINE,
  UNDERPASS_WEST_PORTAL_S,
  underpassDepthAtArcS,
} from '../../core/underpass-jenderal-soedirman.js';
import { TUGU_CENTER, TUGU_RING_INNER_R, TUGU_RING_OUTER_R } from '../../core/road-profile.js';
import { make3DChannelSign } from './alun-alun-landmarks.js';

/**
 * Standalone landmark module: Underpass Jenderal Soedirman + Bundaran Tugu Gada Rujak Polo
 * + Continuous Center Median + Verified Road Markings & 3D Signage (Purwokerto Barat).
 *
 * Mounted into Purwokerto Barat via a single call in src/main.js:
 *   mountUnderpassBundaranLandmark(pwtBaratLandmarkRig, payload, sampler, textures);
 *
 * Visual references (eye-reference ONLY, NEVER pasted as textures):
 *   - 13 curated frames in D:\PurwokertoMiniatur\bahan\frame-pilihan\underpass\
 *     (video Screen Recording 2026-12-29 212058.mp4, 00:00–00:53, Google Street View Apr 2026)
 *   - D:\PurwokertoMiniatur\bahan\stasiun-tugu\01-tugu-gada-rujak-polo-jl-raya-tegal.jpg
 *   - D:\PurwokertoMiniatur\bahan\stasiun-tugu\02-satelit-tugu-gada-rujak-polo-bundaran.jpg
 *   - docs/research/dossier-underpass-purwokerto.md
 *
 * Invariants: ZERO Math.random, ZERO shader patches, ZERO pasted photo textures,
 * ZERO invented sign text for unreadable signs, ZERO unverified brand signage.
 */

export const BUNDARAN_UNDERPASS_IDS = Object.freeze({
  roundabout: 'w779485041',
  tunnelEW: 'w749670387',
  tunnelWE: 'w749670388',
  eastIn: 'w749670389',
  eastOut: 'w749670390',
  westIn: 'w749670393',
  westOut: 'w749670395',
});

// Exact center median polyline from south apex of Bundaran Tugu south splitter island
// (z ~ 34.8 m) seamlessly through East curve to East Portal central pier (-1307.2, 187.6).
// Derived directly as midpoint between OSM w749670389 & w749670390 (clear gap 8.30..10.57 m).
export const EAST_MEDIAN_SPINE = Object.freeze([
  [-1212.0, 34.8],
  [-1215.2, 53.6],
  [-1219.2, 74.2],
  [-1223.8, 98.5],
  [-1227.8, 121.3],
  [-1231.6, 148.0],
  [-1234.6, 156.5],
  [-1238.4, 164.3],
  [-1245.0, 174.0],
  [-1253.4, 181.1],
  [-1265.5, 186.9],
  [-1280.5, 190.3],
  [-1294.0, 189.1],
  [-1307.2, 187.6],
]);

// Exact center median polyline from West Portal central pier (-1328.1, 185.1)
// curving north along west ramp (midpoint between OSM w749670393 & w749670395, gap 8.21..10.35 m).
export const WEST_MEDIAN_SPINE = Object.freeze([
  [-1328.1, 185.1],
  [-1337.2, 182.4],
  [-1346.2, 179.0],
  [-1353.0, 173.0],
  [-1358.5, 165.8],
  [-1363.0, 149.7],
  [-1362.9, 114.3],
  [-1362.2, 66.9],
  [-1361.6, 26.1],
  [-1363.1, -7.1],
  [-1366.9, -17.1],
]);

// Exact outer & inner approach polygons for smooth flared splitter islands at Bundaran Tugu
// matching satellite #02 & user reference image 1 (all vertices >= 3.4 m clear of road centerlines).
export const SOUTH_SPLITTER_RING = Object.freeze([
  [-1215.2, 5.2],
  [-1205.8, 5.2],
  [-1212.0, 35.0],
]);

export const NE_SPLITTER_RING = Object.freeze([
  [-1194.0, -33.0],
  [-1188.0, -32.2],
  [-1193.0, -28.0],
]);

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

function samplePolylinePoints(pts, spacing = 3.2) {
  const vecs = pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.5);
  const totalEst = curve.getLength();
  const count = Math.max(8, Math.ceil(totalEst / spacing));
  const sampled = curve.getPoints(count);
  const out = [];
  let accS = 0;
  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    if (i > 0) accS += Math.hypot(p.x - sampled[i - 1].x, p.z - sampled[i - 1].z);
    out.push({ x: p.x, z: p.z, s: accS });
  }
  for (let i = 0; i < out.length; i++) {
    const prev = out[Math.max(0, i - 1)];
    const next = out[Math.min(out.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    out[i].tx = dx / len;
    out[i].tz = dz / len;
    out[i].nx = -dz / len;
    out[i].nz = dx / len;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Pure Procedural Canvas2D Textures (guarded for Node unit tests)
// ---------------------------------------------------------------------------

function makeCanvasTex(w, h, drawFn, { repeatX = 1, repeatY = 1, aniso = 16, wrapS = THREE.RepeatWrapping, wrapT = THREE.RepeatWrapping } = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeStripedKerbTex(colorA, colorB, aniso = 16) {
  return makeCanvasTex(256, 32, (ctx, w, h) => {
    const stripes = 8;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw, h);
    }
    ctx.fillStyle = 'rgba(20,20,20,0.16)';
    ctx.fillRect(0, h - 5, w, 5);
  }, { aniso, wrapT: THREE.ClampToEdgeWrapping });
}

function makePavingSidewalkTex(aniso = 16) {
  return makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#474c45';
    ctx.fillRect(0, 0, w, h);
    const rng = mulberry32(hashString('up-sidewalk-paving-v1'));
    const bw = 32, bh = 16;
    for (let r = 0; r < h / bh; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= w / bw; c++) {
        const shade = 74 + Math.floor(rng() * 24);
        const moss = rng() > 0.72 ? 8 : 0;
        ctx.fillStyle = `rgb(${shade},${shade + moss},${shade - 4})`;
        ctx.fillRect(c * bw + off + 1, r * bh + 1, bw - 2, bh - 2);
      }
    }
  }, { aniso, repeatX: 1, repeatY: 1 });
}

/**
 * Procedural emerald-green retaining wall texture reproducing the exact layered
 * horizontal frieze seen in underpass-dinding-timur-01.jpg & underpass-relief-soedirman-01.jpg:
 *   top grey parapet -> gold scrollwork -> rose/white trim -> green base -> rose/white/gold band -> green plinth.
 */
function makeUnderpassWallBandTex(aniso = 16) {
  return makeCanvasTex(512, 256, (ctx, w, h) => {
    // Rich emerald-green concrete base
    ctx.fillStyle = '#26804a';
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical precast seam lines
    ctx.fillStyle = 'rgba(18, 48, 30, 0.25)';
    for (let sx = 0; sx < w; sx += 128) ctx.fillRect(sx, 0, 2, h);

    // Upper plain weathered grey parapet cap (top 14%)
    ctx.fillStyle = '#8d928f';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#737875';
    ctx.fillRect(0, 31, w, 4);

    // Upper green band (34..46) + dusty-rose line + thin white line
    ctx.fillStyle = '#be6572';
    ctx.fillRect(0, 44, w, 7);
    ctx.fillStyle = '#edf0eb';
    ctx.fillRect(0, 51, w, 3);

    // Upper gold scrollwork band (54..74)
    ctx.fillStyle = '#286c43';
    ctx.fillRect(0, 54, w, 20);
    ctx.strokeStyle = '#d3b247';
    ctx.lineWidth = 3.2;
    for (let x = -16; x < w + 32; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 69);
      ctx.bezierCurveTo(x + 8, 55, x + 22, 55, x + 24, 65);
      ctx.bezierCurveTo(x + 25, 71, x + 17, 71, x + 17, 65);
      ctx.stroke();
    }

    // Middle rose/white divider above relief field
    ctx.fillStyle = '#be6572';
    ctx.fillRect(0, 74, w, 6);
    ctx.fillStyle = '#edf0eb';
    ctx.fillRect(0, 80, w, 3);

    // Relief band background (83..164) — green base where 3D panels mount
    ctx.fillStyle = '#237a47';
    ctx.fillRect(0, 83, w, 82);

    // Lower rose/white divider below relief field
    ctx.fillStyle = '#be6572';
    ctx.fillRect(0, 165, w, 8);
    ctx.fillStyle = '#edf0eb';
    ctx.fillRect(0, 173, w, 4);

    // Lower wide gold scrollwork wave band (177..204)
    ctx.fillStyle = '#246640';
    ctx.fillRect(0, 177, w, 28);
    ctx.strokeStyle = '#d5b548';
    ctx.lineWidth = 4.2;
    for (let x = -16; x < w + 32; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 198);
      ctx.bezierCurveTo(x + 12, 180, x + 28, 180, x + 31, 192);
      ctx.bezierCurveTo(x + 33, 200, x + 21, 200, x + 21, 192);
      ctx.stroke();
    }

    // Lower rose trim & green dado base
    ctx.fillStyle = '#be6572';
    ctx.fillRect(0, 205, w, 8);
    ctx.fillStyle = '#257c48';
    ctx.fillRect(0, 213, w, 43);
    ctx.fillStyle = 'rgba(20, 38, 26, 0.25)';
    ctx.fillRect(0, 240, w, 16);
  }, { aniso, wrapT: THREE.ClampToEdgeWrapping });
}

/**
 * Procedural floral terracotta-salmon planter panel (pembatas-tengah-01.jpg & user ref image 2).
 */
function makeFloralPlanterTex(aniso = 16, baseColor = '#d27b5f') {
  return makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, w, h);
    // Darker lower border with subtle gold batik edge
    ctx.fillStyle = '#332924';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.strokeStyle = '#cca245';
    ctx.lineWidth = 2.5;
    for (let x = 8; x < w; x += 24) {
      ctx.strokeRect(x, h - 14, 14, 10);
    }
    // White-outlined leafy vine & blue/white lotus blossoms
    ctx.strokeStyle = '#edf3ea';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, h - 22);
    ctx.bezierCurveTo(80, 35, 165, 92, 232, 34);
    ctx.stroke();
    const leaves = [[58, 70, -0.5], [96, 52, 0.4], [148, 66, -0.35], [192, 50, 0.5]];
    for (const [lx, ly, rot] of leaves) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = '#3a8652';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dcead6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    // Blue lotus blossom + white blossom
    for (const [fx, fy, cFill] of [[126, 58, '#2b67ba'], [78, 86, '#f4f6f4'], [196, 38, '#e8954c']]) {
      ctx.fillStyle = cFill;
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 6, 3.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e7c148';
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { aniso, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makeDarkGoldPlanterTex(aniso = 16) {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#25211f';
    ctx.fillRect(0, 0, w, h);
    // Gold vertical corner batik strips (visible in user ref image 2 & pembatas-tengah-01.jpg)
    ctx.strokeStyle = '#d3a63e';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 6, 16, h - 12);
    ctx.strokeRect(w - 21, 6, 16, h - 12);
    ctx.beginPath();
    for (let y = 14; y < h - 14; y += 18) {
      ctx.arc(13, y, 5, 0, Math.PI * 2);
      ctx.moveTo(w - 8, y);
      ctx.arc(w - 13, y, 5, 0, Math.PI * 2);
    }
    ctx.stroke();
  }, { aniso, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

/**
 * Procedural tree-of-life lattice panel texture (terracotta branches over emerald green,
 * matching underpass-relief-soedirman-01.jpg & underpass-dinding-timur-01.jpg).
 */
function makeTreeOfLifeTex(aniso = 16) {
  return makeCanvasTex(256, 192, (ctx, w, h) => {
    // Rich emerald-green background
    ctx.fillStyle = '#237947';
    ctx.fillRect(0, 0, w, h);
    // Terracotta-orange frame
    ctx.strokeStyle = '#cc7a4b';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    // Symmetrical curving golden-terracotta tree-of-life branches
    ctx.strokeStyle = '#d58a4b';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const cx = w * 0.5;
    const drawBranch = (x0, y0, x1, y1, cx1, cy1, lw) => {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.stroke();
    };
    // Central trunk
    drawBranch(cx, h - 12, cx, 26, cx, h * 0.5, 9);
    for (const s of [-1, 1]) {
      drawBranch(cx, h - 18, cx + s * 98, 52, cx + s * 28, h * 0.65, 6);
      drawBranch(cx, h - 22, cx + s * 86, 118, cx + s * 40, h * 0.72, 5.5);
      drawBranch(cx, h - 38, cx + s * 102, 158, cx + s * 56, h * 0.85, 5);
      drawBranch(cx, 128, cx + s * 64, 24, cx + s * 18, 66, 5);
      drawBranch(cx + s * 48, 124, cx + s * 106, 92, cx + s * 82, 108, 4.5);
      drawBranch(cx + s * 30, 88, cx + s * 88, 30, cx + s * 46, 48, 4.2);
      drawBranch(cx + s * 14, 62, cx + s * 44, 18, cx + s * 24, 34, 3.8);
      drawBranch(cx + s * 56, 150, cx + s * 98, 134, cx + s * 82, 148, 4);
      drawBranch(cx + s * 42, 74, cx + s * 78, 72, cx + s * 62, 56, 3.8);
    }
    // Thin inner edge highlight
    ctx.strokeStyle = '#994f35';
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
  }, { aniso, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

/**
 * Procedural Soedirman gold bust relief panel texture (rose-framed emerald panel w/
 * stylized sculpted bust + blangkon + collar + red-white pin). Zero pasted photo pixels.
 */
function makeSoedirmanReliefTex(aniso = 16) {
  return makeCanvasTex(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#237947';
    ctx.fillRect(0, 0, w, h);
    // Dusty-rose raised frame
    ctx.strokeStyle = '#bc6472';
    ctx.lineWidth = 15;
    ctx.strokeRect(7.5, 7.5, w - 15, h - 15);
    ctx.strokeStyle = '#8b414d';
    ctx.lineWidth = 3;
    ctx.strokeRect(15, 15, w - 30, h - 30);

    // Subtle soft shadow behind bust
    ctx.fillStyle = 'rgba(18, 44, 24, 0.32)';
    ctx.beginPath();
    ctx.ellipse(132, 108, 52, 68, 0, 0, Math.PI * 2);
    ctx.fill();

    const goldGrad = ctx.createLinearGradient(80, 30, 180, 175);
    goldGrad.addColorStop(0, '#ead06a');
    goldGrad.addColorStop(0.5, '#c4a43c');
    goldGrad.addColorStop(1, '#8c7224');

    // Shoulders & Javanese coat (beskap) silhouette
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.moveTo(46, h - 15);
    ctx.quadraticCurveTo(72, 128, 106, 118);
    ctx.lineTo(150, 120);
    ctx.quadraticCurveTo(186, 134, 204, h - 15);
    ctx.closePath();
    ctx.fill();
    // Coat lapels & vertical seam
    ctx.strokeStyle = '#755e1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(106, 118);
    ctx.lineTo(126, 175);
    ctx.moveTo(142, 122);
    ctx.lineTo(132, 175);
    ctx.stroke();

    // Neck
    ctx.fillStyle = goldGrad;
    ctx.fillRect(108, 92, 34, 34);

    // Head facing right-forward (profile 3/4)
    ctx.beginPath();
    ctx.ellipse(126, 68, 30, 38, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Sculpted nose / brow / jaw highlight
    ctx.fillStyle = '#efd87e';
    ctx.beginPath();
    ctx.moveTo(146, 56);
    ctx.lineTo(158, 74);
    ctx.lineTo(146, 78);
    ctx.closePath();
    ctx.fill();

    // Blangkon / traditional headscarf wrap with back knot (mondolan)
    ctx.fillStyle = '#b49433';
    ctx.beginPath();
    ctx.ellipse(118, 42, 32, 20, -0.22, Math.PI, Math.PI * 2);
    ctx.lineTo(149, 44);
    ctx.quadraticCurveTo(114, 32, 92, 62);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7b631f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(96, 50);
    ctx.quadraticCurveTo(122, 34, 148, 42);
    ctx.stroke();
    // Mondolan knot behind head
    ctx.beginPath();
    ctx.ellipse(86, 66, 9, 6, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Tiny red-and-white Indonesia lapel pin (visible in underpass-relief-soedirman-01.jpg!)
    ctx.save();
    ctx.translate(166, 152);
    ctx.rotate(0.28);
    ctx.fillStyle = '#d32929';
    ctx.fillRect(-10, -5, 20, 5);
    ctx.fillStyle = '#f5f5f2';
    ctx.fillRect(-10, 0, 20, 5);
    ctx.restore();
  }, { aniso, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makeRoadSignTex(kind, aniso = 16) {
  return makeCanvasTex(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (kind === 'no-stop') {
      // Round white sign, bold red ring & slash over black "S" (Dilarang Berhenti)
      ctx.fillStyle = '#f5f6f4';
      ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d12622';
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#181a1b';
      ctx.font = 'bold 74px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 64, 68);
      ctx.strokeStyle = '#d12622';
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(26, 26); ctx.lineTo(102, 102); ctx.stroke();
    } else if (kind === 'chevron') {
      // Yellow square with crisp black right-pointing chevron (>)
      ctx.fillStyle = '#f2be16';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#18191a';
      ctx.beginPath();
      ctx.moveTo(28, 10); ctx.lineTo(74, 10); ctx.lineTo(116, 64);
      ctx.lineTo(74, 118); ctx.lineTo(28, 118); ctx.lineTo(70, 64);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'steep-grade') {
      // Yellow diamond warning sign: black wedge incline + car/truck silhouette
      ctx.fillStyle = '#f2be16';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#18191a';
      ctx.lineWidth = 6;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#18191a';
      ctx.beginPath();
      ctx.moveTo(16, 102); ctx.lineTo(112, 54); ctx.lineTo(112, 102); ctx.closePath(); ctx.fill();
      ctx.save();
      ctx.translate(64, 68);
      ctx.rotate(-0.46);
      ctx.fillRect(-20, -14, 34, 12);
      ctx.fillRect(-10, -22, 18, 9);
      ctx.restore();
    } else if (kind === 'portal-plaque-kemenhub') {
      ctx.fillStyle = '#eaeae5';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#b49844';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(64, 64, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(22, 64); ctx.lineTo(106, 64); ctx.moveTo(64, 22); ctx.lineTo(64, 106); ctx.stroke();
      ctx.strokeStyle = '#4e545c';
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    } else if (kind === 'portal-plaque-kemenkeu') {
      ctx.fillStyle = '#eaeae5';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#204f3a';
      ctx.beginPath(); ctx.moveTo(64, 18); ctx.lineTo(106, 46); ctx.lineTo(90, 104); ctx.lineTo(38, 104); ctx.lineTo(22, 46); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d3b242';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = '#e0be4e';
      ctx.fillRect(54, 40, 20, 46);
    } else if (kind === 'portal-plaque-bappenas') {
      ctx.fillStyle = '#ecece7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#cfd3d4';
      ctx.beginPath(); ctx.arc(64, 48, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9aa2a4';
      ctx.fillRect(24, 82, 80, 10);
      ctx.fillRect(36, 98, 56, 8);
    } else if (kind === 'portal-plaque-banyumas') {
      ctx.fillStyle = '#ecece7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#d3a93d';
      ctx.beginPath(); ctx.moveTo(64, 16); ctx.lineTo(104, 34); ctx.lineTo(94, 88); ctx.lineTo(64, 112); ctx.lineTo(34, 88); ctx.lineTo(24, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2f7a4b';
      ctx.beginPath(); ctx.moveTo(64, 24); ctx.lineTo(94, 39); ctx.lineTo(86, 82); ctx.lineTo(64, 102); ctx.lineTo(42, 82); ctx.lineTo(34, 39); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d34131';
      ctx.fillRect(46, 56, 36, 18);
    } else if (kind === 'sbsn') {
      ctx.fillStyle = '#f2f3ef';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#383d40';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#1f2326';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SBSN', 64, 66);
    } else if (kind === 'logo-t') {
      ctx.fillStyle = '#f2f3ef';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5c6064';
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#cf7231';
      ctx.beginPath(); ctx.arc(64, 64, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2f3ef';
      ctx.fillRect(28, 36, 72, 18);
      ctx.fillStyle = '#484c50';
      ctx.fillRect(54, 46, 20, 54);
    }
  }, { aniso, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function makeCurvedPlanterMesh(length, width, height, mat, matDark, capMat) {
  const g = new THREE.Group();
  // Rectangular box base with subtle central arch hump (matches pembatas-tengah-01.jpg!)
  const shape = new THREE.Shape();
  const hl = length * 0.5;
  shape.moveTo(-hl, 0);
  shape.lineTo(hl, 0);
  shape.lineTo(hl, height * 0.72);
  shape.quadraticCurveTo(hl * 0.45, height * 1.18, 0, height * 0.85);
  shape.quadraticCurveTo(-hl * 0.45, height * 0.62, -hl, height * 0.72);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width * 0.5);
  const body = new THREE.Mesh(geo, [matDark, mat]);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  // Subtle soil/shrub rim along top
  addMesh(g, new THREE.BoxGeometry(length - 0.14, 0.08, width - 0.12), capMat, 0, height * 0.66, 0);
  return g;
}

// ===========================================================================
// PUBLIC BUILDER: UNDERPASS + BUNDARAN + MEDIAN + SIGNAGE
// ===========================================================================

export function buildUnderpassBundaranLandmarks(pbPayload, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'landmark-underpass-bundaran-complex';
  const aniso = textures?.maxAnisotropy || 16;

  // --- Shared Materials ---
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b4b5b2', roughness: 0.86 });
  const concreteLightMat = new THREE.MeshStandardMaterial({ color: '#c8cac6', roughness: 0.84 });
  const concreteDarkMat = new THREE.MeshStandardMaterial({ color: '#787d80', roughness: 0.88 });
  const portalGreyMat = new THREE.MeshStandardMaterial({ color: '#5c6164', roughness: 0.88 });
  const innerPlainWallMat = new THREE.MeshStandardMaterial({ color: '#8f9498', roughness: 0.86, side: THREE.DoubleSide });
  const slateSteelMat = new THREE.MeshStandardMaterial({ color: '#3b4146', roughness: 0.56, metalness: 0.4 });
  const darkPortalFrameMat = new THREE.MeshStandardMaterial({ color: '#2b241d', roughness: 0.62, metalness: 0.35 });
  const wornYellowMat = new THREE.MeshStandardMaterial({ color: '#c9a326', roughness: 0.66 });
  const whiteLineMat = new THREE.MeshStandardMaterial({
    color: '#e8e9e4',
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -6,
    side: THREE.DoubleSide,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#9c9e99',
    roughness: 0.90,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  const curbBwTex = makeStripedKerbTex('#222426', '#eaeae4', aniso);
  const curbBwMat = new THREE.MeshStandardMaterial({
    map: curbBwTex,
    color: '#ffffff',
    roughness: 0.86,
  });
  const sidewalkTex = makePavingSidewalkTex(aniso);
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: sidewalkTex,
    color: sidewalkTex ? '#ffffff' : '#585c55',
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const wallBandTex = makeUnderpassWallBandTex(aniso);
  const wallBandMat = new THREE.MeshStandardMaterial({
    map: wallBandTex,
    color: wallBandTex ? '#ffffff' : '#26804a',
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  const soedirmanTex = makeSoedirmanReliefTex(aniso);
  const soedirmanMat = new THREE.MeshStandardMaterial({
    map: soedirmanTex,
    color: soedirmanTex ? '#ffffff' : '#c7a43a',
    roughness: 0.62,
    metalness: 0.22,
  });
  const treeLifeTex = makeTreeOfLifeTex(aniso);
  const treeLifeMat = new THREE.MeshStandardMaterial({
    map: treeLifeTex,
    color: treeLifeTex ? '#ffffff' : '#cc7a4b',
    roughness: 0.78,
  });
  const floralSalmonTex = makeFloralPlanterTex(aniso, '#d27a5d');
  const floralGreenTex = makeFloralPlanterTex(aniso, '#2f8454');
  const darkGoldPlanterTex = makeDarkGoldPlanterTex(aniso);
  const floralSalmonMat = new THREE.MeshStandardMaterial({ map: floralSalmonTex, color: floralSalmonTex ? '#ffffff' : '#d27a5d', roughness: 0.80 });
  const floralGreenMat = new THREE.MeshStandardMaterial({ map: floralGreenTex, color: floralGreenTex ? '#ffffff' : '#2f8454', roughness: 0.80 });
  const darkGoldPlanterMat = new THREE.MeshStandardMaterial({ map: darkGoldPlanterTex, color: darkGoldPlanterTex ? '#ffffff' : '#26211f', roughness: 0.78 });
  const planterSoilMat = new THREE.MeshStandardMaterial({ color: '#46382b', roughness: 0.96 });
  const shrubGreenMat = new THREE.MeshStandardMaterial({ color: '#2b6b33', roughness: 0.88 });
  const shrubLightMat = new THREE.MeshStandardMaterial({ color: '#4a8a3e', roughness: 0.86 });
  const shrubRedMat = new THREE.MeshStandardMaterial({ color: '#9c3b2d', roughness: 0.84 });
  const flowerWhiteMat = new THREE.MeshStandardMaterial({ color: '#f2f3ec', roughness: 0.78 });
  const portalLetterFrontMat = new THREE.MeshStandardMaterial({ color: '#e6e4de', roughness: 0.56 });
  const portalLetterEdgeMat = new THREE.MeshStandardMaterial({ color: '#cf5a32', roughness: 0.54 });
  const redSignRimMat = new THREE.MeshStandardMaterial({ color: '#d02a24', roughness: 0.50 });
  const whiteSignMat = new THREE.MeshStandardMaterial({ color: '#f3f3ee', roughness: 0.58 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6df',
    emissive: '#ffd278',
    emissiveIntensity: 0.22,
    roughness: 0.30,
  });
  const ironGrateMat = new THREE.MeshStandardMaterial({ color: '#2a2e31', roughness: 0.68, metalness: 0.55 });

  const makeSignMat = (kind) => {
    const tex = makeRoadSignTex(kind, aniso);
    return new THREE.MeshStandardMaterial({
      map: tex,
      color: tex ? '#ffffff' : '#f2be16',
      roughness: 0.54,
      transparent: kind === 'no-stop',
      alphaTest: kind === 'no-stop' ? 0.2 : 0,
      side: THREE.DoubleSide,
    });
  };
  const noStopMat = makeSignMat('no-stop');
  const chevronMat = makeSignMat('chevron');
  const steepGradeMat = makeSignMat('steep-grade');
  const plaqueHubMat = makeSignMat('portal-plaque-kemenhub');
  const plaqueKeuMat = makeSignMat('portal-plaque-kemenkeu');
  const plaqueBappMat = makeSignMat('portal-plaque-bappenas');
  const plaqueBmsMat = makeSignMat('portal-plaque-banyumas');
  const sbsnMat = makeSignMat('sbsn');
  const logoTMat = makeSignMat('logo-t');

  // Helper: build a smooth DEM-conforming kerb-lined triangular splitter island
  // (solid concrete interior cap + vertical black-white striped kerb walls; zero floating edges).
  const buildSplitterIsland = (name, ringPts, interiorMat) => {
    const g = new THREE.Group();
    g.name = name;
    const cx = ringPts.reduce((s, p) => s + p[0], 0) / ringPts.length;
    const cz = ringPts.reduce((s, p) => s + p[1], 0) / ringPts.length;
    const cy = sampler.getTerrainHeight(cx, cz);

    const capPos = [], capNorm = [];
    const kerbPos = [], kerbNorm = [], kerbUv = [];
    const capLift = 0.50;
    const baseDrop = -0.35;

    // Fan-triangulate the convex splitter island so every vertex conforms tightly to DEM
    for (let i = 0; i < ringPts.length; i++) {
      const a = ringPts[i];
      const b = ringPts[(i + 1) % ringPts.length];
      const segs = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.0));
      const totalLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 0; s < segs; s++) {
        const t0 = s / segs, t1 = (s + 1) / segs;
        const ax = a[0] + (b[0] - a[0]) * t0, az = a[1] + (b[1] - a[1]) * t0;
        const bx = a[0] + (b[0] - a[0]) * t1, bz = a[1] + (b[1] - a[1]) * t1;
        const ya = sampler.getTerrainHeight(ax, az);
        const yb = sampler.getTerrainHeight(bx, bz);

        // Upward-facing top cap triangle (check winding so normal points +Y)
        const ux = ax - cx, uz = az - cz, vx = bx - cx, vz = bz - cz;
        const crossY = uz * vx - ux * vz;
        if (crossY >= 0) {
          capPos.push(cx, cy + capLift, cz, ax, ya + capLift, az, bx, yb + capLift, bz);
        } else {
          capPos.push(cx, cy + capLift, cz, bx, yb + capLift, bz, ax, ya + capLift, az);
        }
        capNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);

        // Vertical striped black-white kerb face hugging DEM around perimeter
        const u0 = (t0 * totalLen) / 2.2;
        const u1 = (t1 * totalLen) / 2.2;
        if (crossY >= 0) {
          pushQuadBuf(kerbPos, kerbNorm, kerbUv, [ax, ya + baseDrop, az], [bx, yb + baseDrop, bz], [bx, yb + capLift, bz], [ax, ya + capLift, az], u0, u1, 0, 1);
        } else {
          pushQuadBuf(kerbPos, kerbNorm, kerbUv, [bx, yb + baseDrop, bz], [ax, ya + baseDrop, az], [ax, ya + capLift, az], [bx, yb + capLift, bz], u1, u0, 0, 1);
        }
      }
    }

    const capMatDS = interiorMat.clone();
    capMatDS.side = THREE.DoubleSide;
    capMatDS.polygonOffset = true;
    capMatDS.polygonOffsetFactor = -1;
    capMatDS.polygonOffsetUnits = -4;
    const kerbMatDS = curbBwMat.clone();
    kerbMatDS.side = THREE.DoubleSide;

    g.add(buildBufMesh(capPos, capNorm, null, capMatDS, `${name}-cap`, false));
    g.add(buildBufMesh(kerbPos, kerbNorm, kerbUv, kerbMatDS, `${name}-kerb`, true));
    return g;
  };

  // =========================================================================
  // 1. BUNDARAN TUGU GADA RUJAK POLO ([-1214.5, -22.3], satellite #02 & #01)
  // =========================================================================
  {
    const [tx, tz] = TUGU_CENTER;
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
    const fountainWaterMat = new THREE.MeshStandardMaterial({ color: '#347d82', roughness: 0.16, metalness: 0.22 });
    const waterJetMat = new THREE.MeshStandardMaterial({ color: '#eef8fa', roughness: 0.25, transparent: true, opacity: 0.78 });

    // Concentric smooth 64-seg circular central island aligned to R_in = 12.50 m
    const islandOuterR = TUGU_RING_INNER_R;
    addMesh(tuguGrp, new THREE.CylinderGeometry(islandOuterR + 0.08, islandOuterR + 0.16, 0.90, 64), concreteMat, 0, -0.22, 0, 0, 0, 0, 'tugu-island-foundation-skirt');
    addMesh(tuguGrp, new THREE.CylinderGeometry(islandOuterR, islandOuterR + 0.02, 0.36, 64), concreteLightMat, 0, 0.36, 0, 0, 0, 0, 'tugu-island-outer-ring');

    const curbBandMat = curbBwMat.clone();
    if (curbBwTex) {
      curbBandMat.map = curbBwTex.clone();
      curbBandMat.map.repeat.set(22, 1);
      curbBandMat.map.needsUpdate = true;
    }
    addMesh(tuguGrp, new THREE.CylinderGeometry(islandOuterR + 0.015, islandOuterR + 0.015, 0.22, 64, 1, true), curbBandMat, 0, 0.44, 0, 0, 0, 0, 'tugu-island-kerb');
    addMesh(tuguGrp, new THREE.CylinderGeometry(11.45, 11.55, 0.28, 64), concreteMat, 0, 0.68, 0, 0, 0, 0, 'tugu-island-step-2');

    // Slate-grey vertical-ribbed circular fountain basin (R = 9.05 m)
    addMesh(tuguGrp, new THREE.CylinderGeometry(9.05, 9.15, 1.38, 64), basinStoneMat, 0, 1.50, 0, 0, 0, 0, 'tugu-fountain-basin');
    addMesh(tuguGrp, new THREE.TorusGeometry(8.90, 0.24, 10, 64), basinTrimMat, 0, 2.20, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      addMesh(tuguGrp, new THREE.BoxGeometry(0.12, 1.32, 0.14), concreteDarkMat, Math.cos(a) * 9.12, 1.50, Math.sin(a) * 9.12, 0, -a, 0);
    }
    addMesh(tuguGrp, new THREE.CylinderGeometry(8.70, 8.70, 0.12, 64), fountainWaterMat, 0, 2.04, 0);
    for (let j = 0; j < 24; j++) {
      const a = (j / 24) * Math.PI * 2;
      addMesh(tuguGrp, new THREE.CylinderGeometry(0.055, 0.13, 1.08, 6), waterJetMat, Math.cos(a) * 6.95, 2.50, Math.sin(a) * 6.95, Math.sin(a) * 0.26, 0, -Math.cos(a) * 0.26);
    }
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
      addMesh(tuguGrp, new THREE.CylinderGeometry(0.05, 0.11, 0.85, 6), waterJetMat, Math.cos(a) * 4.55, 2.40, Math.sin(a) * 4.55, Math.sin(a) * 0.18, 0, -Math.cos(a) * 0.18);
    }

    // 8 radial trapezoidal stone planters w/ green & red tropical shrubs (01 photo)
    const pShape = new THREE.Shape();
    pShape.moveTo(8.98, -0.92);
    pShape.lineTo(10.85, -1.32);
    pShape.lineTo(10.85, 1.32);
    pShape.lineTo(8.98, 0.92);
    pShape.closePath();
    const pBodyGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.92, bevelEnabled: false });
    pBodyGeo.rotateX(Math.PI / 2);
    const pRimGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.14, bevelEnabled: false });
    pRimGeo.rotateX(Math.PI / 2);
    const plantRng = mulberry32(hashString('ub-tugu-planters-v2'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const pGrp = new THREE.Group();
      pGrp.rotation.y = -a;
      const body = new THREE.Mesh(pBodyGeo, basinStoneMat);
      body.position.y = 1.72;
      body.castShadow = true;
      body.receiveShadow = true;
      pGrp.add(body);
      const rim = new THREE.Mesh(pRimGeo, basinTrimMat);
      rim.scale.set(1.015, 1.0, 1.05);
      rim.position.y = 1.84;
      pGrp.add(rim);
      const isLarge = i % 2 === 0;
      const bushR = isLarge ? 1.12 : 0.86;
      const bushH = isLarge ? 1.22 : 0.84;
      for (let k = 0; k < 4; k++) {
        const ba = (k / 4) * Math.PI * 2 + plantRng() * 0.6;
        const br = (k === 0 ? 0.1 : 0.52) * bushR;
        const sMat = k === 3 && i % 3 === 0 ? shrubRedMat : k % 2 === 0 ? shrubGreenMat : shrubLightMat;
        const puff = addMesh(pGrp, new THREE.IcosahedronGeometry((0.52 + plantRng() * 0.30) * bushR, 1), sMat, 9.95 + Math.cos(ba) * br, 2.02 + (k === 0 ? 0.38 : 0.16) * bushH, Math.sin(ba) * br);
        puff.scale.set(1.12, 0.78, 1.12);
      }
      tuguGrp.add(pGrp);
    }

    // Charcoal-black drum pedestal w/ bright red rings + 8 radial Banyumas Kudi
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.85, 4.05, 1.15, 64), basinStoneMat, 0, 2.38, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(3.98, 3.98, 0.18, 64), basinTrimMat, 0, 3.00, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.64, 2.72, 2.85, 64), drumBlackMat, 0, 4.50, 0);
    addMesh(tuguGrp, new THREE.TorusGeometry(2.74, 0.13, 10, 64), drumRedMat, 0, 3.22, 0, Math.PI / 2, 0, 0);
    addMesh(tuguGrp, new THREE.TorusGeometry(2.72, 0.22, 12, 64), drumRedMat, 0, 4.82, 0, Math.PI / 2, 0, 0);
    addMesh(tuguGrp, new THREE.CylinderGeometry(2.96, 2.60, 0.52, 64), drumBlackMat, 0, 5.95, 0);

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
      addMesh(kGrp, new THREE.CylinderGeometry(0.24, 0.28, 4.25, 10), kudiHandleMat, 2.72, 5.18, 0);
      addMesh(kGrp, new THREE.CylinderGeometry(0.29, 0.24, 0.35, 10), gadaBronzeMat, 2.72, 7.26, 0);
      addMesh(kGrp, new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8), kudiHandleMat, 2.72, 7.56, 0);
      const blade = new THREE.Mesh(kudiBladeGeo, kudiBladeMat);
      blade.position.set(2.38, 3.12, 0.26);
      blade.rotation.y = 0.22;
      blade.castShadow = true;
      blade.receiveShadow = true;
      kGrp.add(blade);
      tuguGrp.add(kGrp);
    }

    // Golden Gada Rujak Polo sculpted mace & spire
    const gadaProfile = [
      new THREE.Vector2(0.01, 0.00), new THREE.Vector2(0.76, 0.00), new THREE.Vector2(0.56, 0.35),
      new THREE.Vector2(0.42, 0.95), new THREE.Vector2(0.58, 1.35), new THREE.Vector2(0.46, 1.55),
      new THREE.Vector2(0.76, 2.10), new THREE.Vector2(0.60, 2.35), new THREE.Vector2(0.96, 2.95),
      new THREE.Vector2(0.76, 3.22), new THREE.Vector2(1.16, 3.88), new THREE.Vector2(0.96, 4.18),
      new THREE.Vector2(1.36, 4.92), new THREE.Vector2(1.48, 5.55), new THREE.Vector2(1.42, 6.18),
      new THREE.Vector2(1.12, 6.68), new THREE.Vector2(0.55, 7.02), new THREE.Vector2(0.22, 7.22),
      new THREE.Vector2(0.10, 7.65), new THREE.Vector2(0.03, 8.35), new THREE.Vector2(0.00, 8.55),
    ];
    addMesh(tuguGrp, new THREE.LatheGeometry(gadaProfile, 48), gadaGoldMat, 0, 5.95, 0, 0, 0, 0, 'tugu-gada-rujak-polo-sculpture');
    for (const [ry, rad] of [[7.32, 0.59], [8.10, 0.77], [8.96, 0.97], [9.88, 1.18], [10.88, 1.38], [12.05, 1.44]]) {
      addMesh(tuguGrp, new THREE.TorusGeometry(rad, 0.08, 8, 48), gadaBronzeMat, 0, ry, 0, Math.PI / 2, 0, 0);
    }
    for (let fl = 0; fl < 12; fl++) {
      const a = (fl / 12) * Math.PI * 2;
      addMesh(tuguGrp, new THREE.BoxGeometry(0.11, 1.55, 0.18), gadaBronzeMat, Math.cos(a) * 1.42, 11.65, Math.sin(a) * 1.42, 0, -a, 0);
    }

    root.add(tuguGrp);

    // Satellite-verified DEM-conforming south triangular splitter island.
    // NE stray wedge removed — east throat now joins roundabout ring cleanly with smooth curves.
    const flareGrp = new THREE.Group();
    flareGrp.name = 'bundaran-tugu-splitter-and-apron';
    const southSplitter = buildSplitterIsland('bundaran-south-splitter-island', SOUTH_SPLITTER_RING, concreteDarkMat);
    flareGrp.add(southSplitter);

    // Round prohibition sign on outer SW verge of roundabout (01-tugu-gada-rujak-polo-jl-raya-tegal.jpg)
    // Inner symbol unreadable in photo -> plain white disc w/ bold red ring & diagonal slash (UNKNOWN).
    const bSignAng = (138 * Math.PI) / 180;
    const bsx = tx + Math.cos(bSignAng) * 23.4;
    const bsz = tz + Math.sin(bSignAng) * 23.4;
    const bsy = sampler.getTerrainHeight(bsx, bsz) + 0.22;
    const bsGrp = new THREE.Group();
    bsGrp.name = 'sign-bundaran-prohibition';
    bsGrp.position.set(bsx, bsy, bsz);
    bsGrp.rotation.y = Math.atan2(-Math.cos(bSignAng), -Math.sin(bSignAng)) + 0.55;
    addMesh(bsGrp, new THREE.CylinderGeometry(0.06, 0.075, 2.7, 6), slateSteelMat, 0, 1.35, 0);
    addMesh(bsGrp, new THREE.CylinderGeometry(0.58, 0.58, 0.07, 24), whiteSignMat, 0, 2.65, 0, Math.PI / 2, 0, 0);
    addMesh(bsGrp, new THREE.TorusGeometry(0.51, 0.08, 8, 24), redSignRimMat, 0, 2.65, 0.045);
    addMesh(bsGrp, new THREE.TorusGeometry(0.51, 0.08, 8, 24), redSignRimMat, 0, 2.65, -0.045);
    addMesh(bsGrp, new THREE.BoxGeometry(0.92, 0.12, 0.11), redSignRimMat, 0, 2.65, 0, 0, 0, Math.PI / 4);
    flareGrp.add(bsGrp);

    root.add(flareGrp);
  }

  // =========================================================================
  // 2. CONTINUOUS CENTER MEDIAN DIVIDER (Bundaran -> East Portal & West Ramp)
  //    Matching pembatas-tengah-01.jpg, underpass-portal-tinggi-timur-01.jpg,
  //    underpass-rambu-barat-01.jpg & user reference image 2:
  //      - Black-and-white striped concrete kerb (kanstin) enclosing 1.0 m strip
  //      - Alternating curved-top salmon/terracotta & green floral planter boxes
  //        and dark-brown/black gold-trimmed square planter blocks
  //      - Dense green shrubs & clusters of white flowers
  //      - Tall twin-arm curved grey PJU streetlamps centered in the median
  // =========================================================================
  const buildMedianRun = (name, spinePts, { isEast }) => {
    const g = new THREE.Group();
    g.name = name;
    const pts = samplePolylinePoints(spinePts, 3.0);
    const medHW = 0.56;
    const kerbPos = [], kerbNorm = [], kerbUv = [];
    const capPos = [], capNorm = [], capUv = [];
    const edgeLinePos = [], edgeLineNorm = [];

    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const d0 = getDepthAt(p0.x, p0.z);
      const d1 = getDepthAt(p1.x, p1.z);
      const y0 = sampler.getTerrainHeight(p0.x, p0.z) - d0;
      const y1 = sampler.getTerrainHeight(p1.x, p1.z) - d1;
      const u0 = p0.s / 2.4;
      const u1 = p1.s / 2.4;

      const l0x = p0.x + p0.nx * medHW, l0z = p0.z + p0.nz * medHW;
      const l1x = p1.x + p1.nx * medHW, l1z = p1.z + p1.nz * medHW;
      const r0x = p0.x - p0.nx * medHW, r0z = p0.z - p0.nz * medHW;
      const r1x = p1.x - p1.nx * medHW, r1z = p1.z - p1.nz * medHW;

      const b0 = y0 + 0.16, b1 = y1 + 0.16;
      const t0 = y0 + 0.62, t1 = y1 + 0.62;

      pushQuadBuf(kerbPos, kerbNorm, kerbUv, [l0x, b0, l0z], [l1x, b1, l1z], [l1x, t1, l1z], [l0x, t0, l0z], u0, u1, 0, 1);
      pushQuadBuf(kerbPos, kerbNorm, kerbUv, [r1x, b1, r1z], [r0x, b0, r0z], [r0x, t0, r0z], [r1x, t1, r1z], u0, u1, 0, 1);
      pushQuadBuf(capPos, capNorm, capUv, [l0x, t0, l0z], [l1x, t1, l1z], [r1x, t1, r1z], [r0x, t0, r0z], u0, u1, 0, 1);

      // Solid white edge line flanking BOTH sides of the median (matches pembatas-tengah-01.jpg!)
      const eIn = medHW + 0.20;
      const eOut = medHW + 0.36;
      for (const s of [-1, 1]) {
        const a0x = p0.x + p0.nx * s * eIn, a0z = p0.z + p0.nz * s * eIn;
        const a1x = p1.x + p1.nx * s * eIn, a1z = p1.z + p1.nz * s * eIn;
        const c0x = p0.x + p0.nx * s * eOut, c0z = p0.z + p0.nz * s * eOut;
        const c1x = p1.x + p1.nx * s * eOut, c1z = p1.z + p1.nz * s * eOut;
        const ey0 = y0 + 0.455, ey1 = y1 + 0.455;
        if (s > 0) pushQuadBuf(edgeLinePos, edgeLineNorm, null, [a0x, ey0, a0z], [a1x, ey1, a1z], [c1x, ey1, c1z], [c0x, ey0, c0z]);
        else pushQuadBuf(edgeLinePos, edgeLineNorm, null, [c0x, ey0, c0z], [c1x, ey1, c1z], [a1x, ey1, a1z], [a0x, ey0, a0z]);
      }
    }

    // End caps so median has zero hollow ends
    const first = pts[0], last = pts[pts.length - 1];
    const fy = sampler.getTerrainHeight(first.x, first.z) - getDepthAt(first.x, first.z);
    const ly = sampler.getTerrainHeight(last.x, last.z) - getDepthAt(last.x, last.z);
    pushQuadBuf(kerbPos, kerbNorm, kerbUv,
      [first.x - first.nx * medHW, fy + 0.16, first.z - first.nz * medHW],
      [first.x + first.nx * medHW, fy + 0.16, first.z + first.nz * medHW],
      [first.x + first.nx * medHW, fy + 0.62, first.z + first.nz * medHW],
      [first.x - first.nx * medHW, fy + 0.62, first.z - first.nz * medHW], 0, 1, 0, 1);
    pushQuadBuf(kerbPos, kerbNorm, kerbUv,
      [last.x + last.nx * medHW, ly + 0.16, last.z + last.nz * medHW],
      [last.x - last.nx * medHW, ly + 0.16, last.z - last.nz * medHW],
      [last.x - last.nx * medHW, ly + 0.62, last.z - last.nz * medHW],
      [last.x + last.nx * medHW, ly + 0.62, last.z + last.nz * medHW], 0, 1, 0, 1);

    g.add(buildBufMesh(kerbPos, kerbNorm, kerbUv, curbBwMat, `${name}-kerb`, true));
    g.add(buildBufMesh(capPos, capNorm, capUv, concreteMat, `${name}-cap`, true));
    void edgeLinePos; void edgeLineNorm;

    // Place decorative curved-top floral planters, dark-gold blocks, shrubs & white flowers,
    // and twin-arm curved PJU streetlamps along the continuous median.
    const rng = mulberry32(hashString(`ub-median-flora-${name}`));
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const depth = getDepthAt(p.x, p.z);
      const baseY = sampler.getTerrainHeight(p.x, p.z) - depth + 0.62;
      const segAng = -Math.atan2(p.tz, p.tx);

      // Leave clean space for twin-arm PJU streetlamps every ~24 m (every 8th station)
      if (i % 8 === 4 && i < pts.length - 3) {
        const lampGrp = new THREE.Group();
        lampGrp.position.set(p.x, baseY, p.z);
        lampGrp.rotation.y = segAng;
        addMesh(lampGrp, new THREE.BoxGeometry(0.42, 0.34, 0.42), concreteDarkMat, 0, 0.17, 0);
        addMesh(lampGrp, new THREE.CylinderGeometry(0.08, 0.13, 6.4, 8), slateSteelMat, 0, 3.35, 0);
        for (const side of [-1, 1]) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 5.7, 0),
            new THREE.Vector3(0, 6.65, side * 0.72),
            new THREE.Vector3(0, 6.75, side * 1.48)
          );
          const armGeo = new THREE.TubeGeometry(curve, 8, 0.055, 6, false);
          addMesh(lampGrp, armGeo, slateSteelMat, 0, 0, 0);
          addMesh(lampGrp, new THREE.BoxGeometry(0.38, 0.11, 0.62), slateSteelMat, 0, 6.74, side * 1.62);
          addMesh(lampGrp, new THREE.BoxGeometry(0.32, 0.07, 0.52), lampGlowMat, 0, 6.67, side * 1.62);
        }
        g.add(lampGrp);
        continue;
      }

      // Alternating curved-top salmon/green floral planter boxes & dark-gold square blocks
      if (i % 2 !== 0) continue;
      const isDarkBlock = (i / 2) % 3 === 0;
      const pGrp = new THREE.Group();
      pGrp.position.set(p.x, baseY, p.z);
      pGrp.rotation.y = segAng;
      if (isDarkBlock) {
        addMesh(pGrp, new THREE.BoxGeometry(0.95, 0.66, 0.86), darkGoldPlanterMat, 0, 0.33, 0);
        addMesh(pGrp, new THREE.BoxGeometry(0.78, 0.08, 0.70), planterSoilMat, 0, 0.63, 0);
      } else {
        const useGreen = isEast ? i % 4 === 1 : i % 2 === 0;
        const box = makeCurvedPlanterMesh(2.05, 0.82, 0.68, useGreen ? floralGreenMat : floralSalmonMat, darkGoldPlanterMat, planterSoilMat);
        pGrp.add(box);
      }
      // Lush green foliage + tiny crisp white flowers rising from planter
      const bushCount = isDarkBlock ? 2 : 3;
      for (let k = 0; k < bushCount; k++) {
        const lx = (k - (bushCount - 1) * 0.5) * 0.55;
        const bush = addMesh(pGrp, new THREE.IcosahedronGeometry(0.32 + rng() * 0.14, 1), k % 2 === 0 ? shrubGreenMat : shrubLightMat, lx, 0.78 + rng() * 0.14, (rng() - 0.5) * 0.12);
        bush.scale.set(1.15, 0.82, 0.92);
        if (rng() > 0.35) {
          addMesh(pGrp, new THREE.SphereGeometry(0.085, 6, 5), flowerWhiteMat, lx + (rng() - 0.5) * 0.25, 1.00 + rng() * 0.14, (rng() - 0.5) * 0.22);
        }
      }
      g.add(pGrp);
    }

    return g;
  };

  // Shared arc-length depth helper matching underpass-jenderal-soedirman.js exact cut contract
  function getDepthAt(x, z) {
    if (x < -1382 || x > -1228 || z < 134 || z > 210) return 0;
    let bestD2 = Infinity;
    let bestS = 0;
    for (let i = 0; i < UNDERPASS_TRENCH_SPINE.length - 1; i++) {
      const a = UNDERPASS_TRENCH_SPINE[i];
      const b = UNDERPASS_TRENCH_SPINE[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
      const px = a[0] + dx * t, pz = a[1] + dz * t;
      const d2 = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestS = UNDERPASS_CUM_DIST[i] + (UNDERPASS_CUM_DIST[i + 1] - UNDERPASS_CUM_DIST[i]) * t;
      }
    }
    if (bestD2 > 14.5 * 14.5) return 0;
    return underpassDepthAtArcS(bestS);
  }

  root.add(buildMedianRun('underpass-median-east', EAST_MEDIAN_SPINE, { isEast: true }));
  root.add(buildMedianRun('underpass-median-west', WEST_MEDIAN_SPINE, { isEast: false }));

  // =========================================================================
  // 3. UNDERPASS JENDERAL SOEDIRMAN (Exact OSM w749670387/w749670388 + 13 frames)
  // =========================================================================
  {
    const upGrp = new THREE.Group();
    upGrp.name = 'landmark-underpass-jenderal-soedirman';

    // Dense resampled spine for smooth curved retaining walls, coping, sidewalks & edge lines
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
    const lastSp = UNDERPASS_TRENCH_SPINE[UNDERPASS_TRENCH_SPINE.length - 1];
    samples.push({ x: lastSp[0], z: lastSp[1], s: UNDERPASS_TOTAL_S, depth: 0 });

    for (let i = 0; i < samples.length; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samples.length - 1, i + 1)];
      const dx = next.x - prev.x, dz = next.z - prev.z;
      const len = Math.hypot(dx, dz) || 1;
      samples[i].tx = dx / len;
      samples[i].tz = dz / len;
      samples[i].nx = -dz / len;
      samples[i].nz = dx / len;
      samples[i].groundY = sampler.getTerrainHeight(samples[i].x, samples[i].z);
    }

    const wallGreenPos = [], wallGreenNorm = [], wallGreenUv = [];
    const wallPlainPos = [], wallPlainNorm = [], wallPlainUv = [];
    const capPos = [], capNorm = [], capUv = [];
    const walkPos = [], walkNorm = [], walkUv = [];
    const kerbPos = [], kerbNorm = [], kerbUv = [];
    const outerEdgePos = [], outerEdgeNorm = [];

    const innerWallHW = 8.8;
    const outerWallHW = 9.95; // overlaps 9.2 m terrain cut
    const capOuterHW = 10.50;
    const walkInnerHW = 7.70;

    for (let i = 0; i < samples.length - 1; i++) {
      const p0 = samples[i];
      const p1 = samples[i + 1];
      const u0 = p0.s / 12.0;
      const u1 = p1.s / 12.0;
      const uk0 = p0.s / 2.4;
      const uk1 = p1.s / 2.4;
      const floor0 = p0.groundY - p0.depth;
      const floor1 = p1.groundY - p1.depth;
      // On east approach inner curve (side = -1, s < ~24 m), frame shows plain grey concrete wall!
      const isEastPlainInner = p0.s < 26;

      for (const side of [-1, 1]) {
        const g0 = sampler.getTerrainHeight(p0.x + p0.nx * side * outerWallHW, p0.z + p0.nz * side * outerWallHW);
        const g1 = sampler.getTerrainHeight(p1.x + p1.nx * side * outerWallHW, p1.z + p1.nz * side * outerWallHW);
        const top0 = Math.max(g0, p0.groundY) + 0.36;
        const top1 = Math.max(g1, p1.groundY) + 0.36;
        const bot0 = floor0 - 0.65;
        const bot1 = floor1 - 0.65;

        const ix0 = p0.x + p0.nx * side * innerWallHW, iz0 = p0.z + p0.nz * side * innerWallHW;
        const ix1 = p1.x + p1.nx * side * innerWallHW, iz1 = p1.z + p1.nz * side * innerWallHW;
        const ox0 = p0.x + p0.nx * side * capOuterHW, oz0 = p0.z + p0.nz * side * capOuterHW;
        const ox1 = p1.x + p1.nx * side * capOuterHW, oz1 = p1.z + p1.nz * side * capOuterHW;

        const usePlain = side < 0 && isEastPlainInner;
        const wp = usePlain ? wallPlainPos : wallGreenPos;
        const wn = usePlain ? wallPlainNorm : wallGreenNorm;
        const wu = usePlain ? wallPlainUv : wallGreenUv;

        if (side > 0) {
          pushQuadBuf(wp, wn, wu, [ix0, bot0, iz0], [ix1, bot1, iz1], [ix1, top1, iz1], [ix0, top0, iz0], u0, u1, 0, 1);
          pushQuadBuf(capPos, capNorm, capUv, [ix0, top0, iz0], [ix1, top1, iz1], [ox1, top1, oz1], [ox0, top0, oz0], u0, u1, 0, 1);
          pushQuadBuf(wallPlainPos, wallPlainNorm, wallPlainUv, [ox0, top0, oz0], [ox1, top1, oz1], [ox1, g1 - 1.2, oz1], [ox0, g0 - 1.2, oz0], u0, u1, 0, 1);
        } else {
          pushQuadBuf(wp, wn, wu, [ix1, bot1, iz1], [ix0, bot0, iz0], [ix0, top0, iz0], [ix1, top1, iz1], u0, u1, 0, 1);
          pushQuadBuf(capPos, capNorm, capUv, [ix1, top1, iz1], [ix0, top0, iz0], [ox0, top0, oz0], [ox1, top1, oz1], u0, u1, 0, 1);
          pushQuadBuf(wallPlainPos, wallPlainNorm, wallPlainUv, [ox1, top1, oz1], [ox0, top0, oz0], [ox0, g0 - 1.2, oz0], [ox1, g1 - 1.2, oz1], u0, u1, 0, 1);
        }

        // Dark grey paving-block sidewalk + black-white kerb face (underpass-trotoar-rambu-01.jpg)
        const wx0 = p0.x + p0.nx * side * walkInnerHW, wz0 = p0.z + p0.nz * side * walkInnerHW;
        const wx1 = p1.x + p1.nx * side * walkInnerHW, wz1 = p1.z + p1.nz * side * walkInnerHW;
        const wyTop0 = floor0 + 0.56, wyTop1 = floor1 + 0.56;
        const wyBot0 = floor0 + 0.08, wyBot1 = floor1 + 0.08;
        if (side > 0) {
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx0, wyTop0, wz0], [wx1, wyTop1, wz1], [ix1, wyTop1, iz1], [ix0, wyTop0, iz0], u0, u1, 0, 1);
          pushQuadBuf(kerbPos, kerbNorm, kerbUv, [wx0, wyBot0, wz0], [wx1, wyBot1, wz1], [wx1, wyTop1, wz1], [wx0, wyTop0, wz0], uk0, uk1, 0, 1);
        } else {
          pushQuadBuf(walkPos, walkNorm, walkUv, [wx1, wyTop1, wz1], [wx0, wyTop0, wz0], [ix0, wyTop0, iz0], [ix1, wyTop1, iz1], u0, u1, 0, 1);
          pushQuadBuf(kerbPos, kerbNorm, kerbUv, [wx1, wyBot1, wz1], [wx0, wyBot0, wz0], [wx0, wyTop0, wz0], [wx1, wyTop1, wz1], uk0, uk1, 0, 1);
        }

        // Solid white outer carriageway edge line (underpass-trotoar-rambu-01.jpg)
        const e0 = walkInnerHW - 0.18, e1 = walkInnerHW - 0.34;
        const ex0a = p0.x + p0.nx * side * e0, ez0a = p0.z + p0.nz * side * e0;
        const ex1a = p1.x + p1.nx * side * e0, ez1a = p1.z + p1.nz * side * e0;
        const ex0b = p0.x + p0.nx * side * e1, ez0b = p0.z + p0.nz * side * e1;
        const ex1b = p1.x + p1.nx * side * e1, ez1b = p1.z + p1.nz * side * e1;
        const ey0 = floor0 + 0.455, ey1 = floor1 + 0.455;
        if (side > 0) pushQuadBuf(outerEdgePos, outerEdgeNorm, null, [ex0b, ey0, ez0b], [ex1b, ey1, ez1b], [ex1a, ey1, ez1a], [ex0a, ey0, ez0a]);
        else pushQuadBuf(outerEdgePos, outerEdgeNorm, null, [ex0a, ey0, ez0a], [ex1a, ey1, ez1a], [ex1b, ey1, ez1b], [ex0b, ey0, ez0b]);
      }
    }

    upGrp.add(buildBufMesh(wallGreenPos, wallGreenNorm, wallGreenUv, wallBandMat, 'underpass-retaining-walls-green', true));
    upGrp.add(buildBufMesh(wallPlainPos, wallPlainNorm, wallPlainUv, innerPlainWallMat, 'underpass-retaining-walls-plain', true));
    upGrp.add(buildBufMesh(capPos, capNorm, capUv, concreteLightMat, 'underpass-top-coping', true));
    upGrp.add(buildBufMesh(walkPos, walkNorm, walkUv, sidewalkMat, 'underpass-sunken-walkways', true));
    upGrp.add(buildBufMesh(kerbPos, kerbNorm, kerbUv, curbBwMat, 'underpass-outer-kerb', true));
    void outerEdgePos; void outerEdgeNorm;

    // Alternating Soedirman gold bust relief panels & terracotta tree-of-life lattice panels
    // mounted flush along BOTH retaining walls (matching underpass-relief-soedirman-01.jpg & dinding-timur-01.jpg!)
    // Also includes utility hatches on paving-block sidewalk and verified road signs:
    //   - Yellow diamond steep-grade sign (west curve)
    //   - Yellow-black chevron curve arrows (west curve & east curve apex)
    //   - Red-circle "S" Dilarang Berhenti signs (east & west outer approaches)
    const signGrp = new THREE.Group();
    signGrp.name = 'underpass-verified-road-signs';

    for (let i = 1; i < samples.length - 1; i++) {
      const p = samples[i];
      const segAng = -Math.atan2(p.tz, p.tx);
      const wallH = p.depth + 0.36;
      const isEastPlain = p.s < 26;
      const isInsideBox = p.s > UNDERPASS_EAST_PORTAL_S + 0.8 && p.s < UNDERPASS_WEST_PORTAL_S - 0.8;

      if (p.depth >= 2.2) {
        const panelH = Math.min(2.35, Math.max(1.1, wallH * 0.42));
        const panelW = 3.65;
        const midY = (p.groundY - p.depth) + Math.min(wallH * 0.50, 2.75);

        for (const side of [-1, 1]) {
          if (side < 0 && isEastPlain) continue;
          const isPortrait = ((i + (side > 0 ? 0 : 1)) % 2) === 0;
          const px = p.x + p.nx * side * (innerWallHW - 0.14);
          const pz = p.z + p.nz * side * (innerWallHW - 0.14);
          const mat = isPortrait ? soedirmanMat : treeLifeMat;
          const panel = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), mat);
          panel.position.set(px, midY, pz);
          // Orient panel front toward carriageway centerline
          panel.rotation.y = Math.atan2(-p.nx * side, -p.nz * side);
          panel.receiveShadow = true;
          upGrp.add(panel);

          // Utility hatch cover flush in sidewalk every 4th station (underpass-trotoar-rambu-01.jpg)
          if (!isInsideBox && i % 4 === 0 && side > 0) {
            const hx = p.x + p.nx * side * 8.2;
            const hz = p.z + p.nz * side * 8.2;
            addMesh(upGrp, new THREE.BoxGeometry(0.95, 0.04, 0.72), concreteLightMat, hx, p.groundY - p.depth + 0.58, hz, 0, segAng, 0);
          }
        }
      }

      // Verified Chevron Curve Signs (>) along SOUTH/SW OUTER concave curve walls (side = -1):
      // pembatas-tengah-02.jpg (east curve apex) & underpass-tikungan-barat-01.jpg (west curve).
      const onWestCurve = p.s > UNDERPASS_WEST_PORTAL_S + 8 && p.s < UNDERPASS_WEST_PORTAL_S + 34;
      const onEastApex = p.s > UNDERPASS_EAST_PORTAL_S - 46 && p.s < UNDERPASS_EAST_PORTAL_S - 18;
      if (!isInsideBox && (onWestCurve || onEastApex) && i % 2 === 0) {
        const side = -1; // true SOUTH/SW outer concave wall (tx<0 => (-tz,tx) points north!)
        const sx = p.x + p.nx * side * (walkInnerHW + 0.45);
        const sz = p.z + p.nz * side * (walkInnerHW + 0.45);
        const sy = p.groundY - p.depth + 0.56;
        const chGrp = new THREE.Group();
        chGrp.name = onEastApex ? 'sign-chevron-east' : 'sign-chevron-west';
        chGrp.position.set(sx, sy, sz);
        // Face approaching traffic
        chGrp.rotation.y = Math.atan2(-p.tx, -p.tz);
        addMesh(chGrp, new THREE.CylinderGeometry(0.06, 0.07, 2.45, 6), slateSteelMat, 0, 1.22, 0);
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.08, 0.07), [slateSteelMat, slateSteelMat, slateSteelMat, slateSteelMat, chevronMat, slateSteelMat]);
        board.position.set(0, 2.38, 0);
        board.castShadow = true;
        chGrp.add(board);
        signGrp.add(chGrp);
      }
    }

    // Verified Yellow Diamond Steep-Grade Warning Sign on WEST outer SW curve (side = -1)
    // (underpass-tikungan-barat-01.jpg & underpass-trotoar-rambu-01.jpg)
    {
      const idx = samples.findIndex((p) => p.s >= UNDERPASS_WEST_PORTAL_S + 6);
      if (idx > 0) {
        const p = samples[idx];
        const side = -1;
        const sx = p.x + p.nx * side * (walkInnerHW + 0.48);
        const sz = p.z + p.nz * side * (walkInnerHW + 0.48);
        const sy = p.groundY - p.depth + 0.56;
        const sg = new THREE.Group();
        sg.name = 'sign-steep-grade-west';
        sg.position.set(sx, sy, sz);
        sg.rotation.y = Math.atan2(-p.tx, -p.tz);
        addMesh(sg, new THREE.CylinderGeometry(0.06, 0.075, 2.95, 6), slateSteelMat, 0, 1.48, 0);
        const plate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 0.07), [slateSteelMat, slateSteelMat, slateSteelMat, slateSteelMat, steepGradeMat, slateSteelMat]);
        plate.position.set(0, 2.86, 0);
        plate.rotation.z = Math.PI / 4;
        sg.add(plate);
        signGrp.add(sg);
      }
    }

    // Verified Red-Circle "S" Dilarang Berhenti signs:
    //   - East approach: SOUTH outer side (side = -1), facing inbound traffic (-tx, -tz)
    //   - West approach: NORTH outer side (side = +1), facing outbound traffic (+tx, +tz)
    // (underpass-portal-tinggi-timur-01.jpg & underpass-rambu-barat-01.jpg)
    const placeNoStopSign = (name, sampleS, side, faceSign) => {
      const p = samples.find((pt) => pt.s >= sampleS);
      if (!p) return;
      const sx = p.x + p.nx * side * (walkInnerHW + 0.48);
      const sz = p.z + p.nz * side * (walkInnerHW + 0.48);
      const sy = p.groundY - p.depth + 0.56;
      const sg = new THREE.Group();
      sg.name = name;
      sg.position.set(sx, sy, sz);
      sg.rotation.y = Math.atan2(p.tx * faceSign, p.tz * faceSign);
      addMesh(sg, new THREE.CylinderGeometry(0.06, 0.07, 2.85, 6), slateSteelMat, 0, 1.42, 0);
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), noStopMat);
      disc.position.set(0, 2.75, 0.05);
      sg.add(disc);
      addMesh(sg, new THREE.CylinderGeometry(0.55, 0.55, 0.055, 20), concreteLightMat, 0, 2.75, 0, Math.PI / 2, 0, 0);
      signGrp.add(sg);
    };
    placeNoStopSign('sign-no-stop-east', 22, -1, -1);
    placeNoStopSign('sign-no-stop-west', UNDERPASS_WEST_PORTAL_S + 26, 1, 1);

    upGrp.add(signGrp);

    // Concrete Box Tunnel + East & West Portals (exact lettering, plaques, SBSN, T, utility box, picket fence, drains)
    {
      const ep = UNDERPASS_TRENCH_SPINE[4];
      const wp = UNDERPASS_TRENCH_SPINE[6];
      const bx = (ep[0] + wp[0]) * 0.5;
      const bz = (ep[1] + wp[1]) * 0.5;
      const boxLen = Math.hypot(wp[0] - ep[0], wp[1] - ep[1]) + 1.8;
      const boxAng = -Math.atan2(wp[1] - ep[1], wp[0] - ep[0]);
      const boxGroundY = sampler.getTerrainHeight(bx, bz);
      const { deckTop, deckThickness } = UNDERPASS_LEVELS;

      const boxGrp = new THREE.Group();
      boxGrp.name = 'underpass-concrete-box-and-rail-bridge';
      boxGrp.position.set(bx, boxGroundY, bz);
      boxGrp.rotation.y = boxAng;

      // Top concrete bridge deck slab supporting active Cirebon-Kroya rails
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, deckThickness, 21.0), concreteMat, 0, deckTop - deckThickness / 2, 0);
      // Side walls & central concrete divider pier (with black-white kerb base)
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, 6.2, 1.35), concreteDarkMat, 0, -3.1, -9.6);
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen, 6.2, 1.35), concreteDarkMat, 0, -3.1, 9.6);
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen - 0.8, 5.2, 1.04), portalGreyMat, 0, -3.45, 0);
      addMesh(boxGrp, new THREE.BoxGeometry(boxLen - 0.6, 0.34, 1.24), curbBwMat, 0, -5.56, 0);

      // Overhead steel vertical-picket railway safety railings along top of both portals (underpass-plakat-portal-timur-01.jpg)
      for (const railX of [-9.4, 9.4]) {
        addMesh(boxGrp, new THREE.BoxGeometry(0.14, 0.10, 21.2), slateSteelMat, railX, 1.86 + 1.15, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(0.14, 0.08, 21.2), slateSteelMat, railX, 1.86 + 0.18, 0);
        for (let pz = -10.4; pz <= 10.4; pz += 0.65) {
          addMesh(boxGrp, new THREE.BoxGeometry(0.06, 1.15, 0.06), slateSteelMat, railX, 1.86 + 0.58, pz);
        }
      }

      // Warm LED tunnel ceiling light bars (dim in daytime, glowing softly at night)
      for (const czOff of [-4.4, 4.4]) {
        for (const cxOff of [-7.0, 0.0, 7.0]) {
          addMesh(boxGrp, new THREE.BoxGeometry(3.4, 0.12, 0.42), lampGlowMat, cxOff, -0.92, czOff);
        }
      }

      // Transverse iron drainage grates across BOTH tunnel mouths (underpass-terowongan-dalam-01.jpg)
      for (const endSign of [-1, 1]) {
        const px = endSign * (boxLen * 0.5);
        addMesh(boxGrp, new THREE.BoxGeometry(0.55, 0.06, 14.8), ironGrateMat, px + endSign * 0.45, -5.62, 0);

        // Weathered medium-dark grey portal fascia beam & side pilasters
        addMesh(boxGrp, new THREE.BoxGeometry(1.15, 2.95, 21.4), portalGreyMat, px, 0.38, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(1.30, 0.22, 21.6), concreteLightMat, px, 1.86, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(1.25, 6.4, 1.45), portalGreyMat, px, -3.05, -9.6);
        addMesh(boxGrp, new THREE.BoxGeometry(1.25, 6.4, 1.45), portalGreyMat, px, -3.05, 9.6);

        // Raised 3D channel lettering "UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO"
        // (pale weathered white-silver face with red-orange side trim per Apr 2026 frames!)
        const signMesh = make3DChannelSign('UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO', 0.44, 0.16, portalLetterFrontMat, portalLetterEdgeMat);
        signMesh.name = endSign > 0 ? 'underpass-portal-name-sign-west' : 'underpass-portal-name-sign-east';
        signMesh.position.set(px + endSign * 0.62, 0.68, 0);
        signMesh.rotation.y = endSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        boxGrp.add(signMesh);

        // Official square plaques beneath lettering:
        //   West mouth (endSign=+1): 4 clear plaques (Kemenhub, Kemenkeu, Bappenas, Banyumas)
        //   East mouth (endSign=-1): 3 clear plaques + faded right bay (matches frame!)
        const plaques = endSign > 0
          ? [[-4.8, plaqueHubMat], [-1.7, plaqueKeuMat], [1.7, plaqueBappMat], [4.8, plaqueBmsMat]]
          : [[-4.4, plaqueHubMat], [-1.4, plaqueKeuMat], [1.6, plaqueBappMat]];
        for (const [pz, pMat] of plaques) {
          const pMesh = addMesh(boxGrp, new THREE.BoxGeometry(0.14, 1.02, 1.02), [pMat, pMat, concreteLightMat, concreteLightMat, concreteLightMat, concreteLightMat], px + endSign * 0.64, -0.34, pz, 0, 0, 0, 'underpass-portal-emblem');
          pMesh.rotation.y = 0;
        }

        // Central pier details: small SBSN plaque, "T" logo plaque & electrical meter box
        const pierSign = addMesh(boxGrp, new THREE.BoxGeometry(0.10, 0.44, 0.54), [sbsnMat, sbsnMat, concreteLightMat, concreteLightMat, concreteLightMat, concreteLightMat], px + endSign * 0.60, -1.25, 0);
        const tLogo = addMesh(boxGrp, new THREE.BoxGeometry(0.10, 0.50, 0.50), [logoTMat, logoTMat, concreteLightMat, concreteLightMat, concreteLightMat, concreteLightMat], px + endSign * 0.60, -1.85, 0);
        void pierSign; void tLogo;
        // Utility electrical box + white conduit on central pier face (underpass-terowongan-dalam-01.jpg)
        addMesh(boxGrp, new THREE.BoxGeometry(0.38, 0.72, 0.52), concreteLightMat, px + endSign * 0.72, -3.75, 0);
        addMesh(boxGrp, new THREE.BoxGeometry(0.08, 1.35, 0.08), whiteSignMat, px + endSign * 0.64, -2.95, -0.22);
      }

      upGrp.add(boxGrp);
    }

    // East Approach Slim Dark-Steel Height-Limiter Portal Frame (matching underpass-portal-tinggi-timur-01.jpg
    // & user ref image 2): spans the INBOUND carriageway ONLY (left column outer verge, right column in median!).
    // Hanging circular sign kept clean neutral (digits unreadable in video -> UNKNOWN, never invented).
    {
      const ePts = samplePolylinePoints(EAST_MEDIAN_SPINE, 3.0);
      const pIdx = Math.min(ePts.length - 4, 8); // ~24 m south of splitter island, matching video opening
      const p = ePts[pIdx];
      const depth = getDepthAt(p.x, p.z);
      const baseY = sampler.getTerrainHeight(p.x, p.z) - depth + 0.34;
      const gAng = -Math.atan2(p.tz, p.tx);
      const gGrp = new THREE.Group();
      gGrp.name = 'underpass-height-gantry-east';
      gGrp.position.set(p.x, baseY, p.z);
      gGrp.rotation.y = gAng;

      const clearH = 4.35;
      // Local +Z = (-tz, tx) points WEST (outbound w749670390); -Z points EAST (inbound w749670389).
      const laneSpan = -7.4; // from median (z=0) across EAST inbound lane (matches underpass-portal-tinggi-timur-01.jpg)
      // Lower yellow-black banded steel columns + slim dark-brown/black upper frame
      for (const zOff of [0, laneSpan]) {
        for (let b = 0; b < 5; b++) {
          const isBand = b < 2;
          addMesh(
            gGrp,
            new THREE.BoxGeometry(0.24, clearH / 5 + 0.14, 0.24),
            isBand ? (b % 2 === 0 ? wornYellowMat : darkPortalFrameMat) : darkPortalFrameMat,
            0,
            (b + 0.5) * (clearH / 5) + 0.25,
            zOff
          );
        }
      }
      // Slim dark-steel horizontal crossbar spanning the inbound lane
      addMesh(gGrp, new THREE.BoxGeometry(0.22, 0.22, laneSpan + 0.35), darkPortalFrameMat, 0, clearH + 0.45, laneSpan * 0.5);
      // Hanging double-sided round red-bordered white disc (digits UNKNOWN in video 00:00-00:53 -> no fake text!)
      const hDisc = addMesh(gGrp, new THREE.CylinderGeometry(0.46, 0.46, 0.08, 24), whiteSignMat, 0, clearH - 0.08, laneSpan * 0.5, 0, 0, Math.PI / 2, 'underpass-height-sign-east');
      addMesh(gGrp, new THREE.TorusGeometry(0.41, 0.065, 8, 24), redSignRimMat, -0.05, clearH - 0.08, laneSpan * 0.5, 0, Math.PI / 2, 0);
      addMesh(gGrp, new THREE.TorusGeometry(0.41, 0.065, 8, 24), redSignRimMat, 0.05, clearH - 0.08, laneSpan * 0.5, 0, Math.PI / 2, 0);
      addMesh(gGrp, new THREE.BoxGeometry(0.06, 0.46, 0.06), darkPortalFrameMat, 0, clearH + 0.22, laneSpan * 0.5);
      void hDisc;

      upGrp.add(gGrp);
    }

    root.add(upGrp);
  }

  function setDuskGlow(intensity) {
    const t = clamp(intensity || 0, 0, 1);
    lampGlowMat.emissiveIntensity = 0.22 + t * 1.15;
  }

  return { group: root, setDuskGlow };
}

/**
 * Single-line mount helper called from src/main.js.
 * Replaces legacy Tugu Gada Rujak Polo & Underpass Jenderal Soedirman inside
 * pwtBaratLandmarkRig so ZERO duplicate/overlapping geometry remains, without
 * editing purwokerto-barat-landmarks.js (safe alongside concurrent Stasiun edits).
 */
export function mountUnderpassBundaranLandmark(pwtBaratLandmarkRig, pbPayload, sampler, textures) {
  if (!pwtBaratLandmarkRig?.group) return null;
  for (const oldName of ['landmark-tugu-gada-rujak-polo', 'landmark-underpass-jenderal-soedirman']) {
    const oldObj = pwtBaratLandmarkRig.group.getObjectByName(oldName);
    if (oldObj) {
      oldObj.traverse((child) => {
        if (child.isMesh && child.geometry) child.geometry.dispose();
      });
      oldObj.parent?.remove(oldObj);
    }
  }
  const rig = buildUnderpassBundaranLandmarks(pbPayload, sampler, textures);
  pwtBaratLandmarkRig.group.add(rig.group);
  const prevGlow = pwtBaratLandmarkRig.setDuskGlow;
  pwtBaratLandmarkRig.setDuskGlow = (intensity) => {
    if (typeof prevGlow === 'function') prevGlow(intensity);
    rig.setDuskGlow(intensity);
  };
  return rig;
}
