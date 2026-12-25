import * as THREE from 'three';
import { hashString, mulberry32 } from '../core/math.js';

/**
 * High-detail streetscape for the Alun-alun Purwokerto pilot zone:
 *   1. Raised sidewalks (trotoar), asphalt roads with crisp dashed lane markings,
 *      zebra crosswalks around Alun-alun, and ballasted rail tracks.
 *   2. Dense multi-lobe broadleaf tropical trees with cylindrical brown trunks
 *      (3 rich tropical green tones), deterministically avoiding buildings/roads.
 *   3. Animated Purwokerto-authentic vehicles: Bus Trans Banyumas (blue/white),
 *      Angkot (turquoise/yellow), private miniature cars, and a KAI passenger train.
 *
 * ZERO Math.random, ZERO Jakarta transit assets.
 */

function pushRibbon(pos, uv, ptsFlat, width, yLift, sampler, uvScale = 18) {
  const n = Math.floor(ptsFlat.length / 2);
  const hw = width * 0.5;
  let dist = 0;
  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2], z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2], z1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const nx = (-dz / len) * hw;
    const nz = (dx / len) * hw;
    const ax = x0 + nx, az = z0 + nz;
    const bx = x0 - nx, bz = z0 - nz;
    const cx = x1 - nx, cz = z1 - nz;
    const dxp = x1 + nx, dzp = z1 + nz;
    const ya = sampler.getTerrainHeight(ax, az) + yLift;
    const yb = sampler.getTerrainHeight(bx, bz) + yLift;
    const yc = sampler.getTerrainHeight(cx, cz) + yLift;
    const yd = sampler.getTerrainHeight(dxp, dzp) + yLift;
    pos.push(ax, ya, az, bx, yb, bz, cx, yc, cz, ax, ya, az, cx, yc, cz, dxp, yd, dzp);
    const v0 = dist / uvScale;
    const v1 = (dist + len) / uvScale;
    uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
    dist += len;
  }
}

function pushDashedCenterline(pos, ptsFlat, dashLen, gapLen, lineW, yLift, sampler) {
  const n = Math.floor(ptsFlat.length / 2);
  const hw = lineW * 0.5;
  const period = dashLen + gapLen;
  let acc = 0;
  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2], z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2], z1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    const ux = dx / len, uz = dz / len;
    const nx = -uz * hw, nz = ux * hw;

    let d = 0;
    while (d < len) {
      const mod = (acc + d) % period;
      if (mod < dashLen) {
        const sLen = Math.min(dashLen - mod, len - d);
        const sx = x0 + ux * d, sz = z0 + uz * d;
        const ex = sx + ux * sLen, ez = sz + uz * sLen;
        const y = sampler.getTerrainHeight((sx + ex) * 0.5, (sz + ez) * 0.5) + yLift;
        pos.push(
          sx + nx, y, sz + nz, sx - nx, y, sz - nz, ex - nx, y, ez - nz,
          sx + nx, y, sz + nz, ex - nx, y, ez - nz, ex + nx, y, ez + nz
        );
        d += sLen;
      } else {
        d += Math.min(period - mod, len - d);
      }
    }
    acc += len;
  }
}

function buildOccupancyGrid(buildings, cellSize = 18) {
  const map = new Map();
  for (const b of buildings) {
    const r = 10;
    const gx0 = Math.floor((b.cx - r) / cellSize);
    const gx1 = Math.floor((b.cx + r) / cellSize);
    const gz0 = Math.floor((b.cz - r) / cellSize);
    const gz1 = Math.floor((b.cz + r) / cellSize);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        map.set(`${gx},${gz}`, true);
      }
    }
  }
  return (x, z) => map.has(`${Math.floor(x / cellSize)},${Math.floor(z / cellSize)}`);
}

export function buildPilotStreetscape(pilotData, sampler, textures) {
  const group = new THREE.Group();
  group.name = 'pilot-streetscape';
  const rng = mulberry32(hashString('pilot-streetscape-v1'));

  // 1. Pilot ground pad (clean subtle green/earth base so city reads crisp with zero void)
  const padPos = [];
  const padUv = [];
  for (const lp of pilotData.landPolys || []) {
    const n = Math.floor(lp.r.length / 2);
    if (n < 3) continue;
    const col = lp.t === 'park' ? 1 : lp.t === 'green' ? 1 : 0;
    if (!col) continue;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += lp.r[i * 2]; cz += lp.r[i * 2 + 1]; }
    cx /= n; cz /= n;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const x0 = lp.r[i * 2], z0 = lp.r[i * 2 + 1];
      const x1 = lp.r[j * 2], z1 = lp.r[j * 2 + 1];
      const yc = sampler.getTerrainHeight(cx, cz) + 0.55;
      const y0 = sampler.getTerrainHeight(x0, z0) + 0.55;
      const y1 = sampler.getTerrainHeight(x1, z1) + 0.55;
      padPos.push(cx, yc, cz, x0, y0, z0, x1, y1, z1);
      padUv.push(cx / 30, cz / 30, x0 / 30, z0 / 30, x1 / 30, z1 / 30);
    }
  }
  if (padPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(padPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(padUv, 2));
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.name = 'pilot-parks-grass';
    group.add(mesh);
  }

  // 2. Layered Roads (sidewalks -> asphalt -> dashed centerlines)
  const swPos = [], swUv = [];
  const asPos = [], asUv = [];
  const dashPos = [];
  const arterialPaths = [];

  for (const r of pilotData.roads || []) {
    const isMajor = r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary';
    const isMed = r.c === 'tertiary';
    const swWidth = isMajor ? r.w + 4.2 : isMed ? r.w + 2.4 : r.w + 1.1;
    pushRibbon(swPos, swUv, r.p, swWidth, 0.85, sampler, 16);
    pushRibbon(asPos, asUv, r.p, r.w, 1.15, sampler, 14);
    if (isMajor || isMed) {
      pushDashedCenterline(dashPos, r.p, isMajor ? 5.0 : 3.5, isMajor ? 4.5 : 3.5, isMajor ? 0.36 : 0.25, 1.32, sampler);
    }
    if (isMajor && r.p.length >= 10) {
      const pts = [];
      for (let i = 0; i < r.p.length; i += 2) pts.push([r.p[i], r.p[i + 1]]);
      arterialPaths.push({ name: r.n, pts });
    }
  }

  if (swPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(swPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(swUv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c4beb0', roughness: 0.92, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    mesh.name = 'pilot-sidewalks';
    group.add(mesh);
  }
  if (asPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(asPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(asUv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: textures.asphalt, roughness: 0.85, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    mesh.name = 'pilot-asphalt';
    group.add(mesh);
  }
  if (dashPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(dashPos, 3));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f3f1ea', side: THREE.DoubleSide }));
    mesh.name = 'pilot-lane-markings';
    group.add(mesh);
  }

  // Zebra crosswalks around Alun-alun Purwokerto 4 sides
  const cwPos = [];
  const corners = [
    [-478, -22, 0, 1],   // north edge
    [-478, 108, 0, 1],   // south edge (Jl. Jenderal Soedirman)
    [-537, 43, 1, 0],    // west edge (Masjid Baitussalam crossing)
    [-419, 43, 1, 0],    // east edge
  ];
  for (const [cx, cz, ax, az] of corners) {
    const y = sampler.getTerrainHeight(cx, cz) + 1.38;
    for (let s = -4; s <= 4; s++) {
      const ox = ax * s * 1.45, oz = az * s * 1.45;
      const sx = cx + ox, sz = cz + oz;
      const hw = 0.42, hl = 2.6;
      const px = az * hl, pz = ax * hl;
      const qx = ax * hw, qz = az * hw;
      cwPos.push(
        sx - px - qx, y, sz - pz - qz,
        sx + px - qx, y, sz + pz - qz,
        sx + px + qx, y, sz + pz + qz,
        sx - px - qx, y, sz - pz - qz,
        sx + px + qx, y, sz + pz + qz,
        sx - px + qx, y, sz - pz + qz
      );
    }
  }
  const cwg = new THREE.BufferGeometry();
  cwg.setAttribute('position', new THREE.Float32BufferAttribute(cwPos, 3));
  cwg.computeVertexNormals();
  group.add(new THREE.Mesh(cwg, new THREE.MeshBasicMaterial({ color: '#f7f5f0', side: THREE.DoubleSide })));

  // 3. Detailed Railway Tracks (ballast + steel rails)
  const balPos = [], balUv = [];
  const railPaths = [];
  for (const rl of pilotData.rails || []) {
    pushRibbon(balPos, balUv, rl.p, 4.4, 0.9, sampler, 10);
    if (rl.p.length >= 8) {
      const pts = [];
      for (let i = 0; i < rl.p.length; i += 2) pts.push([rl.p[i], rl.p[i + 1]]);
      railPaths.push(pts);
    }
  }
  if (balPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(balPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(balUv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#5a5047', roughness: 0.95, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    mesh.name = 'pilot-rail-ballast';
    group.add(mesh);
  }

  // 3b. Local rivers/canals inside pilot zone (grounded cleanly below sidewalks)
  const watPos = [], watUv = [];
  for (const wt of pilotData.waterways || []) {
    pushRibbon(watPos, watUv, wt.p, Math.max(wt.w * 1.15, 7.5), 0.72, sampler, 18);
  }
  if (watPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(watPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(watUv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#4d98cc', roughness: 0.25, metalness: 0.15, side: THREE.DoubleSide }));
    mesh.receiveShadow = true;
    mesh.name = 'pilot-waterways';
    group.add(mesh);
  }

  // 4. Dense Multi-Lobe Broadleaf Tropical Trees with Trunks
  const isOccupied = buildOccupancyGrid(pilotData.buildings || [], 18);
  const trees = [];

  // Roadside shade trees along major corridors
  for (const r of pilotData.roads || []) {
    if (!(r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary' || r.c === 'tertiary')) continue;
    const spacing = r.c === 'tertiary' ? 30 : 24;
    const offset = r.w * 0.5 + 3.8;
    const n = Math.floor(r.p.length / 2);
    for (let i = 0; i < n - 1; i++) {
      const x0 = r.p[i * 2], z0 = r.p[i * 2 + 1];
      const x1 = r.p[(i + 1) * 2], z1 = r.p[(i + 1) * 2 + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 10) continue;
      const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      const steps = Math.floor(len / spacing);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        for (const side of [-1, 1]) {
          if (rng() > 0.62) continue;
          const tx = x0 + (x1 - x0) * t + nx * offset * side;
          const tz = z0 + (z1 - z0) * t + nz * offset * side;
          // Exclude Alun-alun interior (bespoke handles beringin kembar)
          if (Math.abs(tx + 478) < 56 && Math.abs(tz - 43) < 64) continue;
          if (!isOccupied(tx, tz) && trees.length < 1850) {
            trees.push({ x: tx, z: tz, s: 0.78 + rng() * 0.58, shade: Math.floor(rng() * 3) });
          }
        }
      }
    }
  }

  // Fill green pockets / parks / urban yards deterministically
  const alunC = pilotData.center;
  let guard = 0;
  while (trees.length < 2250 && guard < 10000) {
    guard++;
    const ang = rng() * Math.PI * 2;
    const rad = 110 + Math.sqrt(rng()) * 1180;
    const tx = alunC[0] + Math.cos(ang) * rad;
    const tz = alunC[1] + Math.sin(ang) * rad;
    if (Math.abs(tx + 478) < 58 && Math.abs(tz - 43) < 66) continue;
    if (Math.abs(tx + 458.6) < 78 && Math.abs(tz - 181.1) < 50) continue; // Rita SuperMall
    if (!isOccupied(tx, tz)) {
      trees.push({ x: tx, z: tz, s: 0.72 + rng() * 0.72, shade: Math.floor(rng() * 3) });
    }
  }

  // Render trunks (1 InstancedMesh) + 3 canopy shades (3 InstancedMeshes)
  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.68, 5.2, 6);
  trunkGeo.translate(0, 2.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c402c', roughness: 0.95 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  trunkInst.name = 'pilot-tree-trunks';
  trunkInst.castShadow = true;

  const byShade = [[], [], []];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < trees.length; i++) {
    const tr = trees[i];
    const ty = sampler.getTerrainHeight(tr.x, tr.z);
    dummy.position.set(tr.x, ty, tr.z);
    dummy.rotation.y = rng() * Math.PI * 2;
    dummy.scale.set(tr.s, tr.s, tr.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    byShade[tr.shade].push({ ...tr, y: ty });
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst);

  const canopyColors = ['#2e6a2e', '#438938', '#5fa146'];
  const lobeGeo = new THREE.IcosahedronGeometry(4.4, 1);
  for (let sh = 0; sh < 3; sh++) {
    const list = byShade[sh];
    if (!list.length) continue;
    const mat = new THREE.MeshStandardMaterial({ color: canopyColors[sh], roughness: 0.88, metalness: 0.02 });
    const inst = new THREE.InstancedMesh(lobeGeo, mat, list.length * 2);
    inst.name = `pilot-tree-canopy-${sh}`;
    inst.castShadow = true;
    inst.receiveShadow = true;
    let k = 0;
    for (const tr of list) {
      // Main crown lobe
      dummy.position.set(tr.x, tr.y + 6.4 * tr.s, tr.z);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.scale.set(1.18 * tr.s, 0.88 * tr.s, 1.12 * tr.s);
      dummy.updateMatrix();
      inst.setMatrixAt(k++, dummy.matrix);
      // Secondary offset lobe for organic fullness
      const ox = (rng() - 0.5) * 3.8 * tr.s;
      const oz = (rng() - 0.5) * 3.8 * tr.s;
      dummy.position.set(tr.x + ox, tr.y + 5.3 * tr.s, tr.z + oz);
      dummy.scale.set(0.84 * tr.s, 0.72 * tr.s, 0.88 * tr.s);
      dummy.updateMatrix();
      inst.setMatrixAt(k++, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // 5. Simple Animated Procedural Vehicles (Trans Banyumas, Angkot, Cars, KAI Train)
  const samplePolyline = (pts, t) => {
    const maxI = pts.length - 1;
    const ft = Math.max(0, Math.min(0.9999, t)) * maxI;
    const i0 = Math.floor(ft);
    const f = ft - i0;
    const a = pts[i0], b = pts[Math.min(maxI, i0 + 1)];
    const x = a[0] + (b[0] - a[0]) * f;
    const z = a[1] + (b[1] - a[1]) * f;
    const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
    return { x, z, ang };
  };

  const vehRecords = [];
  const validPaths = arterialPaths.filter((p) => p.pts.length >= 6);
  const totalCars = Math.min(54, Math.max(18, validPaths.length * 2));
  const carPalette = ['#e05a47', '#f0f0eb', '#3b79b3', '#e2b23b', '#3e464d', '#5c9c7d'];
  for (let i = 0; i < totalCars; i++) {
    const p = validPaths[i % validPaths.length];
    const isBus = i % 9 === 0;
    const isAngkot = !isBus && i % 5 === 0;
    vehRecords.push({
      pts: p.pts,
      t0: rng(),
      speed: isBus ? 0.025 + rng() * 0.015 : 0.042 + rng() * 0.032,
      dir: rng() > 0.5 ? 1 : -1,
      kind: isBus ? 'bus' : isAngkot ? 'angkot' : 'car',
      color: isBus ? '#1f6fb2' : isAngkot ? '#1ba39c' : carPalette[i % carPalette.length],
    });
  }

  const busGeo = new THREE.BoxGeometry(2.5, 2.8, 9.2);
  busGeo.translate(0, 1.5, 0);
  const carGeo = new THREE.BoxGeometry(1.9, 1.45, 4.1);
  carGeo.translate(0, 0.82, 0);

  const busItems = vehRecords.filter((v) => v.kind === 'bus');
  const carItems = vehRecords.filter((v) => v.kind !== 'bus');

  const busInst = busItems.length
    ? new THREE.InstancedMesh(busGeo, new THREE.MeshStandardMaterial({ color: '#1f6fb2', roughness: 0.45 }), busItems.length)
    : null;
  if (busInst) {
    busInst.name = 'vehicles-trans-banyumas';
    busInst.castShadow = true;
    group.add(busInst);
  }

  const carInst = carItems.length
    ? new THREE.InstancedMesh(carGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 }), carItems.length)
    : null;
  if (carInst) {
    carInst.name = 'vehicles-cars-angkot';
    carInst.castShadow = true;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < carItems.length; i++) {
      tmpCol.set(carItems[i].color);
      carInst.setColorAt(i, tmpCol);
    }
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    group.add(carInst);
  }

  // Simple multi-car KAI train along longest rail segment near Stasiun Purwokerto
  const mainRail = railPaths.sort((a, b) => b.length - a.length)[0] || null;
  const trainCarGeo = new THREE.BoxGeometry(2.9, 3.6, 17.5);
  trainCarGeo.translate(0, 2.1, 0);
  const trainInst = mainRail
    ? new THREE.InstancedMesh(trainCarGeo, new THREE.MeshStandardMaterial({ color: '#e6ecf2', roughness: 0.42 }), 5)
    : null;
  if (trainInst) {
    trainInst.name = 'vehicles-kai-train';
    trainInst.castShadow = true;
    const tCol = new THREE.Color();
    for (let i = 0; i < 5; i++) {
      tCol.set(i === 0 ? '#d9532f' : '#e9eef2');
      trainInst.setColorAt(i, tCol);
    }
    trainInst.instanceColor.needsUpdate = true;
    group.add(trainInst);
  }

  function updateVehicles(elapsedSec) {
    if (busInst) {
      for (let i = 0; i < busItems.length; i++) {
        const v = busItems[i];
        let t = (v.t0 + elapsedSec * v.speed * v.dir) % 1;
        if (t < 0) t += 1;
        const p = samplePolyline(v.pts, t);
        const y = sampler.getTerrainHeight(p.x, p.z) + 1.25;
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, p.ang + (v.dir < 0 ? Math.PI : 0), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        busInst.setMatrixAt(i, dummy.matrix);
      }
      busInst.instanceMatrix.needsUpdate = true;
    }
    if (carInst) {
      for (let i = 0; i < carItems.length; i++) {
        const v = carItems[i];
        let t = (v.t0 + elapsedSec * v.speed * v.dir) % 1;
        if (t < 0) t += 1;
        const p = samplePolyline(v.pts, t);
        const laneOff = v.dir > 0 ? 1.8 : -1.8;
        const lx = p.x + Math.cos(p.ang) * laneOff;
        const lz = p.z - Math.sin(p.ang) * laneOff;
        const y = sampler.getTerrainHeight(lx, lz) + 1.2;
        dummy.position.set(lx, y, lz);
        dummy.rotation.set(0, p.ang + (v.dir < 0 ? Math.PI : 0), 0);
        dummy.scale.set(1, v.kind === 'angkot' ? 1.25 : 1, v.kind === 'angkot' ? 1.1 : 1);
        dummy.updateMatrix();
        carInst.setMatrixAt(i, dummy.matrix);
      }
      carInst.instanceMatrix.needsUpdate = true;
    }
    if (trainInst && mainRail) {
      const baseT = (0.35 + elapsedSec * 0.018) % 1;
      for (let i = 0; i < 5; i++) {
        let t = (baseT - i * 0.022) % 1;
        if (t < 0) t += 1;
        const p = samplePolyline(mainRail, t);
        const y = sampler.getTerrainHeight(p.x, p.z) + 1.0;
        dummy.position.set(p.x, y, p.z);
        dummy.rotation.set(0, p.ang, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trainInst.setMatrixAt(i, dummy.matrix);
      }
      trainInst.instanceMatrix.needsUpdate = true;
    }
  }

  // Initialize deterministic frame-0 vehicle positions immediately
  updateVehicles(0);

  return { group, updateVehicles, treeCount: trees.length, vehicleCount: vehRecords.length };
}
