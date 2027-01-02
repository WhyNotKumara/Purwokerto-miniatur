import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { pointInFlatRing } from '../src/core/math.js';
import {
  buildDistrictLayer,
  buildSpatialExclusionGrid,
  getBroadleafCanopyFarVariants,
  getBroadleafCanopyVariants,
} from '../src/world/district-builder.js';

const FLAT_SAMPLER = {
  bounds: [-5000, -5000, 5000, 5000],
  getTerrainHeight: () => 100,
  sampleElevationM: () => 80,
};

const EMPTY_TEXTURES = {
  wallResNeutral: null, wallCommNeutral: null, wallCivicNeutral: null,
  roofTileNeutral: null, roofRibNeutral: null, roofDeckNeutral: null,
};

function triCount(geometry) {
  return geometry.index
    ? geometry.index.count / 3
    : geometry.attributes.position.count / 3;
}

function makeSyntheticDistrict() {
  // Large 2.6 km x 2.6 km synthetic district with parks across 2+ spatial cells
  // so we get multiple 1 km canopy, trunk, and shrub chunks.
  const boundary = [[-1300, -1300, 1300, -1300, 1300, 1300, -1300, 1300]];
  const landPolys = [
    { t: 'park', a: 60000, r: [-1200, -1200, -900, -1200, -900, -900, -1200, -900] },
    { t: 'park', a: 60000, r: [900, 900, 1200, 900, 1200, 1200, 900, 1200] },
  ];
  const buildings = [
    { id: 'b1', cx: -1050, cz: -1050, r: [-1070, -1070, -1030, -1070, -1030, -1030, -1070, -1030] },
    { id: 'b2', cx: 1050, cz: 1050, r: [1030, 1030, 1070, 1030, 1070, 1070, 1030, 1070] },
    { id: 'b3', cx: 0, cz: 0, r: [-25, -15, 25, -15, 25, 15, -25, 15] },
  ];
  const roads = [
    { id: 'r1', c: 'primary', w: 8, p: [-1250, -1000, 1250, -1000] },
    { id: 'r2', c: 'secondary', w: 6, p: [1000, -1250, 1000, 1250] },
  ];
  return { slug: 'synthetic-lod-test', centroid: [0, 0], boundary, landPolys, buildings, roads, waterways: [], rails: [] };
}

test('broadleaf canopy far variants cut triangles by ~7-8x while preserving crown bounds and vertex colors', () => {
  const near = getBroadleafCanopyVariants();
  const far = getBroadleafCanopyFarVariants();
  assert.equal(near.length, 3);
  assert.equal(far.length, 3);

  for (let v = 0; v < 3; v++) {
    const nearTris = triCount(near[v]);
    const farTris = triCount(far[v]);
    assert.ok(nearTris >= 300, `variant ${v} near tris should be >= 300, got ${nearTris}`);
    assert.ok(farTris <= 80, `variant ${v} far tris should be <= 80, got ${farTris}`);
    assert.ok(far[v].attributes.color, `variant ${v} far should have vertex color AO`);
    assert.ok(far[v].boundingBox, `variant ${v} far should have boundingBox`);
    assert.ok(near[v].boundingBox, `variant ${v} near should have boundingBox`);

    // Height range should closely match near silhouette
    const nearH = near[v].boundingBox.max.y - near[v].boundingBox.min.y;
    const farH = far[v].boundingBox.max.y - far[v].boundingBox.min.y;
    assert.ok(Math.abs(farH - nearH) < 1.5, `variant ${v} height mismatch: near=${nearH.toFixed(2)}, far=${farH.toFixed(2)}`);
  }
});

test('canopy geometry swaps LOD cleanly and trunk/shrub 1km chunks cull by distance and overview', () => {
  const nearSet = new Set(getBroadleafCanopyVariants());
  const farSet = new Set(getBroadleafCanopyFarVariants());
  const rig = buildDistrictLayer(makeSyntheticDistrict(), FLAT_SAMPLER, EMPTY_TEXTURES, 'ilustrasi');

  const canopyMeshes = rig.group.children.filter((c) => c.name.startsWith('trees-canopy-'));
  const trunkMeshes = rig.group.children.filter((c) => c.name.startsWith('trees-trunks-'));
  const shrubMeshes = rig.group.children.filter((c) => c.name.startsWith('trees-shrubs-'));

  assert.ok(canopyMeshes.length >= 2, 'expected multiple canopy chunks');
  assert.ok(trunkMeshes.length >= 2, 'expected trunks partitioned into multiple 1km chunks');
  assert.ok(shrubMeshes.length >= 2, 'expected shrubs partitioned into multiple 1km chunks');

  const mat = new Matrix4();
  const meshCenter = (mesh) => {
    let sx = 0; let sz = 0;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat);
      sx += mat.elements[12];
      sz += mat.elements[14];
    }
    return new Vector3(sx / mesh.count, 0, sz / mesh.count);
  };

  const nearCanopy = canopyMeshes.find((m) => meshCenter(m).x < -500);
  const farCanopy = canopyMeshes.find((m) => meshCenter(m).x > 500);
  const nearTrunk = trunkMeshes.find((m) => meshCenter(m).x < -500);
  const farTrunk = trunkMeshes.find((m) => meshCenter(m).x > 500);
  const nearShrub = shrubMeshes.find((m) => meshCenter(m).x < -500);
  const farShrub = shrubMeshes.find((m) => meshCenter(m).x > 500);
  assert.ok(nearCanopy && farCanopy && nearTrunk && farTrunk && nearShrub && farShrub);

  const nearPos = meshCenter(nearCanopy);

  const baseGeo = (mesh) => mesh.geometry.userData?._sharedBase ?? mesh.geometry;

  // Close-up focused on SW park
  rig.updateLod(nearPos, true);
  assert.ok(nearSet.has(baseGeo(nearCanopy)), 'near canopy should use near geometry');
  assert.equal(nearCanopy.castShadow, true);
  assert.equal(nearCanopy.visible, true);
  assert.ok(nearCanopy.boundingSphere && nearCanopy.boundingSphere.radius > 0);
  const stableSphere = nearCanopy.boundingSphere;

  assert.ok(farSet.has(baseGeo(farCanopy)), 'far canopy (>1150m) should swap to far geometry');
  assert.equal(farCanopy.castShadow, false, 'far canopy (>1650m) should disable castShadow');
  assert.equal(farCanopy.visible, true, 'far canopy should stay visible for lush city greenery');

  assert.equal(nearTrunk.visible, true, 'near trunk chunk should be visible');
  assert.equal(nearShrub.visible, true, 'near shrub chunk should be visible');
  assert.equal(farTrunk.visible, false, 'far trunk chunk (>1250m) should be hidden');
  assert.equal(farShrub.visible, false, 'far shrub chunk (>1250m) should be hidden');

  // Repeating updateLod at same tier must NOT replace/null boundingSphere
  rig.updateLod(nearPos, true);
  assert.equal(nearCanopy.boundingSphere, stableSphere);

  // Mid-range shadow band: 1150 < dist <= 1650 -> far geometry, castShadow = true
  const midPos = new Vector3(nearPos.x + 1400, 0, nearPos.z);
  rig.updateLod(midPos, true);
  assert.ok(farSet.has(baseGeo(nearCanopy)), 'mid canopy (1400m) should use far geometry');
  assert.equal(nearCanopy.castShadow, true, 'mid canopy (1400m <= 1650m) should still cast shadow');

  // Overview mode: all canopies stay visible with far geometry and no shadows; all trunks/shrubs hidden
  rig.updateLod(nearPos, false);
  for (const m of canopyMeshes) {
    assert.ok(farSet.has(baseGeo(m)), 'overview canopy must use far geometry');
    assert.equal(m.castShadow, false, 'overview canopy must disable castShadow');
    assert.equal(m.visible, true, 'overview canopy must remain visible');
  }
  for (const m of [...trunkMeshes, ...shrubMeshes]) {
    assert.equal(m.visible, false, 'overview trunks/shrubs must be hidden');
  }

  // Null target with overview also switches to far & hides detail chunks
  rig.updateLod(nearPos, true);
  rig.updateLod(null, false);
  for (const m of canopyMeshes) assert.ok(farSet.has(baseGeo(m)));
  for (const m of [...trunkMeshes, ...shrubMeshes]) assert.equal(m.visible, false);
});

test('exclusion grid enforces tighter 2.6m building setback and 2.2m road clearance', () => {
  const district = {
    buildings: [{ id: 'b', r: [0, 0, 20, 0, 20, 20, 0, 20] }],
    roads: [{ id: 'r', w: 6, p: [100, 0, 100, 100] }],
    waterways: [],
    rails: [],
  };
  const isBlocked = buildSpatialExclusionGrid(district, 4);

  // Inside building & within 2.6 m setback
  assert.equal(isBlocked(10, 10), true);
  assert.equal(isBlocked(-2.5, 10), true);
  assert.equal(isBlocked(22.5, 10), true);
  // Well outside building
  assert.equal(isBlocked(-12, 10), false);

  // Road half-width = 6 * 0.5 + 2.2 = 5.2 m
  assert.equal(isBlocked(100, 50), true);
  assert.equal(isBlocked(105.0, 50), true);
  assert.equal(isBlocked(95.0, 50), true);
  // Well outside road
  assert.equal(isBlocked(116, 50), false);
});

test('no generated tree center falls inside any building footprint polygon (synthetic & dukuhwaluh)', () => {
  const mat = new Matrix4();
  const checkDistrict = (district, sampler) => {
    const rig = buildDistrictLayer(district, sampler, EMPTY_TEXTURES, 'ilustrasi');
    const trunkMeshes = rig.group.children.filter((c) => c.name.startsWith('trees-trunks-'));
    const shrubMeshes = rig.group.children.filter((c) => c.name.startsWith('trees-shrubs-'));
    const buildings = district.buildings || [];

    // Precompute building bboxes for fast rejection before pointInFlatRing
    const bBoxes = buildings
      .filter((b) => b.r && b.r.length >= 6)
      .map((b) => {
        let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
        for (let k = 0; k < b.r.length; k += 2) {
          if (b.r[k] < minX) minX = b.r[k];
          if (b.r[k] > maxX) maxX = b.r[k];
          if (b.r[k + 1] < minZ) minZ = b.r[k + 1];
          if (b.r[k + 1] > maxZ) maxZ = b.r[k + 1];
        }
        return { r: b.r, minX, maxX, minZ, maxZ };
      });

    let checked = 0;
    for (const mesh of [...trunkMeshes, ...shrubMeshes]) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, mat);
        const x = mat.elements[12];
        const z = mat.elements[14];
        checked++;
        for (let j = 0; j < bBoxes.length; j++) {
          const bb = bBoxes[j];
          if (x < bb.minX || x > bb.maxX || z < bb.minZ || z > bb.maxZ) continue;
          assert.equal(pointInFlatRing(x, z, bb.r), false, `${district.slug}: tree/shrub at (${x.toFixed(1)}, ${z.toFixed(1)}) inside building`);
        }
      }
    }
    assert.ok(checked > 0, `${district.slug}: expected generated trees/shrubs`);
  };

  checkDistrict(makeSyntheticDistrict(), FLAT_SAMPLER);

  const dukuh = JSON.parse(fs.readFileSync('public/data/districts/dukuhwaluh.json', 'utf8'));
  const dukuhSampler = {
    bounds: [0, -5000, 10000, 5000],
    getTerrainHeight: () => 90,
    sampleElevationM: () => 90,
  };
  checkDistrict(dukuh, dukuhSampler);
});
