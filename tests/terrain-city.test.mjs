import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTerrainGroup } from '../src/world/terrain-engine.js';
import { createTerrainSampler } from '../src/core/terrain-sampler.js';
import dem from '../public/data/terrain-dem.json' with { type: 'json' };

test('city ground and plinth share the cropped bounds and original DEM height', (t) => {
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {}, drawImage() {}, fillRect() {}, createPattern() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });

  const bounds = [-5011, -4854.2, 4833.9, 6222.2];
  const sampler = createTerrainSampler(dem);
  const { group } = buildTerrainGroup(dem, { _activeBounds: bounds }, sampler);
  assert.equal(group.children.filter(mesh => mesh.material.map).length, 1);
  for (const mesh of group.children) {
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox.clone().translate(mesh.position);
    const box = [min.x, min.z, max.x, max.z];
    assert.ok(box.every((v, i) => Math.abs(v - bounds[i]) < 0.001), mesh.name);
  }
  const p = group.getObjectByName('copernicus-terrain').geometry.attributes.position;
  assert.ok(Math.abs(p.getY(0) - sampler.getTerrainHeight(p.getX(0), p.getZ(0))) < 0.001);
});
