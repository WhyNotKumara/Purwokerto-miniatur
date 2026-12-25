import * as THREE from 'three';
import { DISTRICT_STYLE, HARDWARE_PROFILE, PALETTE } from '../config.js';
import { hashString, mulberry32, pointInFlatRing } from '../core/math.js';

/**
 * Progressive district diorama builder:
 *   - Frame-1 base layer: district boundary outlines, subtle translucent tint planes,
 *     arterial spine roads, railway line, rivers, and Gunung Slamet marker.
 *   - Per-district layer (loaded progressively): classified roads, local waterways,
 *     landuse polygons (no empty void), 3-layer deterministic vegetation (pine forest
 *     in Baturraden & greenery in Dukuhwaluh), and merged extruded OSM buildings.
 *
 * Uses merged BufferGeometries & InstancedMesh to run smoothly on ASUS Vivobook Go 14
 * (8 GB RAM, integrated graphics). Zero Math.random.
 */

function pushQuadRibbon(positions, ptsFlat, width, yOffsetFn, sampler, clipBounds = null) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = width * 0.5;
  const pad = 120;
  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2];
    const z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2];
    const z1 = ptsFlat[(i + 1) * 2 + 1];
    if (clipBounds) {
      const [bx0, bz0, bx1, bz1] = clipBounds;
      const in0 = x0 >= bx0 + pad && x0 <= bx1 - pad && z0 >= bz0 + pad && z0 <= bz1 - pad;
      const in1 = x1 >= bx0 + pad && x1 <= bx1 - pad && z1 >= bz0 + pad && z1 <= bz1 - pad;
      if (!in0 || !in1) continue;
    }
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 0.2) continue;
    const nx = (-dz / len) * hw;
    const nz = (dx / len) * hw;

    const ax = x0 + nx, az = z0 + nz;
    const bx = x0 - nx, bz = z0 - nz;
    const cx = x1 - nx, cz = z1 - nz;
    const dxp = x1 + nx, dzp = z1 + nz;

    const ya = sampler.getTerrainHeight(ax, az) + yOffsetFn;
    const yb = sampler.getTerrainHeight(bx, bz) + yOffsetFn;
    const yc = sampler.getTerrainHeight(cx, cz) + yOffsetFn;
    const yd = sampler.getTerrainHeight(dxp, dzp) + yOffsetFn;

    positions.push(ax, ya, az, bx, yb, bz, cx, yc, cz, ax, ya, az, cx, yc, cz, dxp, yd, dzp);
  }
}

function makeLineGroup(ringsFlat, colorHex, yOffset, sampler) {
  const grp = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
  for (const flat of ringsFlat) {
    const pts = [];
    const n = Math.floor(flat.length / 2);
    for (let i = 0; i < n; i++) {
      const x = flat[i * 2];
      const z = flat[i * 2 + 1];
      pts.push(new THREE.Vector3(x, sampler.getTerrainHeight(x, z) + yOffset, z));
    }
    if (pts.length >= 2) {
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      grp.add(new THREE.Line(g, mat));
    }
  }
  return grp;
}

function buildOverlayMesh(ringsFlat, colorHex, opacity, yOffset, sampler) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (const flat of ringsFlat) {
    const n = Math.floor(flat.length / 2);
    if (n < 3) continue;
    const shape = new THREE.Shape();
    for (let i = 0; i < n; i++) {
      const x = flat[i * 2];
      const z = flat[i * 2 + 1];
      if (i === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    }
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i);
      const wz = pos.getZ(i);
      pos.setY(i, sampler.getTerrainHeight(wx, wz) + yOffset);
    }
    geo.computeVertexNormals();
    grp.add(new THREE.Mesh(geo, mat));
  }
  return grp;
}

/**
 * Push a single extruded building prism + pitched/flat roof cap into merged arrays.
 */
function pushBuildingPrism(verts, roofVerts, flatRing, h, baseY) {
  const n = Math.floor(flatRing.length / 2);
  if (n < 3) return;
  const topY = baseY + h;
  const sinkY = baseY - 2.5; // anchor slightly into sloped terrain so zero floating walls

  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    cx += flatRing[i * 2];
    cz += flatRing[i * 2 + 1];
  }
  cx /= n;
  cz /= n;

  // Walls
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = flatRing[i * 2], z0 = flatRing[i * 2 + 1];
    const x1 = flatRing[j * 2], z1 = flatRing[j * 2 + 1];
    verts.push(
      x0, sinkY, z0, x1, sinkY, z1, x1, topY, z1,
      x0, sinkY, z0, x1, topY, z1, x0, topY, z0
    );
  }

  // Roof fan (slightly peaked hip roof on smaller footprints for miniature diorama charm)
  const peakBoost = h <= 8.5 && n <= 8 ? 1.8 : 0.25;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x0 = flatRing[i * 2], z0 = flatRing[i * 2 + 1];
    const x1 = flatRing[j * 2], z1 = flatRing[j * 2 + 1];
    roofVerts.push(cx, topY + peakBoost, cz, x0, topY, z0, x1, topY, z1);
  }
}

export function buildBaseSpineGroup(worldIndex, sampler, mode = 'ilustrasi') {
  const pal = PALETTE[mode];
  const group = new THREE.Group();
  group.name = 'base-spine-network';

  const boundaryGroup = new THREE.Group();
  boundaryGroup.name = 'district-boundaries';

  const districtTintMeshes = {};
  const districtBorderGroups = {};

  const clip = sampler.bounds;
  for (const d of worldIndex.districts) {
    const style = DISTRICT_STYLE[d.slug] || { border: '#444444', tint: '#cccccc' };
    const borderGrp = makeLineGroup(d.boundary, style.border, 16, sampler);
    borderGrp.name = `border-${d.slug}`;
    const haloGrp = makeLineGroup(d.boundary, '#ffffff', 12, sampler);
    const wrap = new THREE.Group();
    wrap.add(haloGrp);
    wrap.add(borderGrp);
    boundaryGroup.add(wrap);
    districtBorderGroups[d.slug] = wrap;

    const tintGrp = buildOverlayMesh(d.boundary, style.tint, d.slug === 'baturraden' ? 0.14 : 0.2, 5, sampler);
    tintGrp.name = `tint-${d.slug}`;
    boundaryGroup.add(tintGrp);
    districtTintMeshes[d.slug] = tintGrp;
  }
  group.add(boundaryGroup);

  // Spine roads (trunk, primary, secondary) — clipped cleanly to diorama plinth bounds
  const trunkPos = [];
  const primaryPos = [];
  const secPos = [];
  for (const r of worldIndex.spine.roads || []) {
    if (r.c === 'trunk') pushQuadRibbon(trunkPos, r.p, Math.max(r.w * 2.2, 26), 14, sampler, clip);
    else if (r.c === 'primary') pushQuadRibbon(primaryPos, r.p, Math.max(r.w * 1.9, 20), 12, sampler, clip);
    else pushQuadRibbon(secPos, r.p, Math.max(r.w * 1.6, 13), 10, sampler, clip);
  }

  const mkRibbon = (arr, color, name) => {
    if (!arr.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name;
    return mesh;
  };

  const trunkMesh = mkRibbon(trunkPos, pal.roadTrunk, 'spine-trunk-roads');
  const primaryMesh = mkRibbon(primaryPos, pal.roadPrimary, 'spine-primary-roads');
  const secMesh = mkRibbon(secPos, pal.roadSecondary, 'spine-secondary-roads');
  if (trunkMesh) group.add(trunkMesh);
  if (primaryMesh) group.add(primaryMesh);
  if (secMesh) group.add(secMesh);

  // Railway line (Stasiun Purwokerto corridor) — clipped to plinth bounds
  const railPos = [];
  for (const rl of worldIndex.spine.rails || []) {
    pushQuadRibbon(railPos, rl.p, 11, 15, sampler, clip);
  }
  const railMesh = mkRibbon(railPos, pal.rail, 'spine-railway');
  if (railMesh) group.add(railMesh);

  // Rivers — clipped cleanly to diorama plinth bounds
  const waterPos = [];
  for (const wt of worldIndex.spine.waterways || []) {
    pushQuadRibbon(waterPos, wt.p, Math.max(wt.w * 1.8, 18), 8, sampler, clip);
  }
  const waterMesh = mkRibbon(waterPos, pal.water, 'spine-rivers');
  if (waterMesh) group.add(waterMesh);

  function setBoundariesVisible(visible) {
    boundaryGroup.visible = visible;
  }

  function setNetworkVisible(visible) {
    if (trunkMesh) trunkMesh.visible = visible;
    if (primaryMesh) primaryMesh.visible = visible;
    if (secMesh) secMesh.visible = visible;
    if (railMesh) railMesh.visible = visible;
    if (waterMesh) waterMesh.visible = visible;
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode];
    if (trunkMesh) trunkMesh.material.color.set(p.roadTrunk);
    if (primaryMesh) primaryMesh.material.color.set(p.roadPrimary);
    if (secMesh) secMesh.material.color.set(p.roadSecondary);
    if (railMesh) railMesh.material.color.set(p.rail);
    if (waterMesh) waterMesh.material.color.set(p.water);
  }

  return {
    group,
    boundaryGroup,
    districtTintMeshes,
    districtBorderGroups,
    setBoundariesVisible,
    setNetworkVisible,
    applyMode,
  };
}

export function buildDistrictGroup(data, sampler, mode = 'ilustrasi') {
  const pal = PALETTE[mode];
  const style = DISTRICT_STYLE[data.slug] || { roofTint: '#b07b5c', buildingBase: '#f2ece2' };
  const rng = mulberry32(hashString(`district:${data.slug}`));
  const group = new THREE.Group();
  group.name = `district-${data.slug}`;

  const materialRefs = [];

  // 1. Landuse polygons (real surface roles: forest, green, park, agricultural, campus, commercial)
  const landBuckets = new Map();
  for (const lp of data.landPolys || []) {
    if (!landBuckets.has(lp.t)) landBuckets.set(lp.t, []);
    landBuckets.get(lp.t).push(lp);
  }

  const landColors = {
    forest: pal.forest,
    green: pal.green,
    park: pal.park,
    agricultural: pal.agricultural,
    campus: pal.campus,
    commercial: pal.commercial,
    industrial: pal.industrial,
    residential: pal.residential,
    water: pal.water,
  };

  for (const [kind, polys] of landBuckets.entries()) {
    const grp = new THREE.Group();
    grp.name = `land-${data.slug}-${kind}`;
    const mat = new THREE.MeshLambertMaterial({
      color: landColors[kind] || pal.green,
      side: THREE.DoubleSide,
      transparent: kind !== 'water',
      opacity: kind === 'water' ? 0.95 : kind === 'forest' ? 0.62 : 0.42,
      depthWrite: kind === 'water',
    });
    materialRefs.push({ mat, palKey: kind });

    // Limit very tiny polygons for fast frame rate on integrated GPUs
    const maxPolys = kind === 'forest' ? 180 : 220;
    const sorted = polys.sort((a, b) => b.a - a.a).slice(0, maxPolys);
    for (const poly of sorted) {
      const n = Math.floor(poly.r.length / 2);
      if (n < 3) continue;
      const shape = new THREE.Shape();
      for (let i = 0; i < n; i++) {
        const x = poly.r[i * 2];
        const z = poly.r[i * 2 + 1];
        if (i === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      }
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const yLift = kind === 'water' ? 7 : 3.5;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, sampler.getTerrainHeight(pos.getX(i), pos.getZ(i)) + yLift);
      }
      geo.computeVertexNormals();
      grp.add(new THREE.Mesh(geo, mat));
    }
    group.add(grp);
  }

  // 2. Local roads (tertiary + residential)
  const localRoadPos = [];
  for (const r of data.roads || []) {
    if (r.c === 'tertiary') pushQuadRibbon(localRoadPos, r.p, Math.max(r.w * 1.4, 9), 7.5, sampler);
    else if (r.c === 'residential') pushQuadRibbon(localRoadPos, r.p, Math.max(r.w * 1.15, 5.5), 6.2, sampler);
  }
  if (localRoadPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(localRoadPos, 3));
    g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: pal.roadTertiary, side: THREE.DoubleSide });
    materialRefs.push({ mat: m, palKey: 'roadTertiary' });
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `roads-local-${data.slug}`;
    group.add(mesh);
  }

  // 3. Local streams/canals
  const streamPos = [];
  for (const wt of data.waterways || []) {
    if (wt.k !== 'river') pushQuadRibbon(streamPos, wt.p, Math.max(wt.w * 1.4, 6.5), 6.8, sampler);
  }
  if (streamPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(streamPos, 3));
    g.computeVertexNormals();
    const m = new THREE.MeshBasicMaterial({ color: pal.water, side: THREE.DoubleSide });
    materialRefs.push({ mat: m, palKey: 'water' });
    group.add(new THREE.Mesh(g, m));
  }

  // 4. Extruded procedural OSM buildings (merged BufferGeometry per roof/wall bucket)
  const wallVerts = [];
  const roofVerts = [];
  const bldgs = data.buildings || [];
  const maxBldgs = HARDWARE_PROFILE.maxBuildingsPerDistrictIlustrasi;
  const step = bldgs.length > maxBldgs ? bldgs.length / maxBldgs : 1;
  const count = Math.min(bldgs.length, maxBldgs);

  for (let i = 0; i < count; i++) {
    const b = bldgs[Math.floor(i * step)];
    const baseY = sampler.getTerrainHeight(b.cx, b.cz) + 3.0;
    // Slight diorama readability boost for massing at city-wide scale (still proportional!)
    const displayH = b.h * 2.1;
    pushBuildingPrism(wallVerts, roofVerts, b.r, displayH, baseY);
  }

  if (wallVerts.length) {
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wallVerts, 3));
    wg.computeVertexNormals();
    const wm = new THREE.MeshLambertMaterial({ color: style.buildingBase });
    const wMesh = new THREE.Mesh(wg, wm);
    wMesh.name = `buildings-walls-${data.slug}`;
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    group.add(wMesh);

    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(roofVerts, 3));
    rg.computeVertexNormals();
    const rm = new THREE.MeshLambertMaterial({ color: style.roofTint, side: THREE.DoubleSide });
    const rMesh = new THREE.Mesh(rg, rm);
    rMesh.name = `buildings-roofs-${data.slug}`;
    rMesh.castShadow = true;
    group.add(rMesh);
  }

  // 5. Deterministic 2-species vegetation:
  //    - Conifer pines on Baturraden hills & Gunung Slamet slopes (ele >= 220m)
  //    - Rounded tropical canopy trees in Purwokerto urban core & Dukuhwaluh
  const pineCoords = [];
  const canopyCoords = [];
  const targetTrees =
    data.slug === 'baturraden' ? 680 : data.slug === 'dukuhwaluh' ? 95 : 140;
  const boundaryRings = data.boundary || [];

  const pushTree = (tx, tz) => {
    const ele = sampler.sampleElevationM(tx, tz);
    if (ele > 2200) return; // keep volcanic alpine summit cone bare & crisp
    if (data.slug === 'baturraden' && ele >= 220) {
      pineCoords.push({ x: tx, z: tz });
    } else if (ele >= 320) {
      pineCoords.push({ x: tx, z: tz });
    } else {
      canopyCoords.push({ x: tx, z: tz });
    }
  };

  // Scatter deterministically inside forest/green/park polygons first
  for (const lp of data.landPolys || []) {
    if (pineCoords.length + canopyCoords.length >= targetTrees) break;
    if (!/^(forest|green|park)$/.test(lp.t)) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < lp.r.length; i += 2) {
      minX = Math.min(minX, lp.r[i]);
      maxX = Math.max(maxX, lp.r[i]);
      minZ = Math.min(minZ, lp.r[i + 1]);
      maxZ = Math.max(maxZ, lp.r[i + 1]);
    }
    const tries = Math.min(24, Math.max(3, Math.floor(lp.a / 5500)));
    for (let t = 0; t < tries && pineCoords.length + canopyCoords.length < targetTrees; t++) {
      const tx = minX + rng() * (maxX - minX);
      const tz = minZ + rng() * (maxZ - minZ);
      if (pointInFlatRing(tx, tz, lp.r)) pushTree(tx, tz);
    }
  }

  // Guarantee lushness in green areas if OSM landuse polygons are sparse
  if (pineCoords.length + canopyCoords.length < targetTrees && boundaryRings.length > 0) {
    const mainRing = boundaryRings[0];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < mainRing.length; i += 2) {
      minX = Math.min(minX, mainRing[i]);
      maxX = Math.max(maxX, mainRing[i]);
      minZ = Math.min(minZ, mainRing[i + 1]);
      maxZ = Math.max(maxZ, mainRing[i + 1]);
    }
    let guard = 0;
    while (pineCoords.length + canopyCoords.length < targetTrees && guard < targetTrees * 8) {
      guard++;
      const tx = minX + rng() * (maxX - minX);
      const tz = minZ + rng() * (maxZ - minZ);
      if (pointInFlatRing(tx, tz, mainRing)) pushTree(tx, tz);
    }
  }

  const dummy = new THREE.Object3D();
  if (pineCoords.length > 0) {
    const pineGeo = new THREE.ConeGeometry(28, 108, 6);
    pineGeo.translate(0, 54, 0);
    const pineMat = new THREE.MeshLambertMaterial({ color: pal.treePine });
    materialRefs.push({ mat: pineMat, palKey: 'treePine' });
    const inst = new THREE.InstancedMesh(pineGeo, pineMat, pineCoords.length);
    inst.name = `trees-pine-${data.slug}`;
    for (let i = 0; i < pineCoords.length; i++) {
      const tc = pineCoords[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      const s = 0.8 + rng() * 0.7;
      dummy.position.set(tc.x, ty, tc.z);
      dummy.rotation.y = rng() * Math.PI * 2;
      dummy.scale.set(s, s * 1.12, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  if (canopyCoords.length > 0) {
    const canGeo = new THREE.IcosahedronGeometry(26, 0);
    canGeo.translate(0, 26, 0);
    const canMat = new THREE.MeshLambertMaterial({ color: pal.treeCanopyLight });
    materialRefs.push({ mat: canMat, palKey: 'treeCanopyLight' });
    const inst = new THREE.InstancedMesh(canGeo, canMat, canopyCoords.length);
    inst.name = `trees-canopy-${data.slug}`;
    for (let i = 0; i < canopyCoords.length; i++) {
      const tc = canopyCoords[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      const s = 0.65 + rng() * 0.55;
      dummy.position.set(tc.x, ty, tc.z);
      dummy.rotation.y = rng() * Math.PI * 2;
      dummy.scale.set(s, s * 0.82, s);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  const totalTrees = pineCoords.length + canopyCoords.length;

  function applyMode(nextMode) {
    const p = PALETTE[nextMode];
    for (const ref of materialRefs) {
      if (p[ref.palKey]) ref.mat.color.set(p[ref.palKey]);
    }
  }

  return { group, applyMode, renderedBuildings: count, renderedTrees: totalTrees };
}
