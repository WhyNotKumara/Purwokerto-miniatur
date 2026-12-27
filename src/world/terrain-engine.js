import * as THREE from 'three';
import { cutTerrainChannels } from './river-channels.js';
import { PALETTE } from '../config.js';
import { clamp, lerp, smoothstep } from '../core/math.js';
import { roadSurfaceWidth } from '../core/road-profile.js';
import { roadsAroundMakam } from '../core/makam-ragasemangsang.js';
import { buildUnderpassTerrainCuts } from '../core/underpass-jenderal-soedirman.js';

/**
 * Copernicus DEM architectural diorama terrain with baked deterministic
 * procedural ground canvases (Macro 2048x2048 + Urban Core Detail 2048x2048).
 *
 * Eliminates flat pale beige voids and floating landPolys meshes by rasterizing
 * elevation biome ramps, multi-octave soil/canopy noise, contour lines, OSM
 * landuse polygons, road aprons/service pads, moist riverbanks, and subtle
 * ground-contact AO under all ~85,251 buildings directly onto GPU textures.
 *
 * Gunung Slamet renders as a pure natural volcanic DEM silhouette (no cartoon
 * summit pin). ZERO Math.random, ZERO shader-patch hooks.
 */

// Urban core detail canvas bounds (10.25 km x 6.4 km covering 100% of all 4
// Purwokerto kecamatans — west to Karanglewas/Patimura — + Dukuhwaluh).
const URBAN_BOUNDS = Object.freeze([-4850, -3200, 5400, 3200]);

function hash2D(ix, iy) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

function fbm2D(x, y) {
  let v = 0;
  let amp = 0.55;
  let freq = 1;
  for (let o = 0; o < 3; o++) {
    v += valueNoise2D(x * freq, y * freq) * amp;
    freq *= 2.07;
    amp *= 0.48;
  }
  return v; // ~[0..1.05]
}

// Elevation biome stops (sRGB [r, g, b]) calibrated for crisp sunlit Mode Cerah
// architectural maquette contrast (rich natural greens, zero washed-out pastel haze):
//   Urban plain (< 115 m): grounded natural sage-meadow (#687a60) — NEVER pale beige or chalky mint!
//   Foothills (115..260 m): lush emerald green (#447a36)
//   Baturraden pine slopes (260..950 m): deep sunlit volcanic pine (#26582c)
//   Slamet montane (950..1950 m): deep montane forest (#1e4826)
//   Volcanic ridge (1950..2750 m): weathered volcanic basalt-earth (#564e45)
//   Summit basalt (> 2750 m): crisp volcanic basalt ash (#6c645b)
const STOP_PLAIN = [104, 122, 96];      // #687a60
const STOP_FOOTHILL = [68, 122, 54];    // #447a36
const STOP_PINE = [38, 88, 44];         // #26582c
const STOP_MONTANE = [30, 72, 38];      // #1e4826
const STOP_RIDGE = [86, 78, 69];        // #564e45
const STOP_BASALT = [108, 100, 91];     // #6c645b

function sampleBiomeRGB(elevM, wx, wz, slopeNorm) {
  let c0;
  let c1;
  let t = 0;
  if (elevM < 115) {
    c0 = STOP_PLAIN;
    c1 = STOP_FOOTHILL;
    t = smoothstep(78, 115, elevM);
  } else if (elevM < 280) {
    c0 = STOP_FOOTHILL;
    c1 = STOP_PINE;
    t = smoothstep(115, 280, elevM);
  } else if (elevM < 980) {
    c0 = STOP_PINE;
    c1 = STOP_MONTANE;
    t = smoothstep(280, 980, elevM);
  } else if (elevM < 2050) {
    c0 = STOP_MONTANE;
    c1 = STOP_RIDGE;
    t = smoothstep(1720, 2050, elevM);
  } else if (elevM < 2750) {
    c0 = STOP_RIDGE;
    c1 = STOP_BASALT;
    t = smoothstep(2050, 2750, elevM);
  } else {
    c0 = STOP_BASALT;
    c1 = STOP_BASALT;
    t = 0;
  }

  let r = lerp(c0[0], c1[0], t);
  let g = lerp(c0[1], c1[1], t);
  let b = lerp(c0[2], c1[2], t);

  // Deterministic multi-octave organic noise mottling (+ richer pine canopy grain on Slamet slopes)
  const nMacro = fbm2D(wx * 0.0022 + 13.7, wz * 0.0022 - 9.1);
  const nMicro = valueNoise2D(wx * 0.018 - 4.3, wz * 0.018 + 7.2);
  let varMul = 0.90 + nMacro * 0.14 + (nMicro - 0.5) * 0.07;
  if (elevM > 260 && elevM < 1950) {
    const canopyGrain = valueNoise2D(wx * 0.055 + 9.4, wz * 0.055 - 12.8);
    varMul *= 0.88 + canopyGrain * 0.24;
  }

  // Subtle topographic contour lines on foothills & Gunung Slamet slopes
  let contourMul = 1.0;
  if (elevM > 140) {
    const stepM = elevM > 900 ? 140 : 70;
    const frac = (elevM % stepM) / stepM;
    if (frac < 0.045) contourMul = 0.91;
    else if (Math.floor(elevM / stepM) % 2 === 0) contourMul = 1.02;
  }

  // Gentle slope shading on mountain ravines
  const slopeMul = lerp(1.0, 0.78, clamp(slopeNorm, 0, 1));
  const mul = varMul * contourMul * slopeMul;

  return [
    clamp(Math.round(r * mul), 0, 255),
    clamp(Math.round(g * mul), 0, 255),
    clamp(Math.round(b * mul), 0, 255),
  ];
}

function makeOffscreenCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

/**
 * Bake elevation + multi-octave noise base onto a 2048x2048 canvas using a fast
 * 1024x1024 pixel buffer upscaled smoothly, leaving full 2048x2048 resolution
 * for crisp vector landPolys, road aprons, and building AO stamps.
 */
function bakeElevationBase(targetCtx, targetSize, bounds, sampler, addParcelGrain = false) {
  const [bx0, bz0, bx1, bz1] = bounds;
  const bw = bx1 - bx0;
  const bd = bz1 - bz0;
  const bakeSize = 1024;
  const { canvas: tmp, ctx: tmpCtx } = makeOffscreenCanvas(bakeSize);
  const img = tmpCtx.createImageData(bakeSize, bakeSize);
  const data = img.data;

  const eps = Math.max(bw / bakeSize, 24);
  for (let py = 0; py < bakeSize; py++) {
    const wz = bz0 + ((py + 0.5) / bakeSize) * bd;
    for (let px = 0; px < bakeSize; px++) {
      const wx = bx0 + ((px + 0.5) / bakeSize) * bw;
      const elevM = sampler.sampleElevationM(wx, wz);
      const ex = sampler.sampleElevationM(wx + eps, wz) - elevM;
      const ez = sampler.sampleElevationM(wx, wz + eps) - elevM;
      const slope = Math.hypot(ex, ez) / eps;
      const slopeNorm = smoothstep(0.12, 0.65, slope);

      let [r, g, b] = sampleBiomeRGB(elevM, wx, wz, slopeNorm);

      // Urban core deterministic parcel sub-lots (concrete pads, warm aprons, emerald yards)
      if (addParcelGrain && elevM < 145) {
        const edgeDist = Math.min(px, bakeSize - 1 - px, py, bakeSize - 1 - py);
        const edgeFade = smoothstep(0, 42, edgeDist);
        if (edgeFade > 0.001) {
          const lotX = wx * 0.032 + 17.4;
          const lotZ = wz * 0.032 - 9.2;
          const ix = Math.floor(lotX);
          const iz = Math.floor(lotZ);
          const fx = lotX - ix;
          const fz = lotZ - iz;
          const lotHash = hash2D(ix, iz);
          const border = fx < 0.06 || fx > 0.94 || fz < 0.06 || fz > 0.94;
          const micro = valueNoise2D(wx * 0.14 - 5.1, wz * 0.14 + 11.4);

          if (lotHash > 0.72) {
            // Deep emerald tropical yard-grass pocket
            r = Math.round(lerp(r, 56, 0.48 * edgeFade));
            g = Math.round(lerp(g, 114, 0.48 * edgeFade));
            b = Math.round(lerp(b, 42, 0.48 * edgeFade));
          } else if (lotHash > 0.44) {
            // Rich sunlit urban pekarangan & lawn grass
            r = Math.round(lerp(r, 74, 0.42 * edgeFade));
            g = Math.round(lerp(g, 124, 0.42 * edgeFade));
            b = Math.round(lerp(b, 52, 0.42 * edgeFade));
          } else if (lotHash < 0.22) {
            // Clean architectural mid-slate concrete courtyard paving
            r = Math.round(lerp(r, 106, 0.40 * edgeFade));
            g = Math.round(lerp(g, 113, 0.40 * edgeFade));
            b = Math.round(lerp(b, 119, 0.40 * edgeFade));
          } else {
            // Shaded mossy garden / cool stone courtyard (zero pale cream-beige)
            r = Math.round(lerp(r, 84, 0.36 * edgeFade));
            g = Math.round(lerp(g, 102, 0.36 * edgeFade));
            b = Math.round(lerp(b, 82, 0.36 * edgeFade));
          }
          const hedgeMul = border ? lerp(1.0, 0.80, edgeFade) : 1.0;
          const mShade = lerp(1.0, 0.93 + micro * 0.14, edgeFade) * hedgeMul;
          r = clamp(Math.round(r * mShade), 0, 255);
          g = clamp(Math.round(g * mShade), 0, 255);
          b = clamp(Math.round(b * mShade), 0, 255);

          // Continuous subtle Banyumas sawah-petak modulation across Dukuhwaluh border (no invented buildings)
          if (wx > 3950 && wz > -2000 && wz < 480) {
            const sx = Math.floor(wx / 46);
            const sz = Math.floor(wz / 32);
            const sHash = hash2D(sx + 101, sz - 47);
            const sFx = (wx - sx * 46) / 46;
            const sFz = (wz - sz * 32) / 32;
            const isBund = sFx < 0.05 || sFz < 0.06;
            const sr = sHash > 0.65 ? 102 : sHash > 0.35 ? 84 : 72;
            const sg = sHash > 0.65 ? 142 : sHash > 0.35 ? 126 : 110;
            const sb = sHash > 0.65 ? 50 : sHash > 0.35 ? 44 : 56;
            const blend = 0.62 * edgeFade;
            r = clamp(Math.round(lerp(r, isBund ? 56 : sr, blend)), 0, 255);
            g = clamp(Math.round(lerp(g, isBund ? 70 : sg, blend)), 0, 255);
            b = clamp(Math.round(lerp(b, isBund ? 38 : sb, blend)), 0, 255);
          }

          // Western Purwokerto Barat (Pasir Kidul / Karanglewas / Bantarsoka) sawah & kebun parcels
          if (wx < -3350 && wz > -1750 && wz < 1400) {
            const sx = Math.floor(wx / 52);
            const sz = Math.floor(wz / 36);
            const sHash = hash2D(sx - 211, sz + 73);
            const sFx = (wx - sx * 52) / 52;
            const sFz = (wz - sz * 36) / 36;
            const isBund = sFx < 0.05 || sFz < 0.06;
            const sr = sHash > 0.62 ? 96 : sHash > 0.32 ? 78 : 66;
            const sg = sHash > 0.62 ? 136 : sHash > 0.32 ? 122 : 108;
            const sb = sHash > 0.62 ? 48 : sHash > 0.32 ? 46 : 52;
            const westFade = smoothstep(-3350, -3720, wx);
            const blend = 0.56 * edgeFade * westFade;
            r = clamp(Math.round(lerp(r, isBund ? 54 : sr, blend)), 0, 255);
            g = clamp(Math.round(lerp(g, isBund ? 68 : sg, blend)), 0, 255);
            b = clamp(Math.round(lerp(b, isBund ? 38 : sb, blend)), 0, 255);
          }
        }
      }

      const idx = (py * bakeSize + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  tmpCtx.putImageData(img, 0, 0);
  targetCtx.imageSmoothingEnabled = true;
  targetCtx.drawImage(tmp, 0, 0, targetSize, targetSize);
}

function makeSawahPattern(ctx) {
  const size = 128;
  const { canvas: pat, ctx: pctx } = makeOffscreenCanvas(size);
  const tones = [
    '#4f842c', // lush paddy green
    '#619334', // rich young rice
    '#427326', // mature paddy
    '#6d973c', // warm olive-green shoot
    '#477252', // flooded paddy sheen
    '#598834', // fresh harvest terrace
  ];
  pctx.fillStyle = '#3b4b2b';
  pctx.fillRect(0, 0, size, size);

  let y = 0;
  let rowIdx = 0;
  while (y < size) {
    const h = Math.min(size - y, 16 + Math.floor(hash2D(rowIdx, 7) * 16));
    let x = 0;
    let colIdx = 0;
    while (x < size) {
      const w = Math.min(size - x, 24 + Math.floor(hash2D(colIdx * 3 + rowIdx, 19) * 18));
      const tone = tones[Math.floor(hash2D(colIdx * 11 + rowIdx * 5, 31) * tones.length)];
      const bund = 1.5;
      pctx.fillStyle = tone;
      pctx.fillRect(x + bund * 0.5, y + bund * 0.5, Math.max(2, w - bund), Math.max(2, h - bund));

      // Subtle planted crop-row striations
      pctx.fillStyle =
        hash2D(colIdx, rowIdx + 41) > 0.5 ? 'rgba(28, 52, 16, 0.18)' : 'rgba(176, 206, 108, 0.12)';
      const horiz = hash2D(colIdx + 13, rowIdx + 23) > 0.35;
      if (horiz) {
        for (let ry = y + 3; ry < y + h - 2; ry += 4) pctx.fillRect(x + 1.5, ry, w - 3, 1.2);
      } else {
        for (let rx = x + 3; rx < x + w - 2; rx += 4) pctx.fillRect(rx, y + 1.5, 1.2, h - 3);
      }

      x += w;
      colIdx++;
    }
    // Narrow irrigation ditch line between selected terrace bands
    if (rowIdx % 2 === 1) {
      pctx.fillStyle = 'rgba(34, 64, 56, 0.42)';
      pctx.fillRect(0, y, size, 1.6);
    }
    y += h;
    rowIdx++;
  }
  return ctx.createPattern(pat, 'repeat');
}

function traceFlatRing(ctx, flatRing, bx0, bz0, sx, sz) {
  const n = Math.floor(flatRing.length / 2);
  if (n < 3) return false;
  ctx.beginPath();
  ctx.moveTo((flatRing[0] - bx0) * sx, (flatRing[1] - bz0) * sz);
  for (let i = 1; i < n; i++) {
    ctx.lineTo((flatRing[i * 2] - bx0) * sx, (flatRing[i * 2 + 1] - bz0) * sz);
  }
  ctx.closePath();
  return true;
}

function strokeFlatPolyline(ctx, ptsFlat, bx0, bz0, sx, sz) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo((ptsFlat[0] - bx0) * sx, (ptsFlat[1] - bz0) * sz);
  for (let i = 1; i < n; i++) {
    ctx.lineTo((ptsFlat[i * 2] - bx0) * sx, (ptsFlat[i * 2 + 1] - bz0) * sz);
  }
  ctx.stroke();
}

const LAND_FILL_STYLE = Object.freeze({
  forest: '#23582c',
  park: '#3b802b',
  green: '#42862e',
  agricultural: '#57852f',
  commercial: '#6b727a',
  campus: '#6e757d',
  industrial: '#60676f',
  residential: '#5c6e5a',
  water: '#1c4448',
});

function rasterizeDistrictOntoCanvas(ctx, size, bounds, districtData, sawahPattern, isUrbanDetail) {
  const [bx0, bz0, bx1, bz1] = bounds;
  const sx = size / (bx1 - bx0);
  const sz = size / (bz1 - bz0);
  const pxPerM = (sx + sz) * 0.5;

  // 0. Dukuhwaluh has 0 OSM landPolys: stamp multi-petak terraced sawah + organic campus lawn
  if (districtData.slug === 'dukuhwaluh' && districtData.boundary && districtData.boundary.length > 0) {
    ctx.save();
    ctx.fillStyle = sawahPattern || '#57852f';
    ctx.shadowColor = '#57852f';
    ctx.shadowBlur = isUrbanDetail ? 16 : 8;
    ctx.globalAlpha = 0.84;
    for (const ring of districtData.boundary) {
      if (traceFlatRing(ctx, ring, bx0, bz0, sx, sz)) ctx.fill();
    }
    // Organic feathered Kampus I UMP landscaped lawn (no hard rectangular block!)
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#44862e';
    ctx.shadowColor = '#44862e';
    ctx.shadowBlur = isUrbanDetail ? 14 : 10;
    ctx.beginPath();
    ctx.ellipse((4218 - bx0) * sx, (-1248 - bz0) * sz, 96 * sx, 82 * sz, -0.18, 0, Math.PI * 2);
    ctx.fill();
    // Cool concrete courtyard apron solely beneath UMP central plaza & Masjid K.H. Ahmad Dahlan
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#7e848b';
    ctx.globalAlpha = 0.84;
    ctx.fillStyle = '#7e848b';
    ctx.beginPath();
    ctx.ellipse((4224 - bx0) * sx, (-1246 - bz0) * sz, 56 * sx, 46 * sz, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 0b. Purwokerto Barat ground aprons: Stasiun Purwokerto railway ballast yard,
  //     station parking aprons, Tugu Gada Rujak Polo concrete roundabout pad,
  //     and Pasar Pon commercial market paving (zero empty cream voids).
  if (districtData.slug === 'purwokerto-barat') {
    ctx.save();
    // Stasiun Purwokerto angled crushed-stone railway ballast yard apron (aligned +7.8 deg)
    const yardPoly = [
      -1495, -792, -1382, -776, -1344, -270, -1424, -264, -1495, -792,
    ];
    ctx.fillStyle = '#5c5852';
    ctx.shadowColor = '#5c5852';
    ctx.shadowBlur = isUrbanDetail ? 6 : 3;
    ctx.globalAlpha = 0.90;
    if (traceFlatRing(ctx, yardPoly, bx0, bz0, sx, sz)) ctx.fill();

    // East station parking lot & entrance forecourt (inside Jl. Pemuda / Jl. Kober fence)
    const eastParkPoly = [
      -1378, -666, -1315, -662, -1318, -406, -1366, -408, -1378, -666,
    ];
    ctx.fillStyle = '#555b61';
    ctx.shadowBlur = isUrbanDetail ? 4 : 2;
    ctx.globalAlpha = 0.92;
    if (traceFlatRing(ctx, eastParkPoly, bx0, bz0, sx, sz)) ctx.fill();

    // Pintu Barat / SW Grab drop-off asphalt apron
    const westDropPoly = [
      -1444, -418, -1404, -412, -1408, -342, -1446, -348, -1444, -418,
    ];
    ctx.fillStyle = '#585e64';
    ctx.globalAlpha = 0.90;
    if (traceFlatRing(ctx, westDropPoly, bx0, bz0, sx, sz)) ctx.fill();

    // Tugu Gada Rujak Polo light-concrete roundabout paving apron (matches photo #01 & #02)
    ctx.shadowBlur = isUrbanDetail ? 5 : 2;
    ctx.shadowColor = '#8f9390';
    ctx.fillStyle = '#929693';
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse((-1214.5 - bx0) * sx, (-22.3 - bz0) * sz, 27 * sx, 27 * sz, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pasar Pon commercial market concrete/slate apron
    const pasarPonPoly = [
      -1518, -124, -1426, -120, -1424, -40, -1518, -44, -1518, -124,
    ];
    ctx.fillStyle = '#686e75';
    ctx.shadowBlur = isUrbanDetail ? 4 : 2;
    ctx.shadowColor = '#686e75';
    ctx.globalAlpha = 0.86;
    if (traceFlatRing(ctx, pasarPonPoly, bx0, bz0, sx, sz)) ctx.fill();
    ctx.restore();
  }

  // 1. OSM landuse polygons (sorted largest -> smallest; feather forest/park/green edges)
  const polys = (districtData.landPolys || []).slice().sort((a, b) => (b.a || 0) - (a.a || 0));
  for (let i = 0; i < polys.length; i++) {
    const lp = polys[i];
    if (lp.openRiver || !lp.r || lp.r.length < 6) continue;
    ctx.save();
    const isOrganic = lp.t === 'forest' || lp.t === 'park' || lp.t === 'green';
    if (lp.t === 'agricultural' && sawahPattern) {
      ctx.fillStyle = sawahPattern;
      ctx.globalAlpha = 0.90;
    } else {
      const fill = LAND_FILL_STYLE[lp.t] || '#529936';
      ctx.fillStyle = fill;
      ctx.globalAlpha = lp.t === 'residential' ? 0.66 : lp.t === 'forest' ? 0.42 : 0.80;
      if (isOrganic) {
        ctx.shadowColor = fill;
        ctx.shadowBlur = lp.t === 'forest' ? (isUrbanDetail ? 8 : 22) : (isUrbanDetail ? 6 : 14);
      }
    }
    if (traceFlatRing(ctx, lp.r, bx0, bz0, sx, sz)) {
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Riverbank moist dark soil/riprap border under waterways
  const waterways = districtData.waterways || [];
  if (waterways.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(38, 52, 42, 0.56)';
    for (let i = 0; i < waterways.length; i++) {
      const wt = waterways[i];
      if (!wt.p || wt.p.length < 4) continue;
      ctx.lineWidth = Math.max(2.2, ((wt.w || 5) + 7) * pxPerM);
      strokeFlatPolyline(ctx, wt.p, bx0, bz0, sx, sz);
    }
    ctx.restore();
  }

  // 2b. Crushed-stone gravel ballast corridor embankment under active surface railway tracks
  const rails = districtData.rails || [];
  if (rails.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(84, 79, 73, 0.84)';
    for (let i = 0; i < rails.length; i++) {
      const rl = rails[i];
      if (rl.underground || !rl.p || rl.p.length < 4) continue;
      ctx.lineWidth = Math.max(2.0, 8.2 * pxPerM);
      strokeFlatPolyline(ctx, rl.p, bx0, bz0, sx, sz);
    }
    ctx.restore();
  }

  // 3. Muted dark-charcoal asphalt parking/courtyard pads under service roads & crisp verge under local roads
  const roads = (districtData.roads || []).flatMap(roadsAroundMakam);
  if (roads.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Service roads get muted slate-asphalt apron pads (eliminates black spiderweb look!)
    ctx.strokeStyle = 'rgba(62, 67, 73, 0.80)';
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      if (r.underground || r.c !== 'service' || !r.p || r.p.length < 4) continue;
      ctx.lineWidth = roadSurfaceWidth(r) * pxPerM;
      strokeFlatPolyline(ctx, r.p, bx0, bz0, sx, sz);
    }
    // Crisp road shoulder darkening on urban detail map
    if (isUrbanDetail) {
      ctx.strokeStyle = 'rgba(46, 51, 56, 0.56)';
      for (let i = 0; i < roads.length; i++) {
        const r = roads[i];
        if (r.underground || r.c === 'service' || !r.p || r.p.length < 4) continue;
        ctx.lineWidth = roadSurfaceWidth(r) * pxPerM;
        strokeFlatPolyline(ctx, r.p, bx0, bz0, sx, sz);
      }
    }
    ctx.restore();
  }

  // 4. Crisp dark 1-2 px ground-contact AO dabs under EVERY building footprint
  const buildings = districtData.buildings || [];
  if (buildings.length > 0) {
    ctx.save();
    ctx.fillStyle = isUrbanDetail ? 'rgba(14, 18, 17, 0.44)' : 'rgba(16, 20, 18, 0.34)';
    const expandPx = isUrbanDetail ? 1.35 : 0.9;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b.r || b.r.length < 6) continue;
      if (b.cx < bx0 - 40 || b.cx > bx1 + 40 || b.cz < bz0 - 40 || b.cz > bz1 + 40) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let k = 0; k < b.r.length; k += 2) {
        const rx = b.r[k];
        const rz = b.r[k + 1];
        if (rx < minX) minX = rx;
        if (rx > maxX) maxX = rx;
        if (rz < minZ) minZ = rz;
        if (rz > maxZ) maxZ = rz;
      }
      const wM = maxX - minX;
      const dM = maxZ - minZ;
      if (isUrbanDetail && (wM > 18 || dM > 18)) {
        if (traceFlatRing(ctx, b.r, bx0, bz0, sx, sz)) ctx.fill();
      } else {
        const x0 = (minX - bx0) * sx - expandPx;
        const y0 = (minZ - bz0) * sz - expandPx;
        const pw = Math.max(2.0, wM * sx + expandPx * 2);
        const ph = Math.max(2.0, dM * sz + expandPx * 2);
        ctx.fillRect(x0, y0, pw, ph);
      }
    }
    ctx.restore();
  }
}

export function buildTerrainGroup(terrainData, worldIndex, sampler, mode = 'ilustrasi', riverCuts = [], maxAnisotropy = 16) {
  // Defensive compatibility if called with legacy 3-arg signature (terrainData, sampler, mode)
  if (worldIndex && typeof worldIndex.getTerrainHeight === 'function') {
    mode = typeof sampler === 'string' ? sampler : 'ilustrasi';
    sampler = worldIndex;
    worldIndex = null;
  }

  const anisoVal = Number(maxAnisotropy);
  const aniso = Number.isFinite(anisoVal) ? Math.max(1, anisoVal) : 16;

  const group = new THREE.Group();
  group.name = 'terrain-diorama';

  const [x0, z0, x1, z1] = terrainData.bounds;
  const widthM = x1 - x0;
  const depthM = z1 - z0;
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;

  // Higher-resolution terrain mesh (192x240) for smoother Baturraden slopes & urban fidelity
  const segX = Math.max(terrainData.grid.width - 1, 191);
  const segZ = Math.max(terrainData.grid.height - 1, 239);
  const w = segX + 1;
  const h = segZ + 1;

  const geom = new THREE.PlaneGeometry(widthM, depthM, segX, segZ);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const idx = j * w + i;
      const wx = cx + pos.getX(idx);
      const wz = cz + pos.getZ(idx);
      const wy = sampler.getTerrainHeight(wx, wz);
      pos.setXYZ(idx, wx, wy, wz);
    }
  }
  geom.computeVertexNormals();

  // 1. Macro Terrain Canvas (2048x2048 covering full DEM bounds)
  const texSize = 2048;
  const { canvas: macroCanvas, ctx: macroCtx } = makeOffscreenCanvas(texSize);
  bakeElevationBase(macroCtx, texSize, terrainData.bounds, sampler, false);
  const macroSawah = makeSawahPattern(macroCtx);

  // Stamp subtle spine riverbanks from worldIndex onto macro canvas at boot
  if (worldIndex?.spine?.waterways?.length) {
    const sx = texSize / widthM;
    const sz = texSize / depthM;
    const pxPerM = (sx + sz) * 0.5;
    macroCtx.save();
    macroCtx.lineCap = 'round';
    macroCtx.lineJoin = 'round';
    macroCtx.strokeStyle = 'rgba(36, 50, 40, 0.52)';
    for (const wt of worldIndex.spine.waterways) {
      if (!wt.p || wt.p.length < 4) continue;
      macroCtx.lineWidth = Math.max(2.0, ((wt.w || 6) + 8) * pxPerM);
      strokeFlatPolyline(macroCtx, wt.p, x0, z0, sx, sz);
    }
    macroCtx.restore();
  }

  const macroTex = new THREE.CanvasTexture(macroCanvas);
  macroTex.colorSpace = THREE.SRGBColorSpace;
  macroTex.generateMipmaps = true;
  macroTex.minFilter = THREE.LinearMipmapLinearFilter;
  macroTex.magFilter = THREE.LinearFilter;
  macroTex.anisotropy = aniso;
  macroTex.needsUpdate = true;

  const isIlus = mode === 'ilustrasi';
  const terrainMat = new THREE.MeshStandardMaterial({
    map: macroTex,
    color: isIlus ? '#ffffff' : '#e6ebe4',
    roughness: isIlus ? 0.95 : 0.91,
    metalness: 0.01,
    side: THREE.FrontSide,
  });
  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.name = 'copernicus-terrain';
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Urban Core Detail Overlay (2048x2048 draped cleanly over [-3200,-3200]..[5400,3200])
  const [ux0, uz0, ux1, uz1] = URBAN_BOUNDS;
  const uW = ux1 - ux0;
  const uD = uz1 - uz0;
  const uCx = (ux0 + ux1) * 0.5;
  const uCz = (uz0 + uz1) * 0.5;

  const { canvas: urbanCanvas, ctx: urbanCtx } = makeOffscreenCanvas(texSize);
  bakeElevationBase(urbanCtx, texSize, URBAN_BOUNDS, sampler, true);
  const urbanSawah = makeSawahPattern(urbanCtx);

  const urbanTex = new THREE.CanvasTexture(urbanCanvas);
  urbanTex.colorSpace = THREE.SRGBColorSpace;
  urbanTex.generateMipmaps = true;
  urbanTex.minFilter = THREE.LinearMipmapLinearFilter;
  urbanTex.magFilter = THREE.LinearFilter;
  urbanTex.anisotropy = aniso;
  urbanTex.needsUpdate = true;

  const uSegX = 136;
  const uSegZ = 84;
  const urbanGeom = new THREE.PlaneGeometry(uW, uD, uSegX, uSegZ);
  urbanGeom.rotateX(-Math.PI / 2);
  const uPos = urbanGeom.attributes.position;
  for (let i = 0; i < uPos.count; i++) {
    const wx = uCx + uPos.getX(i);
    const wz = uCz + uPos.getZ(i);
    uPos.setXYZ(i, wx, sampler.getTerrainHeight(wx, wz) + 0.06, wz);
  }
  urbanGeom.computeVertexNormals();

  const urbanMat = new THREE.MeshStandardMaterial({
    map: urbanTex,
    color: isIlus ? '#ffffff' : '#e6ebe4',
    roughness: isIlus ? 0.95 : 0.91,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -1,
  });
  const urbanMesh = new THREE.Mesh(urbanGeom, urbanMat);
  urbanMesh.name = 'urban-core-detail-ground';
  urbanMesh.receiveShadow = true;
  group.add(urbanMesh);

  // 3. Tabletop architectural diorama plinth skirt & solid underside cap
  const pal = PALETTE[mode];
  const baseY = -480;
  const skirtVerts = [];
  const pushQuad = (a, b, c, d) => {
    skirtVerts.push(...a, ...b, ...c, ...a, ...c, ...d);
  };

  for (let i = 0; i < w - 1; i++) {
    const i0 = i, i1 = i + 1;
    pushQuad(
      [pos.getX(i0), pos.getY(i0), pos.getZ(i0)],
      [pos.getX(i1), pos.getY(i1), pos.getZ(i1)],
      [pos.getX(i1), baseY, pos.getZ(i1)],
      [pos.getX(i0), baseY, pos.getZ(i0)]
    );
  }
  for (let i = w - 1; i > 0; i--) {
    const i0 = (h - 1) * w + i, i1 = (h - 1) * w + (i - 1);
    pushQuad(
      [pos.getX(i0), pos.getY(i0), pos.getZ(i0)],
      [pos.getX(i1), pos.getY(i1), pos.getZ(i1)],
      [pos.getX(i1), baseY, pos.getZ(i1)],
      [pos.getX(i0), baseY, pos.getZ(i0)]
    );
  }
  for (let j = h - 1; j > 0; j--) {
    const i0 = j * w, i1 = (j - 1) * w;
    pushQuad(
      [pos.getX(i0), pos.getY(i0), pos.getZ(i0)],
      [pos.getX(i1), pos.getY(i1), pos.getZ(i1)],
      [pos.getX(i1), baseY, pos.getZ(i1)],
      [pos.getX(i0), baseY, pos.getZ(i0)]
    );
  }
  for (let j = 0; j < h - 1; j++) {
    const i0 = j * w + (w - 1), i1 = (j + 1) * w + (w - 1);
    pushQuad(
      [pos.getX(i0), pos.getY(i0), pos.getZ(i0)],
      [pos.getX(i1), pos.getY(i1), pos.getZ(i1)],
      [pos.getX(i1), baseY, pos.getZ(i1)],
      [pos.getX(i0), baseY, pos.getZ(i0)]
    );
  }

  // Append Underpass Jenderal Soedirman sunken trench cuts when terrain covers Purwokerto Barat
  const hasUnderpass =
    x0 <= -1370 && x1 >= -1240 && z0 <= 140 && z1 >= 200;
  const allCuts = hasUnderpass ? [...riverCuts, ...buildUnderpassTerrainCuts()] : riverCuts;

  cutTerrainChannels(geom, allCuts, terrainData.bounds, segX, segZ);
  cutTerrainChannels(urbanGeom, allCuts, URBAN_BOUNDS, uSegX, uSegZ);

  const skirtGeom = new THREE.BufferGeometry();
  skirtGeom.setAttribute('position', new THREE.Float32BufferAttribute(skirtVerts, 3));
  skirtGeom.computeVertexNormals();
  const skirtMat = new THREE.MeshStandardMaterial({
    color: pal.plinthSide,
    roughness: 0.94,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
  skirtMesh.name = 'diorama-plinth-skirt';
  group.add(skirtMesh);

  const capGeom = new THREE.PlaneGeometry(widthM, depthM);
  capGeom.rotateX(Math.PI / 2);
  const capMat = new THREE.MeshBasicMaterial({ color: pal.plinthBottom });
  const capMesh = new THREE.Mesh(capGeom, capMat);
  capMesh.name = 'diorama-plinth-cap';
  capMesh.position.set(cx, baseY, cz);
  group.add(capMesh);

  // NOTE: Pure natural Gunung Slamet volcanic DEM silhouette — NO cartoon summit pin!

  function stampDistrictData(districtData) {
    if (!districtData) return;
    // Stamp onto macro 2048x2048 canvas
    rasterizeDistrictOntoCanvas(macroCtx, texSize, terrainData.bounds, districtData, macroSawah, false);
    macroTex.needsUpdate = true;

    // Stamp onto urban core detail 2048x2048 canvas if district overlaps Purwokerto/Dukuhwaluh core
    const c = districtData.centroid || [0, 0];
    const inUrban =
      districtData.slug !== 'baturraden' ||
      (c[0] >= ux0 - 3000 && c[0] <= ux1 + 3000 && c[1] >= uz0 - 4000 && c[1] <= uz1 + 3000);
    if (inUrban) {
      rasterizeDistrictOntoCanvas(urbanCtx, texSize, URBAN_BOUNDS, districtData, urbanSawah, true);
      urbanTex.needsUpdate = true;
    }
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode] || PALETTE.ilustrasi;
    const ilus = nextMode === 'ilustrasi';
    terrainMat.color.set(ilus ? '#ffffff' : '#e6ebe4');
    terrainMat.roughness = ilus ? 0.95 : 0.91;
    urbanMat.color.set(ilus ? '#ffffff' : '#e6ebe4');
    urbanMat.roughness = ilus ? 0.95 : 0.91;
    skirtMat.color.set(p.plinthSide);
    capMat.color.set(p.plinthBottom);
  }

  return { group, applyMode, stampDistrictData };
}
