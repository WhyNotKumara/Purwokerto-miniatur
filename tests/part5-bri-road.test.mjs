import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  BRI_ROAD_ID,
  briRoadLaneOffset,
  hasRoadSidewalks,
  isUpgradedBriRoad,
  roadSurfaceWidth,
  roadWidth,
} from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';

const barat = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-barat.json', import.meta.url)));

test('Jalan RA. Wiriatmaja (w188867662) upgrades to realistic 2-lane profile clearing BRI KC & Museum BRI', () => {
  const briRoad = barat.roads.find((r) => r.id === BRI_ROAD_ID);
  assert.ok(briRoad, 'w188867662 must exist in purwokerto-barat.json');
  assert.equal(isUpgradedBriRoad(briRoad), true);
  assert.equal(hasRoadSidewalks(briRoad), true);
  assert.ok(roadWidth(briRoad) >= 8.0, `expected carriageway >= 8.0 m, got ${roadWidth(briRoad)}`);
  assert.equal(roadSurfaceWidth(briRoad), 9.5);
  assert.ok(briRoadLaneOffset(1) > 0 && briRoadLaneOffset(-1) < 0, 'two-way Indonesian traffic must keep left');

  const briKc = barat.buildings.find((b) => b.id === 'w189537446');
  const museumBri = barat.buildings.find((b) => b.id === 'w189537142');
  assert.ok(briKc && museumBri);
  const hits = auditPlacements(
    [briKc, museumBri],
    [{ ...briRoad, kind: 'road', width: roadSurfaceWidth(briRoad) }]
  );
  assert.equal(hits[0].atGrade.road, 0, 'BRI KC must have 0 road overlap');
  assert.equal(hits[1].atGrade.road, 0, 'Museum BRI must have 0 road overlap');

  // Verify nearest building across entire 575 m corridor also clears 9.5 m surface width
  const allHits = auditPlacements(
    barat.buildings,
    [{ ...briRoad, kind: 'road', width: roadSurfaceWidth(briRoad) }]
  ).filter((h) => h.atGrade.road > 0);
  assert.equal(allHits.length, 0, `unexpected overlaps along w188867662: ${JSON.stringify(allHits.slice(0, 5))}`);
});

test('Jl. Panglima Besar Sudirman beside BRI KC keeps arterial markings/sidewalks', () => {
  const sudirman = barat.roads.find((r) => r.id === 'w189171701');
  assert.ok(sudirman);
  assert.equal(hasRoadSidewalks(sudirman), true);
  assert.ok(roadWidth(sudirman) >= 11.5);
});
