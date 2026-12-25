import * as THREE from 'three';
import { clamp, hashString, mulberry32 } from '../core/math.js';

/**
 * Lightweight miniature cumulus clouds (2 draw calls total: clouds + soft ground shadows).
 * Zero Math.random, zero shader patch keys — safe for 8 GB RAM integrated GPUs.
 */

function buildCumulusClusterGeometry() {
  const puffs = [
    { x: 0, y: 12, z: 0, r: 28, sx: 1.25, sy: 0.76, sz: 1.08 },
    { x: -24, y: 5, z: 4, r: 21, sx: 1.18, sy: 0.68, sz: 1.02 },
    { x: 25, y: 6, z: -3, r: 22, sx: 1.2, sy: 0.72, sz: 1.04 },
    { x: -10, y: 21, z: -6, r: 19, sx: 1.08, sy: 0.78, sz: 0.98 },
    { x: 13, y: 19, z: 7, r: 17, sx: 1.1, sy: 0.74, sz: 1.0 },
    { x: 3, y: 1, z: -12, r: 18, sx: 1.22, sy: 0.56, sz: 0.95 },
  ];

  const cCrown = new THREE.Color('#ffffff');
  const cMid = new THREE.Color('#f7f4ee');
  const cBelly = new THREE.Color('#c8d6e8');
  const tmp = new THREE.Color();

  const pos = [];
  const norm = [];
  const col = [];

  for (const pf of puffs) {
    const g = new THREE.SphereGeometry(pf.r, 6, 4);
    g.scale(pf.sx, pf.sy, pf.sz);
    g.translate(pf.x, pf.y, pf.z);
    const nonIdx = g.toNonIndexed();
    nonIdx.computeVertexNormals();
    const p = nonIdx.attributes.position;
    const nm = nonIdx.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      pos.push(x, y, z);
      norm.push(nm.getX(i), nm.getY(i), nm.getZ(i));
      const t = clamp((y + 10) / 48, 0, 1);
      if (t >= 0.45) {
        tmp.copy(cMid).lerp(cCrown, (t - 0.45) / 0.55);
      } else {
        tmp.copy(cBelly).lerp(cMid, t / 0.45);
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
  grad.addColorStop(0.0, 'rgba(18, 28, 36, 0.9)');
  grad.addColorStop(0.55, 'rgba(18, 28, 36, 0.36)');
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
  const rng = mulberry32(hashString('purwokerto-clouds-v1'));

  const COUNT = 18;
  const X_MIN = -6500;
  const X_MAX = 7500;
  const Z_MIN = -15000;
  const Z_MAX = 4500;
  const SPAN_X = X_MAX - X_MIN;
  const SPAN_Z = Z_MAX - Z_MIN;

  const cloudData = [];
  for (let i = 0; i < COUNT; i++) {
    cloudData.push({
      x0: X_MIN + rng() * SPAN_X,
      z0: Z_MIN + rng() * SPAN_Z,
      yClose: 420 + rng() * 160,
      yMacro: 2100 + rng() * 700,
      scale: 0.78 + rng() * 0.56,
      rotY: rng() * Math.PI * 2,
      speedScale: 0.75 + rng() * 0.55,
    });
  }

  const cloudGeo = buildCumulusClusterGeometry();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.96,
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
    opacity: 0.08,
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

  function wrap(v, min, span) {
    let r = (v - min) % span;
    if (r < 0) r += span;
    return min + r;
  }

  function update(elapsedSec, sunDir, isMacro = false) {
    const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
    const sunX = sunDir?.x ?? 0.8;
    const sunY = Math.max(0.28, sunDir?.y ?? 0.45);
    const sunZ = sunDir?.z ?? 0.36;

    for (let i = 0; i < COUNT; i++) {
      const cd = cloudData[i];
      const cx = wrap(cd.x0 + t * 3.2 * cd.speedScale, X_MIN, SPAN_X);
      const cz = wrap(cd.z0 + t * 1.4 * cd.speedScale, Z_MIN, SPAN_Z);
      const cy = isMacro ? cd.yMacro : cd.yClose;
      const sc = cd.scale * (isMacro ? 5.8 : 1.0);

      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, cd.rotY, 0);
      dummy.scale.set(sc, sc * (isMacro ? 0.62 : 0.85), sc);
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
    if (weather === 'hujan') {
      group.visible = false;
      return;
    }
    group.visible = true;
    const isCloudy = weather === 'berawan';
    cloudMat.opacity = (isCloudy ? 0.86 : 0.74) * (1 - nightAmt * 0.45);
    cloudMat.color.set(isCloudy ? '#dce4ec' : nightAmt > 0.5 ? '#6e7e98' : '#ffffff');
    shadowMat.opacity = (isCloudy ? 0.11 : 0.08) * (1 - nightAmt * 0.85);
  }

  return { group, update, setWeather };
}
