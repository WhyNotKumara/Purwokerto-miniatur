import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { clamp, lerp, smoothstep } from '../core/math.js';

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

// Urban core detail canvas bounds (8.6 km x 6.4 km covering all 4 Purwokerto
// kecamatans + Dukuhwaluh at crisp ~3.5-4.2 m/px ground detail).
const URBAN_BOUNDS = Object.freeze([-3200, -3200, 5400, 3200]);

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

// Elevation biome stops (sRGB [r, g, b]):
//   Urban plain (< 115 m): muted slate-sage (#6c7566) — NEVER pale beige!
//   Foothills (115..260 m): lush green (#4b7442)
//   Baturraden pine slopes (260..950 m): deep pine (#275031)
//   Slamet montane (950..1950 m): deep montane forest (#204028)
//   Volcanic ridge (1950..2750 m): weathered volcanic rock (#5b5349)
//   Summit basalt (> 2750 m): basalt ash (#756c62)
const STOP_PLAIN = [108, 117, 102];     // #6c7566
const STOP_FOOTHILL = [75, 116, 66];    // #4b7442
const STOP_PINE = [39, 80, 49];         // #275031
const STOP_MONTANE = [32, 64, 40];      // #204028
const STOP_RIDGE = [91, 83, 73];        // #5b5349
const STOP_BASALT = [117, 108, 98];     // #756c62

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

  // Deterministic multi-octave organic noise mottling
  const nMacro = fbm2D(wx * 0.0022 + 13.7, wz * 0.0022 - 9.1);
  const nMicro = valueNoise2D(wx * 0.018 - 4.3, wz * 0.018 + 7.2);
  const varMul = 0.90 + nMacro * 0.14 + (nMicro - 0.5) * 0.07;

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

      // Urban core parcel-scale yard & sawah variation, faded smoothly to 0 at outer border
      if (addParcelGrain && elevM < 145) {
        const edgeDist = Math.min(px, bakeSize - 1 - px, py, bakeSize - 1 - py);
        const edgeFade = smoothstep(0, 40, edgeDist);
        if (edgeFade > 0.001) {
          const yardNoise = valueNoise2D(wx * 0.045 + 31.2, wz * 0.045 - 17.5);
          const micro = valueNoise2D(wx * 0.14 - 5.1, wz * 0.14 + 11.4);
          if (yardNoise > 0.62) {
            r = Math.round(lerp(r, 76, 0.28 * edgeFade));
            g = Math.round(lerp(g, 108, 0.28 * edgeFade));
            b = Math.round(lerp(b, 64, 0.28 * edgeFade));
          } else if (yardNoise < 0.34) {
            r = Math.round(lerp(r, 98, 0.25 * edgeFade));
            g = Math.round(lerp(g, 103, 0.25 * edgeFade));
            b = Math.round(lerp(b, 106, 0.25 * edgeFade));
          }
          const mShade = lerp(1.0, 0.94 + micro * 0.12, edgeFade);
          r = clamp(Math.round(r * mShade), 0, 255);
          g = clamp(Math.round(g * mShade), 0, 255);
          b = clamp(Math.round(b * mShade), 0, 255);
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
  const { canvas: pat, ctx: pctx } = makeOffscreenCanvas(32);
  pctx.fillStyle = '#567836';
  pctx.fillRect(0, 0, 32, 32);
  pctx.fillStyle = 'rgba(34, 56, 20, 0.22)';
  pctx.fillRect(0, 4, 32, 2);
  pctx.fillRect(0, 14, 32, 2);
  pctx.fillRect(0, 24, 32, 2);
  pctx.fillStyle = 'rgba(116, 146, 68, 0.18)';
  pctx.fillRect(0, 8, 32, 3);
  pctx.fillRect(0, 18, 32, 3);
  pctx.fillStyle = 'rgba(42, 64, 24, 0.18)';
  pctx.fillRect(15, 0, 1.5, 32);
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
  forest: '#204a2a',
  park: '#37692e',
  green: '#37692e',
  agricultural: '#567836',
  commercial: '#6c7075',
  campus: '#6c7075',
  industrial: '#63686e',
  residential: '#656b63',
  water: '#204547',
});

function rasterizeDistrictOntoCanvas(ctx, size, bounds, districtData, sawahPattern, isUrbanDetail) {
  const [bx0, bz0, bx1, bz1] = bounds;
  const sx = size / (bx1 - bx0);
  const sz = size / (bz1 - bz0);
  const pxPerM = (sx + sz) * 0.5;

  // 0. Dukuhwaluh has 0 OSM landPolys: stamp lush peri-urban sawah/greenery + UMP campus apron
  if (districtData.slug === 'dukuhwaluh' && districtData.boundary && districtData.boundary.length > 0) {
    ctx.save();
    ctx.fillStyle = sawahPattern || '#567836';
    ctx.globalAlpha = 0.78;
    for (const ring of districtData.boundary) {
      if (traceFlatRing(ctx, ring, bx0, bz0, sx, sz)) ctx.fill();
    }
    // Kampus I UMP lush landscaped campus apron blended smoothly into Dukuhwaluh greenery
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#4c6d3d';
    ctx.fillRect((4065 - bx0) * sx, (-1365 - bz0) * sz, 290 * sx, 295 * sz);
    ctx.fillStyle = '#3b6d31';
    ctx.fillRect((4105 - bx0) * sx, (-1335 - bz0) * sz, 225 * sx, 240 * sz);
    ctx.fillStyle = '#606666';
    ctx.fillRect((4145 - bx0) * sx, (-1295 - bz0) * sz, 150 * sx, 160 * sz);
    ctx.restore();
  }

  // 1. OSM landuse polygons (sorted largest -> smallest so parks/plazas sit cleanly on top)
  const polys = (districtData.landPolys || []).slice().sort((a, b) => (b.a || 0) - (a.a || 0));
  for (let i = 0; i < polys.length; i++) {
    const lp = polys[i];
    if (!lp.r || lp.r.length < 6) continue;
    ctx.save();
    if (lp.t === 'agricultural' && sawahPattern) {
      ctx.fillStyle = sawahPattern;
      ctx.globalAlpha = 0.88;
    } else {
      ctx.fillStyle = LAND_FILL_STYLE[lp.t] || '#37692e';
      ctx.globalAlpha = lp.t === 'residential' ? 0.68 : lp.t === 'forest' ? 0.86 : 0.82;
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

  // 3. Muted asphalt parking/courtyard pads under service roads & soft verge under local roads
  const roads = districtData.roads || [];
  if (roads.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Service roads get muted slate-asphalt apron pads (eliminates black spiderweb look!)
    ctx.strokeStyle = 'rgba(84, 89, 95, 0.72)';
    for (let i = 0; i < roads.length; i++) {
      const r = roads[i];
      if (r.c !== 'service' || !r.p || r.p.length < 4) continue;
      ctx.lineWidth = Math.max(2.0, 9.5 * pxPerM);
      strokeFlatPolyline(ctx, r.p, bx0, bz0, sx, sz);
    }
    // Subtle road shoulder darkening on urban detail map
    if (isUrbanDetail) {
      ctx.strokeStyle = 'rgba(72, 76, 80, 0.42)';
      for (let i = 0; i < roads.length; i++) {
        const r = roads[i];
        if (r.c === 'service' || !r.p || r.p.length < 4) continue;
        const w = r.c === 'trunk' ? 17 : r.c === 'primary' ? 14 : r.c === 'secondary' ? 11.5 : r.c === 'tertiary' ? 9 : 6.8;
        ctx.lineWidth = Math.max(1.5, w * pxPerM);
        strokeFlatPolyline(ctx, r.p, bx0, bz0, sx, sz);
      }
    }
    ctx.restore();
  }

  // 4. Soft dark 1-2 px ground-contact AO dabs under EVERY building footprint
  const buildings = districtData.buildings || [];
  if (buildings.length > 0) {
    ctx.save();
    ctx.fillStyle = isUrbanDetail ? 'rgba(20, 24, 22, 0.36)' : 'rgba(22, 26, 24, 0.28)';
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

export function buildTerrainGroup(terrainData, worldIndex, sampler, mode = 'ilustrasi') {
  // Defensive compatibility if called with legacy 3-arg signature (terrainData, sampler, mode)
  if (worldIndex && typeof worldIndex.getTerrainHeight === 'function') {
    mode = typeof sampler === 'string' ? sampler : 'ilustrasi';
    sampler = worldIndex;
    worldIndex = null;
  }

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
  macroTex.anisotropy = 4;
  macroTex.needsUpdate = true;

  const isIlus = mode === 'ilustrasi';
  const terrainMat = new THREE.MeshStandardMaterial({
    map: macroTex,
    color: isIlus ? '#ffffff' : '#e6ebe4',
    roughness: isIlus ? 0.94 : 0.89,
    metalness: 0.02,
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
  urbanTex.anisotropy = 4;
  urbanTex.needsUpdate = true;

  const uSegX = 112;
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
    roughness: isIlus ? 0.94 : 0.89,
    metalness: 0.02,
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
    terrainMat.roughness = ilus ? 0.94 : 0.89;
    urbanMat.color.set(ilus ? '#ffffff' : '#e6ebe4');
    urbanMat.roughness = ilus ? 0.94 : 0.89;
    skirtMat.color.set(p.plinthSide);
    capMat.color.set(p.plinthBottom);
  }

  return { group, applyMode, stampDistrictData };
}
