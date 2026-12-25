import * as THREE from 'three';
import { HARDWARE_PROFILE } from '../config.js';
import { clamp, hashString, mulberry32 } from '../core/math.js';

/**
 * Procedural texture & spatially chunked volumetric building extrusion engine
 * for PurwokertoSim.
 *
 * Uses neutral greyscale/white repeating CanvasTextures multiplied by compact
 * per-building Uint8 normalized vertex colors with baked ground-contact AO so
 * ALL ~85,251 real OSM buildings render across all 6 regions with rich
 * Indonesian architectural variety and minimal GPU draw calls on iGPU hardware.
 *
 * ZERO Math.random, ZERO external PNGs, ZERO shader-patch hooks.
 */

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isSRGB = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures() {
  // --- 1. Neutral greyscale/white textures for vertex-colored building chunks ---

  // Neutral residential stucco with 3 floors of high-contrast recessed windows & sills
  const makeWallResNeutral = () => {
    const rng = mulberry32(hashString('wall-res-neutral-v3'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#f8f7f3';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle plaster grain
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,40,40,0.04)';
      ctx.fillRect(rng() * 256, rng() * 256, 3 + rng() * 5, 3 + rng() * 5);
    }
    const floors = 3;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // Floor band ledge & crisp under-ledge drop shadow
      ctx.fillStyle = '#e5e3dc';
      ctx.fillRect(0, y0, 256, 6);
      ctx.fillStyle = 'rgba(22,26,32,0.18)';
      ctx.fillRect(0, y0 + 6, 256, 7);

      const bays = 4;
      const bw = 256 / bays;
      for (let b = 0; b < bays; b++) {
        const wx = b * bw + 14;
        const wy = y0 + 21;
        const ww = bw - 28;
        const wh = fh - 38;
        // Deep lintel drop-shadow reveal above window
        ctx.fillStyle = '#1b2833';
        ctx.fillRect(wx - 3, wy - 4, ww + 6, wh + 6);
        // Deep cerulean-navy reflective glazing
        ctx.fillStyle = rng() > 0.65 ? '#315d7a' : '#24465e';
        ctx.fillRect(wx, wy, ww, wh);
        // Diagonal sky specular glint
        ctx.fillStyle = 'rgba(225,244,255,0.34)';
        ctx.beginPath();
        ctx.moveTo(wx + 2, wy + wh - 2);
        ctx.lineTo(wx + ww * 0.42, wy + 2);
        ctx.lineTo(wx + ww * 0.68, wy + 2);
        ctx.lineTo(wx + ww * 0.24, wy + wh - 2);
        ctx.closePath();
        ctx.fill();
        // Crisp bright mullions & thick window sill
        ctx.fillStyle = '#f5f3ee';
        ctx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        ctx.fillRect(wx, wy + wh * 0.46, ww, 2.2);
        ctx.fillRect(wx - 4, wy + wh, ww + 8, 5);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // Neutral commercial / ruko / office facade with continuous cerulean curtain glazing
  const makeWallCommNeutral = () => {
    const rng = mulberry32(hashString('wall-comm-neutral-v3'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, 256, 256);
    const floors = 4;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      ctx.fillStyle = 'rgba(20,28,38,0.22)';
      ctx.fillRect(0, y0, 256, 6);
      const cols = 6;
      const cw = 256 / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 4;
        const w = cw - 8;
        const h = f === floors - 1 ? fh - 15 : fh - 20;
        const y = y0 + (f === floors - 1 ? 9 : 11);
        // Deep shadow reveal
        ctx.fillStyle = '#182b3a';
        ctx.fillRect(x - 1.5, y - 2.5, w + 3, h + 4);
        // Cerulean-navy reflective curtain glass
        ctx.fillStyle = rng() > 0.45 ? '#315d7a' : '#24465e';
        ctx.fillRect(x, y, w, h);
        // Crisp diagonal sky reflection band
        ctx.fillStyle = 'rgba(225,244,255,0.34)';
        ctx.beginPath();
        ctx.moveTo(x + 1, y + h - 1);
        ctx.lineTo(x + w * 0.48, y + 1);
        ctx.lineTo(x + w * 0.78, y + 1);
        ctx.lineTo(x + w * 0.30, y + h - 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#f5f3ee';
      ctx.fillRect(0, y0 + fh - 6, 256, 6);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // Neutral civic / institutional facade with crisp pilasters & reflective bays
  const makeWallCivicNeutral = () => {
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#f8f6f0';
    ctx.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 3; f++) {
      const y0 = f * (256 / 3);
      ctx.fillStyle = '#e5e2d8';
      ctx.fillRect(0, y0, 256, 7);
      ctx.fillStyle = 'rgba(24,28,34,0.16)';
      ctx.fillRect(0, y0 + 7, 256, 6);
      for (let c = 0; c < 4; c++) {
        const x = c * 64 + 16;
        // Pilaster
        ctx.fillStyle = '#f0ede4';
        ctx.fillRect(x - 9, y0 + 7, 6, 77);
        // Deep lintel & recessed window bay
        ctx.fillStyle = '#1b2a36';
        ctx.fillRect(x - 2, y0 + 14, 36, 58);
        ctx.fillStyle = '#2d5773';
        ctx.fillRect(x + 1, y0 + 18, 30, 52);
        // Diagonal glint
        ctx.fillStyle = 'rgba(225,244,255,0.32)';
        ctx.beginPath();
        ctx.moveTo(x + 3, y0 + 68);
        ctx.lineTo(x + 14, y0 + 20);
        ctx.lineTo(x + 22, y0 + 20);
        ctx.lineTo(x + 11, y0 + 68);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5f3ee';
        ctx.fillRect(x + 15, y0 + 18, 2.5, 52);
        ctx.fillRect(x - 3, y0 + 70, 38, 4.5);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // Neutral genteng clay/concrete tile texture (multiplies with roof vertex color)
  const makeRoofTileNeutral = () => {
    const rng = mulberry32(hashString('roof-tile-neutral-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#e6e6e6';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 16;
    const cols = 12;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Horizontal overlap shadow line under each genteng course
      ctx.fillStyle = '#9e9e9e';
      ctx.fillRect(0, y + rh - 3.5, 256, 3.5);
      for (let c = 0; c < cols; c++) {
        const x = (c * cw + (r % 2 === 0 ? 0 : cw * 0.5)) % 256;
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? '#ffffff' : shade < 0.28 ? '#b5b5b5' : '#e0e0e0';
        ctx.globalAlpha = 0.34;
        ctx.fillRect(x, y, cw - 1, rh - 2.5);
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = '#929292';
        ctx.fillRect(x, y, 1.8, rh);
      }
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 1, 1);
  };

  // Neutral corrugated zinc / spandek / metal rib roof texture
  const makeRoofRibNeutral = () => {
    const rng = mulberry32(hashString('roof-rib-neutral-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#e2e2e2';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = '#a4a4a4';
      ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = '#f8f8f8';
      ctx.fillRect(x + 3, 0, 2, 256);
    }
    // Subtle weathering seam & panel overlap
    ctx.fillStyle = 'rgba(60,60,60,0.16)';
    ctx.fillRect(0, 126, 256, 3);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,30,30,0.06)';
      ctx.fillRect(rng() * 256, rng() * 256, 4, 8);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // Neutral weathered concrete flat roof deck texture
  const makeRoofDeckNeutral = () => {
    const rng = mulberry32(hashString('roof-deck-neutral-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#e0e0de';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(72,72,70,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 750; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(36,36,34,0.09)';
      ctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 5, 4 + rng() * 5);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // --- 2. Ground, paving, asphalt, and natural slate-teal river water ---

  // Sunlit emerald tropical lawn texture (matches bright Mode Cerah parity)
  const makeGrass = () => {
    const rng = mulberry32(hashString('alun-grass-v3'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#529b34';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = rng();
      ctx.fillStyle = r > 0.62 ? '#62ad3f' : r < 0.32 ? '#42842a' : '#529b34';
      ctx.globalAlpha = 0.36;
      ctx.fillRect(x, y, 3 + rng() * 6, 3 + rng() * 6);
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 6, 6);
  };

  // Plaza paving block grid
  const makePaving = () => {
    const rng = mulberry32(hashString('paving-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#bfb8a8';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.08)' : 'rgba(60,55,48,0.08)';
        ctx.fillRect(x, y, 32, 32);
      }
    }
    ctx.strokeStyle = 'rgba(72,66,58,0.26)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    return finalizeTexture(canvas, 8, 8);
  };

  // Dark asphalt with fine aggregate noise
  const makeAsphalt = () => {
    const rng = mulberry32(hashString('asphalt-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#363b41';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle wheel track bands along V
    ctx.fillStyle = 'rgba(18,20,24,0.16)';
    ctx.fillRect(46, 0, 38, 256);
    ctx.fillRect(172, 0, 38, 256);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.13)';
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // Natural dark slate-teal tropical river water with organic flow streaks
  const makeRiverWater = () => {
    const rng = mulberry32(hashString('river-water-v2'));
    const { canvas, ctx } = makeCanvas(256);
    // Cross-channel gradient: slightly lighter olive-teal banks -> deep slate-teal center
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, '#2c524d');
    grad.addColorStop(0.22, '#224646');
    grad.addColorStop(0.5, '#1b3d40');
    grad.addColorStop(0.78, '#224646');
    grad.addColorStop(1.0, '#2c524d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle longitudinal current streaks & soft ripples (seamless along V)
    for (let i = 0; i < 420; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const w = 1.5 + rng() * 4.5;
      const h = 14 + rng() * 42;
      const bright = rng() > 0.52;
      ctx.fillStyle = bright ? 'rgba(92, 134, 128, 0.14)' : 'rgba(14, 32, 34, 0.22)';
      ctx.fillRect(x, y, w, h);
      if (y + h > 256) {
        ctx.fillRect(x, y - 256, w, h);
      }
    }
    // Fine shore darkening edges
    ctx.fillStyle = 'rgba(16, 30, 28, 0.34)';
    ctx.fillRect(0, 0, 10, 256);
    ctx.fillRect(246, 0, 10, 256);
    return finalizeTexture(canvas, 1, 1);
  };

  // --- 3. Backwards-compatible colored aliases for Tier A landmarks ---
  const makeGentengColored = (baseHex, darkHex, hiHex, seed) => {
    const rng = mulberry32(hashString(seed));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    const rows = 16;
    const cols = 12;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, y + rh - 3.5, 256, 3.5);
      for (let c = 0; c < cols; c++) {
        const x = (c * cw + (r % 2 === 0 ? 0 : cw * 0.5)) % 256;
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? hiHex : shade < 0.25 ? darkHex : baseHex;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x, y, cw - 1, rh - 2);
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = darkHex;
        ctx.fillRect(x, y, 1.5, rh);
      }
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 1, 1);
  };

  const makeConcreteFlatDeck = () => {
    const rng = mulberry32(hashString('roof-flat-concrete-v2'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#92948f';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(54,54,50,0.28)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(32,32,28,0.08)';
      ctx.fillRect(rng() * 256, rng() * 256, 5, 5);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  const wallResNeutral = makeWallResNeutral();
  const wallCommNeutral = makeWallCommNeutral();
  const wallCivicNeutral = makeWallCivicNeutral();
  const roofTileNeutral = makeRoofTileNeutral();
  const roofRibNeutral = makeRoofRibNeutral();
  const roofDeckNeutral = makeRoofDeckNeutral();
  const grass = makeGrass();
  const paving = makePaving();
  const asphalt = makeAsphalt();
  const riverWater = makeRiverWater();

  return {
    // Primary neutral textures (for vertex-colored chunked buildings)
    wallResNeutral,
    wallCommNeutral,
    wallCivicNeutral,
    roofTileNeutral,
    roofRibNeutral,
    roofDeckNeutral,
    // Ground / street / water textures
    grass,
    paving,
    asphalt,
    riverWater,
    // Backwards-compatible aliases used by handcrafted Tier A landmarks
    roofTerracotta: [
      makeGentengColored('#b55436', '#7a331e', '#cc6b4b', 'roof-0'),
      makeGentengColored('#98452c', '#632b1a', '#b05b40', 'roof-1'),
      makeGentengColored('#6e4434', '#46291e', '#865846', 'roof-2'),
    ],
    roofFlat: makeConcreteFlatDeck(),
    roofMetal: roofRibNeutral,
    wallRes: [wallResNeutral, wallResNeutral],
    wallComm: wallCommNeutral,
    wallCivic: wallCivicNeutral,
    wallInd: roofRibNeutral,
  };
}

// --- Precomputed linear color palettes (converted once via THREE.Color) ---

const _tmpCol = new THREE.Color();

function toLinearRGB(hex) {
  _tmpCol.set(hex);
  return [_tmpCol.r, _tmpCol.g, _tmpCol.b];
}

// 7 sunlit Indonesian stucco/plaster wall tones + commercial tints
const WALL_PALETTE = [
  toLinearRGB('#f2ece0'),
  toLinearRGB('#ebdcbe'),
  toLinearRGB('#dce4eb'),
  toLinearRGB('#cfe0d0'),
  toLinearRGB('#c9dce9'),
  toLinearRGB('#e2bba4'),
  toLinearRGB('#e6e2d8'),
];

const COMM_WALL_PALETTE = [
  toLinearRGB('#f2f5f6'),
  toLinearRGB('#c2d3de'),
  toLinearRGB('#ece4d3'),
  toLinearRGB('#9aafc3'),
];

const CIVIC_WALL_PALETTE = [
  toLinearRGB('#f5f1e6'),
  toLinearRGB('#ece4d0'),
  toLinearRGB('#e2e8ec'),
];

// 7 crisp Indonesian roof mixes tuned for bright AgX sunlight:
const ROOF_TERRACOTTA = [
  toLinearRGB('#dc8058'),
  toLinearRGB('#b85338'),
  toLinearRGB('#a04632'),
  toLinearRGB('#ce6c42'),
];
const ROOF_ESPRESSO = [
  toLinearRGB('#694734'),
  toLinearRGB('#7a543d'),
];
const ROOF_CHARCOAL = [
  toLinearRGB('#4f5660'),
  toLinearRGB('#67707a'),
];
const ROOF_ZINC = [
  toLinearRGB('#94a0aa'),
  toLinearRGB('#7e8992'),
];
const ROOF_SAGE_METAL = [
  toLinearRGB('#3d7360'),
  toLinearRGB('#396d7d'),
];
const ROOF_CONCRETE = [
  toLinearRGB('#9ea3a6'),
  toLinearRGB('#898e92'),
];

function packU8(v) {
  const n = Math.round(v * 255);
  return n < 0 ? 0 : n > 255 ? 255 : n;
}

function packI8(v) {
  const n = Math.round(v * 127);
  return n < -127 ? -127 : n > 127 ? 127 : n;
}

function makeBucket() {
  return { pos: [], norm: [], col: [], uv: [] };
}

function signedAreaXZ(ring) {
  const n = Math.floor(ring.length / 2);
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area2 += ring[i * 2] * ring[j * 2 + 1] - ring[j * 2] * ring[i * 2 + 1];
  }
  return area2 * 0.5;
}

/**
 * Normalize ring winding so signedAreaXZ < 0 (CCW looking down +Y -> -Y),
 * ensuring all extruded wall and roof normals point strictly outward/upward.
 */
function ensureOutwardRing(ring) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return null;
  if (signedAreaXZ(ring) <= 0) return ring;
  const out = new Array(n * 2);
  for (let i = 0; i < n; i++) {
    const src = (n - 1 - i) * 2;
    out[i * 2] = ring[src];
    out[i * 2 + 1] = ring[src + 1];
  }
  return out;
}

/**
 * Mitered polygon ring offset for signedAreaXZ < 0 (outward normal = (-dz, dx)/len).
 * Positive dist expands outward (eaves/cornices), negative dist insets inward (upper shaft).
 */
function offsetRing(ring, dist) {
  const n = Math.floor(ring.length / 2);
  if (n < 3 || Math.abs(dist) < 1e-4) return ring;

  // Compute centroid fallback in case of degenerate geometry
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < n; i++) {
    cx += ring[i * 2];
    cz += ring[i * 2 + 1];
  }
  cx /= n;
  cz /= n;

  const out = new Array(n * 2);
  for (let i = 0; i < n; i++) {
    const prev = (i + n - 1) % n;
    const next = (i + 1) % n;
    const px = ring[i * 2];
    const pz = ring[i * 2 + 1];

    const e0x = px - ring[prev * 2];
    const e0z = pz - ring[prev * 2 + 1];
    const l0 = Math.hypot(e0x, e0z);
    const e1x = ring[next * 2] - px;
    const e1z = ring[next * 2 + 1] - pz;
    const l1 = Math.hypot(e1x, e1z);

    if (l0 < 0.05 || l1 < 0.05) {
      out[i * 2] = px;
      out[i * 2 + 1] = pz;
      continue;
    }
    const n0x = -e0z / l0;
    const n0z = e0x / l0;
    const n1x = -e1z / l1;
    const n1z = e1x / l1;

    let bx = n0x + n1x;
    let bz = n0z + n1z;
    const bLen = Math.hypot(bx, bz);
    if (bLen < 0.1) {
      out[i * 2] = px + n0x * dist;
      out[i * 2 + 1] = pz + n0z * dist;
      continue;
    }
    bx /= bLen;
    bz /= bLen;
    const dot = clamp(bx * n0x + bz * n0z, 0.625, 1.0); // clamp miter <= 1.6x
    const mDist = dist / dot;
    out[i * 2] = px + bx * mDist;
    out[i * 2 + 1] = pz + bz * mDist;
  }

  // Guard against inverted inset ring on tiny buildings
  if (dist < 0 && signedAreaXZ(out) >= -0.25) {
    for (let i = 0; i < n; i++) {
      const rx = ring[i * 2] - cx;
      const rz = ring[i * 2 + 1] - cz;
      out[i * 2] = cx + rx * 0.88;
      out[i * 2 + 1] = cz + rz * 0.88;
    }
  }
  return out;
}

function pushExtrudedWalls(bucket, ring, sinkY, topY, tileW, tileH, rgb, botAO = 0.80, topAO = 1.06) {
  const n = Math.floor(ring.length / 2);
  const h = topY - sinkY;
  if (h <= 0.1) return;
  const vTop = h / tileH;
  let accU = 0;

  const br = packU8(rgb[0] * botAO);
  const bg = packU8(rgb[1] * botAO);
  const bb = packU8(rgb[2] * botAO);
  const tr = packU8(rgb[0] * topAO);
  const tg = packU8(rgb[1] * topAO);
  const tb = packU8(rgb[2] * topAO);

  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const uv = bucket.uv;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2];
    const z0 = ring[i * 2 + 1];
    const x1 = ring[j * 2];
    const z1 = ring[j * 2 + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const edgeLen = Math.hypot(dx, dz);
    if (edgeLen < 0.15) continue;

    // Outward normal for signedAreaXZ < 0: (-dz, 0, dx) / edgeLen
    const nx = packI8(-dz / edgeLen);
    const nz = packI8(dx / edgeLen);
    const u0 = accU / tileW;
    const u1 = (accU + edgeLen) / tileW;
    accU += edgeLen;

    pos.push(
      x0, sinkY, z0, x1, sinkY, z1, x1, topY, z1,
      x0, sinkY, z0, x1, topY, z1, x0, topY, z0
    );
    norm.push(
      nx, 0, nz, nx, 0, nz, nx, 0, nz,
      nx, 0, nz, nx, 0, nz, nx, 0, nz
    );
    col.push(
      br, bg, bb, br, bg, bb, tr, tg, tb,
      br, bg, bb, tr, tg, tb, tr, tg, tb
    );
    uv.push(
      u0, 0, u1, 0, u1, vTop,
      u0, 0, u1, vTop, u0, vTop
    );
  }
}

function pushCorniceBand(bucket, ring, yMid, bandH, outDist, rgb) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  const offR = offsetRing(ring, outDist);
  const y0 = yMid - bandH * 0.5;
  const y1 = yMid + bandH * 0.5;
  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const uv = bucket.uv;

  const tr = packU8(rgb[0] * 1.12), tg = packU8(rgb[1] * 1.12), tb = packU8(rgb[2] * 1.12);
  const lr = packU8(rgb[0] * 0.98), lg = packU8(rgb[1] * 0.98), lb = packU8(rgb[2] * 0.98);
  const br = packU8(rgb[0] * 0.66), bg = packU8(rgb[1] * 0.66), bb = packU8(rgb[2] * 0.66);

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = ring[i * 2], az = ring[i * 2 + 1];
    const bx = ring[j * 2], bz = ring[j * 2 + 1];
    const cx = offR[j * 2], cz = offR[j * 2 + 1];
    const dx = offR[i * 2], dz = offR[i * 2 + 1];
    const el = Math.hypot(cx - dx, cz - dz);
    if (el < 0.12) continue;
    const nx = packI8(-(cz - dz) / el);
    const nz = packI8((cx - dx) / el);

    // Outer lip
    pos.push(dx, y0, dz, cx, y0, cz, cx, y1, cz, dx, y0, dz, cx, y1, cz, dx, y1, dz);
    norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    col.push(lr, lg, lb, lr, lg, lb, tr, tg, tb, lr, lg, lb, tr, tg, tb, tr, tg, tb);
    uv.push(0, 0, 0.25, 0, 0.25, 0.08, 0, 0, 0.25, 0.08, 0, 0.08);
    // Top face (underside omitted — occluded from aerial/oblique diorama angles)
    pos.push(ax, y1, az, dx, y1, dz, cx, y1, cz, ax, y1, az, cx, y1, cz, bx, y1, bz);
    norm.push(0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0);
    col.push(tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb);
    uv.push(0, 0, 0.05, 0, 0.05, 0.05, 0, 0, 0.05, 0.05, 0, 0.05);
  }
}

function pushOverhangingHipRoof(bucket, ring, eaveY, peakBoost, tileScale, rgb, gable = false) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  const offR = offsetRing(ring, 0.48);
  const fasciaBot = eaveY - 0.22;
  const peakY = eaveY + peakBoost;

  const pr = packU8(rgb[0] * 1.10);
  const pg = packU8(rgb[1] * 1.10);
  const pb = packU8(rgb[2] * 1.10);
  const er = packU8(rgb[0] * 0.90);
  const eg = packU8(rgb[1] * 0.90);
  const eb = packU8(rgb[2] * 0.90);
  const sr = packU8(rgb[0] * 0.56);
  const sg = packU8(rgb[1] * 0.56);
  const sb = packU8(rgb[2] * 0.56);
  const fr = packU8(rgb[0] * 0.78);
  const fg = packU8(rgb[1] * 0.78);
  const fb = packU8(rgb[2] * 0.78);

  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const uv = bucket.uv;

  // 1. Vertical fascia rim around overhanging eave (skip occluded -Y soffit quads for iGPU perf)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ox0 = offR[i * 2], oz0 = offR[i * 2 + 1];
    const ox1 = offR[j * 2], oz1 = offR[j * 2 + 1];
    const el = Math.hypot(ox1 - ox0, oz1 - oz0);
    if (el < 0.12) continue;
    const nx = packI8(-(oz1 - oz0) / el);
    const nz = packI8((ox1 - ox0) / el);

    // Fascia lip
    pos.push(ox0, fasciaBot, oz0, ox1, fasciaBot, oz1, ox1, eaveY, oz1, ox0, fasciaBot, oz0, ox1, eaveY, oz1, ox0, eaveY, oz0);
    norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    col.push(fr, fg, fb, fr, fg, fb, er, eg, eb, fr, fg, fb, er, eg, eb, er, eg, eb);
    uv.push(0, 0, el / tileScale, 0, el / tileScale, 0.08, 0, 0, el / tileScale, 0.08, 0, 0.08);
  }

  const pushTriSlope = (ax, ay, az, bx, by, bz, cxp, cyp, czp, uA, vA, uB, vB, uC, vC, cAR, cAG, cAB, cBR, cBG, cBB, cCR, cCG, cCB) => {
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cxp - ax, e2y = cyp - ay, e2z = czp - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const inx = packI8(nx / nLen), iny = packI8(ny / nLen), inz = packI8(nz / nLen);
    pos.push(ax, ay, az, bx, by, bz, cxp, cyp, czp);
    norm.push(inx, iny, inz, inx, iny, inz, inx, iny, inz);
    col.push(cAR, cAG, cAB, cBR, cBG, cBB, cCR, cCG, cCB);
    uv.push(uA, vA, uB, vB, uC, vC);
  };

  // 2. Authentic horizontal-ridge hip/limasan roof for rectangular 4-corner footprints
  if (n === 4) {
    const p = [
      [offR[0], offR[1]], [offR[2], offR[3]], [offR[4], offR[5]], [offR[6], offR[7]],
    ];
    const d01 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
    const d12 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    const d23 = Math.hypot(p[3][0] - p[2][0], p[3][1] - p[2][1]);
    const d30 = Math.hypot(p[0][0] - p[3][0], p[0][1] - p[3][1]);
    const lenA = (d01 + d23) * 0.5;
    const lenB = (d12 + d30) * 0.5;
    const ratio = Math.max(lenA, lenB) / Math.max(0.5, Math.min(lenA, lenB));

    if (ratio > 1.18 || gable) {
      // Shift vertex index so edges 0-1 and 2-3 are the LONG eaves
      const shift = lenB > lenA ? 1 : 0;
      const v0 = p[shift];
      const v1 = p[(shift + 1) % 4];
      const v2 = p[(shift + 2) % 4];
      const v3 = p[(shift + 3) % 4];
      // Midpoints of the 2 SHORT hip ends
      const m0x = (v3[0] + v0[0]) * 0.5, m0z = (v3[1] + v0[1]) * 0.5;
      const m1x = (v1[0] + v2[0]) * 0.5, m1z = (v1[1] + v2[1]) * 0.5;
      const rdx = m1x - m0x, rdz = m1z - m0z;
      const rSpan = Math.hypot(rdx, rdz);
      const shortLen = Math.min(lenA, lenB);
      const inset = gable ? 0 : Math.min(shortLen * 0.44, rSpan * 0.34);
      const ux = rSpan > 1e-4 ? rdx / rSpan : 1;
      const uz = rSpan > 1e-4 ? rdz / rSpan : 0;
      const r0x = m0x + ux * inset, r0z = m0z + uz * inset;
      const r1x = m1x - ux * inset, r1z = m1z - uz * inset;

      const sL = Math.hypot(shortLen * 0.5, peakBoost) / tileScale;
      const eL = Math.hypot(v1[0] - v0[0], v1[1] - v0[1]) / tileScale;
      const eS = shortLen / tileScale;
      // Long trapezoid 1 (v0 -> v1 -> r1 -> r0)
      pushTriSlope(v0[0], eaveY, v0[1], v1[0], eaveY, v1[1], r1x, peakY, r1z, 0, 0, eL, 0, eL * 0.72, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      pushTriSlope(v0[0], eaveY, v0[1], r1x, peakY, r1z, r0x, peakY, r0z, 0, 0, eL * 0.72, sL, eL * 0.28, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);
      // Long trapezoid 2 (v2 -> v3 -> r0 -> r1)
      pushTriSlope(v2[0], eaveY, v2[1], v3[0], eaveY, v3[1], r0x, peakY, r0z, 0, 0, eL, 0, eL * 0.72, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      pushTriSlope(v2[0], eaveY, v2[1], r0x, peakY, r0z, r1x, peakY, r1z, 0, 0, eL * 0.72, sL, eL * 0.28, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);
      // Short hip triangle 1 (v1 -> v2 -> r1)
      pushTriSlope(v1[0], eaveY, v1[1], v2[0], eaveY, v2[1], r1x, peakY, r1z, 0, 0, eS, 0, eS * 0.5, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      // Short hip triangle 2 (v3 -> v0 -> r0)
      pushTriSlope(v3[0], eaveY, v3[1], v0[0], eaveY, v0[1], r0x, peakY, r0z, 0, 0, eS, 0, eS * 0.5, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      return;
    }
  }

  // Fallback: overhanging pyramid/hip over offR for square or irregular footprints
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < n; i++) {
    cx += offR[i * 2];
    cz += offR[i * 2 + 1];
  }
  cx /= n;
  cz /= n;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = offR[i * 2], z0 = offR[i * 2 + 1];
    const x1 = offR[j * 2], z1 = offR[j * 2 + 1];
    const edgeLen = Math.hypot(x1 - x0, z1 - z0);
    if (edgeLen < 0.12) continue;
    const slopeLen = Math.hypot((x0 + x1) * 0.5 - cx, (z0 + z1) * 0.5 - cz, peakBoost);
    pushTriSlope(
      cx, peakY, cz, x0, eaveY, z0, x1, eaveY, z1,
      (edgeLen * 0.5) / tileScale, slopeLen / tileScale, 0, 0, edgeLen / tileScale, 0,
      pr, pg, pb, er, eg, eb, er, eg, eb
    );
  }
}

function pushFlatRoofWithParapet(bucket, ring, topY, tileScale, rgb, parapetH = 0.65) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;

  // 1. Flat roof deck triangulated accurately for concave/L-shaped footprints
  const contour = [];
  for (let i = 0; i < n; i++) {
    const x = ring[i * 2];
    const z = ring[i * 2 + 1];
    if (contour.length > 0) {
      const prev = contour[contour.length - 1];
      if (Math.hypot(x - prev.x, z - prev.y) < 0.05) continue;
    }
    contour.push(new THREE.Vector2(x, z));
  }
  if (contour.length > 2 && Math.hypot(contour[0].x - contour[contour.length - 1].x, contour[0].y - contour[contour.length - 1].y) < 0.05) {
    contour.pop();
  }
  const faces = contour.length >= 3 ? THREE.ShapeUtils.triangulateShape(contour, []) : [];
  const dr = packU8(rgb[0] * 0.88);
  const dg = packU8(rgb[1] * 0.88);
  const db = packU8(rgb[2] * 0.88);
  const deckY = topY + 0.04;

  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const uv = bucket.uv;

  for (let f = 0; f < faces.length; f++) {
    const tri = faces[f];
    let ax = contour[tri[0]].x, az = contour[tri[0]].y;
    let bx = contour[tri[1]].x, bz = contour[tri[1]].y;
    let cx = contour[tri[2]].x, cz = contour[tri[2]].y;
    // Ensure upward +Y normal: crossY = (bz - az)*(cx - ax) - (bx - ax)*(cz - az)
    if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) {
      const tx = bx, tz = bz;
      bx = cx; bz = cz;
      cx = tx; cz = tz;
    }
    pos.push(ax, deckY, az, bx, deckY, bz, cx, deckY, cz);
    norm.push(0, 127, 0, 0, 127, 0, 0, 127, 0);
    col.push(dr, dg, db, dr, dg, db, dr, dg, db);
    uv.push(ax / tileScale, az / tileScale, bx / tileScale, bz / tileScale, cx / tileScale, cz / tileScale);
  }

  // 2. Raised concrete parapet rim around exact perimeter (5th facade articulation)
  const paraTop = topY + parapetH;
  const prBot = packU8(rgb[0] * 0.94);
  const pgBot = packU8(rgb[1] * 0.94);
  const pbBot = packU8(rgb[2] * 0.94);
  const prTop = packU8(rgb[0] * 1.12);
  const pgTop = packU8(rgb[1] * 1.12);
  const pbTop = packU8(rgb[2] * 1.12);

  let accU = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1];
    const x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const edgeLen = Math.hypot(dx, dz);
    if (edgeLen < 0.15) continue;
    const nx = packI8(-dz / edgeLen);
    const nz = packI8(dx / edgeLen);
    const u0 = accU / tileScale;
    const u1 = (accU + edgeLen) / tileScale;
    accU += edgeLen;

    pos.push(
      x0, topY, z0, x1, topY, z1, x1, paraTop, z1,
      x0, topY, z0, x1, paraTop, z1, x0, paraTop, z0
    );
    norm.push(
      nx, 0, nz, nx, 0, nz, nx, 0, nz,
      nx, 0, nz, nx, 0, nz, nx, 0, nz
    );
    col.push(
      prBot, pgBot, pbBot, prBot, pgBot, pbBot, prTop, pgTop, pbTop,
      prBot, pgBot, pbBot, prTop, pgTop, pbTop, prTop, pgTop, pbTop
    );
    uv.push(u0, 0, u1, 0, u1, 0.15, u0, 0, u1, 0.15, u0, 0.15);
  }
}

function pushRooftopBox(bucket, cx, cz, w, d, y0, y1, rgb, scale = 6) {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const x0 = cx - hw, x1 = cx + hw;
  const z0 = cz - hd, z1 = cz + hd;
  const h = y1 - y0;

  const br = packU8(rgb[0] * 0.78);
  const bg = packU8(rgb[1] * 0.78);
  const bb = packU8(rgb[2] * 0.78);
  const tr = packU8(rgb[0] * 1.04);
  const tg = packU8(rgb[1] * 1.04);
  const tb = packU8(rgb[2] * 1.04);

  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const uv = bucket.uv;

  const faces = [
    [x0, z1, x1, z1, 0, 127, w],
    [x1, z1, x1, z0, 127, 0, d],
    [x1, z0, x0, z0, 0, -127, w],
    [x0, z0, x0, z1, -127, 0, d],
  ];
  for (const [ax, az, bx, bz, nx, nz, span] of faces) {
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    col.push(br, bg, bb, br, bg, bb, tr, tg, tb, br, bg, bb, tr, tg, tb, tr, tg, tb);
    uv.push(0, 0, span / scale, 0, span / scale, h / scale, 0, 0, span / scale, h / scale, 0, h / scale);
  }
  // Top cap (+Y normal)
  pos.push(x0, y1, z0, x0, y1, z1, x1, y1, z1, x0, y1, z0, x1, y1, z1, x1, y1, z0);
  norm.push(0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0);
  col.push(tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb, tr, tg, tb);
  uv.push(0, 0, 0, d / scale, w / scale, d / scale, 0, 0, w / scale, d / scale, w / scale, 0);
}

function buildCompactMesh(bucket, mat, name) {
  if (!bucket.pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bucket.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bucket.norm), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(bucket.col), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bucket.uv), 2));
  g.computeBoundingSphere();

  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

function pickBuildingStyle(b) {
  const hSeed = hashString(String(b.id || `${Math.round(b.cx)},${Math.round(b.cz)}`));
  const rRoll = (hSeed % 1000) / 1000;
  const sub = (hSeed >>> 10) & 0xff;
  const wIdx = typeof b.v === 'number' ? Math.abs(b.v) % 7 : (hSeed >>> 18) % 7;
  // Subtle deterministic ±4% tone variation so adjacent houses stay visually distinct
  const jitter = 0.96 + ((hSeed >>> 24) % 9) * 0.01;

  // Wall palette + material class
  let wallKind = 'res';
  let wallRgb = WALL_PALETTE[wIdx];
  if (b.k === 'commercial') {
    wallKind = 'comm';
    wallRgb = COMM_WALL_PALETTE[sub % COMM_WALL_PALETTE.length];
  } else if (b.k === 'civic') {
    wallKind = 'civic';
    wallRgb = CIVIC_WALL_PALETTE[sub % CIVIC_WALL_PALETTE.length];
  } else if (b.k === 'industrial') {
    wallKind = 'res';
    wallRgb = WALL_PALETTE[2]; // cool slate grey
  }

  // Optional verified Overture facade_color tint (soft blend to keep sunlit cohesion)
  if (typeof b.fc === 'string' && /^#[0-9a-f]{6}$/i.test(b.fc)) {
    const ovF = toLinearRGB(b.fc);
    wallRgb = [
      wallRgb[0] * 0.4 + ovF[0] * 0.6,
      wallRgb[1] * 0.4 + ovF[1] * 0.6,
      wallRgb[2] * 0.4 + ovF[2] * 0.6,
    ];
  }

  const wallColor = [
    clamp(wallRgb[0] * jitter, 0, 1),
    clamp(wallRgb[1] * jitter, 0, 1),
    clamp(wallRgb[2] * jitter, 0, 1),
  ];

  // Roof palette + geometry style (7 Indonesian mixes)
  const h = Math.max(3.6, b.h || 5.5);
  let roofType = 'pitched'; // 'pitched' | 'flat'
  let roofKind = 'tile';    // 'tile' | 'rib' | 'deck'
  let roofRgb = ROOF_TERRACOTTA[0];

  if (b.rf === 'flat') {
    roofType = 'flat';
    roofKind = 'deck';
    roofRgb = ROOF_CONCRETE[sub % ROOF_CONCRETE.length];
  } else if (b.k === 'industrial' || b.rf === 'gable') {
    roofType = 'pitched';
    roofKind = 'rib';
    roofRgb = sub % 3 === 0 ? ROOF_SAGE_METAL[sub % ROOF_SAGE_METAL.length] : ROOF_ZINC[sub % ROOF_ZINC.length];
  } else if (h > 11.0 && b.k === 'commercial') {
    roofType = 'flat';
    roofKind = 'deck';
    roofRgb = ROOF_CONCRETE[sub % ROOF_CONCRETE.length];
  } else {
    // 7 authentic Indonesian roof mixes:
    // 48% terracotta, 14% espresso, 14% charcoal, 12% zinc, 6% sage/teal, 6% concrete flat
    if (rRoll < 0.48) {
      roofKind = 'tile';
      roofRgb = ROOF_TERRACOTTA[sub % ROOF_TERRACOTTA.length];
    } else if (rRoll < 0.62) {
      roofKind = 'tile';
      roofRgb = ROOF_ESPRESSO[sub % ROOF_ESPRESSO.length];
    } else if (rRoll < 0.76) {
      roofKind = 'tile';
      roofRgb = ROOF_CHARCOAL[sub % ROOF_CHARCOAL.length];
    } else if (rRoll < 0.88) {
      roofKind = 'rib';
      roofRgb = ROOF_ZINC[sub % ROOF_ZINC.length];
    } else if (rRoll < 0.94) {
      roofKind = 'rib';
      roofRgb = ROOF_SAGE_METAL[sub % ROOF_SAGE_METAL.length];
    } else {
      roofType = 'flat';
      roofKind = 'deck';
      roofRgb = ROOF_CONCRETE[sub % ROOF_CONCRETE.length];
    }
  }

  // Optional verified Overture roof_color tint
  if (typeof b.rc === 'string' && /^#[0-9a-f]{6}$/i.test(b.rc)) {
    const ovR = toLinearRGB(b.rc);
    roofRgb = [
      roofRgb[0] * 0.35 + ovR[0] * 0.65,
      roofRgb[1] * 0.35 + ovR[1] * 0.65,
      roofRgb[2] * 0.35 + ovR[2] * 0.65,
    ];
  }

  const rJitter = 0.95 + ((hSeed >>> 6) % 11) * 0.01;
  const roofColor = [
    clamp(roofRgb[0] * rJitter, 0, 1),
    clamp(roofRgb[1] * rJitter, 0, 1),
    clamp(roofRgb[2] * rJitter, 0, 1),
  ];

  return { wallKind, wallColor, roofType, roofKind, roofColor, sub, hSeed };
}

/**
 * Partition ALL buildings in a district into 1,000 m × 1,000 m spatial chunks
 * with zero building cap, compact typed buffers, neutral textures × vertex
 * colors, baked ground-contact AO, and distance-based shadow LOD.
 */
export function buildDistrictChunks(districtData, sampler, textures, mode = 'ilustrasi') {
  const slug = districtData.slug || 'district';
  const chunkSize = HARDWARE_PROFILE.chunkSizeM || 1000;
  const shadowRadiusM = HARDWARE_PROFILE.shadowRadiusM || 1450;
  const root = new THREE.Group();
  root.name = `district-buildings-${slug}`;

  const isIlus = mode === 'ilustrasi';
  const wallResMat = new THREE.MeshStandardMaterial({
    map: textures.wallResNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.9 : 0.82,
    metalness: 0.02,
  });
  const reliefMat = new THREE.MeshStandardMaterial({ roughness: 0.43, metalness: 0.08 });
  const reliefGeometry = new THREE.BoxGeometry(1, 1, 1);
  const wallCommMat = new THREE.MeshStandardMaterial({
    map: textures.wallCommNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.48 : 0.30,
    metalness: 0.22,
  });
  const wallCivicMat = new THREE.MeshStandardMaterial({
    map: textures.wallCivicNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.86 : 0.76,
    metalness: 0.04,
  });
  const roofTileMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.86 : 0.78,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const roofRibMat = new THREE.MeshStandardMaterial({
    map: textures.roofRibNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.62 : 0.48,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const roofDeckMat = new THREE.MeshStandardMaterial({
    map: textures.roofDeckNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.92 : 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const wallMats = [wallResMat, wallCommMat, wallCivicMat];
  const allMats = [
    { mat: wallResMat, ilusR: 0.9, realR: 0.82 },
    { mat: wallCommMat, ilusR: 0.48, realR: 0.30 },
    { mat: wallCivicMat, ilusR: 0.86, realR: 0.76 },
    { mat: roofTileMat, ilusR: 0.86, realR: 0.78 },
    { mat: roofRibMat, ilusR: 0.62, realR: 0.48 },
    { mat: roofDeckMat, ilusR: 0.92, realR: 0.86 },
  ];

  // 1. Partition every building into 1,000 m × 1,000 m spatial chunks (NO cap!)
  const chunkMap = new Map();
  const buildings = districtData.buildings || [];
  let renderedBuildings = 0;

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    if (!b.r || b.r.length < 6) continue;
    const gx = Math.floor(b.cx / chunkSize);
    const gz = Math.floor(b.cz / chunkSize);
    const key = `${gx},${gz}`;
    let entry = chunkMap.get(key);
    if (!entry) {
      entry = {
        key,
        cx: (gx + 0.5) * chunkSize,
        cz: (gz + 0.5) * chunkSize,
        items: [],
      };
      chunkMap.set(key, entry);
    }
    entry.items.push(b);
  }

  // 2. Build compact BufferGeometries per chunk
  const chunks = [];
  for (const entry of chunkMap.values()) {
    const wRes = makeBucket();
    const wComm = makeBucket();
    const wCivic = makeBucket();
    const rTile = makeBucket();
    const rRib = makeBucket();
    const rDeck = makeBucket();

    for (let i = 0; i < entry.items.length; i++) {
      const b = entry.items[i];
      const ring = ensureOutwardRing(b.r);
      if (!ring) continue;
      const n = Math.floor(ring.length / 2);

      // Sample corners so sloped Baturraden buildings anchor cleanly without floating
      let minY = Infinity;
      let maxY = -Infinity;
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let k = 0; k < n; k++) {
        const vx = ring[k * 2];
        const vz = ring[k * 2 + 1];
        const vy = sampler.getTerrainHeight(vx, vz);
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
        if (vx < minX) minX = vx;
        if (vx > maxX) maxX = vx;
        if (vz < minZ) minZ = vz;
        if (vz > maxZ) maxZ = vz;
      }

      const groundY = sampler.getTerrainHeight(b.cx, b.cz);
      const h = Math.max(3.6, b.h || 5.5);
      const sinkY = Math.min(minY, groundY) - 2.2;
      const topY = Math.max(groundY + h, maxY + Math.max(2.8, h * 0.55));

      const style = pickBuildingStyle(b);
      renderedBuildings++;

      const spanX = maxX - minX;
      const spanZ = maxZ - minZ;
      const isTwoTierComm = b.k === 'commercial' && h >= 11.0 && Math.min(spanX, spanZ) >= 12.0 && n <= 8;
      let roofRing = ring;

      // Extrude all 4+ walls including rear faces + 3D cornice bands / 2-tier commercial podiums
      if (isTwoTierComm) {
        const podiumTop = groundY + 4.2;
        const shaftRing = offsetRing(ring, -0.65);
        pushExtrudedWalls(wComm, ring, sinkY, podiumTop, 16, 14, style.wallColor, 0.80, 1.04);
        pushCorniceBand(wComm, ring, podiumTop, 0.34, 0.55, style.wallColor);
        pushExtrudedWalls(wComm, shaftRing, podiumTop, topY, 16, 14, style.wallColor, 0.88, 1.06);
        pushCorniceBand(wComm, shaftRing, topY - 0.14, 0.28, 0.24, style.wallColor);
        roofRing = shaftRing;
      } else {
        const wBucket = style.wallKind === 'comm' ? wComm : style.wallKind === 'civic' ? wCivic : wRes;
        const tileW = style.wallKind === 'comm' ? 16 : style.wallKind === 'civic' ? 14 : 12;
        const tileH = style.wallKind === 'comm' ? 14 : style.wallKind === 'civic' ? 10.5 : 9;
        pushExtrudedWalls(wBucket, ring, sinkY, topY, tileW, tileH, style.wallColor, 0.80, 1.06);
        if (h >= 7.2) {
          pushCorniceBand(wBucket, ring, topY - 0.14, 0.26, 0.20, style.wallColor);
        }
        if (h >= 9.0) {
          pushCorniceBand(wBucket, ring, groundY + 3.4, 0.24, 0.28, style.wallColor);
        }
      }

      // Roof (5th facade): flat + parapet + optional AC core, OR overhanging limasan/hip roof
      const useFlat = style.roofType === 'flat' || n > 10 || isTwoTierComm;

      if (useFlat) {
        const paraH = isTwoTierComm ? 0.90 : h >= 10 ? 0.80 : 0.60;
        pushFlatRoofWithParapet(rDeck, roofRing, topY, 10, style.roofColor, paraH);
        // Rooftop AC/stairwell core on larger flat-roof buildings
        if (h >= 9.5 && spanX >= 8 && spanZ >= 8 && (isTwoTierComm || style.sub > 85)) {
          const bw = clamp(spanX * 0.28, 2.4, 5.2);
          const bd = clamp(spanZ * 0.28, 2.2, 4.8);
          const bh = 1.4 + (style.sub % 5) * 0.28;
          pushRooftopBox(rDeck, b.cx, b.cz, bw, bd, topY + 0.04, topY + 0.04 + bh, style.roofColor, 6);
        }
      } else {
        const pitch = clamp(Math.min(spanX, spanZ) * 0.24, 1.6, 3.3);
        if (style.roofKind === 'rib') {
          pushOverhangingHipRoof(rRib, roofRing, topY, pitch * 0.82, 7.5, style.roofColor, b.rf === 'gable');
        } else {
          pushOverhangingHipRoof(rTile, roofRing, topY, pitch, 6.5, style.roofColor);
        }
      }
    }

    const chunkGroup = new THREE.Group();
    chunkGroup.name = `chunk-${slug}-${entry.key}`;
    const meshes = [];
    const pairs = [
      [wRes, wallResMat, `w-res-${entry.key}`],
      [wComm, wallCommMat, `w-comm-${entry.key}`],
      [wCivic, wallCivicMat, `w-civic-${entry.key}`],
      [rTile, roofTileMat, `r-tile-${entry.key}`],
      [rRib, roofRibMat, `r-rib-${entry.key}`],
      [rDeck, roofDeckMat, `r-deck-${entry.key}`],
    ];
    for (const [bkt, mat, mName] of pairs) {
      const m = buildCompactMesh(bkt, mat, mName);
      if (m) {
        chunkGroup.add(m);
        meshes.push(m);
      }
    }

    if (meshes.length > 0) {
      root.add(chunkGroup);
      chunks.push({
        group: chunkGroup,
        cx: entry.cx,
        cz: entry.cz,
        meshes,
        wallMats,
      });
    }
  }

  function buildWindowRelief(chunk, target) {
    const panes = [];
    const radiusSq = 245 ** 2;
    for (const wall of chunk.meshes.filter((mesh) => mesh.name.startsWith('w-'))) {
      const commercial = wall.name.startsWith('w-comm-');
      const civic = wall.name.startsWith('w-civic-');
      const { position, uv, normal } = wall.geometry.attributes;
      const bays = commercial ? 6 : 4;
      const floors = commercial ? 4 : 3;
      for (let i = 0; i < position.count; i += 6) {
        const x = position.getX(i), z = position.getZ(i), floorY = position.getY(i);
        const dx = position.getX(i + 1) - x, dz = position.getZ(i + 1) - z;
        const height = position.getY(i + 2) - floorY;
        const len = Math.hypot(dx, dz);
        if (height < 3.0 || len < 2.9 || Math.abs(normal.getY(i)) > 0.1) continue;
        if ((x + dx * 0.5 - target.x) ** 2 + (z + dz * 0.5 - target.z) ** 2 > radiusSq) continue;
        const u0 = uv.getX(i), u1 = uv.getX(i + 1), v1 = uv.getY(i + 2);
        if (u1 - u0 < 0.01 || v1 < 0.01) continue;

        const nx = normal.getX(i), nz = normal.getZ(i);
        const angle = -Math.atan2(dz, dx);
        for (let column = Math.ceil(u0 * bays - 0.5); column < u1 * bays - 0.5; column++) {
          const along = ((column + 0.5) / bays - u0) / (u1 - u0);
          const wx = x + dx * along, wz = z + dz * along;
          const width = (len / ((u1 - u0) * bays)) * (commercial ? 0.77 : civic ? 0.49 : 0.51);
          if (Math.min(along, 1 - along) * len < width * 0.5) continue;
          const ground = sampler.getTerrainHeight(wx, wz);
          for (let row = 0; row + 0.47 < v1 * floors; row++) {
            const wy = floorY + ((row + 0.47) / (v1 * floors)) * height;
            const tall = height / (v1 * floors) * (commercial ? 0.60 : 0.47);
            if (wy - tall * 0.5 < ground + 0.25 || wy + tall * 0.5 > floorY + height - 0.18) continue;
            panes.push([wx + nx * 0.24, wy, wz + nz * 0.24, width, tall, 0.46, angle, commercial ? 0x32617a : 0x456070]);
            panes.push([wx + nx * 0.28, wy - tall * 0.48, wz + nz * 0.28, width + 0.22, 0.13, 0.55, angle, commercial ? 0xb8c5ce : 0xd9cbbb]);
          }
        }
      }
    }
    if (!panes.length) return null;
    const mesh = new THREE.InstancedMesh(reliefGeometry, reliefMat, panes.length);
    mesh.name = 'projecting-windows-and-sills';
    mesh.receiveShadow = true;
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < panes.length; i++) {
      const [x, y, z, w, h, d, angle, hex] = panes[i];
      transform.position.set(x, y, z);
      transform.rotation.y = angle;
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, color.setHex(hex));
    }
    return mesh;
  }

  function updateLod(targetPos) {
    if (!targetPos) return;
    const tx = targetPos.x;
    const tz = targetPos.z;
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      const dist = Math.hypot(ch.cx - tx, ch.cz - tz);
      const cast = dist <= shadowRadiusM;
      for (let j = 0; j < ch.meshes.length; j++) {
        ch.meshes[j].castShadow = cast;
      }
      if (ch.windowRelief) {
        ch.group.remove(ch.windowRelief);
        ch.windowRelief.dispose();
        ch.windowRelief = null;
      }
      if (dist <= chunkSize * Math.SQRT1_2 + 245) {
        ch.windowRelief = buildWindowRelief(ch, targetPos);
        if (ch.windowRelief) ch.group.add(ch.windowRelief);
      }
    }
  }

  function setNightGlow(intensity) {
    const val = clamp(intensity || 0, 0, 1) * 0.22;
    for (let i = 0; i < wallMats.length; i++) {
      wallMats[i].emissive.setHex(0xffd28a);
      wallMats[i].emissiveIntensity = val;
    }
  }

  function applyMode(nextMode) {
    const ilus = nextMode === 'ilustrasi';
    for (let i = 0; i < allMats.length; i++) {
      allMats[i].mat.roughness = ilus ? allMats[i].ilusR : allMats[i].realR;
    }
  }

  return {
    group: root,
    renderedBuildings,
    chunks,
    updateLod,
    setNightGlow,
    applyMode,
  };
}

/**
 * Legacy helper retained for compatibility; delegates to chunked builder.
 */
export function buildPilotBuildingsGroup(pilotData, sampler, textures, mode = 'ilustrasi') {
  return buildDistrictChunks(
    { slug: 'pilot', buildings: pilotData.buildings || [] },
    sampler,
    textures,
    mode
  );
}
