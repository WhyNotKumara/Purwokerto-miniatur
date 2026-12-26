import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const rectangle = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1];

test('placement measures the union of crossing strips without counting junctions twice', async () => {
  const { overlapArea } = await import('../scripts/lib/placement-overlap.mjs');
  assert.equal(overlapArea(rectangle(0, 0, 10, 10), [
    rectangle(-5, 2, 15, 6),
    rectangle(4, -5, 8, 15),
  ]), 64);
});

test('placement respects a concavity and gives boundary-only contact zero area', async () => {
  const { overlapArea } = await import('../scripts/lib/placement-overlap.mjs');
  const building = [0, 0, 9, 0, 9, 3, 3, 3, 3, 9, 0, 9];
  assert.equal(overlapArea(building, [rectangle(3, 3, 9, 9)]), 0);
  assert.equal(overlapArea(building, [rectangle(1, 1, 5, 5)]), 12);
  assert.equal(overlapArea(rectangle(0, 0, 8, 8), [[-2, 0, 8, 10, 8, 0]]), 46);
});

test('placement counts confirmed grade separation separately for roads, water and rail', async () => {
  const { auditPlacements } = await import('../scripts/lib/placement-overlap.mjs');
  const path = [-5, 5, 15, 5];
  const [row] = auditPlacements([{ id: 'building', r: rectangle(0, 0, 10, 10) }], [
    { id: 'road', kind: 'road', p: path, width: 4 },
    { id: 'tunnel', kind: 'road', p: path, width: 8, underground: true },
    { id: 'river', kind: 'water', p: path, width: 3 },
    { id: 'rail-bridge', kind: 'rail', p: path, width: 5, bridge: 'yes' },
  ]);
  assert.deepEqual(row.atGrade, { road: 40, water: 30, rail: 0 });
  assert.deepEqual(row.separated, { road: 80, water: 0, rail: 50 });
  assert.deepEqual(row.hits.map(({ id }) => id), ['road', 'tunnel', 'river', 'rail-bridge']);
});

test('Masjid Baitussalam frontage clears the two-lane one-way Jalan Mesjid and both sidewalks', async () => {
  const { roadWidth, roadSurfaceWidth, mosqueApronRing } = await import('../src/core/road-profile.js');
  const { auditPlacements } = await import('../scripts/lib/placement-overlap.mjs');
  const load = (file) => JSON.parse(fs.readFileSync(new URL(`../public/data/${file}`, import.meta.url)));
  const mosque = load('bespoke-shapes.json').shapes.w193845415;
  const road = load('districts/purwokerto-timur.json').roads.find((r) => r.id === 'w188861358');
  const fit = mosqueApronRing(mosque.r);
  assert.equal(roadWidth(road), 6.5);
  assert.equal(roadSurfaceWidth(road), 9.7);
  assert.equal(Math.min(...fit.filter((_, i) => i % 2 === 0)), -604.5);
  assert.equal(auditPlacements([{ ...mosque, r: fit }], [
    { ...road, kind: 'road', width: roadSurfaceWidth(road) },
  ])[0].atGrade.road, 0);
});

test('road surface stays within its class instead of widening local streets and paths', async () => {
  const { roadSurfaceWidth } = await import('../src/core/road-profile.js');
  for (const [c, w] of [['residential', 4.5], ['service', 3], ['path', 2]]) {
    assert.equal(roadSurfaceWidth({ c, w }), w);
  }
});
