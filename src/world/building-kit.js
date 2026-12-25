import * as THREE from 'three';
import { hashString, mulberry32 } from '../core/math.js';

/**
 * Procedural texture & volumetric building extrusion kit for PurwokertoSim.
 * Produces authentic Indonesian terracotta clay roofs (genteng), recessed window
 * facades with metric UVs on ALL sides including rear walls (AGENTS.md Rule 4.1),
 * parapet flat roofs with rooftop service boxes (5th facade), and crisp diorama
 * lawn/paving textures.
 *
 * ZERO Math.random, ZERO external PNGs, ZERO literal shader patch hooks.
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
  // 1. Terracotta genteng roof tiles (3 variations)
  const makeGenteng = (baseHex, darkHex, hiHex, seed) => {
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
      // Subtle horizontal shadow under each tile row
      ctx.fillStyle = darkHex;
      ctx.fillRect(0, y + rh - 3.5, 256, 3.5);
      for (let c = 0; c < cols; c++) {
        const x = c * cw + (r % 2 === 0 ? 0 : cw * 0.5);
        const shade = rng();
        ctx.fillStyle = shade > 0.65 ? hiHex : shade < 0.25 ? darkHex : baseHex;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x % 256, y, cw - 1, rh - 2);
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = darkHex;
        ctx.fillRect(x % 256, y, 1.5, rh);
      }
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 1, 1);
  };

  // 2. Residential / Kampung stucco facade (tile covers ~12m wide x 9m tall = 3 floors)
  const makeResidentialFacade = (wallHex, trimHex, winHex, seed) => {
    const rng = mulberry32(hashString(seed));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, 256, 256);
    const floors = 3;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      // Plaster floor band / ledge
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, y0, 256, 6);
      // Faint AO near bottom of floor
      ctx.fillStyle = 'rgba(40,35,30,0.08)';
      ctx.fillRect(0, y0 + 6, 256, 8);
      // Recessed windows across 4 bays
      const bays = 4;
      const bw = 256 / bays;
      for (let b = 0; b < bays; b++) {
        const wx = b * bw + 14;
        const wy = y0 + 22;
        const ww = bw - 28;
        const wh = fh - 40;
        // Outer recessed reveal shadow
        ctx.fillStyle = '#3b3733';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        // Glass pane
        const lit = rng() > 0.72;
        ctx.fillStyle = lit ? '#7a95ab' : winHex;
        ctx.fillRect(wx, wy, ww, wh);
        // Mullion cross
        ctx.fillStyle = '#dcd7cc';
        ctx.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
        ctx.fillRect(wx, wy + wh * 0.45, ww, 2);
        // Window sill
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 3, wy + wh, ww + 6, 4);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // 3. Commercial / Ruko / Office facade (tile covers ~16m wide x 14m tall = 4 floors)
  const makeCommercialFacade = (wallHex, glassHex, seed) => {
    const rng = mulberry32(hashString(seed));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, 256, 256);
    const floors = 4;
    const fh = 256 / floors;
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh;
      ctx.fillStyle = 'rgba(20,30,40,0.16)';
      ctx.fillRect(0, y0, 256, 5);
      // Continuous recessed blue-slate curtain window strip
      const cols = 6;
      const cw = 256 / cols;
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 5;
        const w = cw - 10;
        const h = f === floors - 1 ? fh - 16 : fh - 22;
        const y = y0 + (f === floors - 1 ? 10 : 12);
        ctx.fillStyle = '#1d2b36';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.fillStyle = rng() > 0.5 ? glassHex : '#385873';
        ctx.fillRect(x, y, w, h);
        // Diagonal subtle sky highlight
        ctx.fillStyle = 'rgba(200,228,248,0.18)';
        ctx.fillRect(x + 2, y + 2, w * 0.35, h - 4);
      }
      // Subtle floor spandrel line
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, y0 + fh - 6, 256, 6);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // 4. Civic / Institutional facade (white plaster + tall vertical recessed windows)
  const makeCivicFacade = () => {
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#ece7dc';
    ctx.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 3; f++) {
      const y0 = f * (256 / 3);
      ctx.fillStyle = '#d3cbb9';
      ctx.fillRect(0, y0, 256, 8);
      for (let c = 0; c < 4; c++) {
        const x = c * 64 + 16;
        ctx.fillStyle = '#dfd8c8';
        ctx.fillRect(x - 8, y0 + 8, 6, 76);
        ctx.fillStyle = '#2d3b46';
        ctx.fillRect(x, y0 + 18, 32, 54);
        ctx.fillStyle = '#476072';
        ctx.fillRect(x + 2, y0 + 20, 28, 50);
      }
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // 5. Corrugated industrial metal roof / wall
  const makeMetalRib = (hex, darkHex) => {
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = darkHex;
      ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x + 3, 0, 2, 256);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // 6. Lush grass lawn texture
  const makeGrass = () => {
    const rng = mulberry32(hashString('alun-grass'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#5f9440';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      ctx.fillStyle = rng() > 0.5 ? '#6ea649' : '#4f7f34';
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x, y, 4 + rng() * 6, 4 + rng() * 6);
    }
    ctx.globalAlpha = 1;
    return finalizeTexture(canvas, 6, 6);
  };

  // 7. Plaza paving block grid
  const makePaving = () => {
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#cbc4b4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(90,82,70,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    return finalizeTexture(canvas, 8, 8);
  };

  // 8. Flat concrete rooftop deck with subtle panel joints
  const makeRoofDeck = () => {
    const rng = mulberry32(hashString('flat-deck'));
    const { canvas, ctx } = makeCanvas(256);
    ctx.fillStyle = '#a8a69f';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(70,68,62,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(40,40,36,0.07)';
      ctx.fillRect(rng() * 256, rng() * 256, 6, 6);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  // 9. Asphalt with subtle aggregate noise
  const makeAsphalt = () => {
    const rng = mulberry32(hashString('asphalt'));
    const { canvas, ctx } = makeCanvas(128);
    ctx.fillStyle = '#3b4046';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(rng() * 128, rng() * 128, 2, 2);
    }
    return finalizeTexture(canvas, 1, 1);
  };

  return {
    roofTerracotta: [
      makeGenteng('#b65336', '#7d3420', '#cc6b4b', 'roof-0'),
      makeGenteng('#9e4e34', '#69301e', '#b56347', 'roof-1'),
      makeGenteng('#7d5240', '#4f3125', '#966956', 'roof-2'),
    ],
    roofFlat: makeRoofDeck(),
    roofMetal: makeMetalRib('#88929b', '#5d666e'),
    wallRes: [
      makeResidentialFacade('#eee6d8', '#d7ccb8', '#3c4e5e', 'wres-0'),
      makeResidentialFacade('#e3d9c5', '#c8bba3', '#354856', 'wres-1'),
    ],
    wallComm: makeCommercialFacade('#cfd6dc', '#4b7191', 'wcomm'),
    wallCivic: makeCivicFacade(),
    wallInd: makeMetalRib('#9fa7ad', '#747c82'),
    grass: makeGrass(),
    paving: makePaving(),
    asphalt: makeAsphalt(),
  };
}

function makeBucket() {
  return { pos: [], uv: [] };
}

function pushExtrudedWallAndUV(bucket, ring, baseY, topY, tileW, tileH) {
  const n = Math.floor(ring.length / 2);
  let accU = 0;
  const h = topY - baseY;
  const vTop = h / tileH;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1];
    const x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    const edgeLen = Math.hypot(x1 - x0, z1 - z0);
    if (edgeLen < 0.15) continue;
    const u0 = accU / tileW;
    const u1 = (accU + edgeLen) / tileW;
    accU += edgeLen;

    bucket.pos.push(
      x0, baseY, z0, x1, baseY, z1, x1, topY, z1,
      x0, baseY, z0, x1, topY, z1, x0, topY, z0
    );
    bucket.uv.push(
      u0, 0, u1, 0, u1, vTop,
      u0, 0, u1, vTop, u0, vTop
    );
  }
}

function pushBox(bucket, cx, cz, w, d, y0, y1, scale = 8) {
  const hw = w * 0.5, hd = d * 0.5;
  const x0 = cx - hw, x1 = cx + hw, z0 = cz - hd, z1 = cz + hd;
  // 4 sides
  const faces = [
    [x0, z1, x1, z1],
    [x1, z1, x1, z0],
    [x1, z0, x0, z0],
    [x0, z0, x0, z1],
  ];
  for (const [ax, az, bx, bz] of faces) {
    bucket.pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    bucket.uv.push(0, 0, w / scale, 0, w / scale, (y1 - y0) / scale, 0, 0, w / scale, (y1 - y0) / scale, 0, (y1 - y0) / scale);
  }
  // Top cap
  bucket.pos.push(x0, y1, z0, x0, y1, z1, x1, y1, z1, x0, y1, z0, x1, y1, z1, x1, y1, z0);
  bucket.uv.push(0, 0, 0, d / scale, w / scale, d / scale, 0, 0, w / scale, d / scale, w / scale, 0);
}

function pushPitchedRoof(bucket, ring, eaveY, peakBoost, tileScale = 7.5) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    cx += ring[i * 2];
    cz += ring[i * 2 + 1];
  }
  cx /= n;
  cz /= n;
  const peakY = eaveY + peakBoost;

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1];
    const x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    const edgeLen = Math.hypot(x1 - x0, z1 - z0);
    const slopeLen = Math.hypot((x0 + x1) * 0.5 - cx, (z0 + z1) * 0.5 - cz, peakBoost);
    bucket.pos.push(cx, peakY, cz, x0, eaveY, z0, x1, eaveY, z1);
    bucket.uv.push(
      (edgeLen * 0.5) / tileScale, slopeLen / tileScale,
      0, 0,
      edgeLen / tileScale, 0
    );
  }
}

function pushFlatRoof(bucket, ring, topY, tileScale = 10) {
  const n = Math.floor(ring.length / 2);
  if (n < 3) return;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += ring[i * 2]; cz += ring[i * 2 + 1]; }
  cx /= n;
  cz /= n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = ring[i * 2], z0 = ring[i * 2 + 1];
    const x1 = ring[j * 2], z1 = ring[j * 2 + 1];
    bucket.pos.push(cx, topY, cz, x0, topY, z0, x1, topY, z1);
    bucket.uv.push(cx / tileScale, cz / tileScale, x0 / tileScale, z0 / tileScale, x1 / tileScale, z1 / tileScale);
  }
}

function buildMesh(bucket, mat, name) {
  if (!bucket.pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(bucket.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uv, 2));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildPilotBuildingsGroup(pilotData, sampler, textures) {
  const group = new THREE.Group();
  group.name = 'pilot-osm-buildings';
  const rng = mulberry32(hashString('pilot-rooftop-props'));

  const wallBuckets = {
    res0: makeBucket(),
    res1: makeBucket(),
    comm: makeBucket(),
    civic: makeBucket(),
    ind: makeBucket(),
  };
  const roofBuckets = {
    tile0: makeBucket(),
    tile1: makeBucket(),
    tile2: makeBucket(),
    flat: makeBucket(),
    metal: makeBucket(),
  };

  for (const b of pilotData.buildings || []) {
    const groundY = sampler.getTerrainHeight(b.cx, b.cz);
    const sinkY = groundY - 2.0;
    const topY = groundY + b.h;
    const n = Math.floor(b.r.length / 2);
    if (n < 3) continue;

    if (b.k === 'commercial') {
      pushExtrudedWallAndUV(wallBuckets.comm, b.r, sinkY, topY, 16, 14);
    } else if (b.k === 'civic') {
      pushExtrudedWallAndUV(wallBuckets.civic, b.r, sinkY, topY, 14, 10.5);
    } else if (b.k === 'industrial') {
      pushExtrudedWallAndUV(wallBuckets.ind, b.r, sinkY, topY, 14, 8);
    } else {
      const wb = b.v % 2 === 0 ? wallBuckets.res0 : wallBuckets.res1;
      pushExtrudedWallAndUV(wb, b.r, sinkY, topY, 12, 9);
    }

    if (b.rf === 'flat') {
      pushFlatRoof(roofBuckets.flat, b.r, topY, 10);
      // Simple rooftop penthouse / AC core box on larger commercial buildings (5th facade)
      if (b.h >= 11.5 && rng() > 0.35) {
        const bw = 3.2 + rng() * 3.4;
        const bd = 2.8 + rng() * 3.0;
        const bh = 1.6 + rng() * 1.4;
        pushBox(roofBuckets.flat, b.cx, b.cz, bw, bd, topY, topY + bh, 6);
      }
    } else if (b.k === 'industrial') {
      pushPitchedRoof(roofBuckets.metal, b.r, topY, 2.2, 8);
    } else {
      const rb = b.v === 0 ? roofBuckets.tile0 : b.v === 1 ? roofBuckets.tile1 : roofBuckets.tile2;
      const pitch = b.h > 8.5 ? 2.6 : 2.1 + (b.v * 0.25);
      pushPitchedRoof(rb, b.r, topY, pitch, 6.5);
    }
  }

  const mats = [
    [wallBuckets.res0, new THREE.MeshStandardMaterial({ map: textures.wallRes[0], roughness: 0.88, metalness: 0.02 }), 'walls-res-0'],
    [wallBuckets.res1, new THREE.MeshStandardMaterial({ map: textures.wallRes[1], roughness: 0.9, metalness: 0.02 }), 'walls-res-1'],
    [wallBuckets.comm, new THREE.MeshStandardMaterial({ map: textures.wallComm, roughness: 0.55, metalness: 0.16 }), 'walls-comm'],
    [wallBuckets.civic, new THREE.MeshStandardMaterial({ map: textures.wallCivic, roughness: 0.82, metalness: 0.04 }), 'walls-civic'],
    [wallBuckets.ind, new THREE.MeshStandardMaterial({ map: textures.wallInd, roughness: 0.65, metalness: 0.25 }), 'walls-ind'],
    [roofBuckets.tile0, new THREE.MeshStandardMaterial({ map: textures.roofTerracotta[0], roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide }), 'roofs-tile-0'],
    [roofBuckets.tile1, new THREE.MeshStandardMaterial({ map: textures.roofTerracotta[1], roughness: 0.84, metalness: 0.02, side: THREE.DoubleSide }), 'roofs-tile-1'],
    [roofBuckets.tile2, new THREE.MeshStandardMaterial({ map: textures.roofTerracotta[2], roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide }), 'roofs-tile-2'],
    [roofBuckets.flat, new THREE.MeshStandardMaterial({ map: textures.roofFlat, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide }), 'roofs-flat'],
    [roofBuckets.metal, new THREE.MeshStandardMaterial({ map: textures.roofMetal, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }), 'roofs-metal'],
  ];

  const wallMats = [];
  for (const [bucket, mat, name] of mats) {
    const mesh = buildMesh(bucket, mat, name);
    if (mesh) group.add(mesh);
    if (name.startsWith('walls-')) wallMats.push(mat);
  }

  function applyMode(mode) {
    const isIlus = mode === 'ilustrasi';
    for (const [, mat] of mats) {
      mat.roughness = isIlus ? 0.92 : Math.max(0.45, mat.roughness - 0.14);
    }
  }

  function setNightGlow(intensity) {
    for (const m of wallMats) {
      m.emissive.setHex(0xffd28a);
      m.emissiveIntensity = intensity * 0.22;
    }
  }

  return { group, applyMode, setNightGlow };
}
