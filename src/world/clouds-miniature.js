import * as THREE from 'three';
import { clamp, hashString, mulberry32 } from '../core/math.js';

/**
 * Lightweight miniature cumulus clouds (2 draw calls total: clouds + soft ground shadows).
 * Uses smooth ellipsoid + cluster-blended vertex normals (NEVER flat-recomputed after
 * toNonIndexed) so puffs shade like continuous soft cotton cumulus clouds, with albedo
 * capped strictly below the HDR bloom threshold (1.22).
 *
 * Gracefully hides in tight close-up architectural views (viewHalfH < 520 m) so clouds
 * never photobomb close hero landmarks, and fades in smoothly across mid-range, horizon
 * (alun-slamet), and 5-region overview views.
 * Zero Math.random, zero shader patch keys — safe for 8 GB RAM integrated GPUs.
 */

const CLOUD_FADE_START_M = 520;
const CLOUD_FADE_END_M = 1100;

function buildCumulusClusterGeometry() {
  const puffs = [
    { x: 0, y: 12, z: 0, r: 30, sx: 1.32, sy: 0.74, sz: 1.12 },
    { x: -26, y: 5, z: 5, r: 23, sx: 1.26, sy: 0.66, sz: 1.06 },
    { x: 27, y: 6, z: -4, r: 24, sx: 1.28, sy: 0.7, sz: 1.08 },
    { x: -12, y: 21, z: -5, r: 20, sx: 1.16, sy: 0.76, sz: 1.02 },
    { x: 14, y: 19, z: 6, r: 19, sx: 1.16, sy: 0.74, sz: 1.02 },
    { x: 3, y: 2, z: -14, r: 20, sx: 1.3, sy: 0.56, sz: 0.98 },
    { x: -17, y: 3, z: 14, r: 17, sx: 1.22, sy: 0.58, sz: 0.96 },
    { x: 18, y: 4, z: 12, r: 17, sx: 1.2, sy: 0.58, sz: 0.98 },
  ];

  // Albedo capped cleanly below HDR bloom threshold (1.22) so clouds stay crisp white without halo blowout
  const cCrown = new THREE.Color('#ebf0f6');
  const cMid = new THREE.Color('#dce4ee');
  const cBelly = new THREE.Color('#adc2dc');
  const tmp = new THREE.Color();

  const pos = [];
  const norm = [];
  const col = [];

  for (const pf of puffs) {
    // High-enough smooth sphere; scale() preserves smooth ellipsoid normals automatically.
    // Do NOT call computeVertexNormals() after toNonIndexed() (which would flat-shade every triangle).
    const g = new THREE.SphereGeometry(pf.r, 16, 12);
    g.scale(pf.sx, pf.sy, pf.sz);
    g.translate(pf.x, pf.y, pf.z);
    const nonIdx = g.toNonIndexed();
    const p = nonIdx.attributes.position;
    const nm = nonIdx.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      pos.push(x, y, z);

      // Blend local puff smooth normal with soft cluster-wide radial normal to eliminate puff-seam creases
      const rx = x;
      const ry = (y - 6) * 1.45;
      const rz = z;
      const rLen = Math.hypot(rx, ry, rz) || 1;
      const bx = nm.getX(i) * 0.62 + (rx / rLen) * 0.38;
      const by = nm.getY(i) * 0.62 + (ry / rLen) * 0.38;
      const bz = nm.getZ(i) * 0.62 + (rz / rLen) * 0.38;
      const bLen = Math.hypot(bx, by, bz) || 1;
      norm.push(bx / bLen, by / bLen, bz / bLen);

      const t = clamp((y + 10) / 48, 0, 1);
      if (t >= 0.44) {
        tmp.copy(cMid).lerp(cCrown, (t - 0.44) / 0.56);
      } else {
        tmp.copy(cBelly).lerp(cMid, t / 0.44);
      }
      col.push(tmp.r, tmp.g, tmp.b);
    }
    nonIdx.dispose();
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  merged.computeBoundingSphere();
  return merged;
}

function makeSoftShadowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.48);
  grad.addColorStop(0.0, 'rgba(18, 28, 36, 0.85)');
  grad.addColorStop(0.55, 'rgba(18, 28, 36, 0.32)');
  grad.addColorStop(1.0, 'rgba(18, 28, 36, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function buildMiniatureClouds(sampler) {
  const group = new THREE.Group();
  group.name = 'miniature-clouds';
  const rng = mulberry32(hashString('purwokerto-clouds-v3'));

  // 14 stratified clusters over the 5 active urban/campus districts (cleanly inside the DEM slab)
  const URBAN_X_MIN = -3600;
  const URBAN_X_MAX = 5000;
  const URBAN_Z_MIN = -4400;
  const URBAN_Z_MAX = 2600;
  const URBAN_SPAN_X = URBAN_X_MAX - URBAN_X_MIN;
  const URBAN_SPAN_Z = URBAN_Z_MAX - URBAN_Z_MIN;

  const cloudData = [];
  const COLS = 5;
  const ROWS = 3;
  for (let row = 0; row < ROWS; row++) {
    for (let colIdx = 0; colIdx < COLS; colIdx++) {
      // Skip center cell so overview keeps the 5-district urban core nicely framed
      if (row === 1 && colIdx === 2) continue;
      const x0 = URBAN_X_MIN + ((colIdx + 0.2 + rng() * 0.6) / COLS) * URBAN_SPAN_X;
      const z0 = URBAN_Z_MIN + ((row + 0.2 + rng() * 0.6) / ROWS) * URBAN_SPAN_Z;
      const gH = sampler ? sampler.getTerrainHeight(x0, z0) : 0;
      cloudData.push({
        x0,
        z0,
        minX: URBAN_X_MIN,
        spanX: URBAN_SPAN_X,
        minZ: URBAN_Z_MIN,
        spanZ: URBAN_SPAN_Z,
        yClose: gH + 340 + rng() * 110,
        yMacro: 1650 + rng() * 520,
        scale: 0.9 + rng() * 0.45,
        macroScale: 5.2 + rng() * 2.4,
        rotY: rng() * Math.PI * 2,
        speedScale: 0.7 + rng() * 0.5,
      });
    }
  }

  // 6 northern foothill clouds cleanly inside the DEM slab flanking East & West of Gunung Slamet
  const FLANK_SLOTS = [
    [-4200, -10400],
    [-3600, -14200],
    [-3200, -7600],
    [3200, -8400],
    [3800, -13200],
    [4400, -10200],
  ];
  for (const [fx, fz] of FLANK_SLOTS) {
    const x0 = fx + (rng() - 0.5) * 650;
    const z0 = fz + (rng() - 0.5) * 650;
    const gH = sampler ? sampler.getTerrainHeight(x0, z0) : 0;
    cloudData.push({
      x0,
      z0,
      minX: -4800,
      spanX: 9600,
      minZ: -15800,
      spanZ: 9200,
      yClose: Math.max(520, gH + 380 + rng() * 140),
      yMacro: 2050 + rng() * 480,
      scale: 1.0 + rng() * 0.42,
      macroScale: 6.0 + rng() * 2.3,
      rotY: rng() * Math.PI * 2,
      speedScale: 0.6 + rng() * 0.45,
    });
  }

  const COUNT = cloudData.length;

  const cloudGeo = buildCumulusClusterGeometry();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#edf2f7',
    vertexColors: true,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, COUNT);
  cloudInst.name = 'clouds-cumulus';
  cloudInst.castShadow = false;
  cloudInst.receiveShadow = false;
  group.add(cloudInst);

  const shadowGeo = new THREE.PlaneGeometry(118, 86);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowTex = makeSoftShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
  });
  const shadowInst = new THREE.InstancedMesh(shadowGeo, shadowMat, COUNT);
  shadowInst.name = 'clouds-ground-shadows';
  shadowInst.castShadow = false;
  shadowInst.receiveShadow = false;
  group.add(shadowInst);

  const dummy = new THREE.Object3D();
  let weatherAllows = true;
  let baseCloudOpacity = 0.84;
  let baseShadowOpacity = 0.06;
  let viewFade = 0;

  function applyVisibility() {
    const show = weatherAllows && viewFade > 0.01;
    group.visible = show;
    if (show) {
      cloudMat.opacity = baseCloudOpacity * viewFade;
      shadowMat.opacity = baseShadowOpacity * viewFade;
    }
  }

  function wrap(v, min, span) {
    let r = (v - min) % span;
    if (r < 0) r += span;
    return min + r;
  }

  function update(elapsedSec, sunDir, isMacro = false, viewHalfH = 2000) {
    const span = Number.isFinite(viewHalfH) ? viewHalfH : 2000;
    const rawT = isMacro
      ? 1
      : clamp((span - CLOUD_FADE_START_M) / (CLOUD_FADE_END_M - CLOUD_FADE_START_M), 0, 1);
    viewFade = rawT * rawT * (3 - 2 * rawT);
    applyVisibility();
    if (!group.visible) return;

    const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
    const sunX = sunDir?.x ?? 0.56;
    const sunY = Math.max(0.28, sunDir?.y ?? 0.75);
    const sunZ = sunDir?.z ?? 0.36;

    for (let i = 0; i < COUNT; i++) {
      const cd = cloudData[i];
      const cx = wrap(cd.x0 + t * 3.0 * cd.speedScale, cd.minX, cd.spanX);
      const cz = wrap(cd.z0 + t * 1.2 * cd.speedScale, cd.minZ, cd.spanZ);
      const cy = isMacro ? cd.yMacro : cd.yClose;
      const sc = isMacro ? cd.macroScale : cd.scale;

      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, cd.rotY, 0);
      dummy.scale.set(sc, sc * (isMacro ? 0.62 : 0.8), sc);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);

      // Soft ground shadow projected along -sunDir directly onto DEM terrain
      const groundH = sampler ? sampler.getTerrainHeight(cx, cz) : 0;
      const dropY = Math.max(20, cy - groundH);
      const offMul = dropY / sunY;
      const sx = cx - sunX * offMul;
      const sz = cz - sunZ * offMul;
      const sy = (sampler ? sampler.getTerrainHeight(sx, sz) : 0) + 1.5;

      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(0, cd.rotY, 0);
      dummy.scale.set(sc * 1.15, 1, sc * 1.15);
      dummy.updateMatrix();
      shadowInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
    shadowInst.instanceMatrix.needsUpdate = true;
  }

  function setWeather(weather = 'cerah', nightAmt = 0) {
    weatherAllows = weather !== 'hujan';
    const isCloudy = weather === 'berawan';
    baseCloudOpacity = (isCloudy ? 0.88 : 0.84) * (1 - nightAmt * 0.45);
    baseShadowOpacity = (isCloudy ? 0.09 : 0.06) * (1 - nightAmt * 0.85);
    cloudMat.color.set(isCloudy ? '#cfd8e2' : nightAmt > 0.5 ? '#63738e' : '#edf2f7');
    applyVisibility();
  }

  return { group, update, setWeather };
}
