import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';

const atlas = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-timur.json', import.meta.url)));

test('Makam Ragasemangsang stays at the shared OSM junction and both lanes clear it', async () => {
  const { tombCenter, tombFootprint, roadsAroundMakam } = await import('../src/core/makam-ragasemangsang.js');
  const raga = atlas.roads.find(({ id }) => id === 'w189170975');
  const kabupaten = atlas.roads.find(({ id }) => id === 'w189196128');
  assert.deepEqual(tombCenter, kabupaten.p.slice(-2));
  assert.deepEqual(tombCenter, [-350.8, -14.4]);
  const arms = roadsAroundMakam(raga);
  const sideRoad = roadsAroundMakam(kabupaten);
  assert.equal(arms.length, 4);
  assert.deepEqual(arms[0].p.slice(0, 2), raga.p.slice(0, 2));
  assert.deepEqual(arms[3].p.slice(-2), raga.p.slice(-2));
  assert.deepEqual(arms[0].p.slice(-2), arms[1].p.slice(0, 2));
  assert.deepEqual(arms[0].p.slice(-2), arms[2].p.slice(0, 2));
  assert.deepEqual(arms[3].p.slice(0, 2), arms[1].p.slice(-2));
  assert.deepEqual(sideRoad[0].p.slice(-2), arms[1].p.slice(4, 6));
  const [hit] = auditPlacements([{ id: 'makam', r: tombFootprint }], [...arms, ...sideRoad].map((part) => ({
    ...part, kind: 'road', width: part.w + (part.junctionLane || part.c === 'residential' ? 0 : 3.2),
  })));
  assert.equal(hit.atGrade.road, 0);
});

test('Kranji wearing course overlaps the west approach while retaining the surveyed deck', async () => {
  const { bridgeSurfacePath } = await import('../src/core/road-profile.js');
  const bridge = atlas.roads.find(({ id }) => id === 'w189172332');
  const approach = atlas.roads.find(({ id }) => id === 'w774902101');
  assert.deepEqual(bridge.p.slice(-2), approach.p.slice(0, 2));
  const surface = bridgeSurfacePath(bridge);
  assert.deepEqual(surface.slice(0, -2), bridge.p);
  assert.ok(surface.at(-2) < -154.5 && surface.at(-1) < 178.9);
  assert.equal(bridgeSurfacePath(approach), approach.p);
});
