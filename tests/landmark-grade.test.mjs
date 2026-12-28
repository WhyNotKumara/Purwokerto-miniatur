import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from 'three';
import { createTerrainSampler } from '../src/core/terrain-sampler.js';
import { buildAlunAlunLandmarks } from '../src/world/landmarks/alun-alun-landmarks.js';
import { buildPurwokertoBaratLandmarks } from '../src/world/landmarks/purwokerto-barat-landmarks.js';
import dem from '../public/data/terrain-dem.json' with { type: 'json' };
import shapes from '../public/data/bespoke-shapes.json' with { type: 'json' };

const sampler = createTerrainSampler(dem);

test('landmark platforms clear the DEM and the flagpole approach stays above the lawn', () => {
  const { group } = buildAlunAlunLandmarks(shapes, sampler, {});
  for (const name of ['gor-satria', 'masjid-baitussalam', 'pendopo-si-panji', 'rita-supermall']) {
    const pad = group.getObjectByName('landmark-' + name).children[0];
    const top = new Box3().setFromObject(pad).max.y;
    const p = pad.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      assert.ok(top > sampler.getTerrainHeight(p.getX(i) + pad.position.x, p.getZ(i) + pad.position.z), name);
    }
  }
  const plaza = group.getObjectByName('landmark-alun-alun-purwokerto');
  const lawn = new Box3().setFromObject(plaza.children[1]);
  const tactile = plaza.children.find(m => m.geometry?.parameters?.depth === 0.42 && m.geometry.parameters.width === 23);
  assert.ok(new Box3().setFromObject(tactile).min.y > lawn.max.y);
});

test('glazing facing Jalan Pemuda clears the station window frames', () => {
  const { group } = buildPurwokertoBaratLandmarks(shapes, {}, sampler, {});
  const station = group.getObjectByName('landmark-stasiun-purwokerto');
  const wing = station.children.find(m => m.position.x === -1372);
  const window = wing.children.find(m => m.geometry.parameters.depth === 3.4);
  const frame = wing.children.find(m => m.geometry.parameters.depth === 3.6 && m.position.z === window.position.z);
  assert.ok(window.position.x + window.geometry.parameters.width / 2 > frame.position.x + frame.geometry.parameters.width / 2);
});
