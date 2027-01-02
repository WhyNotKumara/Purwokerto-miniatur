import { umpFrontage } from '../core/road-profile.js';
import * as THREE from 'three';
import { HARDWARE_PROFILE } from '../config.js';
import { createChunkColdStore } from '../core/geometry-cold-store.js';
import { attachCpuDropOnUpload, optimizeStaticGeometry } from '../core/geometry-opt.js';
import { clamp, hashString, mulberry32 } from '../core/math.js';
import { GRAHA_WIDYATAMA_ID, UNSOED_UPGRADED_IDS } from '../core/unsoed-grendeng.js';
import { PURWOKERTO_TIMUR_UPGRADED_IDS } from './landmarks/alun-alun-landmarks.js';
import { BERKOH_GERILYA_UPGRADED_IDS, GATOT_SUBROTO_UPGRADED_IDS } from './landmarks/civic-corridor-landmarks.js';
import { UIN_SAIZU_UPGRADED_IDS, UMP_UPGRADED_IDS } from './landmarks/outer-landmarks.js';

/**
 * Procedural texture & spatially chunked volumetric building extrusion engine
 * for PurwokertoSim.
 *
 * Uses neutral greyscale/white repeating CanvasTextures multiplied by compact
 * per-building Uint8 normalized vertex colors with baked ground-contact AO so
 * ALL real OSM + Overture Maps buildings render across active regions with rich
 * Indonesian architectural variety (gable/pelana, hip/limasan, flat/parapet),
 * clear Rumah / Ruko Koridor Komersial / Gedung Besar typology, true 3D
 * recessed windows/doors/canopies near camera, and minimal GPU draw calls on
 * iGPU hardware (ASUS Vivobook Go 14, 8 GB RAM).
 *
 * ZERO Math.random, ZERO external PNGs, ZERO shader-patch hooks.
 */

const RUNNING_FIELD_ANOMALY_ID = 'w867542264';

// Exact 3 generic Stasiun Purwokerto footprints replaced by bespoke models in
// src/world/landmarks/purwokerto-barat-landmarks.js (skip box extrusion while
// STILL incrementing renderedBuildings++ to preserve exact 18,806 count).
const PURWOKERTO_BARAT_UPGRADED_IDS = Object.freeze(new Set([
  'ov_c05dbbc646', // Madhang Maning Park
  'w1573340746', // Stasiun Purwokerto main overcapping roof (building=roof)
  'w1573340747', // Stasiun Purwokerto north platform/station wing
  'w255666186',  // Masjid Al Ikhlas (tiered red-tile mushola inside Gerbang Timur)
]));

// Underpass Jenderal Soedirman sunken loop ways (bypass ramps, not ruko streets)
const UNDERPASS_RAMP_IDS = Object.freeze(new Set([
  'w749670387',
  'w749670388',
  'w749670389',
  'w749670390',
  'w749670393',
  'w749670395',
]));

const PWT_TIMUR_CORRIDOR_RX = /soeharso|suharso|soeparno|sudirman|soedirman|bambang suprapto|kombas|isdiman|gatot subroto|martadire|tendean|dr\.?\s*angka|dokt[eo]r\s*angka/i;
const PWT_BARAT_CORRIDOR_RX = /sudirman|soedirman|yos\s*sudarso|pemuda|kober|stasiun|setasiun|patimura|pasar\s*pon|bantarsoka|gatot\s*subroto|sutoyo|ahmad\s*yani|bung\s*karno|veteran|ks\.?\s*tubun/i;
const PWT_UTARA_CORRIDOR_RX = /b(?:u|oe)nyamin/i;
const PWT_SELATAN_CORRIDOR_RX = /gerilya|bung\s*karno|sudirman|soedirman|patikraja/i;
const PWT_BARAT_MARKET_RES_RX = /pasar\s*pon|bantarsoka/i;

const NEAR_RELIEF_RADIUS_M = 340;
const FULL_RELIEF_RADIUS_M = 250;
const FAR_LOD_RADIUS_M = 1850;
const FAR_DIAG_NORM = 90; // Math.round(127 * Math.SQRT1_2)

function isInBagian4ExclusionBox(cx, cz) {
  return cx >= -660 && cx <= -250 && cz >= -210 && cz <= 260;
}

function isInStasiunRailCompound(cx, cz) {
  return cx >= -1515 && cx <= -1318 && cz >= -780 && cz <= -340;
}

function makeCanvas(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function sanitizeAnisotropy(maxAnisotropy = 16) {
  const val = Number(maxAnisotropy);
  return Number.isFinite(val) ? Math.max(1, val) : 16;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isSRGB = true, maxAnisotropy = 16) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = sanitizeAnisotropy(maxAnisotropy);
  if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy = 16) {
  const aniso = sanitizeAnisotropy(maxAnisotropy);

  // --- 1. Neutral greyscale/white HD textures for vertex-colored building chunks ---

  // Neutral matte residential stucco with 3 floors of crisp recessed windows & sills
  const makeWallResNeutral = () => {
    const rng = mulberry32(hashString('wall-res-neutral-v5'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#f2efe9';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle plaster grain
    for (let i = 0; i < 850; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(32,32,30,0.05)';
      ctx.fillRect(rng() * 256, rng() * 256, 2.5 + rng() * 4, 2.5 + rng() * 4);
    }
    const floors = 3;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // Floor band ledge & crisp under-ledge drop shadow
      ctx.fillStyle = '#d4d0c7';
      ctx.fillRect(0, y0, 256, 6);
      ctx.fillStyle = 'rgba(18,22,28,0.22)';
      ctx.fillRect(0, y0 + 6, 256, 7);

      const bays = 4;
      const bw = 256 / bays;
      for (let b = 0; b < bays; b++) {
        const wx = b * bw + 14;
        const wy = y0 + 21;
        const ww = bw - 28;
        const wh = fh - 38;
        // Deep lintel drop-shadow reveal above window
        ctx.fillStyle = '#16222c';
        ctx.fillRect(wx - 3, wy - 4, ww + 6, wh + 6);
        // Deep cerulean-navy reflective glazing
        ctx.fillStyle = rng() > 0.65 ? '#2b526d' : '#1f3e54';
        ctx.fillRect(wx, wy, ww, wh);
        // Subtle diagonal sky specular glint (capped cleanly below bloom threshold)
        ctx.fillStyle = 'rgba(208,230,246,0.28)';
        ctx.beginPath();
        ctx.moveTo(wx + 2, wy + wh - 2);
        ctx.lineTo(wx + ww * 0.42, wy + 2);
        ctx.lineTo(wx + ww * 0.66, wy + 2);
        ctx.lineTo(wx + ww * 0.24, wy + wh - 2);
        ctx.closePath();
        ctx.fill();
        // Crisp bright mullions & thick window sill
        ctx.fillStyle = '#e2dfd7';
        ctx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        ctx.fillRect(wx, wy + wh * 0.46, ww, 2.2);
        ctx.fillRect(wx - 4, wy + wh, ww + 8, 5);
      }
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Neutral commercial / ruko facade with crisp shophouse glazing & spandrel bands
  const makeWallCommNeutral = () => {
    const rng = mulberry32(hashString('wall-comm-neutral-v5'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#edf0f3';
    ctx.fillRect(0, 0, 256, 256);
    const floors = 4;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // Crisp architectural spandrel & recessed shadow reveal
      ctx.fillStyle = '#ccd3da';
      ctx.fillRect(0, y0, 256, 5);
      ctx.fillStyle = 'rgba(16,22,32,0.28)';
      ctx.fillRect(0, y0 + 5, 256, 6);
      const cols = 6;
      const cw = 256 / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 4;
        const w = cw - 8;
        const h = f === floors - 1 ? fh - 15 : fh - 20;
        const y = y0 + (f === floors - 1 ? 9 : 11);
        // Deep recessed reveal
        ctx.fillStyle = '#12212d';
        ctx.fillRect(x - 1.5, y - 2.5, w + 3, h + 4);
        // Cerulean-navy reflective curtain glass
        ctx.fillStyle = rng() > 0.45 ? '#264e69' : '#1b3a50';
        ctx.fillRect(x, y, w, h);
        // Crisp diagonal sky reflection band
        ctx.fillStyle = 'rgba(208,232,248,0.30)';
        ctx.beginPath();
        ctx.moveTo(x + 1, y + h - 1);
        ctx.lineTo(x + w * 0.48, y + 1);
        ctx.lineTo(x + w * 0.76, y + 1);
        ctx.lineTo(x + w * 0.30, y + h - 1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#e0dfd9';
      ctx.fillRect(0, y0 + fh - 6, 256, 6);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Neutral civic / institutional facade with structured cornices & recessed horizontal glazing ribbons
  const makeWallCivicNeutral = () => {
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#f2efe8';
    ctx.fillRect(0, 0, 256, 256);
    const floors = 3;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // Structured horizontal institutional cornice band & shadow line
      ctx.fillStyle = '#d1ccc0';
      ctx.fillRect(0, y0, 256, 8);
      ctx.fillStyle = 'rgba(18,22,28,0.24)';
      ctx.fillRect(0, y0 + 8, 256, 6);

      // Continuous recessed horizontal glazing ribbon broken by crisp pilasters
      const ry = y0 + 22;
      const rh = fh - 40;
      ctx.fillStyle = '#152430';
      ctx.fillRect(0, ry - 4, 256, rh + 6);
      ctx.fillStyle = '#234962';
      ctx.fillRect(0, ry, 256, rh);

      // Soft horizontal sky glint along ribbon
      ctx.fillStyle = 'rgba(208,230,246,0.24)';
      ctx.fillRect(0, ry + 3, 256, rh * 0.32);

      // Mullions and thick stone pilasters
      for (let c = 0; c < 4; c++) {
        const px = c * 64;
        // Stone pilaster separating ribbon bays
        ctx.fillStyle = '#dfd9cf';
        ctx.fillRect(px, y0 + 8, 12, fh - 14);
        ctx.fillStyle = 'rgba(20,24,30,0.20)';
        ctx.fillRect(px + 12, ry - 2, 3, rh + 2);
        // Fine vertical window mullions inside bay
        ctx.fillStyle = '#cfd4d8';
        ctx.fillRect(px + 30, ry, 2, rh);
        ctx.fillRect(px + 48, ry, 2, rh);
      }
      // Crisp continuous stone sill beneath glazing ribbon
      ctx.fillStyle = '#e2ddd3';
      ctx.fillRect(0, ry + rh, 256, 6);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Neutral genteng clay/concrete tile texture (multiplies with roof vertex color)
  const makeRoofTileNeutral = () => {
    const rng = mulberry32(hashString('roof-tile-neutral-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#e2e2e0';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 16;
    const cols = 12;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Crisp horizontal overlap shadow line under each genteng course
      ctx.fillStyle = '#848482';
      ctx.fillRect(0, y + rh - 3.6, 256, 3.6);
      for (let c = 0; c < cols; c++) {
        const x = (c * cw + (r % 2 === 0 ? 0 : cw * 0.5)) % 256;
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? '#ededeb' : shade < 0.28 ? '#a4a4a2' : '#d2d2d0';
        ctx.globalAlpha = 0.38;
        ctx.fillRect(x, y, cw - 1, rh - 2.6);
        ctx.globalAlpha = 0.48;
        ctx.fillStyle = '#7e7e7c';
        ctx.fillRect(x, y, 1.9, rh);
      }
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Neutral corrugated zinc / spandek / metal rib roof texture
  const makeRoofRibNeutral = () => {
    const rng = mulberry32(hashString('roof-rib-neutral-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#d4d6d8';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = '#8c9094';
      ctx.fillRect(x, 0, 2.2, 256);
      ctx.fillStyle = '#eaeced';
      ctx.fillRect(x + 3, 0, 2.0, 256);
    }
    // Crisp panel overlap seam & subtle weathering
    ctx.fillStyle = 'rgba(48,50,54,0.22)';
    ctx.fillRect(0, 126, 256, 3);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(26,28,30,0.07)';
      ctx.fillRect(rng() * 256, rng() * 256, 4, 8);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Neutral weathered concrete flat roof deck texture
  const makeRoofDeckNeutral = () => {
    const rng = mulberry32(hashString('roof-deck-neutral-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#dadbd9';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(56,58,56,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(30,30,28,0.10)';
      ctx.fillRect(rng() * 256, rng() * 256, 3 + rng() * 5, 3 + rng() * 5);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // --- 2. Ground, paving, sidewalks, asphalt, road markings & natural slate-teal river water ---

  // Rich natural emerald tropical lawn texture (calibrated Mode Cerah maquette green)
  const makeGrass = () => {
    const rng = mulberry32(hashString('alun-grass-v4'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#46882d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2200; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = rng();
      ctx.fillStyle = r > 0.62 ? '#549936' : r < 0.32 ? '#367223' : '#46882d';
      ctx.globalAlpha = 0.38;
      ctx.fillRect(x, y, 2.5 + rng() * 5.5, 2.5 + rng() * 5.5);
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 6, 6, true, aniso);
  };

  // Plaza paving block grid (used by Tier A landmark plazas)
  const makePaving = () => {
    const rng = mulberry32(hashString('paving-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    ctx.fillStyle = '#b9b3a4';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.07)' : 'rgba(48,44,38,0.09)';
        ctx.fillRect(x, y, 32, 32);
      }
    }
    ctx.strokeStyle = 'rgba(56,52,46,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    return finalizeTexture(canvas, 8, 8, true, aniso);
  };

  // Crisp concrete sidewalk / trotoar texture with curbstone bevel & 2 m slab expansion joints
  const makeSidewalk = () => {
    const rng = mulberry32(hashString('sidewalk-curb-v1'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.fillStyle = '#c8c5bc';
    ctx.fillRect(0, 0, 512, 512);
    // Fine concrete sand aggregate
    for (let i = 0; i < 3600; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,252,0.07)' : 'rgba(38,40,42,0.08)';
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }
    // Crisp transverse concrete paving slab joints (~7 slabs per 14 m UV repeat)
    const slabs = 7;
    const slabH = 512 / slabs;
    for (let s = 0; s < slabs; s++) {
      const y = Math.round(s * slabH);
      ctx.fillStyle = 'rgba(52,50,46,0.38)';
      ctx.fillRect(0, y, 512, 3);
      ctx.fillStyle = 'rgba(246,244,238,0.28)';
      ctx.fillRect(0, y + 3, 512, 2);
    }
    // Outer sidewalk border & kerbstone longitudinal joints (left & right exposed trotoar edges)
    const drawCurbStrip = (x0, innerX) => {
      ctx.fillStyle = 'rgba(42,44,46,0.30)';
      ctx.fillRect(x0, 0, 4, 512);
      ctx.fillStyle = 'rgba(66,64,60,0.34)';
      ctx.fillRect(innerX, 0, 3, 512);
      ctx.fillStyle = 'rgba(246,244,238,0.24)';
      ctx.fillRect(innerX + 3, 0, 2, 512);
    };
    drawCurbStrip(0, 36);
    drawCurbStrip(508, 473);
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Seamless dark-charcoal asphalt with crisp fine mineral aggregate (local roads & parking aprons)
  const makeAsphalt = () => {
    const rng = mulberry32(hashString('asphalt-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.fillStyle = '#454b53';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle wheel track bands along V
    ctx.fillStyle = 'rgba(20,23,28,0.18)';
    ctx.fillRect(92, 0, 76, 512);
    ctx.fillRect(344, 0, 76, 512);
    for (let i = 0; i < 6200; i++) {
      ctx.fillStyle = rng() > 0.52 ? 'rgba(235,240,245,0.065)' : 'rgba(10,12,16,0.16)';
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Crisp major-arterial asphalt with dark curb gutter shadows & continuous white shoulder edge lines
  const makeRoadMajor = () => {
    const rng = mulberry32(hashString('road-major-v1'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.fillStyle = '#40464e';
    ctx.fillRect(0, 0, 512, 512);
    // Dual-lane subtle tire wear tracks
    ctx.fillStyle = 'rgba(18,21,26,0.20)';
    ctx.fillRect(88, 0, 86, 512);
    ctx.fillRect(338, 0, 86, 512);
    // Fine crisp mineral asphalt aggregate
    for (let i = 0; i < 6800; i++) {
      ctx.fillStyle = rng() > 0.52 ? 'rgba(232,238,244,0.07)' : 'rgba(10,12,16,0.17)';
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }
    // Crisp dark curb-gutter depth shadow along both road edges
    ctx.fillStyle = 'rgba(14,17,21,0.58)';
    ctx.fillRect(0, 0, 14, 512);
    ctx.fillRect(498, 0, 14, 512);
    // Crisp painted white-ivory edge/shoulder lines (high-clarity architectural maket road)
    ctx.fillStyle = 'rgba(242,240,232,0.88)';
    ctx.fillRect(22, 0, 8, 512);
    ctx.fillRect(482, 0, 8, 512);
    // Subtle aggregate grit over shoulder lines so paint feels grounded in asphalt
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = 'rgba(46,50,56,0.20)';
      const sx = rng() > 0.5 ? 22 + rng() * 8 : 482 + rng() * 8;
      ctx.fillRect(sx, rng() * 512, 2, 2);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Crisp thermoplastic matte white road-marking paint texture (centerlines & lane dashes)
  const makeRoadMarking = () => {
    const rng = mulberry32(hashString('road-marking-v1'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#f0eee7';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rng() > 0.55 ? 'rgba(255,254,250,0.10)' : 'rgba(52,56,62,0.10)';
      ctx.fillRect(rng() * 256, rng() * 256, 2, 2);
    }
    // Thin crisp anti-aliased bevel along paint sides
    ctx.fillStyle = 'rgba(42,46,52,0.18)';
    ctx.fillRect(0, 0, 4, 256);
    ctx.fillRect(252, 0, 4, 256);
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Crisp crushed-stone railway ballast bed with concrete/timber sleepers (bantalan rel)
  const makeRailBallastSleeper = () => {
    const rng = mulberry32(hashString('rail-ballast-sleeper-v2'));
    const { canvas, ctx } = makeCanvas(512);
    // Warm-cool crushed granite ballast gradient (slightly darker beveled shoulders)
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0.0, '#5a554e');
    grad.addColorStop(0.14, '#777168');
    grad.addColorStop(0.5, '#837d74');
    grad.addColorStop(0.86, '#777168');
    grad.addColorStop(1.0, '#5a554e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Fine crushed-stone ballast gravel aggregate
    for (let i = 0; i < 9500; i++) {
      const gx = rng() * 512;
      const gy = rng() * 512;
      const tone = rng();
      ctx.fillStyle = tone > 0.65
        ? 'rgba(222,216,206,0.22)'
        : tone < 0.30
          ? 'rgba(32,30,28,0.28)'
          : 'rgba(128,122,114,0.18)';
      ctx.fillRect(gx, gy, 2 + rng() * 3, 2 + rng() * 3);
    }

    // Crisp concrete/timber railway sleepers (bantalan) centered across 5.6 m ballast width
    // Track gauge = 1.067 m -> sleeper width ~2.3 m (~41% of 5.6 m = 210 px -> x=151..361)
    const sleeperCount = 10;
    const pitch = 512 / sleeperCount;
    const slX = 148;
    const slW = 216;
    const slH = 16;
    for (let s = 0; s < sleeperCount; s++) {
      const sy = Math.round(s * pitch + (pitch - slH) * 0.5);
      // Recessed ballast drop-shadow under sleeper
      ctx.fillStyle = 'rgba(20,18,16,0.52)';
      ctx.fillRect(slX - 3, sy + slH, slW + 6, 5);
      ctx.fillRect(slX - 3, sy - 2, slW + 6, 2);
      // Concrete/weathered-timber sleeper body
      ctx.fillStyle = s % 4 === 0 ? '#9c978d' : '#a7a298';
      ctx.fillRect(slX, sy, slW, slH);
      // Crisp sunlit top bevel along sleeper
      ctx.fillStyle = 'rgba(244,240,232,0.34)';
      ctx.fillRect(slX + 2, sy + 1, slW - 4, 3);
      // Dark steel rail fastening clips / pandrol tie-plates at ±0.5335 m (x ≈ 207 & 305)
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(198, sy - 1, 18, slH + 2);
      ctx.fillRect(296, sy - 1, 18, slH + 2);
    }

    // Subtle dark oil-stained railbed shadow strip down center & rail seat lines
    ctx.fillStyle = 'rgba(26,22,18,0.16)';
    ctx.fillRect(228, 0, 56, 512);
    ctx.fillStyle = 'rgba(22,20,18,0.36)';
    ctx.fillRect(203, 0, 8, 512);
    ctx.fillRect(301, 0, 8, 512);
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  // Natural dark slate-teal tropical river water with organic flow streaks
  const makeRiverWater = () => {
    const rng = mulberry32(hashString('river-water-v3'));
    const { canvas, ctx } = makeCanvas(512);
    ctx.scale(2, 2);
    // Cross-channel gradient: slightly lighter olive-teal banks -> deep slate-teal center
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, '#274b46');
    grad.addColorStop(0.22, '#1e4041');
    grad.addColorStop(0.5, '#17363a');
    grad.addColorStop(0.78, '#1e4041');
    grad.addColorStop(1.0, '#274b46');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle longitudinal current streaks & soft ripples (seamless along V)
    for (let i = 0; i < 480; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const w = 1.5 + rng() * 4.5;
      const h = 14 + rng() * 42;
      const bright = rng() > 0.52;
      ctx.fillStyle = bright ? 'rgba(88, 130, 124, 0.14)' : 'rgba(12, 28, 30, 0.24)';
      ctx.fillRect(x, y, w, h);
      if (y + h > 256) {
        ctx.fillRect(x, y - 256, w, h);
      }
    }
    // Fine shore darkening edges
    ctx.fillStyle = 'rgba(14, 26, 24, 0.38)';
    ctx.fillRect(0, 0, 10, 256);
    ctx.fillRect(246, 0, 10, 256);
    return finalizeTexture(canvas, 1, 1, true, aniso);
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
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  const makeConcreteFlatDeck = () => {
    const rng = mulberry32(hashString('roof-flat-concrete-v3'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#898b86';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(48,48,44,0.32)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,24,0.09)';
      ctx.fillRect(rng() * 256, rng() * 256, 5, 5);
    }
    return finalizeTexture(canvas, 1, 1, true, aniso);
  };

  const wallResNeutral = makeWallResNeutral();
  const wallCommNeutral = makeWallCommNeutral();
  const wallCivicNeutral = makeWallCivicNeutral();
  const roofTileNeutral = makeRoofTileNeutral();
  const roofRibNeutral = makeRoofRibNeutral();
  const roofDeckNeutral = makeRoofDeckNeutral();
  const grass = makeGrass();
  const paving = makePaving();
  const sidewalk = makeSidewalk();
  const asphalt = makeAsphalt();
  const roadMajor = makeRoadMajor();
  const roadMarking = makeRoadMarking();
  const railBallastSleeper = makeRailBallastSleeper();
  const riverWater = makeRiverWater();

  return {
    maxAnisotropy: aniso,
    // Primary neutral textures (for vertex-colored chunked buildings)
    wallResNeutral,
    wallCommNeutral,
    wallCivicNeutral,
    roofTileNeutral,
    roofRibNeutral,
    roofDeckNeutral,
    // Ground / street / marking / rail / water textures
    grass,
    paving,
    sidewalk,
    asphalt,
    roadMajor,
    roadMarking,
    railBallastSleeper,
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

// 10 crisp sunlit Indonesian residential plaster/stucco tones (calibrated for AgX Mode Cerah, strictly below bloom 1.22)
const WALL_PALETTE = [
  toLinearRGB('#ede7d9'), // sunlit warm ivory
  toLinearRGB('#e7ddc7'), // soft cream
  toLinearRGB('#ddd0b6'), // pale sandstone
  toLinearRGB('#eadcb6'), // buttercream
  toLinearRGB('#d3dae0'), // cool light concrete grey
  toLinearRGB('#cadbcc'), // soft sage-tinted plaster
  toLinearRGB('#cedce6'), // pale sky plaster
  toLinearRGB('#e1bfab'), // muted dusty terracotta/peach accent
  toLinearRGB('#e0d9cc'), // warm stone beige
  toLinearRGB('#e6e6e1'), // crisp architectural off-white
];

// Crisp modern commercial / ruko corridor wall palette (clearly distinct from residential, zero blowout)
const COMM_WALL_PALETTE = [
  toLinearRGB('#e8edf2'), // crisp commercial white-grey
  toLinearRGB('#cbd6e0'), // modern architectural cool grey
  toLinearRGB('#ece7dc'), // bright commercial ivory
  toLinearRGB('#b4c8d7'), // steel-blue commercial facade
  toLinearRGB('#e2dcd0'), // warm alabaster ruko
  toLinearRGB('#c3ccd4'), // sleek light slate plaster
];

// Dignified institutional light-stone/concrete palettes for Gedung Besar / Civic
const CIVIC_WALL_PALETTE = [
  toLinearRGB('#ece7dc'), // institutional limestone ivory
  toLinearRGB('#e4dbc9'), // warm travertine cream
  toLinearRGB('#d9e1e6'), // crisp institutional concrete
  toLinearRGB('#e1d8c5'), // pale heritage sand
];

// Rich non-uniform Indonesian roof palette (terracotta balanced with clay brown,
// warm ochre, dark espresso, charcoal slate/beton, cool zinc grey-blue, and concrete)
const ROOF_TERRACOTTA = [
  toLinearRGB('#c25c36'),
  toLinearRGB('#b4502f'),
  toLinearRGB('#a6462b'),
  toLinearRGB('#ca6a40'),
];
const ROOF_CLAY_BROWN = [
  toLinearRGB('#865034'),
  toLinearRGB('#784830'),
  toLinearRGB('#935d3d'),
];
const ROOF_OCHRE_CLAY = [
  toLinearRGB('#9e653e'),
  toLinearRGB('#ab7145'),
];
const ROOF_ESPRESSO = [
  toLinearRGB('#4f352a'),
  toLinearRGB('#5d3f31'),
];
const ROOF_CHARCOAL = [
  toLinearRGB('#3d434a'),
  toLinearRGB('#4d4a45'),
  toLinearRGB('#464d56'),
];
const ROOF_ZINC = [
  toLinearRGB('#51626d'),
  toLinearRGB('#607380'),
  toLinearRGB('#6e808b'),
];
const ROOF_SAGE_METAL = [
  toLinearRGB('#385e52'),
  toLinearRGB('#3b5868'),
];
const ROOF_CONCRETE = [
  toLinearRGB('#7b8186'),
  toLinearRGB('#8a8f93'),
  toLinearRGB('#6c7278'),
  toLinearRGB('#908f88'),
];

// Curated muted Indonesian shophouse canopy / awning hex tints (zero brands/stickers)
const AWNING_HEX_PALETTE = [
  0x2d526b, // deep slate blue
  0x2c5d47, // tropical forest green
  0x7c3b32, // muted burgundy-terracotta
  0x8e6534, // warm ochre canvas
  0x444b52, // architectural charcoal
  0xb8b2a4, // clean warm concrete-canvas
];

const TURF_LIGHT_RGB = toLinearRGB('#4c9134');
const TURF_DARK_RGB = toLinearRGB('#407e2b');
const TURF_CURB_RGB = toLinearRGB('#316021');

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

function makeFarBucket() {
  return { pos: [], norm: [], col: [], idx: [] };
}

function pushFarBuildingPrism(bucket, minX, maxX, minZ, maxZ, sinkY, roofTopY, style) {
  let x0 = minX;
  let x1 = maxX;
  let z0 = minZ;
  let z1 = maxZ;
  if (x1 - x0 < 0.25) {
    const mx = (x0 + x1) * 0.5;
    x0 = mx - 0.125;
    x1 = mx + 0.125;
  }
  if (z1 - z0 < 0.25) {
    const mz = (z0 + z1) * 0.5;
    z0 = mz - 0.125;
    z1 = mz + 0.125;
  }
  const y0 = sinkY;
  const y1 = Math.max(roofTopY, y0 + 0.5);

  // Calibrate albedo to match average linear luminance of neutral textured detailed chunks
  const wallMul = style.wallKind === 'comm' ? 0.68 : style.wallKind === 'civic' ? 0.70 : 0.72;
  const roofMul = style.roofKind === 'rib' ? 0.62 : style.roofKind === 'deck' ? 0.70 : 0.64;

  const wBotMul = wallMul * 0.72;
  const wbr = packU8(style.wallColor[0] * wBotMul);
  const wbg = packU8(style.wallColor[1] * wBotMul);
  const wbb = packU8(style.wallColor[2] * wBotMul);
  const wtr = packU8(style.wallColor[0] * wallMul);
  const wtg = packU8(style.wallColor[1] * wallMul);
  const wtb = packU8(style.wallColor[2] * wallMul);

  const rr = packU8(style.roofColor[0] * roofMul);
  const rg = packU8(style.roofColor[1] * roofMul);
  const rb = packU8(style.roofColor[2] * roofMul);

  const pos = bucket.pos;
  const norm = bucket.norm;
  const col = bucket.col;
  const idx = bucket.idx;
  const base = pos.length / 3;
  const n = FAR_DIAG_NORM;

  // 4 bottom wall verts (0..3), 4 top wall verts (4..7), 4 flat roof cap verts (8..11)
  pos.push(
    x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1,
    x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1,
    x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1
  );
  norm.push(
    -n, 0, -n, n, 0, -n, n, 0, n, -n, 0, n,
    -n, 0, -n, n, 0, -n, n, 0, n, -n, 0, n,
    0, 127, 0, 0, 127, 0, 0, 127, 0, 0, 127, 0
  );
  col.push(
    wbr, wbg, wbb, wbr, wbg, wbb, wbr, wbg, wbb, wbr, wbg, wbb,
    wtr, wtg, wtb, wtr, wtg, wtb, wtr, wtg, wtb, wtr, wtg, wtb,
    rr, rg, rb, rr, rg, rb, rr, rg, rb, rr, rg, rb
  );
  // CCW outward triangles: +Z, +X, -Z, -X, +Y (10 triangles total)
  idx.push(
    base + 3, base + 2, base + 6, base + 3, base + 6, base + 7,
    base + 2, base + 1, base + 5, base + 2, base + 5, base + 6,
    base + 1, base + 0, base + 4, base + 1, base + 4, base + 5,
    base + 0, base + 3, base + 7, base + 0, base + 7, base + 4,
    base + 8, base + 11, base + 10, base + 8, base + 10, base + 9
  );
}

function buildFarProxyMesh(bucket, mat, name) {
  if (!bucket.pos.length) return null;
  const vertCount = bucket.pos.length / 3;
  const indexArray = vertCount <= 65535 ? new Uint16Array(bucket.idx) : new Uint32Array(bucket.idx);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bucket.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bucket.norm), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(bucket.col), 3, true));
  g.setIndex(new THREE.BufferAttribute(indexArray, 1));
  g.computeBoundingSphere();

  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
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
 * Compute footprint area, bounding box, aspect ratio, and clean 4-corner OBB
 * for rectangular / near-rectangular footprints (4 to 8 vertices) so true
 * pelana (gable) roofs align cleanly with building walls.
 */
function analyzeFootprint(ring) {
  const n = Math.floor(ring.length / 2);
  const area = Math.abs(signedAreaXZ(ring));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let longestLenSq = 0;
  let longDx = 1;
  let longDz = 0;

  for (let i = 0; i < n; i++) {
    const vx = ring[i * 2];
    const vz = ring[i * 2 + 1];
    if (vx < minX) minX = vx;
    if (vx > maxX) maxX = vx;
    if (vz < minZ) minZ = vz;
    if (vz > maxZ) maxZ = vz;
    const j = (i + 1) % n;
    const dx = ring[j * 2] - vx;
    const dz = ring[j * 2 + 1] - vz;
    const l2 = dx * dx + dz * dz;
    if (l2 > longestLenSq) {
      longestLenSq = l2;
      longDx = dx;
      longDz = dz;
    }
  }

  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;

  if (n === 4) {
    const d01 = Math.hypot(ring[2] - ring[0], ring[3] - ring[1]);
    const d12 = Math.hypot(ring[4] - ring[2], ring[5] - ring[3]);
    const d23 = Math.hypot(ring[6] - ring[4], ring[7] - ring[5]);
    const d30 = Math.hypot(ring[0] - ring[6], ring[1] - ring[7]);
    const lenA = (d01 + d23) * 0.5;
    const lenB = (d12 + d30) * 0.5;
    const aspectRatio = Math.max(lenA, lenB) / Math.max(0.5, Math.min(lenA, lenB));
    return { area, minX, maxX, minZ, maxZ, spanX, spanZ, aspectRatio, gableRing: ring };
  }

  let gableRing = null;
  let aspectRatio = Math.max(spanX, spanZ) / Math.max(0.5, Math.min(spanX, spanZ));
  if (n >= 5 && n <= 8 && longestLenSq > 0.25) {
    const lLen = Math.sqrt(longestLenSq);
    const ux = longDx / lLen;
    const uz = longDz / lLen;
    const vx = -uz;
    const vz = ux;
    let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
    for (let i = 0; i < n; i++) {
      const px = ring[i * 2];
      const pz = ring[i * 2 + 1];
      const pu = px * ux + pz * uz;
      const pv = px * vx + pz * vz;
      if (pu < uMin) uMin = pu;
      if (pu > uMax) uMax = pu;
      if (pv < vMin) vMin = pv;
      if (pv > vMax) vMax = pv;
    }
    const uSpan = uMax - uMin;
    const vSpan = vMax - vMin;
    const obbArea = uSpan * vSpan;
    if (obbArea > 1 && area / obbArea >= 0.88) {
      aspectRatio = Math.max(uSpan, vSpan) / Math.max(0.5, Math.min(uSpan, vSpan));
      const obb = [
        uMin * ux + vMin * vx, uMin * uz + vMin * vz,
        uMin * ux + vMax * vx, uMin * uz + vMax * vz,
        uMax * ux + vMax * vx, uMax * uz + vMax * vz,
        uMax * ux + vMin * vx, uMax * uz + vMin * vz,
      ];
      gableRing = ensureOutwardRing(obb);
    }
  }

  return { area, minX, maxX, minZ, maxZ, spanX, spanZ, aspectRatio, gableRing };
}

/**
 * Spatial segment grid for fast <= 28 m corridor frontage checks on
 * verified Purwokerto Timur & Purwokerto Barat commercial corridors.
 */
function buildCorridorSpatialIndex(roads, corridorRx = PWT_TIMUR_CORRIDOR_RX, marketResRx = null, cellSize = 60) {
  const segs = [];
  const grid = new Map();

  for (let i = 0; i < (roads || []).length; i++) {
    const r = roads[i];
    if (!r || r.underground || !r.p || r.p.length < 4) continue;
    if (UNDERPASS_RAMP_IDS.has(r.id)) continue;
    if (r.c === 'service' || r.c === 'path') continue;
    const isMajor = r.c === 'primary' || r.c === 'secondary' || r.c === 'trunk';
    const isNamedCorridor = r.c === 'tertiary' && corridorRx.test(r.n || '');
    const isMarketRes = marketResRx !== null && r.c === 'residential' && marketResRx.test(r.n || '');
    if (!isMajor && !isNamedCorridor && !isMarketRes) continue;

    const p = r.p;
    for (let k = 0; k < p.length - 2; k += 2) {
      const ax = p[k];
      const az = p[k + 1];
      const bx = p[k + 2];
      const bz = p[k + 3];
      if (Math.hypot(bx - ax, bz - az) < 0.2) continue;
      const idx = segs.length;
      segs.push([ax, az, bx, bz]);

      const minGx = Math.floor((Math.min(ax, bx) - 32) / cellSize);
      const maxGx = Math.floor((Math.max(ax, bx) + 32) / cellSize);
      const minGz = Math.floor((Math.min(az, bz) - 32) / cellSize);
      const maxGz = Math.floor((Math.max(az, bz) + 32) / cellSize);
      for (let gx = minGx; gx <= maxGx; gx++) {
        for (let gz = minGz; gz <= maxGz; gz++) {
          const key = `${gx},${gz}`;
          let arr = grid.get(key);
          if (!arr) {
            arr = [];
            grid.set(key, arr);
          }
          arr.push(idx);
        }
      }
    }
  }

  return function findNearestCorridor(px, pz, maxDistM = 28) {
    const gx = Math.floor(px / cellSize);
    const gz = Math.floor(pz / cellSize);
    const arr = grid.get(`${gx},${gz}`);
    if (!arr) return null;

    let bestDistSq = maxDistM * maxDistM;
    let bestQx = 0;
    let bestQz = 0;
    let found = false;

    for (let i = 0; i < arr.length; i++) {
      const s = segs[arr[i]];
      const ax = s[0], az = s[1], bx = s[2], bz = s[3];
      const dx = bx - ax;
      const dz = bz - az;
      const l2 = dx * dx + dz * dz;
      let t = l2 > 1e-6 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const qx = ax + t * dx;
      const qz = az + t * dz;
      const d2 = (px - qx) * (px - qx) + (pz - qz) * (pz - qz);
      if (d2 <= bestDistSq) {
        bestDistSq = d2;
        bestQx = qx;
        bestQz = qz;
        found = true;
      }
    }
    return found ? { distSq: bestDistSq, rx: bestQx, rz: bestQz } : null;
  };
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

function pushExtrudedWalls(bucket, ring, sinkY, topY, tileW, tileH, rgb, botAO = 0.72, topAO = 1.00) {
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

  const tr = packU8(rgb[0] * 1.03), tg = packU8(rgb[1] * 1.03), tb = packU8(rgb[2] * 1.03);
  const lr = packU8(rgb[0] * 0.94), lg = packU8(rgb[1] * 0.94), lb = packU8(rgb[2] * 0.94);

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

function pushTriUpward(bucket, ax, ay, az, bx, by, bz, cxp, cyp, czp, uA, vA, uB, vB, uC, vC, cAR, cAG, cAB, cBR, cBG, cBB, cCR, cCG, cCB) {
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
  const e2x = cxp - ax, e2y = cyp - ay, e2z = czp - az;
  let nx = e1y * e2z - e1z * e2y;
  let ny = e1z * e2x - e1x * e2z;
  let nz = e1x * e2y - e1y * e2x;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  if (ny < 0) {
    nx = -nx; ny = -ny; nz = -nz;
  }
  const inx = packI8(nx / nLen);
  const iny = packI8(ny / nLen);
  const inz = packI8(nz / nLen);
  bucket.pos.push(ax, ay, az, bx, by, bz, cxp, cyp, czp);
  bucket.norm.push(inx, iny, inz, inx, iny, inz, inx, iny, inz);
  bucket.col.push(cAR, cAG, cAB, cBR, cBG, cBB, cCR, cCG, cCB);
  bucket.uv.push(uA, vA, uB, vB, uC, vC);
}

/**
 * True Indonesian pelana (gable) roof with overhanging eaves, bargeboard fascia
 * lips, crisp straight ridge, wall-colored triangular gable end tympanums pushed
 * to wallBucket, and optional stepped parapet lip for commercial corridor ruko.
 */
function pushOverhangingGableRoof(roofBucket, wallBucket, ring4, eaveY, peakBoost, tileScale, roofRgb, wallRgb, steppedParapet = false) {
  const offR = offsetRing(ring4, 0.46);
  const fasciaBot = eaveY - 0.22;
  const peakY = eaveY + peakBoost;

  const p = [
    [ring4[0], ring4[1]], [ring4[2], ring4[3]], [ring4[4], ring4[5]], [ring4[6], ring4[7]],
  ];
  const op = [
    [offR[0], offR[1]], [offR[2], offR[3]], [offR[4], offR[5]], [offR[6], offR[7]],
  ];

  const d01 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
  const d12 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
  const d23 = Math.hypot(p[3][0] - p[2][0], p[3][1] - p[2][1]);
  const d30 = Math.hypot(p[0][0] - p[3][0], p[0][1] - p[3][1]);
  const lenA = (d01 + d23) * 0.5;
  const lenB = (d12 + d30) * 0.5;
  const shift = lenB > lenA ? 1 : 0;

  // Long eaves: 0->1 and 2->3; short gable ends: 1->2 and 3->0
  const rv0 = p[shift], rv1 = p[(shift + 1) % 4], rv2 = p[(shift + 2) % 4], rv3 = p[(shift + 3) % 4];
  const ov0 = op[shift], ov1 = op[(shift + 1) % 4], ov2 = op[(shift + 2) % 4], ov3 = op[(shift + 3) % 4];

  const or0x = (ov3[0] + ov0[0]) * 0.5, or0z = (ov3[1] + ov0[1]) * 0.5;
  const or1x = (ov1[0] + ov2[0]) * 0.5, or1z = (ov1[1] + ov2[1]) * 0.5;
  const rm0x = (rv3[0] + rv0[0]) * 0.5, rm0z = (rv3[1] + rv0[1]) * 0.5;
  const rm1x = (rv1[0] + rv2[0]) * 0.5, rm1z = (rv1[1] + rv2[1]) * 0.5;

  const pr = packU8(roofRgb[0] * 1.04), pg = packU8(roofRgb[1] * 1.04), pb = packU8(roofRgb[2] * 1.04);
  const er = packU8(roofRgb[0] * 0.88), eg = packU8(roofRgb[1] * 0.88), eb = packU8(roofRgb[2] * 0.88);
  const fr = packU8(roofRgb[0] * 0.72), fg = packU8(roofRgb[1] * 0.72), fb = packU8(roofRgb[2] * 0.72);

  const shortLen = Math.min(lenA, lenB);
  const longLen = Math.max(lenA, lenB);
  const sL = Math.hypot(shortLen * 0.5 + 0.46, peakBoost) / tileScale;
  const eL = (longLen + 0.92) / tileScale;

  // 1. Two crisp rectangular roof slopes
  pushTriUpward(roofBucket, ov0[0], eaveY, ov0[1], ov1[0], eaveY, ov1[1], or1x, peakY, or1z, 0, 0, eL, 0, eL, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
  pushTriUpward(roofBucket, ov0[0], eaveY, ov0[1], or1x, peakY, or1z, or0x, peakY, or0z, 0, 0, eL, sL, 0, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);

  pushTriUpward(roofBucket, ov2[0], eaveY, ov2[1], ov3[0], eaveY, ov3[1], or0x, peakY, or0z, 0, 0, eL, 0, eL, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
  pushTriUpward(roofBucket, ov2[0], eaveY, ov2[1], or0x, peakY, or0z, or1x, peakY, or1z, 0, 0, eL, sL, 0, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);

  // 2. Eave fascia lips along the two long eaves
  const pushFasciaQuad = (ax, ay0, az, bx, by0, bz, ay1, by1) => {
    const el = Math.hypot(bx - ax, bz - az);
    if (el < 0.12) return;
    const nx = packI8(-(bz - az) / el);
    const nz = packI8((bx - ax) / el);
    roofBucket.pos.push(ax, ay0, az, bx, by0, bz, bx, by1, bz, ax, ay0, az, bx, by1, bz, ax, ay1, az);
    roofBucket.norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    roofBucket.col.push(fr, fg, fb, fr, fg, fb, er, eg, eb, fr, fg, fb, er, eg, eb, er, eg, eb);
    roofBucket.uv.push(0, 0, el / tileScale, 0, el / tileScale, 0.08, 0, 0, el / tileScale, 0.08, 0, 0.08);
  };
  pushFasciaQuad(ov0[0], fasciaBot, ov0[1], ov1[0], fasciaBot, ov1[1], eaveY, eaveY);
  pushFasciaQuad(ov2[0], fasciaBot, ov2[1], ov3[0], fasciaBot, ov3[1], eaveY, eaveY);

  // 3. Sloped bargeboard rake trims on both overhanging gable ends
  const rakeDrop = 0.20;
  pushFasciaQuad(ov1[0], eaveY - rakeDrop, ov1[1], or1x, peakY - rakeDrop, or1z, eaveY, peakY);
  pushFasciaQuad(or1x, peakY - rakeDrop, or1z, ov2[0], eaveY - rakeDrop, ov2[1], peakY, eaveY);
  pushFasciaQuad(ov3[0], eaveY - rakeDrop, ov3[1], or0x, peakY - rakeDrop, or0z, eaveY, peakY);
  pushFasciaQuad(or0x, peakY - rakeDrop, or0z, ov0[0], eaveY - rakeDrop, ov0[1], peakY, eaveY);

  // 4. Vertical wall-colored triangular gable end tympanums (gunungan) on exact wall plane
  const wBotR = packU8(wallRgb[0] * 0.94), wBotG = packU8(wallRgb[1] * 0.94), wBotB = packU8(wallRgb[2] * 0.94);
  const wTopR = packU8(wallRgb[0] * 1.02), wTopG = packU8(wallRgb[1] * 1.02), wTopB = packU8(wallRgb[2] * 1.02);
  const tympPeakY = steppedParapet ? peakY + 0.34 : peakY;

  const pushGableEndWall = (ax, az, bx, bz, mx, mz) => {
    const dx = bx - ax;
    const dz = bz - az;
    const el = Math.hypot(dx, dz);
    if (el < 0.15) return;
    const nx = packI8(-dz / el);
    const nz = packI8(dx / el);
    // Outward CCW winding verified for signedAreaXZ < 0
    wallBucket.pos.push(ax, eaveY, az, bx, eaveY, bz, mx, tympPeakY, mz);
    wallBucket.norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz);
    wallBucket.col.push(wBotR, wBotG, wBotB, wBotR, wBotG, wBotB, wTopR, wTopG, wTopB);
    wallBucket.uv.push(0, 0, 0.12, 0, 0.06, 0.12);
    if (steppedParapet) {
      // Raised crisp shophouse stepped-gable parapet lip above eave line
      const lipY = eaveY + 0.34;
      wallBucket.pos.push(
        ax, eaveY, az, bx, eaveY, bz, bx, lipY, bz,
        ax, eaveY, az, bx, lipY, bz, ax, lipY, az
      );
      wallBucket.norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
      wallBucket.col.push(wTopR, wTopG, wTopB, wTopR, wTopG, wTopB, wTopR, wTopG, wTopB, wTopR, wTopG, wTopB, wTopR, wTopG, wTopB, wTopR, wTopG, wTopB);
      wallBucket.uv.push(0, 0, 0.12, 0, 0.12, 0.05, 0, 0, 0.12, 0.05, 0, 0.05);
    }
  };

  pushGableEndWall(rv1[0], rv1[1], rv2[0], rv2[1], rm1x, rm1z);
  pushGableEndWall(rv3[0], rv3[1], rv0[0], rv0[1], rm0x, rm0z);
}

function pushOverhangingHipRoof(bucket, ring, eaveY, peakBoost, tileScale, rgb) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  const offR = offsetRing(ring, 0.48);
  const fasciaBot = eaveY - 0.22;
  const peakY = eaveY + peakBoost;

  const pr = packU8(rgb[0] * 1.04);
  const pg = packU8(rgb[1] * 1.04);
  const pb = packU8(rgb[2] * 1.04);
  const er = packU8(rgb[0] * 0.88);
  const eg = packU8(rgb[1] * 0.88);
  const eb = packU8(rgb[2] * 0.88);
  const fr = packU8(rgb[0] * 0.74);
  const fg = packU8(rgb[1] * 0.74);
  const fb = packU8(rgb[2] * 0.74);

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

    pos.push(ox0, fasciaBot, oz0, ox1, fasciaBot, oz1, ox1, eaveY, oz1, ox0, fasciaBot, oz0, ox1, eaveY, oz1, ox0, eaveY, oz0);
    norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
    col.push(fr, fg, fb, fr, fg, fb, er, eg, eb, fr, fg, fb, er, eg, eb, er, eg, eb);
    uv.push(0, 0, el / tileScale, 0, el / tileScale, 0.08, 0, 0, el / tileScale, 0.08, 0, 0.08);
  }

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

    if (ratio > 1.16) {
      const shift = lenB > lenA ? 1 : 0;
      const v0 = p[shift];
      const v1 = p[(shift + 1) % 4];
      const v2 = p[(shift + 2) % 4];
      const v3 = p[(shift + 3) % 4];
      const m0x = (v3[0] + v0[0]) * 0.5, m0z = (v3[1] + v0[1]) * 0.5;
      const m1x = (v1[0] + v2[0]) * 0.5, m1z = (v1[1] + v2[1]) * 0.5;
      const rdx = m1x - m0x, rdz = m1z - m0z;
      const rSpan = Math.hypot(rdx, rdz);
      const shortLen = Math.min(lenA, lenB);
      const inset = Math.min(shortLen * 0.44, rSpan * 0.34);
      const ux = rSpan > 1e-4 ? rdx / rSpan : 1;
      const uz = rSpan > 1e-4 ? rdz / rSpan : 0;
      const r0x = m0x + ux * inset, r0z = m0z + uz * inset;
      const r1x = m1x - ux * inset, r1z = m1z - uz * inset;

      const sL = Math.hypot(shortLen * 0.5, peakBoost) / tileScale;
      const eL = Math.hypot(v1[0] - v0[0], v1[1] - v0[1]) / tileScale;
      const eS = shortLen / tileScale;
      pushTriUpward(bucket, v0[0], eaveY, v0[1], v1[0], eaveY, v1[1], r1x, peakY, r1z, 0, 0, eL, 0, eL * 0.72, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      pushTriUpward(bucket, v0[0], eaveY, v0[1], r1x, peakY, r1z, r0x, peakY, r0z, 0, 0, eL * 0.72, sL, eL * 0.28, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);
      pushTriUpward(bucket, v2[0], eaveY, v2[1], v3[0], eaveY, v3[1], r0x, peakY, r0z, 0, 0, eL, 0, eL * 0.72, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      pushTriUpward(bucket, v2[0], eaveY, v2[1], r0x, peakY, r0z, r1x, peakY, r1z, 0, 0, eL * 0.72, sL, eL * 0.28, sL, er, eg, eb, pr, pg, pb, pr, pg, pb);
      pushTriUpward(bucket, v1[0], eaveY, v1[1], v2[0], eaveY, v2[1], r1x, peakY, r1z, 0, 0, eS, 0, eS * 0.5, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
      pushTriUpward(bucket, v3[0], eaveY, v3[1], v0[0], eaveY, v0[1], r0x, peakY, r0z, 0, 0, eS, 0, eS * 0.5, sL, er, eg, eb, er, eg, eb, pr, pg, pb);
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
    pushTriUpward(
      bucket,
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
  const prBot = packU8(rgb[0] * 0.90);
  const pgBot = packU8(rgb[1] * 0.90);
  const pbBot = packU8(rgb[2] * 0.90);
  const prTop = packU8(rgb[0] * 1.03);
  const pgTop = packU8(rgb[1] * 1.03);
  const pbTop = packU8(rgb[2] * 1.03);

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

/**
 * Ground-hugging green athletic turf field pad (0.22 m thick) for OSM tagging
 * anomaly w867542264 (Mersi running field), preserving exact building count
 * without touching raw OSM data.
 */
function pushAthleticTurfPad(bucket, ring, sampler) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  const padThick = 0.22;
  const skirtDepth = 0.36;
  const tileScale = 16;

  // Subdivide 4-corner field into a 6x6 terrain-hugging grid with subtle turf stripes
  if (n === 4) {
    const x0 = ring[0], z0 = ring[1];
    const x1 = ring[2], z1 = ring[3];
    const x2 = ring[4], z2 = ring[5];
    const x3 = ring[6], z3 = ring[7];
    const segU = 6;
    const segV = 6;
    const bilerp = (u, v) => {
      const a0 = (1 - u) * (1 - v);
      const a1 = u * (1 - v);
      const a2 = u * v;
      const a3 = (1 - u) * v;
      const px = a0 * x0 + a1 * x1 + a2 * x2 + a3 * x3;
      const pz = a0 * z0 + a1 * z1 + a2 * z2 + a3 * z3;
      const py = sampler.getTerrainHeight(px, pz) + padThick;
      return [px, py, pz];
    };

    for (let iv = 0; iv < segV; iv++) {
      const v0 = iv / segV;
      const v1 = (iv + 1) / segV;
      const stripeRgb = iv % 2 === 0 ? TURF_LIGHT_RGB : TURF_DARK_RGB;
      const cr = packU8(stripeRgb[0]);
      const cg = packU8(stripeRgb[1]);
      const cb = packU8(stripeRgb[2]);
      for (let iu = 0; iu < segU; iu++) {
        const u0 = iu / segU;
        const u1 = (iu + 1) / segU;
        const p00 = bilerp(u0, v0);
        const p10 = bilerp(u1, v0);
        const p11 = bilerp(u1, v1);
        const p01 = bilerp(u0, v1);
        pushTriUpward(
          bucket,
          p00[0], p00[1], p00[2], p01[0], p01[1], p01[2], p11[0], p11[1], p11[2],
          p00[0] / tileScale, p00[2] / tileScale, p01[0] / tileScale, p01[2] / tileScale, p11[0] / tileScale, p11[2] / tileScale,
          cr, cg, cb, cr, cg, cb, cr, cg, cb
        );
        pushTriUpward(
          bucket,
          p00[0], p00[1], p00[2], p11[0], p11[1], p11[2], p10[0], p10[1], p10[2],
          p00[0] / tileScale, p00[2] / tileScale, p11[0] / tileScale, p11[2] / tileScale, p10[0] / tileScale, p10[2] / tileScale,
          cr, cg, cb, cr, cg, cb, cr, cg, cb
        );
      }
    }
  } else {
    const contour = [];
    for (let i = 0; i < n; i++) {
      contour.push(new THREE.Vector2(ring[i * 2], ring[i * 2 + 1]));
    }
    const faces = THREE.ShapeUtils.triangulateShape(contour, []);
    const cr = packU8(TURF_LIGHT_RGB[0]);
    const cg = packU8(TURF_LIGHT_RGB[1]);
    const cb = packU8(TURF_LIGHT_RGB[2]);
    for (let f = 0; f < faces.length; f++) {
      const tri = faces[f];
      const ax = contour[tri[0]].x, az = contour[tri[0]].y;
      const bx = contour[tri[1]].x, bz = contour[tri[1]].y;
      const cx = contour[tri[2]].x, cz = contour[tri[2]].y;
      const ay = sampler.getTerrainHeight(ax, az) + padThick;
      const by = sampler.getTerrainHeight(bx, bz) + padThick;
      const cy = sampler.getTerrainHeight(cx, cz) + padThick;
      pushTriUpward(
        bucket,
        ax, ay, az, bx, by, bz, cx, cy, cz,
        ax / tileScale, az / tileScale, bx / tileScale, bz / tileScale, cx / tileScale, cz / tileScale,
        cr, cg, cb, cr, cg, cb, cr, cg, cb
      );
    }
  }

  // Ground-hugging perimeter curb skirt (0.22 m above terrain down to -0.36 m)
  const kr = packU8(TURF_CURB_RGB[0]);
  const kg = packU8(TURF_CURB_RGB[1]);
  const kb = packU8(TURF_CURB_RGB[2]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = ring[i * 2], az = ring[i * 2 + 1];
    const bx = ring[j * 2], bz = ring[j * 2 + 1];
    const edgeLen = Math.hypot(bx - ax, bz - az);
    if (edgeLen < 0.2) continue;
    const steps = Math.max(1, Math.ceil(edgeLen / 18));
    const nx = packI8(-(bz - az) / edgeLen);
    const nz = packI8((bx - ax) / edgeLen);
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const px0 = ax + (bx - ax) * t0, pz0 = az + (bz - az) * t0;
      const px1 = ax + (bx - ax) * t1, pz1 = az + (bz - az) * t1;
      const g0 = sampler.getTerrainHeight(px0, pz0);
      const g1 = sampler.getTerrainHeight(px1, pz1);
      bucket.pos.push(
        px0, g0 - skirtDepth, pz0, px1, g1 - skirtDepth, pz1, px1, g1 + padThick, pz1,
        px0, g0 - skirtDepth, pz0, px1, g1 + padThick, pz1, px0, g0 + padThick, pz0
      );
      bucket.norm.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
      bucket.col.push(kr, kg, kb, kr, kg, kb, kr, kg, kb, kr, kg, kb, kr, kg, kb, kr, kg, kb);
      bucket.uv.push(0, 0, 0.2, 0, 0.2, 0.1, 0, 0, 0.2, 0.1, 0, 0.1);
    }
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

function buildCompactMesh(bucket, mat, name, castShadow = true) {
  if (!bucket.pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bucket.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bucket.norm), 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(bucket.col), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bucket.uv), 2));
  g.computeBoundingSphere();

  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

// --- Shared Cached 3D Facade Relief Unit Geometries (Reused Across All Districts) ---

let _cachedRecessFrameGeo = null;
let _cachedGlazingGeo = null;
let _cachedAwningGeo = null;

function pushUnitBoxPart(pos, norm, col, x0, x1, y0, y1, z0, z1, aoTop = 1.06, aoFront = 0.96, aoSide = 0.78, aoBot = 0.54) {
  const pushQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, nx, ny, nz, ao) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, dx, dy, dz);
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz);
    col.push(ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao, ao);
  };
  // +Z front face
  pushQuad(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1, aoFront);
  // +Y top face
  pushQuad(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 0, 1, 0, aoTop);
  // -Y bottom face (lintel/sill underside reveal shadow)
  pushQuad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0, -1, 0, aoBot);
  // +X right face
  pushQuad(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 1, 0, 0, aoSide);
  // -X left face
  pushQuad(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0, aoSide);
}

/**
 * Unit 3D recessed window/door surround frame: protruding lintel visor,
 * sill ledge, and left/right jambs (z in [0, 1] protruding outward along +Z).
 */
function getRecessFrameGeo() {
  if (_cachedRecessFrameGeo) return _cachedRecessFrameGeo;
  const pos = [];
  const norm = [];
  const col = [];
  // Protruding top lintel hood (deepest overhang casting reveal shadow)
  pushUnitBoxPart(pos, norm, col, -0.58, 0.58, 0.44, 0.58, 0.0, 1.00, 1.08, 0.98, 0.80, 0.52);
  // Protruding bottom sill ledge
  pushUnitBoxPart(pos, norm, col, -0.56, 0.56, -0.58, -0.44, 0.0, 0.88, 1.06, 0.96, 0.78, 0.56);
  // Left recessed jamb pier
  pushUnitBoxPart(pos, norm, col, -0.53, -0.42, -0.44, 0.44, 0.0, 0.70, 0.96, 0.92, 0.66, 0.62);
  // Right recessed jamb pier
  pushUnitBoxPart(pos, norm, col, 0.42, 0.53, -0.44, 0.44, 0.0, 0.70, 0.96, 0.92, 0.66, 0.62);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  _cachedRecessFrameGeo = g;
  return g;
}

/**
 * Unit recessed glazing / door core panel sitting deeply behind the surround
 * frame (z in [0.02, 0.18]) with vertical sky-glint / lintel-shadow gradient.
 */
function getGlazingGeo() {
  if (_cachedGlazingGeo) return _cachedGlazingGeo;
  const pos = [];
  const norm = [];
  const col = [];
  const x0 = -0.44, x1 = 0.44, y0 = -0.46, y1 = 0.46, z = 0.14;
  // Front face recessed inside frame: top darkened under lintel, mid bright sky catchlight
  pos.push(
    x0, y0, z, x1, y0, z, x1, y1, z,
    x0, y0, z, x1, y1, z, x0, y1, z
  );
  norm.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1);
  // Subtle recessed depth AO gradient (darker right under lintel, brighter lower reflection)
  col.push(
    1.04, 1.04, 1.04, 1.04, 1.04, 1.04, 0.70, 0.70, 0.70,
    1.04, 1.04, 1.04, 0.70, 0.70, 0.70, 0.70, 0.70, 0.70
  );

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  _cachedGlazingGeo = g;
  return g;
}

/**
 * Unit sloped 3D shophouse canopy / entry awning (z in [0, 1] outward along +Z).
 */
function getAwningGeo() {
  if (_cachedAwningGeo) return _cachedAwningGeo;
  const pos = [];
  const norm = [];
  const col = [];

  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz, ao) => {
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    col.push(ao, ao, ao, ao, ao, ao, ao, ao, ao);
  };

  const x0 = -0.5, x1 = 0.5;
  const yWall = 0.28;
  const yTip = -0.02;
  const yVal = -0.32;
  const z0 = 0.0;
  const z1 = 1.0;

  // Sloped top roof plane (+Y/+Z normal)
  pushTri(x0, yTip, z1, x1, yTip, z1, x1, yWall, z0, 1.08);
  pushTri(x0, yTip, z1, x1, yWall, z0, x0, yWall, z0, 1.08);
  // Crisp vertical front valance fascia (+Z normal)
  pushTri(x0, yVal, z1, x1, yVal, z1, x1, yTip, z1, 0.86);
  pushTri(x0, yVal, z1, x1, yTip, z1, x0, yTip, z1, 0.86);
  // Right end cap (+X normal)
  pushTri(x1, yTip, z1, x1, yVal, z1, x1, yWall, z0, 0.76);
  pushTri(x1, yVal, z1, x1, yVal + 0.14, z0, x1, yWall, z0, 0.76);
  // Left end cap (-X normal)
  pushTri(x0, yVal, z1, x0, yTip, z1, x0, yWall, z0, 0.76);
  pushTri(x0, yVal + 0.14, z0, x0, yVal, z1, x0, yWall, z0, 0.76);
  // Dark shadowed underside (-Y normal)
  pushTri(x0, yVal + 0.12, z0, x1, yVal + 0.12, z0, x1, yVal, z1, 0.48);
  pushTri(x0, yVal + 0.12, z0, x1, yVal, z1, x0, yVal, z1, 0.48);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeBoundingSphere();
  _cachedAwningGeo = g;
  return g;
}

function pickBuildingStyle(b, effKind, aspectRatio, canGable, h, n, area, isTwoTierComm) {
  const hSeed = hashString(String(b.id || `${Math.round(b.cx)},${Math.round(b.cz)}`));
  const colorRoll = (hSeed % 1000) / 1000;
  const roofRoll = ((hSeed >>> 3) % 1000) / 1000;
  const sub = (hSeed >>> 10) & 0xff;
  const wIdx = (hSeed >>> 18) % WALL_PALETTE.length;
  // Subtle deterministic +-4% tone variation so adjacent houses stay visually distinct
  const jitter = 0.96 + ((hSeed >>> 24) % 9) * 0.01;

  // Wall palette + material class
  let wallKind = 'res';
  let wallRgb = WALL_PALETTE[wIdx];
  if (effKind === 'ruko') {
    wallKind = 'comm';
    wallRgb = COMM_WALL_PALETTE[sub % COMM_WALL_PALETTE.length];
  } else if (effKind === 'civic') {
    wallKind = 'civic';
    wallRgb = CIVIC_WALL_PALETTE[sub % CIVIC_WALL_PALETTE.length];
  } else if (effKind === 'industrial') {
    wallKind = 'res';
    wallRgb = WALL_PALETTE[4]; // cool light concrete grey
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

  // --- 1. Deterministic Roof Form: ~35-40% gable (pelana), ~40-45% hip (limasan), ~15-20% flat ---
  let roofForm = 'hip'; // 'gable' | 'hip' | 'flat'
  let steppedGable = false;

  if (isTwoTierComm || n > 10 || (h >= 12.5 && effKind !== 'residential')) {
    roofForm = 'flat';
  } else if (effKind === 'industrial') {
    roofForm = canGable ? 'gable' : 'hip';
  } else if (effKind === 'ruko') {
    // Crisp modern shophouse rooflines: flat parapet or stepped-gable pelana
    if (roofRoll < 0.56) {
      roofForm = 'flat';
    } else if (roofRoll < 0.88 && canGable) {
      roofForm = 'gable';
      steppedGable = true;
    } else {
      roofForm = 'hip';
    }
  } else if (effKind === 'civic') {
    if (roofRoll < 0.48) {
      roofForm = 'flat';
    } else if (roofRoll < 0.74 && canGable) {
      roofForm = 'gable';
    } else {
      roofForm = 'hip';
    }
  } else {
    // Residential / neighborhood buildings: fix gable=0 gap cleanly using seeded hash + aspect ratio
    const gableBias = aspectRatio >= 1.30 ? 0.07 : aspectRatio <= 1.12 ? -0.06 : 0.0;
    const flatShare = b.rf === 'flat' && area >= 115 ? 0.42 : 0.11;
    const gableShare = canGable ? clamp(0.45 + gableBias, 0.34, 0.56) : 0;
    if (roofRoll < flatShare) {
      roofForm = 'flat';
    } else if (roofRoll < flatShare + gableShare) {
      roofForm = 'gable';
    } else {
      roofForm = 'hip';
    }
  }

  // --- 2. Expanded Non-Uniform Indonesian Roof Palette ---
  let roofKind = 'tile'; // 'tile' | 'rib' | 'deck'
  let roofRgb = ROOF_TERRACOTTA[0];

  if (roofForm === 'flat') {
    roofKind = 'deck';
    roofRgb = ROOF_CONCRETE[sub % ROOF_CONCRETE.length];
  } else if (effKind === 'industrial') {
    roofKind = 'rib';
    roofRgb = sub % 3 === 0 ? ROOF_SAGE_METAL[sub % ROOF_SAGE_METAL.length] : ROOF_ZINC[sub % ROOF_ZINC.length];
  } else if (effKind === 'ruko') {
    // Commercial corridor pitched roofs favor crisp dark charcoal, zinc grey-blue, and dark espresso
    if (colorRoll < 0.38) {
      roofKind = 'tile';
      roofRgb = ROOF_CHARCOAL[sub % ROOF_CHARCOAL.length];
    } else if (colorRoll < 0.68) {
      roofKind = 'rib';
      roofRgb = ROOF_ZINC[sub % ROOF_ZINC.length];
    } else if (colorRoll < 0.86) {
      roofKind = 'tile';
      roofRgb = ROOF_ESPRESSO[sub % ROOF_ESPRESSO.length];
    } else {
      roofKind = 'tile';
      roofRgb = ROOF_CLAY_BROWN[sub % ROOF_CLAY_BROWN.length];
    }
  } else if (effKind === 'civic') {
    // Institutional roofs: dark charcoal, weathered clay brown, espresso, or terracotta
    if (colorRoll < 0.34) {
      roofKind = 'tile';
      roofRgb = ROOF_CHARCOAL[sub % ROOF_CHARCOAL.length];
    } else if (colorRoll < 0.60) {
      roofKind = 'tile';
      roofRgb = ROOF_CLAY_BROWN[sub % ROOF_CLAY_BROWN.length];
    } else if (colorRoll < 0.80) {
      roofKind = 'tile';
      roofRgb = ROOF_TERRACOTTA[sub % ROOF_TERRACOTTA.length];
    } else {
      roofKind = 'rib';
      roofRgb = ROOF_ZINC[sub % ROOF_ZINC.length];
    }
  } else {
    // Residential roof tapestry (NOT uniformly red):
    // 26% terracotta red-orange, 16% weathered clay brown, 11% warm ochre clay,
    // 15% dark espresso tile, 17% dark charcoal slate, 12% cool zinc grey-blue, 3% muted sage metal
    if (colorRoll < 0.26) {
      roofKind = 'tile';
      roofRgb = ROOF_TERRACOTTA[sub % ROOF_TERRACOTTA.length];
    } else if (colorRoll < 0.42) {
      roofKind = 'tile';
      roofRgb = ROOF_CLAY_BROWN[sub % ROOF_CLAY_BROWN.length];
    } else if (colorRoll < 0.53) {
      roofKind = 'tile';
      roofRgb = ROOF_OCHRE_CLAY[sub % ROOF_OCHRE_CLAY.length];
    } else if (colorRoll < 0.68) {
      roofKind = 'tile';
      roofRgb = ROOF_ESPRESSO[sub % ROOF_ESPRESSO.length];
    } else if (colorRoll < 0.85) {
      roofKind = 'tile';
      roofRgb = ROOF_CHARCOAL[sub % ROOF_CHARCOAL.length];
    } else if (colorRoll < 0.97) {
      roofKind = 'rib';
      roofRgb = ROOF_ZINC[sub % ROOF_ZINC.length];
    } else {
      roofKind = 'rib';
      roofRgb = ROOF_SAGE_METAL[sub % ROOF_SAGE_METAL.length];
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

  return { wallKind, wallColor, roofForm, steppedGable, roofKind, roofColor, sub, hSeed };
}

/**
 * Partition ALL buildings in a district into 1,000 m x 1,000 m spatial chunks
 * with zero building cap, compact typed buffers, neutral textures x vertex
 * colors, baked ground-contact AO, typological corridor differentiation, and
 * distance-based 3D facade relief + shadow LOD.
 */
export function buildDistrictChunks(districtData, sampler, textures, mode = 'ilustrasi', options = {}) {
  const slug = districtData.slug || 'district';
  const coldStore = options.coldStore || createChunkColdStore({ maxResidentChunks: 24, evictRadiusM: 2400 });
  const lazyDetail = options.lazyDetail !== false;
  const evictRadiusM = coldStore.evictRadiusM || 2400;
  const umpRoad = slug === 'dukuhwaluh' && districtData.roads.find(r => r.id === 'w277183434');
  const isPwtTimur = slug === 'purwokerto-timur';
  const isPwtBarat = slug === 'purwokerto-barat';
  const isPwtUtara = slug === 'purwokerto-utara';
  const isPwtSelatan = slug === 'purwokerto-selatan';
  const upgradedPwtTimurIds = isPwtTimur ? PURWOKERTO_TIMUR_UPGRADED_IDS : null;
  const upgradedPwtBaratIds = isPwtBarat ? PURWOKERTO_BARAT_UPGRADED_IDS : null;
  const findNearestCorridor = isPwtTimur
    ? buildCorridorSpatialIndex(districtData.roads, PWT_TIMUR_CORRIDOR_RX, null, 60)
    : isPwtBarat
      ? buildCorridorSpatialIndex(districtData.roads, PWT_BARAT_CORRIDOR_RX, PWT_BARAT_MARKET_RES_RX, 60)
      : isPwtUtara || isPwtSelatan
        ? buildCorridorSpatialIndex(districtData.roads, isPwtUtara ? PWT_UTARA_CORRIDOR_RX : PWT_SELATAN_CORRIDOR_RX, null, 60)
        : null;

  const chunkSize = HARDWARE_PROFILE.chunkSizeM || 1000;
  const shadowRadiusM = HARDWARE_PROFILE.shadowRadiusM || 1450;
  const root = new THREE.Group();
  root.name = `district-buildings-${slug}`;

  const isIlus = mode === 'ilustrasi';
  const wallResMat = new THREE.MeshStandardMaterial({
    map: textures.wallResNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.91 : 0.84,
    metalness: 0.01,
  });
  const wallCommMat = new THREE.MeshStandardMaterial({
    map: textures.wallCommNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.72 : 0.58,
    metalness: 0.08,
  });
  const wallCivicMat = new THREE.MeshStandardMaterial({
    map: textures.wallCivicNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.88 : 0.80,
    metalness: 0.03,
  });
  const roofTileMat = new THREE.MeshStandardMaterial({
    map: textures.roofTileNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.88 : 0.80,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const roofRibMat = new THREE.MeshStandardMaterial({
    map: textures.roofRibNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.72 : 0.60,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
  const roofDeckMat = new THREE.MeshStandardMaterial({
    map: textures.roofDeckNeutral,
    vertexColors: true,
    roughness: isIlus ? 0.94 : 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const turfPadMat = new THREE.MeshStandardMaterial({
    map: textures.grass || null,
    vertexColors: true,
    roughness: 0.94,
    metalness: 0.01,
  });
  const farMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: isIlus ? 0.90 : 0.82,
    metalness: 0.02,
  });

  // Materials for batched near-camera 3D recessed openings, frames & shophouse canopies
  const glazingMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: isIlus ? 0.34 : 0.22,
    metalness: 0.24,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: isIlus ? 0.88 : 0.80,
    metalness: 0.03,
  });
  const awningMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: isIlus ? 0.82 : 0.72,
    metalness: 0.06,
  });

  const frameGeo = getRecessFrameGeo();
  const glazingGeo = getGlazingGeo();
  const awningGeo = getAwningGeo();

  const wallMats = [wallResMat, wallCommMat, wallCivicMat];
  const allMats = [
    { mat: wallResMat, ilusR: 0.91, realR: 0.84 },
    { mat: wallCommMat, ilusR: 0.72, realR: 0.58 },
    { mat: wallCivicMat, ilusR: 0.88, realR: 0.80 },
    { mat: roofTileMat, ilusR: 0.88, realR: 0.80 },
    { mat: roofRibMat, ilusR: 0.72, realR: 0.60 },
    { mat: roofDeckMat, ilusR: 0.94, realR: 0.88 },
    { mat: glazingMat, ilusR: 0.34, realR: 0.22 },
    { mat: frameMat, ilusR: 0.88, realR: 0.80 },
    { mat: awningMat, ilusR: 0.82, realR: 0.72 },
    { mat: farMat, ilusR: 0.90, realR: 0.82 },
  ];

  // 1. Partition every building into 1,000 m x 1,000 m spatial chunks (NO cap!)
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

  // Helper to build detailed chunk meshes from pre-classified specs (runs on demand or eagerly)
  function buildChunkDetailFromSpecs(entry, specs) {
    const wRes = makeBucket();
    const wComm = makeBucket();
    const wCivic = makeBucket();
    const rTile = makeBucket();
    const rRib = makeBucket();
    const rDeck = makeBucket();
    const facadeEdgesArr = [];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const { b, ring, n, metrics, groundY, h, sinkY, topY, isTwoTierComm, style, nearestCorr, isCorridorRuko, effKind } = sp;
      const { spanX, spanZ, gableRing } = metrics;
      const wBucket = style.wallKind === 'comm' ? wComm : style.wallKind === 'civic' ? wCivic : wRes;
      let roofRing = ring;

      // Extrude all 4+ walls including rear faces + structured cornice bands
      if (isTwoTierComm) {
        const podiumTop = groundY + 4.2;
        const shaftRing = offsetRing(ring, -0.65);
        pushExtrudedWalls(wComm, ring, sinkY, podiumTop, 16, 14, style.wallColor, 0.72, 0.99);
        pushCorniceBand(wComm, ring, podiumTop, 0.34, 0.55, style.wallColor);
        pushExtrudedWalls(wComm, shaftRing, podiumTop, topY, 16, 14, style.wallColor, 0.82, 1.00);
        pushCorniceBand(wComm, shaftRing, topY - 0.14, 0.28, 0.26, style.wallColor);
        roofRing = shaftRing;
      } else if (effKind === 'ruko') {
        pushExtrudedWalls(wComm, ring, sinkY, topY, 15, 13, style.wallColor, 0.72, 1.00);
        if (topY > groundY + 4.2) {
          pushCorniceBand(wComm, ring, groundY + 3.45, 0.28, 0.42, style.wallColor);
        }
        if (topY > groundY + 8.6) {
          pushCorniceBand(wComm, ring, groundY + 6.85, 0.20, 0.22, style.wallColor);
        }
        pushCorniceBand(wComm, ring, topY - 0.14, 0.28, 0.26, style.wallColor);
      } else if (effKind === 'civic') {
        pushExtrudedWalls(wCivic, ring, sinkY, topY, 14, 10.5, style.wallColor, 0.72, 1.00);
        pushCorniceBand(wCivic, ring, groundY + 0.55, 0.32, 0.16, style.wallColor);
        for (let cy = groundY + 3.55; cy < topY - 1.2; cy += 3.55) {
          pushCorniceBand(wCivic, ring, cy, 0.24, 0.26, style.wallColor);
        }
        pushCorniceBand(wCivic, ring, topY - 0.16, 0.30, 0.32, style.wallColor);
      } else {
        pushExtrudedWalls(wRes, ring, sinkY, topY, 12, 9, style.wallColor, 0.72, 1.00);
        if (h >= 7.0) {
          pushCorniceBand(wRes, ring, topY - 0.14, 0.24, 0.20, style.wallColor);
        }
        if (h >= 9.0) {
          pushCorniceBand(wRes, ring, groundY + 3.4, 0.22, 0.26, style.wallColor);
        }
      }

      // Record eligible wall edges for fast near-camera 3D recessed window/door/awning relief
      const kindCode = effKind === 'ruko' ? 1 : effKind === 'civic' ? 2 : 0;
      let primaryEdgeIdx = 0;
      let bestPrimaryScore = -Infinity;
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        const ex0 = ring[k * 2], ez0 = ring[k * 2 + 1];
        const ex1 = ring[j * 2], ez1 = ring[j * 2 + 1];
        const edx = ex1 - ex0, edz = ez1 - ez0;
        const eLen = Math.hypot(edx, edz);
        if (eLen < 2.6) continue;
        let score = eLen;
        if (nearestCorr) {
          const enx = -edz / eLen;
          const enz = edx / eLen;
          const toRx = nearestCorr.rx - (ex0 + ex1) * 0.5;
          const toRz = nearestCorr.rz - (ez0 + ez1) * 0.5;
          const toRLen = Math.hypot(toRx, toRz) || 1;
          const align = (enx * toRx + enz * toRz) / toRLen;
          score = align * 100 + eLen * 0.5;
        }
        if (score > bestPrimaryScore) {
          bestPrimaryScore = score;
          primaryEdgeIdx = k;
        }
      }

      const wallReliefTop = isTwoTierComm ? groundY + 4.2 : topY;
      if (wallReliefTop - groundY >= 2.8) {
        for (let k = 0; k < n; k++) {
          const j = (k + 1) % n;
          const ex0 = ring[k * 2], ez0 = ring[k * 2 + 1];
          const ex1 = ring[j * 2], ez1 = ring[j * 2 + 1];
          const edx = ex1 - ex0, edz = ez1 - ez0;
          const eLen = Math.hypot(edx, edz);
          if (eLen < 2.6) continue;
          const enx = -edz / eLen;
          const enz = edx / eLen;

          let isFront = k === primaryEdgeIdx;
          if (nearestCorr && !isFront) {
            const toRx = nearestCorr.rx - (ex0 + ex1) * 0.5;
            const toRz = nearestCorr.rz - (ez0 + ez1) * 0.5;
            const toRLen = Math.hypot(toRx, toRz) || 1;
            if ((enx * toRx + enz * toRz) / toRLen > 0.45) {
              isFront = true;
            }
          }
          const flags = kindCode | (isFront ? 4 : 0) | (isCorridorRuko ? 8 : 0);
          facadeEdgesArr.push(ex0, ez0, ex1, ez1, groundY, wallReliefTop, enx, enz, flags, style.sub);
        }
      }

      // Roof (5th facade): flat + parapet + optional rooftop core, true gable (pelana), or hip (limasan)
      if (style.roofForm === 'flat') {
        const paraH = isTwoTierComm ? 0.95 : effKind === 'ruko' ? 0.86 : h >= 10 ? 0.80 : 0.62;
        pushFlatRoofWithParapet(rDeck, roofRing, topY, 10, style.roofColor, paraH);
        if (h >= 8.2 && spanX >= 7.5 && spanZ >= 7.5 && (isTwoTierComm || effKind !== 'residential' || style.sub > 110)) {
          const bw = clamp(spanX * 0.26, 2.2, 5.0);
          const bd = clamp(spanZ * 0.26, 2.0, 4.6);
          const bh = 1.3 + (style.sub % 5) * 0.26;
          pushRooftopBox(rDeck, b.cx, b.cz, bw, bd, topY + 0.04, topY + 0.04 + bh, style.roofColor, 6);
        }
      } else if (style.roofForm === 'gable' && gableRing) {
        const pitch = clamp(Math.min(spanX, spanZ) * 0.25, 1.55, 3.35);
        const effPitch = style.roofKind === 'rib' ? pitch * 0.82 : pitch;
        const rBucket = style.roofKind === 'rib' ? rRib : rTile;
        const rTileScale = style.roofKind === 'rib' ? 7.5 : 6.5;
        pushOverhangingGableRoof(
          rBucket,
          wBucket,
          gableRing,
          topY,
          effPitch,
          rTileScale,
          style.roofColor,
          style.wallColor,
          style.steppedGable
        );
      } else {
        const pitch = clamp(Math.min(spanX, spanZ) * 0.24, 1.55, 3.25);
        if (style.roofKind === 'rib') {
          pushOverhangingHipRoof(rRib, roofRing, topY, pitch * 0.82, 7.5, style.roofColor);
        } else {
          pushOverhangingHipRoof(rTile, roofRing, topY, pitch, 6.5, style.roofColor);
        }
      }
    }

    const detailMeshes = [];
    const pairs = [
      [wRes, wallResMat, `w-res-${entry.key}`, true],
      [wComm, wallCommMat, `w-comm-${entry.key}`, true],
      [wCivic, wallCivicMat, `w-civic-${entry.key}`, true],
      [rTile, roofTileMat, `r-tile-${entry.key}`, true],
      [rRib, roofRibMat, `r-rib-${entry.key}`, true],
      [rDeck, roofDeckMat, `r-deck-${entry.key}`, true],
    ];
    for (const [bkt, mat, mName, casts] of pairs) {
      const m = buildCompactMesh(bkt, mat, mName, casts);
      if (m) {
        optimizeStaticGeometry(m.geometry, { index: true, quantize: false, cpuDrop: true });
        detailMeshes.push(m);
      }
    }
    return {
      detailMeshes,
      facadeEdges: new Float32Array(facadeEdgesArr),
    };
  }

  // 2. Build ultra-lightweight far proxy meshes & turf pads immediately; hydrate detailed meshes on demand.
  const chunks = [];
  for (const entry of chunkMap.values()) {
    const turfPad = makeBucket();
    const farBucket = makeFarBucket();
    const specs = [];

    for (let i = 0; i < entry.items.length; i++) {
      const b = entry.items[i];

      // Shared contract with alun-alun-landmarks.js & purwokerto-barat-landmarks.js:
      // skip generic box extrusion for bespoke upgraded landmarks while preserving exact count.
      if (
        (upgradedPwtTimurIds && (upgradedPwtTimurIds.has(b.id) || GATOT_SUBROTO_UPGRADED_IDS.has(b.id))) ||
        (upgradedPwtBaratIds && upgradedPwtBaratIds.has(b.id)) ||
        (isPwtUtara && (b.id === GRAHA_WIDYATAMA_ID || UNSOED_UPGRADED_IDS.has(b.id) || UIN_SAIZU_UPGRADED_IDS.has(b.id))) ||
        (isPwtSelatan && BERKOH_GERILYA_UPGRADED_IDS.has(b.id)) ||
        (slug === 'dukuhwaluh' && UMP_UPGRADED_IDS.has(b.id))
      ) {
        renderedBuildings++;
        continue;
      }

      const ring = ensureOutwardRing(umpRoad ? umpFrontage(b, umpRoad) : b.r);
      if (!ring) continue;

      // OSM tagging anomaly w867542264 ("running field" in Mersi, 8,430 m2):
      // render cleanly as a flat ground-hugging green athletic turf field pad (0.22 m thick)
      // while preserving exact renderedBuildings count and leaving raw OSM untouched.
      if (b.id === RUNNING_FIELD_ANOMALY_ID) {
        pushAthleticTurfPad(turfPad, ring, sampler);
        renderedBuildings++;
        continue;
      }

      const n = Math.floor(ring.length / 2);
      const metrics = analyzeFootprint(ring);
      const { area, spanX, spanZ, aspectRatio, gableRing } = metrics;

      // Sample corners so sloped terrain buildings anchor cleanly without floating
      let minY = Infinity;
      let maxY = -Infinity;
      for (let k = 0; k < n; k++) {
        const vx = ring[k * 2];
        const vz = ring[k * 2 + 1];
        const vy = sampler.getTerrainHeight(vx, vz);
        if (vy < minY) minY = vy;
        if (vy > maxY) maxY = vy;
      }

      const groundY = sampler.getTerrainHeight(b.cx, b.cz);
      const hSeed = hashString(String(b.id || `${Math.round(b.cx)},${Math.round(b.cz)}`));

      // Typological classification: Rumah vs Ruko Koridor Komersial vs Gedung Besar / Civic
      const inBagian4 = (isPwtTimur || isPwtBarat || isPwtSelatan) && isInBagian4ExclusionBox(b.cx, b.cz);
      const inRailYard = isPwtBarat && isInStasiunRailCompound(b.cx, b.cz);
      const campus = isPwtUtara && /unsoed|fisip|fakultas|rektorat/i.test(b.n || '');
      const nearestCorr = (findNearestCorridor && !inBagian4 && !inRailYard && !campus && b.k !== 'civic' && area >= 30 && area <= 1400)
        ? findNearestCorridor(b.cx, b.cz, 28)
        : null;

      const isCorridorRuko = nearestCorr !== null;
      const isLargeCivic = !isCorridorRuko && (b.k === 'civic' || campus || area >= 450);

      let effKind = 'residential';
      if (isCorridorRuko || b.k === 'commercial') {
        effKind = 'ruko';
      } else if (isLargeCivic) {
        effKind = 'civic';
      } else if (b.k === 'industrial') {
        effKind = 'industrial';
      }

      // Typological proportions
      let h = Math.max(3.6, b.h || 5.5);
      if (isCorridorRuko) {
        const rukoTargetH = 7.2 + ((hSeed >>> 4) % 41) * 0.1;
        h = Math.max(h, rukoTargetH);
      } else if (isLargeCivic && !inBagian4) {
        const civicMinH = b.k === 'civic'
          ? 7.6 + ((hSeed >>> 5) % 21) * 0.1
          : 6.8 + ((hSeed >>> 5) % 21) * 0.1;
        h = Math.max(h, civicMinH);
      }

      const sinkY = Math.min(minY, groundY) - 2.2;
      const topY = Math.max(groundY + h, maxY + Math.max(2.8, h * 0.55));
      const isTwoTierComm = effKind === 'ruko' && h >= 10.6 && Math.min(spanX, spanZ) >= 11.0 && n <= 8;
      const canGable = gableRing !== null && !isTwoTierComm;

      const style = pickBuildingStyle(b, effKind, aspectRatio, canGable, h, n, area, isTwoTierComm);
      renderedBuildings++;

      let farRoofTopY = topY + 0.4;
      if (style.roofForm === 'flat') {
        const paraH = isTwoTierComm ? 0.95 : effKind === 'ruko' ? 0.86 : h >= 10 ? 0.80 : 0.62;
        farRoofTopY = topY + paraH * 0.5;
      } else if (style.roofForm === 'gable' && gableRing) {
        const pitch = clamp(Math.min(spanX, spanZ) * 0.25, 1.55, 3.35);
        const effPitch = style.roofKind === 'rib' ? pitch * 0.82 : pitch;
        farRoofTopY = topY + effPitch * 0.45;
      } else {
        const pitch = clamp(Math.min(spanX, spanZ) * 0.24, 1.55, 3.25);
        farRoofTopY = topY + (style.roofKind === 'rib' ? pitch * 0.82 * 0.45 : pitch * 0.45);
      }

      pushFarBuildingPrism(farBucket, metrics.minX, metrics.maxX, metrics.minZ, metrics.maxZ, sinkY, farRoofTopY, style);
      specs.push({ b, ring, n, metrics, groundY, h, sinkY, topY, isTwoTierComm, style, nearestCorr, isCorridorRuko, effKind });
    }

    const chunkGroup = new THREE.Group();
    chunkGroup.name = `chunk-${slug}-${entry.key}`;
    const turfMeshes = [];
    const turfMesh = buildCompactMesh(turfPad, turfPadMat, `turf-pad-${entry.key}`, false);
    if (turfMesh) {
      optimizeStaticGeometry(turfMesh.geometry, { index: true, quantize: false, cpuDrop: true });
      chunkGroup.add(turfMesh);
      turfMeshes.push(turfMesh);
    }

    const farMesh = buildFarProxyMesh(farBucket, farMat, `far-${entry.key}`);
    if (farMesh) {
      attachCpuDropOnUpload(farMesh.geometry);
      farMesh.visible = true;
      chunkGroup.add(farMesh);
    }

    if (specs.length > 0 || turfMeshes.length > 0 || farMesh) {
      root.add(chunkGroup);
      const ch = {
        group: chunkGroup,
        cx: entry.cx,
        cz: entry.cz,
        specs,
        detailMeshes: [],
        turfMeshes,
        meshes: [...turfMeshes],
        farMesh,
        wallMats,
        facadeEdges: null,
        windowRelief: null,
        detailHydrated: false,
        inActiveRange: false,
        hydrateDetail() {
          if (this.detailHydrated || !this.specs.length) return;
          const built = buildChunkDetailFromSpecs(entry, this.specs);
          this.detailMeshes = built.detailMeshes;
          for (let j = 0; j < this.detailMeshes.length; j++) {
            this.group.add(this.detailMeshes[j]);
          }
          this.meshes = [...this.detailMeshes, ...this.turfMeshes];
          this.facadeEdges = built.facadeEdges;
          this.detailHydrated = true;
          coldStore.registerHydrated(this);
        },
        evictDetail() {
          if (this.windowRelief) {
            this.group.remove(this.windowRelief);
            disposeReliefGroup(this.windowRelief);
            this.windowRelief = null;
          }
          if (!this.detailHydrated) {
            if (this.farMesh) this.farMesh.visible = true;
            return;
          }
          for (let j = 0; j < this.detailMeshes.length; j++) {
            const m = this.detailMeshes[j];
            this.group.remove(m);
            if (m.geometry && typeof m.geometry.dispose === 'function') m.geometry.dispose();
          }
          this.detailMeshes = [];
          this.meshes = [...this.turfMeshes];
          this.facadeEdges = null;
          this.detailHydrated = false;
          if (this.farMesh) this.farMesh.visible = true;
          coldStore.unregister(this);
        },
      };
      if (!lazyDetail) {
        ch.hydrateDetail();
      }
      chunks.push(ch);
    }
  }

  /**
   * Batched near-camera 3D architectural relief (within 340 m of camera target):
   * - True 3D recessed window openings with 4-sided protruding frames/lintels/sills
   * - Ground-floor 3D recessed doors & commercial shopfront bays
   * - Protruding 3D sloped shophouse canopies/awnings on corridor ruko & entry hoods
   * Batched into at most 3 InstancedMeshes per nearby chunk for 8 GB iGPU speed.
   */
  function buildFacadeRelief(chunk, target) {
    const edges = chunk.facadeEdges;
    if (!edges || edges.length === 0) return null;

    const tx = target.x;
    const tz = target.z;
    const maxRadiusSq = NEAR_RELIEF_RADIUS_M * NEAR_RELIEF_RADIUS_M;
    const fullRadiusSq = FULL_RELIEF_RADIUS_M * FULL_RELIEF_RADIUS_M;

    const glazings = []; // [x, y, z, w, h, d, angle, hex]
    const frames = [];   // [x, y, z, w, h, d, angle, hex]
    const awnings = [];  // [x, y, z, w, h, d, angle, hex]

    for (let i = 0; i < edges.length; i += 10) {
      const x0 = edges[i];
      const z0 = edges[i + 1];
      const x1 = edges[i + 2];
      const z1 = edges[i + 3];
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const distSq = (mx - tx) * (mx - tx) + (mz - tz) * (mz - tz);
      if (distSq > maxRadiusSq) continue;

      const groundY = edges[i + 4];
      const topY = edges[i + 5];
      const flags = edges[i + 8] | 0;
      const seed = edges[i + 9] | 0;

      const kind = flags & 3; // 0=res, 1=ruko/comm, 2=civic
      const isFront = (flags & 4) !== 0;
      const isCorridorRuko = (flags & 8) !== 0;

      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 2.6) continue;

      // Beyond 250 m (250..340 m ring), keep full relief on ruko/civic & front/major residential walls
      if (distSq > fullRadiusSq && kind === 0 && !isFront && len < 6.0) continue;

      const angle = Math.atan2(-dz, dx);
      const wallH = topY - groundY;
      if (wallH < 2.8) continue;

      const storyH = kind === 1 ? 3.35 : kind === 2 ? 3.55 : 3.05;
      const numFloors = clamp(Math.floor((wallH - 0.25) / storyH), 1, 5);
      const bayPitch = kind === 1 ? 3.4 : kind === 2 ? 3.8 : 2.9;
      const bays = clamp(Math.floor((len - 0.6) / bayPitch), 1, kind === 0 ? 5 : 8);
      const usableLen = len - 0.6;
      const baySpan = usableLen / bays;

      const glassHex = kind === 1
        ? (seed % 2 === 0 ? 0x1f4963 : 0x2a5a75)
        : kind === 2
          ? 0x244c66
          : (seed % 2 === 0 ? 0x2a4e64 : 0x355c73);
      const frameHex = kind === 1
        ? 0xdce2e7
        : kind === 2
          ? 0xe9e2d4
          : (seed % 2 === 0 ? 0xe6dccb : 0xdedbd4);

      // --- Ground Floor (f = 0): recessed shopfronts / doors / windows + canopies ---
      if (kind === 1) {
        // Commercial / Ruko ground floor
        const shopH = Math.min(2.42, wallH - 0.55);
        const shopY = groundY + shopH * 0.5 + 0.08;
        if (isFront || isCorridorRuko) {
          for (let b = 0; b < bays; b++) {
            const t = (0.3 + (b + 0.5) * baySpan) / len;
            const wx = x0 + dx * t;
            const wz = z0 + dz * t;
            const w = clamp(baySpan * 0.76, 1.35, 3.0);
            glazings.push([wx, shopY, wz, w, shopH, 1.0, angle, seed % 3 === 0 ? 0x19384a : 0x24465a]);
            frames.push([wx, shopY, wz, w, shopH, 0.44, angle, frameHex]);
          }
          // Protruding 3D shophouse canopy / awning along the storefront
          const awningY = groundY + Math.min(3.05, wallH - 0.35);
          if (awningY > groundY + 2.35 && len >= 3.2) {
            const awW = Math.min(len - 0.30, bays * baySpan * 0.96);
            const awDepth = isCorridorRuko ? 1.25 : 0.95;
            const awHex = AWNING_HEX_PALETTE[seed % AWNING_HEX_PALETTE.length];
            awnings.push([mx, awningY, mz, awW, 1.0, awDepth, angle, awHex]);
          }
        } else {
          // Side/rear commercial ground windows
          const winY = groundY + Math.min(1.65, wallH * 0.52);
          for (let b = 0; b < bays; b++) {
            const t = (0.3 + (b + 0.5) * baySpan) / len;
            const wx = x0 + dx * t;
            const wz = z0 + dz * t;
            const w = clamp(baySpan * 0.64, 1.0, 2.2);
            glazings.push([wx, winY, wz, w, 1.32, 1.0, angle, glassHex]);
            frames.push([wx, winY, wz, w, 1.32, 0.38, angle, frameHex]);
          }
        }
      } else if (kind === 2) {
        // Gedung Besar / Civic ground floor: formal recessed entrance + flanking glazing ribbons
        const centerBay = Math.floor(bays * 0.5);
        for (let b = 0; b < bays; b++) {
          const t = (0.3 + (b + 0.5) * baySpan) / len;
          const wx = x0 + dx * t;
          const wz = z0 + dz * t;
          if (isFront && b === centerBay && wallH >= 3.2) {
            const doorW = clamp(baySpan * 0.78, 1.8, 3.6);
            const doorH = Math.min(2.65, wallH - 0.65);
            const doorY = groundY + doorH * 0.5 + 0.08;
            glazings.push([wx, doorY, wz, doorW, doorH, 1.0, angle, 0x1b3b4f]);
            frames.push([wx, doorY, wz, doorW, doorH, 0.52, angle, 0xeee8da]);
            // Protruding civic entrance portico canopy
            const porticoY = groundY + doorH + 0.32;
            if (porticoY < topY - 0.25) {
              awnings.push([wx, porticoY, wz, doorW + 0.85, 0.92, 1.15, angle, 0x525c64]);
            }
          } else {
            const winW = clamp(baySpan * 0.78, 1.4, 3.0);
            const winH = 1.55;
            const winY = groundY + Math.min(1.85, wallH * 0.55);
            if (winY + winH * 0.5 < topY - 0.22) {
              glazings.push([wx, winY, wz, winW, winH, 1.0, angle, glassHex]);
              frames.push([wx, winY, wz, winW, winH, 0.44, angle, frameHex]);
            }
          }
        }
      } else {
        // Rumah / Residential ground floor: recessed wooden front door + entry hood + 3D recessed windows
        const doorBay = isFront && len >= 3.0 ? (seed % bays) : -1;
        for (let b = 0; b < bays; b++) {
          const t = (0.3 + (b + 0.5) * baySpan) / len;
          const wx = x0 + dx * t;
          const wz = z0 + dz * t;
          if (b === doorBay && wallH >= 2.7) {
            const doorW = clamp(baySpan * 0.44, 0.95, 1.28);
            const doorH = Math.min(2.12, wallH - 0.55);
            const doorY = groundY + doorH * 0.5 + 0.06;
            const doorHex = seed % 2 === 0 ? 0x5c3c28 : 0x4b3121;
            glazings.push([wx, doorY, wz, doorW, doorH, 1.0, angle, doorHex]);
            frames.push([wx, doorY, wz, doorW, doorH, 0.42, angle, frameHex]);
            const hoodY = groundY + doorH + 0.26;
            if (hoodY < topY - 0.20) {
              awnings.push([wx, hoodY, wz, doorW + 0.45, 0.65, 0.58, angle, seed % 3 === 0 ? 0x6f4332 : 0x565c62]);
            }
          } else {
            const winW = clamp(baySpan * 0.52, 0.85, 1.52);
            const winH = Math.min(1.24, wallH - 1.15);
            const winY = groundY + Math.min(1.56, wallH * 0.54);
            if (winH >= 0.70 && winY + winH * 0.5 < topY - 0.22) {
              glazings.push([wx, winY, wz, winW, winH, 1.0, angle, glassHex]);
              frames.push([wx, winY, wz, winW, winH, 0.38, angle, frameHex]);
            }
          }
        }
      }

      // --- Upper Floors (f >= 1): recessed 3D windows / horizontal glazing ribbons ---
      for (let f = 1; f < numFloors; f++) {
        const floorBase = groundY + f * storyH;
        const winH = kind === 1 ? storyH * 0.54 : kind === 2 ? storyH * 0.46 : 1.16;
        const winY = floorBase + storyH * 0.52;
        if (winY - winH * 0.5 < groundY + 0.3 || winY + winH * 0.5 > topY - 0.24) continue;

        const widthFactor = kind === 2 ? 0.82 : kind === 1 ? 0.72 : 0.50;
        const depth = kind === 2 ? 0.46 : kind === 1 ? 0.42 : 0.36;

        for (let b = 0; b < bays; b++) {
          const t = (0.3 + (b + 0.5) * baySpan) / len;
          const wx = x0 + dx * t;
          const wz = z0 + dz * t;
          const winW = clamp(baySpan * widthFactor, 0.82, kind === 0 ? 1.48 : 3.2);
          glazings.push([wx, winY, wz, winW, winH, 1.0, angle, glassHex]);
          frames.push([wx, winY, wz, winW, winH, depth, angle, frameHex]);
        }
      }
    }

    if (!glazings.length && !frames.length && !awnings.length) return null;

    const reliefGroup = new THREE.Group();
    reliefGroup.name = 'facade-3d-relief';
    const transform = new THREE.Object3D();
    const color = new THREE.Color();

    const makeInstanced = (items, geo, mat, meshName, castShadow = false) => {
      if (!items.length) return;
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      mesh.name = meshName;
      mesh.receiveShadow = true;
      mesh.castShadow = castShadow;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        transform.position.set(it[0], it[1], it[2]);
        transform.rotation.set(0, it[6], 0);
        transform.scale.set(it[3], it[4], it[5]);
        transform.updateMatrix();
        mesh.setMatrixAt(i, transform.matrix);
        mesh.setColorAt(i, color.setHex(it[7]));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      reliefGroup.add(mesh);
    };

    makeInstanced(glazings, glazingGeo, glazingMat, 'recessed-glazing-and-doors', false);
    makeInstanced(frames, frameGeo, frameMat, 'protruding-window-door-frames', false);
    makeInstanced(awnings, awningGeo, awningMat, 'protruding-shophouse-awnings', true);
    return reliefGroup;
  }

  function disposeReliefGroup(grp) {
    if (!grp) return;
    for (let i = 0; i < grp.children.length; i++) {
      const child = grp.children[i];
      if (typeof child.dispose === 'function') child.dispose();
    }
  }

  let lastX, lastZ, lastDetail, lastEvictions = -1;
  function updateLod(targetPos, showFacadeDetail = true) {
    if (!targetPos) return;
    const tx = targetPos.x;
    const tz = targetPos.z;
    const curEvictions = coldStore.getStats().totalEvictions;
    if (
      tx === lastX &&
      tz === lastZ &&
      showFacadeDetail === lastDetail &&
      curEvictions === lastEvictions
    ) {
      return;
    }
    lastX = tx;
    lastZ = tz;
    lastDetail = showFacadeDetail;
    const closeRadius = chunkSize * Math.SQRT1_2 + NEAR_RELIEF_RADIUS_M;
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      const dist = Math.hypot(ch.cx - tx, ch.cz - tz);
      const isFar = !showFacadeDetail || dist > FAR_LOD_RADIUS_M;
      const isClose = showFacadeDetail && dist <= closeRadius;
      const cast = !isFar && dist <= shadowRadiusM;

      for (let j = 0; j < ch.turfMeshes.length; j++) {
        ch.turfMeshes[j].visible = true;
        ch.turfMeshes[j].castShadow = false;
      }

      if (!isFar) {
        ch.inActiveRange = true;
        if (!ch.detailHydrated) {
          ch.hydrateDetail();
        } else {
          coldStore.touch(ch);
        }
        for (let j = 0; j < ch.detailMeshes.length; j++) {
          ch.detailMeshes[j].visible = true;
          ch.detailMeshes[j].castShadow = cast;
        }
        if (ch.farMesh) ch.farMesh.visible = false;
        if (ch.windowRelief) {
          ch.group.remove(ch.windowRelief);
          disposeReliefGroup(ch.windowRelief);
          ch.windowRelief = null;
        }
        if (isClose) {
          ch.windowRelief = buildFacadeRelief(ch, targetPos);
          if (ch.windowRelief) ch.group.add(ch.windowRelief);
        }
      } else {
        ch.inActiveRange = false;
        if (ch.windowRelief) {
          ch.group.remove(ch.windowRelief);
          disposeReliefGroup(ch.windowRelief);
          ch.windowRelief = null;
        }
        if (ch.detailHydrated) {
          if (!showFacadeDetail || dist > evictRadiusM) {
            coldStore.evictDistant(targetPos, !showFacadeDetail);
          } else {
            for (let j = 0; j < ch.detailMeshes.length; j++) {
              ch.detailMeshes[j].visible = false;
              ch.detailMeshes[j].castShadow = false;
            }
          }
        }
        if (ch.farMesh) ch.farMesh.visible = true;
      }
    }
    coldStore.trim();
    lastEvictions = coldStore.getStats().totalEvictions;
  }

  function setNightGlow(intensity) {
    const night = clamp(intensity || 0, 0, 1);
    for (let i = 0; i < wallMats.length; i++) {
      wallMats[i].emissive.setHex(0xffd28a);
      wallMats[i].emissiveIntensity = night * 0.035;
    }
    glazingMat.emissive.setHex(0xffcf7a);
    glazingMat.emissiveIntensity = night * 0.385;
    farMat.emissive.setHex(0xffd28a);
    farMat.emissiveIntensity = night * 0.045;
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
    coldStore,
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
