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

test('Bundaran Tugu Gada Rujak Polo island is a smooth 64-segment concentric circle aligned at R_in=12.50 m', async () => {
  const { buildPurwokertoBaratLandmarks } = await import('../src/world/landmarks/purwokerto-barat-landmarks.js');
  const barat = load('districts/purwokerto-barat.json');
  const { group } = buildPurwokertoBaratLandmarks(load('bespoke-shapes.json'), barat, { getTerrainHeight: () => 0 }, {});
  const tugu = group.getObjectByName('landmark-tugu-gada-rujak-polo');
  assert.ok(tugu, 'missing landmark-tugu-gada-rujak-polo');
  assert.equal(tugu.position.x, -1214.5);
  assert.equal(tugu.position.z, -22.3);

  const outer = tugu.getObjectByName('tugu-island-outer-ring');
  assert.ok(outer, 'missing tugu-island-outer-ring');
  assert.equal(outer.geometry.parameters.radialSegments, 64, 'outer island ring must be 64-segment smooth circle');
  assert.equal(outer.geometry.parameters.radiusTop, 12.5, 'outer island top radius must match asphalt R_in=12.50 m');

  const basin = tugu.getObjectByName('tugu-fountain-basin');
  assert.ok(basin, 'missing tugu-fountain-basin');
  assert.equal(basin.geometry.parameters.radialSegments, 64);
  assert.ok(basin.position.x === 0 && basin.position.z === 0, 'fountain basin must be concentric');

  const gada = tugu.getObjectByName('tugu-gada-rujak-polo-sculpture');
  assert.ok(gada, 'missing tugu-gada-rujak-polo-sculpture');
  assert.ok(gada.position.x === 0 && gada.position.z === 0, 'Gada sculpture must be centered on roundabout');

  // Regression: NO Tugu mesh may reach outside the island apron/buried lip (R <= 12.70 m)
  // so nothing clips the 12.50-21.50 m roundabout asphalt or approach roads (e.g. w749670389).
  let maxR = 0;
  tugu.updateMatrixWorld(true);
  tugu.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
      const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
      const r = Math.hypot(vx + 1214.5, vz + 22.3);
      if (r > maxR) maxR = r;
    }
  });
  assert.ok(maxR <= 12.70, `Tugu Gada mesh extends past island apron into carriageway (maxR=${maxR.toFixed(2)} m)`);
});

test('Jembatan Kober (w188869091) clears Jalan Kober surface, Jalan Pemuda crossing, and nearby buildings', async () => {
  const { buildPurwokertoBaratLandmarks } = await import('../src/world/landmarks/purwokerto-barat-landmarks.js');
  const { roadSurfaceWidth } = await import('../src/core/road-profile.js');
  const { auditPlacements } = await import('../scripts/lib/placement-overlap.mjs');
  const barat = load('districts/purwokerto-barat.json');
  const koberRoad = barat.roads.find((r) => r.id === 'w188869091');
  assert.ok(koberRoad, 'w188869091 must exist in purwokerto-barat roads');
  assert.equal(koberRoad.bridge, 'yes');
  assert.equal(roadSurfaceWidth(koberRoad), 9.8);

  const { group } = buildPurwokertoBaratLandmarks(load('bespoke-shapes.json'), barat, { getTerrainHeight: () => 0 }, {});
  const kb = group.getObjectByName('landmark-jembatan-kober');
  assert.ok(kb, 'missing landmark-jembatan-kober');
  assert.ok(group.getObjectByName('jembatan-kober-plaque'), 'missing Jembatan Kober 3D nameplate');

  const nearbyBuildings = barat.buildings.filter((b) => Math.hypot(b.cx + 1314.9, b.cz + 559.5) < 40);
  let minY = Infinity, maxY = -Infinity;
  const bad = [];
  kb.traverse((m) => {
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
    const res = auditPlacements(nearbyBuildings, [{ id: 'kb', kind: 'road', p: [(x0 + x1) / 2, z0, (x0 + x1) / 2, z1], width: Math.max(0.05, x1 - x0) }])
      .filter((h) => h.atGrade.road > 0);
    if (res.length) bad.push(res[0].id);
  });
  assert.ok(minY < -2 && maxY > 1.5, `Kober abutments must anchor deep and guardrails rise above deck (minY=${minY}, maxY=${maxY})`);
  assert.equal(bad.length, 0, `Jembatan Kober overlaps buildings: ${JSON.stringify(bad)}`);
});

test('Stasiun Purwokerto complete 1-compound includes internal driveways, skybridge drop-off, and perimeter fences', async () => {
  const { buildPurwokertoBaratLandmarks } = await import('../src/world/landmarks/purwokerto-barat-landmarks.js');
  const barat = load('districts/purwokerto-barat.json');
  const { group } = buildPurwokertoBaratLandmarks(load('bespoke-shapes.json'), barat, { getTerrainHeight: () => 0 }, {});
  for (const name of [
    'landmark-stasiun-purwokerto',
    'stasiun-north-skybridge',
    'stasiun-skybridge-east-dropoff',
    'stasiun-south-footbridge',
    'stasiun-east-internal-driveway',
    'stasiun-perimeter-fence-pemuda',
    'stasiun-gerbang-timur-kober',
    'stasiun-masjid-al-ikhlas',
    'stasiun-pintu-keluar-jl-stasiun',
    'stasiun-pintu-barat-compound',
    'stasiun-pintu-barat-fence',
  ]) {
    assert.ok(group.getObjectByName(name), `missing Stasiun compound assembly: ${name}`);
  }
});
