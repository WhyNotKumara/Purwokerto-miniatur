import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDistrictChunks } from '../src/world/building-kit.js';

test('3-tier building LOD hydrates on demand, evicts distant/overview chunks, and preserves far proxies', () => {
  const buildings = [
    { id: 'house', cx: 5, cz: 5, r: [0, 0, 10, 0, 10, 10, 0, 10] },
    { id: 'w867542264', cx: 40, cz: 40, r: [30, 30, 50, 30, 50, 50, 30, 50] },
  ];
  const textures = {
    wallResNeutral: null, wallCommNeutral: null, wallCivicNeutral: null,
    roofTileNeutral: null, roofRibNeutral: null, roofDeckNeutral: null,
    grass: null,
  };
  const rig = buildDistrictChunks({ buildings }, { getTerrainHeight: () => 0 }, textures);
  assert.equal(rig.renderedBuildings, 2);
  const chunk = rig.chunks[0];
  assert.ok(chunk.farMesh);
  assert.equal(chunk.farMesh.parent, chunk.group);
  assert.equal(chunk.farMesh.castShadow, false);
  assert.equal(chunk.farMesh.receiveShadow, true);

  // Lazy boot: farMesh visible immediately, detailed meshes NOT yet hydrated
  assert.equal(chunk.detailHydrated, false);
  assert.equal(chunk.farMesh.visible, true);
  assert.equal(chunk.detailMeshes.length, 0);
  assert.equal(chunk.turfMeshes.length, 1);
  assert.equal(chunk.farMesh.geometry.getAttribute('position').count, 12);
  assert.equal(chunk.farMesh.geometry.index.count, 30);

  // Tier 0 (Close): hydrates detailed meshes & windowRelief, hides farMesh
  const target = { x: 5, z: 5 };
  rig.updateLod(target, true);
  assert.equal(chunk.detailHydrated, true);
  const bldgMeshes = chunk.detailMeshes;
  const turfMeshes = chunk.turfMeshes;
  assert.ok(bldgMeshes.length >= 2);
  const detail = chunk.windowRelief;
  assert.ok(detail);
  assert.equal(chunk.farMesh.visible, false);
  for (const mesh of chunk.meshes) {
    assert.ok(mesh.visible && mesh.parent === chunk.group);
  }
  // Identical call preserves windowRelief instance
  rig.updateLod(target, true);
  assert.equal(chunk.windowRelief, detail);

  // Tier 1 (Mid, dist ~1000 m): detailed meshes visible, windowRelief null, farMesh hidden
  rig.updateLod({ x: chunk.cx + 1000, z: chunk.cz }, true);
  assert.equal(chunk.detailHydrated, true);
  assert.equal(chunk.windowRelief, null);
  assert.equal(detail.parent, null);
  assert.equal(chunk.farMesh.visible, false);
  for (const mesh of chunk.meshes) {
    assert.ok(mesh.visible && mesh.parent === chunk.group);
  }

  // Hysteresis zone (between 1850 m and 2400 m): keeps detail hydrated but hidden, shows farMesh
  rig.updateLod({ x: chunk.cx + 2100, z: chunk.cz }, true);
  assert.equal(chunk.detailHydrated, true);
  assert.equal(chunk.farMesh.visible, true);
  for (const mesh of bldgMeshes) assert.equal(mesh.visible, false);
  for (const mesh of turfMeshes) assert.equal(mesh.visible, true);

  // Tier 2 (Overview): evicts detailed meshes cleanly, keeps farMesh & turf pad visible
  rig.updateLod(target, false);
  assert.equal(chunk.detailHydrated, false);
  assert.equal(chunk.detailMeshes.length, 0);
  assert.equal(chunk.windowRelief, null);
  assert.equal(chunk.farMesh.visible, true);
  for (const mesh of turfMeshes) assert.equal(mesh.visible, true);
  assert.ok(rig.coldStore.getStats().totalEvictions >= 1);

  // Re-hydrate at Close
  rig.updateLod(target, true);
  assert.equal(chunk.detailHydrated, true);
  assert.ok(chunk.windowRelief);
  assert.equal(chunk.farMesh.visible, false);
  for (const mesh of chunk.meshes) assert.ok(mesh.visible);

  // Far eviction (> 2400 m with showFacadeDetail = true)
  rig.updateLod({ x: chunk.cx + 2600, z: chunk.cz }, true);
  assert.equal(chunk.detailHydrated, false);
  assert.equal(chunk.farMesh.visible, true);
  assert.equal(chunk.windowRelief, null);
  for (const mesh of turfMeshes) assert.equal(mesh.visible, true);
});
