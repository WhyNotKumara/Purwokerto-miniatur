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
  const { group, applyMode } = buildTerrainGroup(dem, { _activeBounds: bounds }, sampler);
  assert.equal(group.children.filter(mesh => mesh.material.map).length, 1);
  for (const mesh of group.children) {
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox.clone().translate(mesh.position);
    const box = [min.x, min.z, max.x, max.z];
    assert.ok(box.every((v, i) => Math.abs(v - bounds[i]) < 0.001), mesh.name);
  }
  const terrainMesh = group.getObjectByName('copernicus-terrain');
  const p = terrainMesh.geometry.attributes.position;
  assert.ok(Math.abs(p.getY(0) - sampler.getTerrainHeight(p.getX(0), p.getZ(0))) < 0.001);

  // Seamless procedural bump map must be attached and tuned per visual mode
  const mat = terrainMesh.material;
  assert.ok(mat.bumpMap, 'expected procedural bumpMap on terrain material');
  assert.ok(mat.bumpScale > 0, 'expected positive bumpScale');
  const ilusScale = mat.bumpScale;
  applyMode('realism');
  assert.ok(mat.bumpScale > ilusScale, 'realism mode should sharpen terrain bump relief');
  applyMode('ilustrasi');
  assert.equal(mat.bumpScale, ilusScale);
});

test('baked lowland plain terrain avoids flat neon green dominance', (t) => {
  const captured = [];
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData(img) { captured.push(img); },
    drawImage() {}, fillRect() {}, createPattern() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { delete globalThis.document; });

  const bounds = [-5011, -4854.2, 4833.9, 6222.2];
  const sampler = createTerrainSampler(dem);
  buildTerrainGroup(dem, { _activeBounds: bounds }, sampler);
  const baseImg = captured.find((img) => img.width === 1024);
  assert.ok(baseImg, 'expected 1024x1024 baked base image');
  // Sample center lowland urban plain (512, 512)
  let sumDiff = 0;
  let count = 0;
  for (let y = 480; y < 544; y += 8) {
    for (let x = 480; x < 544; x += 8) {
      const i = (y * 1024 + x) * 4;
      sumDiff += baseImg.data[i + 1] - baseImg.data[i]; // g - r
      count++;
    }
  }
  const avgGreenExcess = sumDiff / count;
  assert.ok(avgGreenExcess < 24, `expected naturalized ground (g-r < 24), got ${avgGreenExcess.toFixed(1)}`);
});
