import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Vector3 } from 'three';
import north from '../public/data/districts/purwokerto-utara.json' with { type: 'json' };
import shapes from '../public/data/bespoke-shapes.json' with { type: 'json' };
import { buildOuterLandmarks, buildUinSaizuPurwokerto, buildUnsoedGrendeng } from '../src/world/landmarks/outer-landmarks.js';

const sampler = { getTerrainHeight: (x, z) => 80 + (x + z) / 100 };
const unsoed = buildUnsoedGrendeng(north, sampler, {});

test('PKM and Fapet face across Jl. Soeparno, and the guardhouse rests on its own lot', () => {
  const pkm = unsoed.getObjectByName('unsoed-board-pkm');
  const fapet = unsoed.getObjectByName('unsoed-board-fapet');
  const normal = pkm.getWorldDirection(new Vector3());
  assert.ok(normal.x > 0.9);
  assert.ok(normal.dot(fapet.getWorldDirection(new Vector3())) < -0.999);
  const guard = unsoed.getObjectByName('graha-widyatama-guardhouse');
  assert.equal(guard.position.y, sampler.getTerrainHeight(guard.position.x, guard.position.z));
});

test('campus glazing clears the solid facade at both campuses', () => {
  const uin = buildUinSaizuPurwokerto(north, sampler, {});
  for (const building of [unsoed.getObjectByName('landmark-fisip-rear'), uin.getObjectByName('uin-saizu-rektorat')]) {
    const [wall, glass] = building.children;
    const facade = new Box3().setFromObject(wall);
    const glazing = new Box3().setFromObject(glass);
    assert.ok(glazing.min.x < facade.min.x && glazing.max.x > facade.max.x);
  }
});

test('two batches outline the UMP fountain with 48 kerb stones', () => {
  const basin = buildOuterLandmarks(shapes, sampler).group.getObjectByName('kolam-serbaguna-ump');
  const curbs = basin.getObjectsByProperty('name', 'kerb-kolam-ump');
  assert.deepEqual(curbs.map(mesh => mesh.count), [24, 24]);
  assert.notEqual(curbs[0].material, curbs[1].material);
});
