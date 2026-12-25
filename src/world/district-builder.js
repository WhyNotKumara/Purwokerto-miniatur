import * as THREE from 'three';
import { DISTRICT_STYLE, PALETTE } from '../config.js';
import { clamp, hashString, mulberry32, pointInFlatRing } from '../core/math.js';
import { buildDistrictChunks } from './building-kit.js';

/**
 * 6-Region District Layer & Macro Spine Builder for PurwokertoSim.
 *
 * - Base Spine: toggleable district boundaries, natural slate-teal spine rivers
 *   with dark stone embankments (MeshStandardMaterial + flow UVs), flush spine
 *   arterials & railway.
 * - Per-District Layer:
 *     1. ALL real OSM buildings via 1,000 m spatial chunks (buildDistrictChunks)
 *     2. Flush layered local roads (raised sidewalks, dark asphalt, dashed
 *        centerlines, polygonOffset to sit flush with zero Z-fighting)
 *     3. Flush local waterways with stone embankments & natural riverWater
 *     4. Flush railway ballast & track bed
 *     5. Realistic-scale dense vegetation avoiding buildings/roads/landmarks:
 *        - 3-tier conifer pines (14-26 m) across Baturraden & Gunung Slamet slopes
 *        - 3-lobe broadleaf canopies + trunks (7-13 m) across urban districts,
 *          Dukuhwaluh, and Baturraden valleys.
 *
 * ZERO floating ShapeGeometry landPolys, ZERO Math.random, ZERO shader-patch hooks.
 */

// Handcrafted Tier A landmark exclusion boxes [x0, z0, x1, z1] so generic trees
// never clip through plazas, stadiums, mosques, or malls.
const LANDMARK_TREE_EXCLUSIONS = Object.freeze([
  [-548, -26, -408, 114],    // Alun-alun Purwokerto
  [-648, -28, -542, 112],    // Masjid Agung Baitussalam
  [-565, -205, -400, -24],   // Pendopo Si Panji & Kompleks Bupati
  [-545, 116, -368, 234],    // Rita SuperMall
  [-248, 766, -156, 858],    // Menara Pandang Teratai plaza
  [-1565, -645, -1175, -445],// Stasiun Purwokerto complex
  [1655, -1035, 1935, -760], // GOR Satria oval
  [4195, -1285, 4278, -1210],// Masjid UMP & UMP central core (allows campus perimeter trees!)
]);

// --- Geometry Ribbon Helpers (Terrain-Hugging with Subdivision + Metric UVs) ---

function pushTexturedRibbon(pos, uv, ptsFlat, width, yLift, sampler, uvScale = 20, clipBounds = null, maxSegLen = 36) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = width * 0.5;
  const pad = 90;
  let dist = 0;

  for (let i = 0; i < n - 1; i++) {
    const sx0 = ptsFlat[i * 2];
    const sz0 = ptsFlat[i * 2 + 1];
    const sx1 = ptsFlat[(i + 1) * 2];
    const sz1 = ptsFlat[(i + 1) * 2 + 1];
    if (clipBounds) {
      const [bx0, bz0, bx1, bz1] = clipBounds;
      const in0 = sx0 >= bx0 + pad && sx0 <= bx1 - pad && sz0 >= bz0 + pad && sz0 <= bz1 - pad;
      const in1 = sx1 >= bx0 + pad && sx1 <= bx1 - pad && sz1 >= bz0 + pad && sz1 <= bz1 - pad;
      if (!in0 || !in1) continue;
    }

    const dx = sx1 - sx0;
    const dz = sz1 - sz0;
    const totalLen = Math.hypot(dx, dz);
    if (totalLen < 0.2) continue;

    const nx = (-dz / totalLen) * hw;
    const nz = (dx / totalLen) * hw;
    const steps = Math.max(1, Math.ceil(totalLen / maxSegLen));
    const stepLen = totalLen / steps;

    for (let s = 0; s < steps; s++) {
      const t0 = s / steps;
      const t1 = (s + 1) / steps;
      const x0 = sx0 + dx * t0;
      const z0 = sz0 + dz * t0;
      const x1 = sx0 + dx * t1;
      const z1 = sz0 + dz * t1;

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
      const v1 = (dist + stepLen) / uvScale;
      uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
      dist += stepLen;
    }
  }
}

function pushDashedCenterline(pos, ptsFlat, dashLen, gapLen, lineW, yLift, sampler) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return;
  const hw = lineW * 0.5;
  const period = dashLen + gapLen;
  let acc = 0;

  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2];
    const z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2];
    const z1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz * hw;
    const nz = ux * hw;

    let d = 0;
    while (d < len) {
      const mod = (acc + d) % period;
      if (mod < dashLen) {
        const sLen = Math.min(dashLen - mod, len - d);
        if (sLen >= 0.6) {
          const sx = x0 + ux * d;
          const sz = z0 + uz * d;
          const ex = sx + ux * sLen;
          const ez = sz + uz * sLen;
          const y0 = sampler.getTerrainHeight(sx, sz) + yLift;
          const y1 = sampler.getTerrainHeight(ex, ez) + yLift;
          pos.push(
            sx + nx, y0, sz + nz, sx - nx, y0, sz - nz, ex - nx, y1, ez - nz,
            sx + nx, y0, sz + nz, ex - nx, y1, ez - nz, ex + nx, y1, ez + nz
          );
        }
        d += sLen;
      } else {
        d += Math.min(period - mod, len - d);
      }
    }
    acc += len;
  }
}

function makeRibbonMesh(pos, uv, mat, name, receiveShadow = true) {
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (uv && uv.length) {
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = name;
  mesh.receiveShadow = receiveShadow;
  mesh.castShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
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

// --- Shared Merged Procedural Tree Geometries (With Baked Underside AO) ---

function mergeIndexedPartsWithAO(parts, minY, maxY, minAO = 0.50, maxAO = 1.05) {
  const pos = [];
  const norm = [];
  const col = [];
  const spanY = Math.max(0.01, maxY - minY);

  for (const geo of parts) {
    const nonIdx = geo.index ? geo.toNonIndexed() : geo;
    nonIdx.computeVertexNormals();
    const p = nonIdx.attributes.position;
    const nm = nonIdx.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const vx = p.getX(i);
      const vy = p.getY(i);
      const vz = p.getZ(i);
      pos.push(vx, vy, vz);
      norm.push(nm.getX(i), nm.getY(i), nm.getZ(i));
      const t = clamp((vy - minY) / spanY, 0, 1);
      // Combine vertical gradient AO + strong upward-normal sunlit catchlight
      const upBoost = clamp(nm.getY(i) * 0.24, -0.06, 0.24);
      const ao = clamp(minAO + t * (maxAO - minAO) + upBoost, 0.52, 1.16);
      col.push(ao, ao, ao);
    }
    if (nonIdx !== geo) nonIdx.dispose();
    geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  merged.computeBoundingSphere();
  return merged;
}

let _cachedPineGeo = null;
let _cachedBroadleafCanopyGeo = null;
let _cachedBroadleafTrunkGeo = null;
let _cachedShrubGeo = null;

/**
 * 3-tier conifer pine geometry at true scale (base height ~18.5 m, base radius ~4.8 m).
 * Scaled 0.82..1.50 per instance -> 15-28 m tall, dense lush forest silhouettes.
 */
function getPineGeometry() {
  if (_cachedPineGeo) return _cachedPineGeo;
  const stem = new THREE.CylinderGeometry(0.65, 1.1, 5.2, 5);
  stem.translate(0, 1.8, 0);
  const tier1 = new THREE.ConeGeometry(5.1, 8.4, 7, 1, false);
  tier1.translate(0, 5.8, 0);
  const tier2 = new THREE.ConeGeometry(3.95, 7.8, 7, 1, false);
  tier2.rotateY(0.45);
  tier2.translate(0, 10.4, 0);
  const tier3 = new THREE.ConeGeometry(2.6, 6.6, 7, 1, false);
  tier3.rotateY(0.9);
  tier3.translate(0, 14.8, 0);
  _cachedPineGeo = mergeIndexedPartsWithAO([stem, tier1, tier2, tier3], 0.0, 18.0, 0.56, 1.10);
  return _cachedPineGeo;
}

/**
 * 3-lobe broadleaf canopy geometry at true scale (base height ~10 m, radius ~4.6 m).
 */
function getBroadleafCanopyGeometry() {
  if (_cachedBroadleafCanopyGeo) return _cachedBroadleafCanopyGeo;
  const lobe1 = new THREE.SphereGeometry(3.55, 6, 4);
  lobe1.scale(1.14, 0.86, 1.08);
  lobe1.translate(0, 7.2, 0);

  const lobe2 = new THREE.SphereGeometry(2.8, 6, 4);
  lobe2.scale(1.08, 0.82, 1.04);
  lobe2.translate(1.9, 6.3, 1.3);

  const lobe3 = new THREE.SphereGeometry(2.7, 6, 4);
  lobe3.scale(1.06, 0.84, 1.1);
  lobe3.translate(-1.8, 6.5, -1.2);

  _cachedBroadleafCanopyGeo = mergeIndexedPartsWithAO([lobe1, lobe2, lobe3], 3.8, 10.2, 0.64, 1.14);
  return _cachedBroadleafCanopyGeo;
}

function getBroadleafTrunkGeometry() {
  if (_cachedBroadleafTrunkGeo) return _cachedBroadleafTrunkGeo;
  const trunk = new THREE.CylinderGeometry(0.32, 0.52, 5.2, 5);
  trunk.translate(0, 2.4, 0);
  _cachedBroadleafTrunkGeo = trunk;
  return _cachedBroadleafTrunkGeo;
}

/**
 * Low understory / ketapang shrub cluster (height ~3.4 m) to soften bare edges.
 */
function getShrubGeometry() {
  if (_cachedShrubGeo) return _cachedShrubGeo;
  const p1 = new THREE.SphereGeometry(2.1, 5, 3);
  p1.scale(1.18, 0.72, 1.1);
  p1.translate(0, 1.5, 0);
  const p2 = new THREE.SphereGeometry(1.6, 5, 3);
  p2.scale(1.1, 0.68, 1.08);
  p2.translate(1.45, 1.15, 0.8);
  _cachedShrubGeo = mergeIndexedPartsWithAO([p1, p2], 0.0, 3.3, 0.62, 1.14);
  return _cachedShrubGeo;
}

// --- Fast Integer-Key Spatial Hash Grid for Tree Clearance ---

function buildSpatialExclusionGrid(districtData, cellSize = 10) {
  const occupied = new Set();
  const markCell = (gx, gz) => {
    occupied.add((gx + 32768) * 65536 + (gz + 32768));
  };
  const markBox = (x0, z0, x1, z1) => {
    const gx0 = Math.floor(x0 / cellSize);
    const gx1 = Math.floor(x1 / cellSize);
    const gz0 = Math.floor(z0 / cellSize);
    const gz1 = Math.floor(z1 / cellSize);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) markCell(gx, gz);
    }
  };
  const markPolyline = (ptsFlat, radius, stepM = 6) => {
    const n = Math.floor(ptsFlat.length / 2);
    for (let i = 0; i < n - 1; i++) {
      const x0 = ptsFlat[i * 2];
      const z0 = ptsFlat[i * 2 + 1];
      const x1 = ptsFlat[(i + 1) * 2];
      const z1 = ptsFlat[(i + 1) * 2 + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(len / stepM));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        markBox(px - radius, pz - radius, px + radius, pz + radius);
      }
    }
  };

  // Exclude all buildings (footprint bbox + 1.6 m setback for tight courtyards)
  for (const b of districtData.buildings || []) {
    if (!b.r || b.r.length < 6) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let k = 0; k < b.r.length; k += 2) {
      const rx = b.r[k], rz = b.r[k + 1];
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (rz < minZ) minZ = rz;
      if (rz > maxZ) maxZ = rz;
    }
    markBox(minX - 1.6, minZ - 1.6, maxX + 1.6, maxZ + 1.6);
  }

  // Exclude all roads
  for (const r of districtData.roads || []) {
    if (!r.p || r.p.length < 4) continue;
    const hw = (r.w || 5) * 0.5 + 1.5;
    markPolyline(r.p, hw, 4);
  }

  // Exclude waterways & rails
  for (const wt of districtData.waterways || []) {
    if (!wt.p || wt.p.length < 4) continue;
    markPolyline(wt.p, (wt.w || 5) * 0.5 + 1.8, 5);
  }
  for (const rl of districtData.rails || []) {
    if (!rl.p || rl.p.length < 4) continue;
    markPolyline(rl.p, 4.0, 5);
  }

  // Exclude Tier A landmark compounds
  for (const [ex0, ez0, ex1, ez1] of LANDMARK_TREE_EXCLUSIONS) {
    markBox(ex0, ez0, ex1, ez1);
  }

  return (x, z) => {
    const gx = Math.floor(x / cellSize);
    const gz = Math.floor(z / cellSize);
    return occupied.has((gx + 32768) * 65536 + (gz + 32768));
  };
}

// --- Public API 1: Base Spine Network (Boundaries + Natural Rivers + Spine Arterials) ---

export function buildBaseSpineGroup(worldIndex, sampler, textures, mode = 'ilustrasi') {
  // Defensive compatibility if textures omitted and mode passed as 3rd arg
  if (typeof textures === 'string') {
    mode = textures;
    textures = null;
  }
  const pal = PALETTE[mode] || PALETTE.ilustrasi;
  const group = new THREE.Group();
  group.name = 'base-spine-network';

  const boundaryGroup = new THREE.Group();
  boundaryGroup.name = 'district-boundaries';
  const districtBorderGroups = {};
  const districtTintMeshes = {};

  const clip = sampler.bounds;
  for (const d of worldIndex.districts || []) {
    const style = DISTRICT_STYLE[d.slug] || { border: '#444444' };
    const borderGrp = makeLineGroup(d.boundary, style.border, 6.0, sampler);
    borderGrp.name = `border-${d.slug}`;
    const haloGrp = makeLineGroup(d.boundary, '#ffffff', 4.8, sampler);
    const wrap = new THREE.Group();
    wrap.add(haloGrp);
    wrap.add(borderGrp);
    boundaryGroup.add(wrap);
    districtBorderGroups[d.slug] = wrap;
  }
  group.add(boundaryGroup);

  // Natural slate-teal spine rivers with dark stone embankments (NEVER MeshBasicMaterial!)
  const bankPos = [];
  const bankUv = [];
  const waterPos = [];
  const waterUv = [];
  for (const wt of worldIndex.spine?.waterways || []) {
    const rw = Math.max(wt.w || 6, 7.0);
    pushTexturedRibbon(bankPos, bankUv, wt.p, rw + 3.2, 0.25, sampler, 16, clip, 34);
    pushTexturedRibbon(waterPos, waterUv, wt.p, rw, 0.38, sampler, 26, clip, 34);
  }

  const bankMat = new THREE.MeshStandardMaterial({
    color: pal.embankment,
    roughness: 0.92,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    map: textures?.riverWater || null,
    color: textures?.riverWater ? '#ffffff' : pal.water,
    roughness: 0.16,
    metalness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -5,
    side: THREE.DoubleSide,
  });

  const bankMesh = makeRibbonMesh(bankPos, bankUv, bankMat, 'spine-river-embankments', true);
  const waterMesh = makeRibbonMesh(waterPos, waterUv, waterMat, 'spine-rivers', true);
  if (bankMesh) group.add(bankMesh);
  if (waterMesh) group.add(waterMesh);

  // Flush spine arterial roads (trunk, primary, secondary)
  const arterialPos = [];
  const arterialUv = [];
  for (const r of worldIndex.spine?.roads || []) {
    const rw = r.c === 'trunk' ? Math.max(r.w || 12, 13.5) : r.c === 'primary' ? Math.max(r.w || 10, 11.0) : Math.max(r.w || 8, 8.4);
    pushTexturedRibbon(arterialPos, arterialUv, r.p, rw, 0.42, sampler, 18, clip, 34);
  }
  const arterialMat = new THREE.MeshStandardMaterial({
    map: textures?.asphalt || null,
    color: textures?.asphalt ? '#c6cbd0' : pal.roadPrimary,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -6,
    side: THREE.DoubleSide,
  });
  const arterialMesh = makeRibbonMesh(arterialPos, arterialUv, arterialMat, 'spine-arterial-roads', true);
  if (arterialMesh) group.add(arterialMesh);

  // Flush spine railway
  const railPos = [];
  const railUv = [];
  for (const rl of worldIndex.spine?.rails || []) {
    pushTexturedRibbon(railPos, railUv, rl.p, 5.2, 0.48, sampler, 16, clip, 34);
  }
  const railMat = new THREE.MeshStandardMaterial({
    color: pal.rail,
    roughness: 0.92,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -7,
    side: THREE.DoubleSide,
  });
  const railMesh = makeRibbonMesh(railPos, railUv, railMat, 'spine-railway', true);
  if (railMesh) group.add(railMesh);

  function setBoundariesVisible(visible) {
    boundaryGroup.visible = visible;
  }

  function setNetworkVisible(visible) {
    if (bankMesh) bankMesh.visible = visible;
    if (waterMesh) waterMesh.visible = visible;
    if (arterialMesh) arterialMesh.visible = visible;
    if (railMesh) railMesh.visible = visible;
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode] || PALETTE.ilustrasi;
    bankMat.color.set(p.embankment);
    if (!textures?.riverWater) waterMat.color.set(p.water);
    arterialMat.color.set(textures?.asphalt ? (nextMode === 'ilustrasi' ? '#c6cbd0' : '#aeb4ba') : p.roadPrimary);
    railMat.color.set(p.rail);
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

// --- Public API 2: Full-Detail Per-District Layer ---

const PINE_PALETTE = ['#1f4f32', '#29633d', '#347548', '#3f8452'];
const BROADLEAF_PALETTE = ['#2d6e28', '#3c852e', '#4fa036', '#62b33d', '#3e7d3a', '#78ba42'];

export function buildDistrictLayer(districtData, sampler, textures, mode = 'ilustrasi') {
  const pal = PALETTE[mode] || PALETTE.ilustrasi;
  const slug = districtData.slug || 'district';
  const rng = mulberry32(hashString(`district-layer-v2:${slug}`));
  const group = new THREE.Group();
  group.name = `district-${slug}`;

  // 1. ALL real OSM buildings partitioned into 1,000 m spatial chunks (NO cap!)
  const bldgRig = buildDistrictChunks(districtData, sampler, textures, mode);
  group.add(bldgRig.group);

  // 2. Flush layered local roads: sidewalks -> asphalt -> dashed centerlines
  const sidewalkPos = [];
  const sidewalkUv = [];
  const majorRoadPos = [];
  const majorRoadUv = [];
  const localRoadPos = [];
  const localRoadUv = [];
  const dashPos = [];

  for (const r of districtData.roads || []) {
    if (!r.p || r.p.length < 4) continue;
    const c = r.c;
    if (c === 'trunk' || c === 'primary' || c === 'secondary' || c === 'tertiary') {
      const rw =
        c === 'trunk' ? Math.max(r.w || 12, 13.5) :
        c === 'primary' ? Math.max(r.w || 10, 11.0) :
        c === 'secondary' ? Math.max(r.w || 8, 8.4) :
        Math.max(r.w || 6, 6.6);
      // Raised sidewalks (trotoar)
      pushTexturedRibbon(sidewalkPos, sidewalkUv, r.p, rw + 3.2, 0.22, sampler, 14, null, 34);
      // Dark asphalt carriageway
      pushTexturedRibbon(majorRoadPos, majorRoadUv, r.p, rw, 0.34, sampler, 18, null, 34);
      // Dashed white centerlines
      pushDashedCenterline(dashPos, r.p, 5.5, 6.5, c === 'tertiary' ? 0.22 : 0.28, 0.44, sampler);
    } else if (c === 'residential') {
      pushTexturedRibbon(localRoadPos, localRoadUv, r.p, Math.max(r.w || 4.5, 4.6), 0.30, sampler, 16, null, 34);
    } else if (c === 'service') {
      // Narrow muted service lanes (3.5 m) seated cleanly on baked asphalt pads
      pushTexturedRibbon(localRoadPos, localRoadUv, r.p, 3.5, 0.28, sampler, 14, null, 34);
    }
  }

  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures?.paving || null,
    color: pal.sidewalk,
    roughness: 0.92,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });
  const majorAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures?.asphalt || null,
    color: textures?.asphalt ? '#c6cbd0' : pal.roadPrimary,
    roughness: 0.88,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -5,
    side: THREE.DoubleSide,
  });
  const localAsphaltMat = new THREE.MeshStandardMaterial({
    map: textures?.asphalt || null,
    color: textures?.asphalt ? '#dfe3e7' : pal.roadResidential,
    roughness: 0.92,
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const dashMat = new THREE.MeshStandardMaterial({
    color: '#ece9e0',
    roughness: 0.78,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -8,
    side: THREE.DoubleSide,
  });

  const swMesh = makeRibbonMesh(sidewalkPos, sidewalkUv, sidewalkMat, `sidewalks-${slug}`, true);
  const mrMesh = makeRibbonMesh(majorRoadPos, majorRoadUv, majorAsphaltMat, `roads-major-${slug}`, true);
  const lrMesh = makeRibbonMesh(localRoadPos, localRoadUv, localAsphaltMat, `roads-local-${slug}`, true);
  const dsMesh = makeRibbonMesh(dashPos, null, dashMat, `roads-dashes-${slug}`, false);
  if (swMesh) group.add(swMesh);
  if (mrMesh) group.add(mrMesh);
  if (lrMesh) group.add(lrMesh);
  if (dsMesh) group.add(dsMesh);

  // 3. Flush local waterways: dark stone embankments + natural slate-teal riverWater
  const embPos = [];
  const embUv = [];
  const rivPos = [];
  const rivUv = [];
  for (const wt of districtData.waterways || []) {
    if (!wt.p || wt.p.length < 4) continue;
    const rw = wt.k === 'river' ? Math.max(wt.w || 7, 7.5) : Math.max(wt.w || 4, 4.2);
    pushTexturedRibbon(embPos, embUv, wt.p, rw + 3.2, 0.25, sampler, 16, null, 34);
    pushTexturedRibbon(rivPos, rivUv, wt.p, rw, 0.36, sampler, 24, null, 34);
  }

  const embMat = new THREE.MeshStandardMaterial({
    color: pal.embankment,
    roughness: 0.92,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -3,
    side: THREE.DoubleSide,
  });
  const rivMat = new THREE.MeshStandardMaterial({
    map: textures?.riverWater || null,
    color: textures?.riverWater ? '#ffffff' : pal.water,
    roughness: 0.16,
    metalness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -6,
    side: THREE.DoubleSide,
  });

  const embMesh = makeRibbonMesh(embPos, embUv, embMat, `water-embankments-${slug}`, true);
  const rivMesh = makeRibbonMesh(rivPos, rivUv, rivMat, `waterways-${slug}`, true);
  if (embMesh) group.add(embMesh);
  if (rivMesh) group.add(rivMesh);

  // 4. Flush railway ballast & track strip
  const ballastPos = [];
  const ballastUv = [];
  const railTrackPos = [];
  const railTrackUv = [];
  for (const rl of districtData.rails || []) {
    if (!rl.p || rl.p.length < 4) continue;
    pushTexturedRibbon(ballastPos, ballastUv, rl.p, 5.4, 0.28, sampler, 14, null, 34);
    pushTexturedRibbon(railTrackPos, railTrackUv, rl.p, 2.3, 0.36, sampler, 14, null, 34);
  }
  const ballastMat = new THREE.MeshStandardMaterial({
    color: pal.railBallast,
    roughness: 0.94,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -4,
    side: THREE.DoubleSide,
  });
  const railTrackMat = new THREE.MeshStandardMaterial({
    color: pal.rail,
    roughness: 0.85,
    metalness: 0.18,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -7,
    side: THREE.DoubleSide,
  });
  const balMesh = makeRibbonMesh(ballastPos, ballastUv, ballastMat, `rail-ballast-${slug}`, true);
  const trkMesh = makeRibbonMesh(railTrackPos, railTrackUv, railTrackMat, `rail-track-${slug}`, true);
  if (balMesh) group.add(balMesh);
  if (trkMesh) group.add(trkMesh);

  // 5. Lush JakSim-style dense vegetation avoiding buildings, roads, rivers & landmarks
  const isOccupied = buildSpatialExclusionGrid(districtData, 4);
  const pineList = [];
  const broadleafList = [];
  const shrubList = [];
  const treeCellSet = new Set();
  const shrubCellSet = new Set();

  const isBaturraden = slug === 'baturraden';
  const targetPines = isBaturraden ? 12500 : 0;
  const targetBroadleaf = isBaturraden ? 1400 : slug === 'dukuhwaluh' ? 2200 : 4200;
  const targetShrubs = isBaturraden ? 1200 : slug === 'dukuhwaluh' ? 900 : 1200;

  const tryAddShrub = (sx, sz, minSpacingM = 5) => {
    if (shrubList.length >= targetShrubs) return false;
    if (isOccupied(sx, sz)) return false;
    const spKey = (Math.floor(sx / minSpacingM) + 32768) * 65536 + (Math.floor(sz / minSpacingM) + 32768);
    if (shrubCellSet.has(spKey)) return false;
    const ele = sampler.sampleElevationM(sx, sz);
    if (ele > 1600) return false;
    shrubCellSet.add(spKey);
    shrubList.push({ x: sx, z: sz });
    return true;
  };

  const tryAddTree = (tx, tz, minSpacingM = 6.5) => {
    if (isOccupied(tx, tz)) return false;
    const spKey = (Math.floor(tx / minSpacingM) + 32768) * 65536 + (Math.floor(tz / minSpacingM) + 32768);
    if (treeCellSet.has(spKey)) return false;

    const ele = sampler.sampleElevationM(tx, tz);
    if (ele > 2050) return false; // leave Gunung Slamet upper volcanic cone bare

    if (ele >= 220 && isBaturraden) {
      if (pineList.length >= targetPines) return false;
      treeCellSet.add(spKey);
      pineList.push({ x: tx, z: tz });
      return true;
    }
    if (ele < 260) {
      if (broadleafList.length >= targetBroadleaf) return false;
      treeCellSet.add(spKey);
      broadleafList.push({ x: tx, z: tz });
      return true;
    }
    return false;
  };

  // Compute main boundary bbox
  const boundaryRings = districtData.boundary || [];
  let bMinX = Infinity, bMaxX = -Infinity, bMinZ = Infinity, bMaxZ = -Infinity;
  for (const ring of boundaryRings) {
    for (let i = 0; i < ring.length; i += 2) {
      if (ring[i] < bMinX) bMinX = ring[i];
      if (ring[i] > bMaxX) bMaxX = ring[i];
      if (ring[i + 1] < bMinZ) bMinZ = ring[i + 1];
      if (ring[i + 1] > bMaxZ) bMaxZ = ring[i + 1];
    }
  }
  const inDistrictBoundary = (x, z) => {
    for (let r = 0; r < boundaryRings.length; r++) {
      if (pointInFlatRing(x, z, boundaryRings[r])) return true;
    }
    return false;
  };

  // 5a. Priority 1: Lush clustered groves inside OSM forest, park & green polygons
  for (const lp of districtData.landPolys || []) {
    if (pineList.length >= targetPines && broadleafList.length >= targetBroadleaf) break;
    if (!/^(forest|park|green)$/.test(lp.t) || !lp.r || lp.r.length < 6) continue;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < lp.r.length; i += 2) {
      if (lp.r[i] < minX) minX = lp.r[i];
      if (lp.r[i] > maxX) maxX = lp.r[i];
      if (lp.r[i + 1] < minZ) minZ = lp.r[i + 1];
      if (lp.r[i + 1] > maxZ) maxZ = lp.r[i + 1];
    }
    const maxTries = Math.min(isBaturraden ? 420 : 140, Math.max(12, Math.floor((lp.a || 2000) / 700)));
    for (let t = 0; t < maxTries; t++) {
      const gx = minX + rng() * (maxX - minX);
      const gz = minZ + rng() * (maxZ - minZ);
      if (!pointInFlatRing(gx, gz, lp.r)) continue;
      tryAddTree(gx, gz, 6.5);
      // Organic 2-4 tree grove clump + shrub edge
      const clump = 2 + Math.floor(rng() * 3);
      for (let c = 0; c < clump; c++) {
        const ang = rng() * Math.PI * 2;
        const rad = 5.5 + rng() * 8.5;
        const cx = gx + Math.cos(ang) * rad;
        const cz = gz + Math.sin(ang) * rad;
        if (pointInFlatRing(cx, cz, lp.r)) {
          tryAddTree(cx, cz, 6.0);
          if (c === 0) tryAddShrub(cx + 3.2, cz - 2.4, 5);
        }
      }
    }
  }

  // 5b. Priority 2: Urban & Dukuhwaluh avenue trees along roadsides
  if (broadleafList.length < targetBroadleaf) {
    const roadCap = Math.floor(targetBroadleaf * 0.36);
    for (const r of districtData.roads || []) {
      if (broadleafList.length >= roadCap) break;
      if (!r.p || r.p.length < 4 || r.c === 'service') continue;
      const isMajor = r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary' || r.c === 'tertiary';
      const spacing = isMajor ? 15 : 22;
      const offset = (r.w || 6) * 0.5 + 3.8;
      const n = Math.floor(r.p.length / 2);
      for (let i = 0; i < n - 1 && broadleafList.length < roadCap; i++) {
        const x0 = r.p[i * 2], z0 = r.p[i * 2 + 1];
        const x1 = r.p[(i + 1) * 2], z1 = r.p[(i + 1) * 2 + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 10) continue;
        const nx = -(z1 - z0) / len;
        const nz = (x1 - x0) / len;
        const count = Math.floor(len / spacing);
        for (let k = 0; k < count && broadleafList.length < roadCap; k++) {
          const t = (k + 0.25 + rng() * 0.5) / Math.max(1, count);
          const side = rng() > 0.5 ? 1 : -1;
          const distOff = offset + rng() * 3.0;
          const tx = x0 + (x1 - x0) * t + nx * side * distOff;
          const tz = z0 + (z1 - z0) * t + nz * side * distOff;
          tryAddTree(tx, tz, 6.8);
          if (k % 3 === 0) tryAddShrub(tx - nx * side * 1.4, tz - nz * side * 1.4, 5.5);
        }
      }
    }
  }

  // 5b2. Priority 2b: Pohon pekarangan (building backyard & courtyard infill)
  if (!isBaturraden && broadleafList.length < Math.floor(targetBroadleaf * 0.72)) {
    const bldgs = districtData.buildings || [];
    const yardCap = Math.floor(targetBroadleaf * 0.72);
    const step = bldgs.length > 10000 ? 4 : bldgs.length > 4000 ? 2 : 1;
    for (let i = 0; i < bldgs.length && broadleafList.length < yardCap; i += step) {
      const b = bldgs[i];
      if (!b.r || b.r.length < 6) continue;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (let k = 0; k < b.r.length; k += 2) {
        const rx = b.r[k], rz = b.r[k + 1];
        if (rx < minX) minX = rx;
        if (rx > maxX) maxX = rx;
        if (rz < minZ) minZ = rz;
        if (rz > maxZ) maxZ = rz;
      }
      const radBase = Math.max(maxX - minX, maxZ - minZ) * 0.5;
      const ang = rng() * Math.PI * 2;
      const distOff = radBase + 3.2 + rng() * 6.3;
      const tx = b.cx + Math.cos(ang) * distOff;
      const tz = b.cz + Math.sin(ang) * distOff;
      if (tryAddTree(tx, tz, 6.5) && (i & 3) === 0) {
        tryAddShrub(tx + Math.cos(ang + 1.1) * 3.0, tz + Math.sin(ang + 1.1) * 3.0, 5);
      }
    }
  }

  // 5c. Priority 3: Riparian riverbanks
  if (broadleafList.length < targetBroadleaf) {
    for (const wt of districtData.waterways || []) {
      if (broadleafList.length >= Math.floor(targetBroadleaf * 0.80)) break;
      if (!wt.p || wt.p.length < 4) continue;
      const offset = (wt.w || 6) * 0.5 + 4.8;
      const n = Math.floor(wt.p.length / 2);
      for (let i = 0; i < n - 1; i++) {
        const x0 = wt.p[i * 2], z0 = wt.p[i * 2 + 1];
        const x1 = wt.p[(i + 1) * 2], z1 = wt.p[(i + 1) * 2 + 1];
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 10) continue;
        const nx = -(z1 - z0) / len;
        const nz = (x1 - x0) / len;
        const steps = Math.max(1, Math.floor(len / 14));
        for (let s = 0; s < steps; s++) {
          const t = (s + rng()) / steps;
          const side = rng() > 0.5 ? 1 : -1;
          const d = offset + rng() * 6.0;
          const tx = x0 + (x1 - x0) * t + nx * side * d;
          const tz = z0 + (z1 - z0) * t + nz * side * d;
          tryAddTree(tx, tz, 6.5);
          tryAddShrub(tx - nx * side * 1.6, tz - nz * side * 1.6, 5);
        }
      }
    }
  }

  // 5d. Priority 4: Dense clustered Baturraden pine slopes & urban yard groves
  if (boundaryRings.length > 0 && Number.isFinite(bMinX)) {
    const bw = bMaxX - bMinX;

    // Pass A: Baturraden conifer pines across 220..2,050 m slopes
    if (isBaturraden && pineList.length < targetPines) {
      const pMinZ = Math.max(bMinZ, -19000);
      const pMaxZ = Math.min(bMaxZ, -3000);
      const pSpanZ = Math.max(100, pMaxZ - pMinZ);
      let guard = 0;
      while (pineList.length < targetPines && guard < 28000) {
        guard++;
        const gx = bMinX + rng() * bw;
        const gz = pMinZ + rng() * pSpanZ;
        const ele = sampler.sampleElevationM(gx, gz);
        if (ele < 220 || ele > 2050) continue;
        if (!inDistrictBoundary(gx, gz)) continue;
        if (tryAddTree(gx, gz, 7.5)) {
          const nClump = 5 + Math.floor(rng() * 4);
          for (let c = 0; c < nClump && pineList.length < targetPines; c++) {
            const ang = rng() * Math.PI * 2;
            const rad = 7 + rng() * 14;
            const tx = gx + Math.cos(ang) * rad;
            const tz = gz + Math.sin(ang) * rad;
            tryAddTree(tx, tz, 7.5);
            if (c === 0 && shrubList.length < targetShrubs) tryAddShrub(tx + 3.5, tz + 3.5, 6);
          }
        }
      }
    }

    // Pass B: Urban / Dukuhwaluh / Baturraden lowland (< 260 m) broadleaf tree groves
    if (broadleafList.length < targetBroadleaf) {
      const lMinZ = isBaturraden ? Math.max(bMinZ, -6600) : bMinZ;
      const lSpanZ = Math.max(100, bMaxZ - lMinZ);
      let guard = 0;
      while (broadleafList.length < targetBroadleaf && guard < 18000) {
        guard++;
        const gx = bMinX + rng() * bw;
        const gz = lMinZ + rng() * lSpanZ;
        const ele = sampler.sampleElevationM(gx, gz);
        if (ele >= 260) continue;
        if (!inDistrictBoundary(gx, gz)) continue;
        if (tryAddTree(gx, gz, 6.8)) {
          const nClump = 2 + Math.floor(rng() * 3);
          for (let c = 0; c < nClump && broadleafList.length < targetBroadleaf; c++) {
            const ang = rng() * Math.PI * 2;
            const rad = 6 + rng() * 9;
            const tx = gx + Math.cos(ang) * rad;
            const tz = gz + Math.sin(ang) * rad;
            tryAddTree(tx, tz, 6.2);
            if (c === 0 && shrubList.length < targetShrubs) tryAddShrub(tx + 3.0, tz - 2.6, 5.5);
          }
        }
      }
    }
  }

  // Build InstancedMeshes for pines, broadleaf trees & shrubs
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const treeMeshes = [];

  if (pineList.length > 0) {
    const pineGeo = getPineGeometry();
    const pineMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    });
    const pineInst = new THREE.InstancedMesh(pineGeo, pineMat, pineList.length);
    pineInst.name = `trees-pine-${slug}`;
    pineInst.castShadow = true;
    pineInst.receiveShadow = true;
    for (let i = 0; i < pineList.length; i++) {
      const tc = pineList[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      // Fuller forest pine crown scale: height 15-28 m
      const sy = 0.82 + rng() * 0.68;
      const sxz = 0.92 + rng() * 0.65;
      dummy.position.set(tc.x, ty - 0.8, tc.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);

      tmpColor.set(PINE_PALETTE[Math.floor(rng() * PINE_PALETTE.length)]);
      tmpColor.multiplyScalar(0.94 + rng() * 0.18);
      pineInst.setColorAt(i, tmpColor);
    }
    pineInst.instanceMatrix.needsUpdate = true;
    if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
    group.add(pineInst);
    treeMeshes.push(pineInst);
  }

  let trunkMat = null;
  if (broadleafList.length > 0) {
    const canGeo = getBroadleafCanopyGeometry();
    const trkGeo = getBroadleafTrunkGeometry();
    const canMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.02,
    });
    trunkMat = new THREE.MeshStandardMaterial({
      color: pal.treeTrunk,
      roughness: 0.96,
      metalness: 0.01,
    });

    const canInst = new THREE.InstancedMesh(canGeo, canMat, broadleafList.length);
    canInst.name = `trees-canopy-${slug}`;
    canInst.castShadow = true;
    canInst.receiveShadow = true;

    const trkInst = new THREE.InstancedMesh(trkGeo, trunkMat, broadleafList.length);
    trkInst.name = `trees-trunks-${slug}`;
    trkInst.castShadow = false;
    trkInst.receiveShadow = true;

    for (let i = 0; i < broadleafList.length; i++) {
      const tc = broadleafList[i];
      const ty = sampler.getTerrainHeight(tc.x, tc.z);
      // True scale: height 7-14 m, radius 3.4-6.2 m
      const sy = 0.74 + rng() * 0.62;
      const sxz = 0.78 + rng() * 0.62;
      dummy.position.set(tc.x, ty - 0.35, tc.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      canInst.setMatrixAt(i, dummy.matrix);
      trkInst.setMatrixAt(i, dummy.matrix);

      tmpColor.set(BROADLEAF_PALETTE[Math.floor(rng() * BROADLEAF_PALETTE.length)]);
      tmpColor.multiplyScalar(0.94 + rng() * 0.18);
      canInst.setColorAt(i, tmpColor);
    }
    canInst.instanceMatrix.needsUpdate = true;
    trkInst.instanceMatrix.needsUpdate = true;
    if (canInst.instanceColor) canInst.instanceColor.needsUpdate = true;
    group.add(trkInst);
    group.add(canInst);
    treeMeshes.push(canInst);
  }

  if (shrubList.length > 0) {
    const shGeo = getShrubGeometry();
    const shMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.01,
    });
    const shInst = new THREE.InstancedMesh(shGeo, shMat, shrubList.length);
    shInst.name = `trees-shrubs-${slug}`;
    shInst.castShadow = false;
    shInst.receiveShadow = true;
    for (let i = 0; i < shrubList.length; i++) {
      const sc = shrubList[i];
      const ty = sampler.getTerrainHeight(sc.x, sc.z);
      const sxz = 0.85 + rng() * 0.65;
      const sy = 0.75 + rng() * 0.55;
      dummy.position.set(sc.x, ty - 0.15, sc.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(sxz, sy, sxz);
      dummy.updateMatrix();
      shInst.setMatrixAt(i, dummy.matrix);

      tmpColor.set(BROADLEAF_PALETTE[(i + 2) % BROADLEAF_PALETTE.length]);
      tmpColor.multiplyScalar(0.90 + rng() * 0.18);
      shInst.setColorAt(i, tmpColor);
    }
    shInst.instanceMatrix.needsUpdate = true;
    if (shInst.instanceColor) shInst.instanceColor.needsUpdate = true;
    group.add(shInst);
  }

  const renderedTrees = pineList.length + broadleafList.length + shrubList.length;
  const distCx = districtData.centroid ? districtData.centroid[0] : 0;
  const distCz = districtData.centroid ? districtData.centroid[1] : 0;

  function updateLod(targetPos) {
    bldgRig.updateLod(targetPos);
    if (!targetPos || !treeMeshes.length) return;
    const dist = Math.hypot(distCx - targetPos.x, distCz - targetPos.z);
    const castTreeShadow = dist <= (isBaturraden ? 5500 : 3200);
    for (let i = 0; i < treeMeshes.length; i++) {
      treeMeshes[i].castShadow = castTreeShadow;
    }
  }

  function setNightGlow(intensity) {
    bldgRig.setNightGlow(intensity);
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode] || PALETTE.ilustrasi;
    const ilus = nextMode === 'ilustrasi';
    bldgRig.applyMode(nextMode);
    sidewalkMat.color.set(p.sidewalk);
    majorAsphaltMat.color.set(textures?.asphalt ? (ilus ? '#c6cbd0' : '#aeb4ba') : p.roadPrimary);
    localAsphaltMat.color.set(textures?.asphalt ? (ilus ? '#dfe3e7' : '#c4c9ce') : p.roadResidential);
    embMat.color.set(p.embankment);
    if (!textures?.riverWater) rivMat.color.set(p.water);
    ballastMat.color.set(p.railBallast);
    railTrackMat.color.set(p.rail);
    if (trunkMat) trunkMat.color.set(p.treeTrunk);
  }

  return {
    group,
    renderedBuildings: bldgRig.renderedBuildings,
    renderedTrees,
    updateLod,
    setNightGlow,
    applyMode,
  };
}

// Backwards-compatible export alias
export const buildDistrictGroup = buildDistrictLayer;
