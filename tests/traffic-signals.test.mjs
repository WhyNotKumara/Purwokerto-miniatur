import test from 'node:test';
import assert from 'node:assert/strict';
import { signalPhase, createSignalQueues } from '../src/core/traffic-signals.js';

test('opposing phases allow clearance and queues stop behind the paint in both directions', () => {
  assert.deepEqual([0, 16, 19, 20, 40].map(t => signalPhase(t, true)), ['green', 'amber', 'red', 'red', 'green']);
  for (let t = 0; t < 40; t++) assert.ok([true, false].some(axis => signalPhase(t, axis) === 'red'));
  for (const dir of [1, -1]) {
    const poly = { pts: [[0, 0], [200, 0]], cum: [0, 200], totalLen: 200 };
    const cars = [40, 60].map(d => ({ poly, dir, dist0: 100 - dir * d, speedMps: 12 }));
    const advance = createSignalQueues([[cars, 2]], [{ x: 100, z: 0, tx: dir, tz: 0, firstAxis: false }]);
    for (let i = 0; i < 200; i++) advance(i / 10);
    assert.ok(Math.abs(cars[0].distance - (100 - dir * 2.6)) < 0.001);
    assert.ok(dir * (cars[0].distance - cars[1].distance) >= 5.49);
    for (let i = 200; i <= 230; i++) advance(i / 10);
    assert.ok(cars.every(car => dir * (car.distance - 100) > 0));
  }
});

test('Dukuhwaluh queues match the painted lines, opposite lights and night lighting', async t => {
  const { Matrix4 } = await import('three');
  const { readFileSync } = await import('node:fs');
  const { umpApproaches } = await import('../src/core/road-profile.js');
  const { buildUmpJunction } = await import('../src/world/district-builder.js');
  const { buildPilotStreetscape } = await import('../src/world/pilot-streetscape.js');
  const world = JSON.parse(readFileSync('public/data/world-index.json'));
  const district = JSON.parse(readFileSync('public/data/districts/dukuhwaluh.json'));
  const roads = district.roads.concat(umpApproaches(world.spine.roads));
  const sampler = { getTerrainHeight: () => 90 };
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
  t.after(() => { delete globalThis.document; });
  const junction = buildUmpJunction(roads, sampler);
  const traffic = buildPilotStreetscape([{ p: [0, 0, 300, 0] }], [], sampler, [], 1, roads);
  const pools = traffic.group.getObjectByName('pju-road-light');
  traffic.setDuskGlow(1);
  assert.ok(pools.visible && pools.material.opacity > 0);
  const light = new Matrix4();
  pools.getMatrixAt(0, light);
  assert.ok(Math.hypot(light.elements[8], light.elements[10]) >= 4, "light must spread across the road");
  traffic.setDuskGlow(0);
  assert.equal(pools.visible, false);
  const cars = traffic.group.getObjectByName('vehicles-cars');
  const matrix = new Matrix4();
  for (const second of [15, 35]) {
    for (let i = (second === 15 ? 0 : 151); i <= second * 10; i++) traffic.updateVehicles(i / 10);
    junction.userData.updateSignals(second);
    let red = 0;
    for (const pole of junction.getObjectsByProperty('name', 'apill')) {
      const lit = pole.children.filter(m => m.material.emissiveIntensity > 1);
      assert.equal(lit.length, 1);
      if (lit[0].position.y < 4.5) continue;
      red++;
      const dx = Math.sin(pole.rotation.y), dz = Math.cos(pole.rotation.y);
      let stopped = false;
      for (let i = 0; i < cars.count; i++) {
        cars.getMatrixAt(i, matrix);
        const x = matrix.elements[12] - 3910, z = matrix.elements[14] + 1194.5;
        if (Math.abs(x * dx + z * dz - 14.3) < 0.05 && Math.abs(z * dx - x * dz - 1.7) < 0.05) stopped = true;
      }
      assert.ok(stopped, 'car should be waiting before each red approach');
    }
    assert.equal(red, 2);
  }
});
