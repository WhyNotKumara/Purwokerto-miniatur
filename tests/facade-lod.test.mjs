import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDistrictChunks } from '../src/world/building-kit.js';

test('overview skips facade instances while the same walls and roofs stay visible', () => {
  const buildings = [{ id: 'house', cx: 5, cz: 5, r: [0, 0, 10, 0, 10, 10, 0, 10] }];
  const textures = {
    wallResNeutral: null, wallCommNeutral: null, wallCivicNeutral: null,
    roofTileNeutral: null, roofRibNeutral: null, roofDeckNeutral: null,
  };
  const rig = buildDistrictChunks({ buildings }, { getTerrainHeight: () => 0 }, textures);
  const chunk = rig.chunks[0];
  const target = { x: 5, z: 5 };
  rig.updateLod(target);
  const detail = chunk.windowRelief;
  assert.ok(detail);
  rig.updateLod(target);
  assert.equal(chunk.windowRelief, detail);
  rig.updateLod(target, false);
  assert.equal(chunk.windowRelief, null);
  assert.equal(detail.parent, null);
  assert.ok(chunk.meshes.length >= 2);
  for (const mesh of chunk.meshes) assert.ok(mesh.visible && mesh.parent === chunk.group);
  rig.updateLod(target, true);
  assert.ok(chunk.windowRelief);
  target.x = 3000;
  rig.updateLod(target);
  assert.equal(chunk.windowRelief, null);
});
