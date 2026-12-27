import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pointInFlatRing } from '../src/core/math.js';

const load = (file) => JSON.parse(fs.readFileSync(new URL(`../public/data/${file}`, import.meta.url)));

test('both active underpass lanes, vehicles and railway deck share the excavated profile', async () => {
  const { getUnderpassTrenchDepth, buildUnderpassTerrainCuts, UNDERPASS_ROAD_IDS, UNDERPASS_LEVELS } =
    await import('../src/core/underpass-jenderal-soedirman.js');
  const west = load('districts/purwokerto-barat.json');
  const tunnels = west.roads.filter((road) => UNDERPASS_ROAD_IDS.has(road.id) && road.underground);
  assert.deepEqual(tunnels.map(({ id }) => id).sort(), ['w749670387', 'w749670388']);
  const cuts = buildUnderpassTerrainCuts().map((ring) => ring.flatMap(([x, , z]) => [x, z]));
  for (const { p } of tunnels) {
    const x = (p[0] + p.at(-2)) / 2;
    const z = (p[1] + p.at(-1)) / 2;
    assert.ok(cuts.some((ring) => pointInFlatRing(x, z, ring)), 'terrain must be open above each carriageway');
    const depth = getUnderpassTrenchDepth(x, z);
    assert.equal(depth, 6);
    const roadY = -depth + UNDERPASS_LEVELS.roadLift;
    const vehicleY = -depth + UNDERPASS_LEVELS.vehicleLift;
    assert.ok(vehicleY >= roadY && vehicleY - roadY < 0.1, 'wheels stay on the road');
    assert.ok(UNDERPASS_LEVELS.deckTop - UNDERPASS_LEVELS.deckThickness - roadY >= 4.2);
    assert.ok(UNDERPASS_LEVELS.railLift > UNDERPASS_LEVELS.deckTop);
  }
});

test('both approach ramps connect to grade and leave neighboring properties above ground', async () => {
  const { getUnderpassTrenchDepth } = await import('../src/core/underpass-jenderal-soedirman.js');
  assert.equal(getUnderpassTrenchDepth(-1244.6, 173.7), 0);
  assert.equal(getUnderpassTrenchDepth(-1363, 148), 0);
  assert.ok(getUnderpassTrenchDepth(-1281.5, 190.4) > 2);
  assert.ok(getUnderpassTrenchDepth(-1345.2, 179.8) > 2);
  assert.equal(getUnderpassTrenchDepth(-1318.3, 220), 0);
});

test('underpass portal, emblems and 4.2 m gantries match photo evidence', async () => {
  const src = fs.readFileSync(new URL('../src/world/landmarks/purwokerto-barat-landmarks.js', import.meta.url), 'utf8');
  assert.ok(src.includes("'UNDERPASS JENDERAL SOEDIRMAN PURWOKERTO'"), 'full orange portal name');
  assert.ok(src.includes('underpass-portal-emblem'), 'three portal emblems');
  assert.ok(src.includes('underpass-height-gantry-4-2m'), 'height gantries on both approaches');
  assert.ok(src.includes('underpass-height-sign-4-2m'), 'round 4.2 m sign');
  const { underpassDepthAtArcS, UNDERPASS_EAST_PORTAL_S, UNDERPASS_WEST_PORTAL_S } =
    await import('../src/core/underpass-jenderal-soedirman.js');
  assert.equal(underpassDepthAtArcS(UNDERPASS_EAST_PORTAL_S), 6);
  assert.equal(underpassDepthAtArcS(UNDERPASS_WEST_PORTAL_S), 6);
});
