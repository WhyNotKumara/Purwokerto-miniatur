import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import east from '../public/data/districts/purwokerto-timur.json' with { type: 'json' };
import { buildGatotSubrotoCorridor, GATOT_SUBROTO_UPGRADED_IDS } from '../src/world/landmarks/civic-corridor-landmarks.js';
import { roadSurfaceWidth } from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';
import { insetPolygonRing } from '../src/world/landmarks/alun-alun-landmarks.js';

test('Masjid 17 faces Abiyasa across Dr Angka and uses dedicated building footprints', () => {
  const group = buildGatotSubrotoCorridor(east, { getTerrainHeight: () => 0 }, {});
  const mosque = group.getObjectByName('landmark-masjid-17');
  const hospital = group.getObjectByName('landmark-margono-abiyasa');
  const bounds = new Box3().setFromObject(mosque);
  assert.ok(bounds.max.z < -888);
  assert.ok(new Box3().setFromObject(hospital).min.z > -870);
  assert.equal(mosque.children.filter(m => m.geometry?.parameters?.depth === 0.42).length, 17);
  for (const id of ['w851621400', 'w851621399', 'ov_717b24b1e0', 'w189647157']) {
    assert.ok(GATOT_SUBROTO_UPGRADED_IDS.has(id));
    assert.equal(east.buildings.filter(b => b.id === id).length, 1);
  }
  const ward = east.buildings.find(b => b.id === 'w189647157');
  const roads = east.roads.map(r => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const hits = auditPlacements([
    { id: 'ward', r: insetPolygonRing(ward.r, 0.8).flat() },
    { id: 'hall', r: [bounds.min.x, bounds.min.z, bounds.max.x, bounds.min.z, bounds.max.x, bounds.max.z, bounds.min.x, bounds.max.z] },
  ], roads);
  for (const hit of hits) assert.equal(hit.atGrade.road, 0);
});
