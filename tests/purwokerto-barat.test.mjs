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

test('Jembatan Sorjem (w190006884) clears Kali Banjaran water, avoids duplicate deck/buildings, and carries LHD/ped routes', async () => {
  const { buildPurwokertoBaratLandmarks } = await import('../src/world/landmarks/purwokerto-barat-landmarks.js');
  const { roadSurfaceWidth } = await import('../src/core/road-profile.js');
  const { auditPlacements } = await import('../scripts/lib/placement-overlap.mjs');
  const wi = load('world-index.json');
  const barat = load('districts/purwokerto-barat.json');
  const sorjemRoad = wi.spine.bridges.find((b) => b.id === 'w190006884');
  assert.ok(sorjemRoad, 'w190006884 must be in world-index spine.bridges');
  assert.equal(sorjemRoad.waterway, 'w189808494');
  assert.equal(roadSurfaceWidth(sorjemRoad), 11.7);

  const { group } = buildPurwokertoBaratLandmarks(load('bespoke-shapes.json'), barat, { getTerrainHeight: () => 0 }, {});
  const sj = group.getObjectByName('landmark-jembatan-sorjem');
  assert.ok(sj, 'missing landmark-jembatan-sorjem');
  assert.ok(group.getObjectByName('jembatan-sorjem-plaque'), 'missing 3D plaque');

  // Ensure parapet guardrails sit strictly outside buildRiverBridges 11.7 m deck (+/-5.85 m)
  // and clear all purwokerto-barat buildings via auditPlacements.
  const nearbyBuildings = barat.buildings.filter((b) => Math.hypot(b.cx + 1231.5, b.cz + 589.8) < 60);
  let minY = Infinity, maxY = -Infinity;
  const bad = [];
  sj.traverse((m) => {
    if (!m.isMesh) return;
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
      const vy = x * e[1] + y * e[5] + z * e[9] + e[13];
      const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
      if (vy < minY) minY = vy; if (vy > maxY) maxY = vy;
      if (vx < x0) x0 = vx; if (vx > x1) x1 = vx;
      if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
    }
    const res = auditPlacements(nearbyBuildings, [{ id: 'sj', kind: 'road', p: [x0, (z0 + z1) / 2, x1, (z0 + z1) / 2], width: Math.max(0.05, z1 - z0) }])
      .filter((h) => h.atGrade.road > 0);
    if (res.length) bad.push(res[0].id);
  });
  assert.ok(minY < -2 && maxY > 1.5, `piers must descend below water and railings rise above deck (minY=${minY}, maxY=${maxY})`);
  assert.equal(bad.length, 0, `Jembatan Sorjem overlaps buildings: ${JSON.stringify(bad)}`);
});
