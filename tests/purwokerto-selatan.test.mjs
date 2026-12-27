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

test('Part 1 Alun-alun landmarks keep Apr 2026 assemblies and clear Jl. Masjid', async () => {
  const { buildAlunAlunLandmarks } = await import('../src/world/landmarks/alun-alun-landmarks.js');
  const { roadSurfaceWidth } = await import('../src/core/road-profile.js');
  const bespoke = JSON.parse(fs.readFileSync(new URL('../public/data/bespoke-shapes.json', import.meta.url)));
  const sampler = { getTerrainHeight: () => 0 };
  const { group: root } = buildAlunAlunLandmarks(bespoke, sampler, {});
  const byName = (name) => root.getObjectByName(name);
  assert.ok(byName('alun-dry-fountain-strip'));
  assert.ok(byName('masjid-courtyard-arched-canopy'));
  assert.ok(byName('pendopo-bulletin-canopy'));
  assert.ok(byName('pendopo-guardhouse'));
  const ritaSign = byName('rita-north-channel-sign');
  assert.ok(ritaSign);
  const signColors = new Set();
  ritaSign.traverse((o) => { if (o.isMesh) signColors.add('#' + o.material.color.getHexString()); });
  assert.ok(signColors.has('#c92824') && signColors.has('#1b6eb8'), `expected red RITA + blue SuperMall, got ${[...signColors]}`);
  assert.ok(byName('rita-rangka-belakang-belum-selesai'));
  const makam = byName('landmark-makam-ragasemangsang');
  assert.equal(makam.position.x, -350.8);
  assert.equal(makam.position.z, -14.4);
  const jlMasjid = atlas.roads.find((r) => r.id === 'w188861358');
  const canopy = byName('masjid-courtyard-arched-canopy');
  const westEdgeRoad = Math.min(...jlMasjid.p.filter((_, i) => i % 2 === 0)) - roadSurfaceWidth(jlMasjid) / 2;
  let canopyMaxX = -Infinity;
  canopy.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.updateWorldMatrix(true, false);
    obj.geometry.computeBoundingBox();
    const box = obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
    if (box.max.x > canopyMaxX) canopyMaxX = box.max.x;
  });
  assert.ok(canopyMaxX < westEdgeRoad, `canopy maxX ${canopyMaxX} must clear Jl. Masjid edge ${westEdgeRoad}`);
});
