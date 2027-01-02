import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  auditRoadWidthConsistency,
  BRI_ROAD_ID,
  BUNG_KARNO_CORRIDOR,
  buildCircularPolylineFlat,
  computePedestrianWalkPosition,
  roadMarkingSpec,
  roadSidewalkWidth,
  roadSurfaceWidth,
  roadWidth,
  SIDEWALK_CLEAR_INNER_M,
  SIDEWALK_CLEAR_OUTER_M,
  sidewalkLateralOffset,
  TUGU_CENTER,
  TUGU_RING_CENTER_R,
  TUGU_RING_INNER_R,
  TUGU_RING_OUTER_R,
  TUGU_RING_SEGMENTS,
  TUGU_ROUNDABOUT_ID,
  TUGU_SIDEWALK_OUTER_R,
} from '../src/core/road-profile.js';
import {
  getSignalCycleState,
  SIGNAL_CYCLE_SEC,
  SIGNALIZED_INTERSECTIONS,
  signalPhase,
} from '../src/core/traffic-signals.js';
import {
  buildPilotStreetscape,
  PLAZA_PEDESTRIAN_ROUTES,
  SIDEWALK_PEDESTRIAN_ROAD_SPECS,
} from '../src/world/pilot-streetscape.js';

const DISTRICTS = [
  'purwokerto-timur',
  'purwokerto-barat',
  'purwokerto-utara',
  'purwokerto-selatan',
  'dukuhwaluh',
];

function loadAllRoads() {
  const all = [];
  for (const d of DISTRICTS) {
    const j = JSON.parse(fs.readFileSync(new URL(`../public/data/districts/${d}.json`, import.meta.url)));
    for (const r of j.roads || []) all.push(r);
  }
  return all;
}

function makeMockDocument() {
  return {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillRect() {}, fillStyle: '' }),
    }),
  };
}

test('sidewalkLateralOffset keeps 100% of street pedestrians strictly off asphalt across all classes', () => {
  const samples = [
    { id: 't1', c: 'trunk', w: 14 },
    { id: 'p1', c: 'primary', w: 11.5 },
    { id: 's1', c: 'secondary', w: 8.5 },
    { id: 'q1', c: 'tertiary', w: 6.5 },
    { id: BRI_ROAD_ID, c: 'residential', w: 4.5 },
    { id: 'r1', c: 'residential', w: 4.5 },
    { id: 'v1', c: 'service', w: 3 },
    { id: 'f1', c: 'path', w: 2 },
  ];
  for (const road of samples) {
    const hw = roadWidth(road) * 0.5;
    const hsw = roadSurfaceWidth(road) * 0.5;
    for (const side of [-1, 1]) {
      for (const jitter of [-1, -0.5, 0, 0.5, 1]) {
        const off = sidewalkLateralOffset(road, side, jitter);
        assert.equal(Math.sign(off), side);
        const abs = Math.abs(off);
        assert.ok(abs > hw, `${road.id} offset ${abs} must exceed hw ${hw}`);
        if (hsw > hw) {
          assert.ok(abs < hsw, `${road.id} offset ${abs} must stay inside hsw ${hsw}`);
          if (hsw - hw >= SIDEWALK_CLEAR_INNER_M + SIDEWALK_CLEAR_OUTER_M) {
            assert.ok(abs >= hw + SIDEWALK_CLEAR_INNER_M - 1e-9);
            assert.ok(abs <= hsw - SIDEWALK_CLEAR_OUTER_M + 1e-9);
          }
        }
      }
    }
  }
  const road = { id: 'p1', c: 'primary', w: 11.5, p: [0, 0, 100, 0] };
  for (const d of [0, 25, 50, 75, 100]) {
    const pos = computePedestrianWalkPosition(road, d, 1, 0);
    assert.ok(pos && pos.onSidewalk);
    assert.ok(Math.abs(pos.lateralOffset) > 5.75 && Math.abs(pos.lateralOffset) < 7.35);
  }
});

test('all spawned street pedestrians and plaza walkways stay clear of asphalt carriageways', (t) => {
  const allRoads = loadAllRoads();
  const byId = new Map();
  for (const r of allRoads) if (r.id && !byId.has(r.id)) byId.set(r.id, r);
  const sampler = { getTerrainHeight: () => 75 };
  globalThis.document = makeMockDocument();
  t.after(() => { delete globalThis.document; });

  const street = buildPilotStreetscape(allRoads, [], sampler, [], 1, allRoads);
  const sidewalkPeds = street.pedestrianItems.filter((p) => p.kind === 'sidewalk');
  assert.ok(sidewalkPeds.length >= 250, `expected >=250 sidewalk pedestrians, got ${sidewalkPeds.length}`);
  for (const ped of sidewalkPeds) {
    const road = byId.get(ped.roadId);
    assert.ok(road, `missing road ${ped.roadId}`);
    const hw = roadWidth(road) * 0.5;
    const hsw = roadSurfaceWidth(road) * 0.5;
    const absOff = Math.abs(ped.lateralOff);
    assert.ok(absOff > hw, `pedestrian on ${ped.roadId} entered asphalt: ${absOff} <= ${hw}`);
    assert.ok(absOff < hsw, `pedestrian on ${ped.roadId} left sidewalk: ${absOff} >= ${hsw}`);
  }
  assert.equal(SIDEWALK_PEDESTRIAN_ROAD_SPECS.every((s) => byId.has(s.id)), true);

  // Verify Jl. Pemuda (w190400092) pedestrians never enter Jembatan Kober crossing (z in [-574, -544])
  const pemuda = byId.get('w190400092');
  const pemudaSpec = SIDEWALK_PEDESTRIAN_ROAD_SPECS.find((s) => s.id === 'w190400092');
  assert.ok(pemudaSpec?.maxDist > 0);
  for (let d = 0; d <= pemudaSpec.maxDist; d += 2) {
    const pos = computePedestrianWalkPosition(pemuda, d, pemudaSpec.side, 0);
    assert.ok(pos && pos.z > -544, `Jl. Pemuda pedestrian at d=${d} entered Jembatan Kober zone: z=${pos?.z}`);
  }

  // Verify every pedestrian-only plaza walkway stays clear of ALL 5 districts' OSM road carriageways
  let hits = 0;
  for (const rt of PLAZA_PEDESTRIAN_ROUTES) {
    for (let i = 0; i < rt.pts.length - 1; i++) {
      const [ax, az] = rt.pts[i], [bx, bz] = rt.pts[i + 1];
      const steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
      for (let s = 0; s <= steps; s++) {
        const f = s / steps;
        const x = ax + (bx - ax) * f;
        const z = az + (bz - az) * f;
        for (const r of allRoads) {
          if (r.underground || !r.p) continue;
          const hw = roadWidth(r) * 0.5;
          for (let k = 0; k < r.p.length - 2; k += 2) {
            const x0 = r.p[k], z0 = r.p[k + 1], x1 = r.p[k + 2], z1 = r.p[k + 3];
            const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
            if (!l2) continue;
            const u = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
            if (Math.hypot(x - (x0 + u * dx), z - (z0 + u * dz)) < hw) hits++;
          }
        }
      }
    }
  }
  assert.equal(hits, 0, `expected 0 plaza walkway asphalt hits, got ${hits}`);
});

test('road widths and markings are consistent across all 5 active districts and 3D road signs exist', async (t) => {
  const allRoads = loadAllRoads();
  const corridor = allRoads.filter(r => BUNG_KARNO_CORRIDOR.has(r.id));
  assert.equal(new Set(corridor.map(r => r.id)).size, 9);
  for (const way of corridor) assert.equal(roadWidth(way), 11.5, way.id);
  const audit = auditRoadWidthConsistency(allRoads);
  assert.equal(audit.anomalies.length, 0, `unexpected width anomalies: ${JSON.stringify(audit.anomalies.slice(0, 5))}`);
  assert.equal(roadSidewalkWidth({ c: 'trunk', w: 14 }), 1.6);
  assert.equal(roadSidewalkWidth({ c: 'primary', w: 11.5 }), 1.6);
  assert.equal(roadSidewalkWidth({ c: 'secondary', w: 8.5 }), 1.6);
  assert.equal(roadSidewalkWidth({ c: 'tertiary', w: 6.5 }), 1.6);
  assert.equal(roadSidewalkWidth({ c: 'residential', w: 4.5 }), 0);
  assert.equal(roadMarkingSpec({ c: 'trunk', w: 14 }).shoulderLines, true);
  assert.equal(roadMarkingSpec({ c: 'primary', w: 11.5 }).shoulderLines, true);
  assert.equal(roadMarkingSpec({ c: 'secondary', w: 8.5 }).shoulderLines, true);

  globalThis.document = makeMockDocument();
  t.after(() => { delete globalThis.document; });
  const street = buildPilotStreetscape(allRoads, [], { getTerrainHeight: () => 75 }, [], 1, allRoads);
  assert.ok(street.signCount >= 30, `expected >=30 3D road signs, got ${street.signCount}`);
  const { Matrix4 } = await import('three');
  const mat4 = new Matrix4();
  for (const name of [
    'streetscape-rambu-stop',
    'streetscape-rambu-peringatan',
    'streetscape-rambu-penyeberangan',
    'streetscape-rambu-rppj',
  ]) {
    const mesh = street.group.getObjectByName(name);
    assert.ok(mesh && mesh.count > 0, `missing 3D sign batch ${name}`);
    assert.equal(mesh.material.map, null, `${name} must use pure 3D geometry, zero PNG texture`);
    assert.equal(mesh.material.vertexColors, true);
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat4);
      const sx = mat4.elements[12], sz = mat4.elements[14];
      for (const r of allRoads) {
        if (r.underground || !r.p) continue;
        const hw = roadWidth(r) * 0.5;
        for (let k = 0; k < r.p.length - 2; k += 2) {
          const x0 = r.p[k], z0 = r.p[k + 1], x1 = r.p[k + 2], z1 = r.p[k + 3];
          const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
          if (!l2) continue;
          const u = Math.max(0, Math.min(1, ((sx - x0) * dx + (sz - z0) * dz) / l2));
          const d = Math.hypot(sx - (x0 + u * dx), sz - (z0 + u * dz));
          assert.ok(d >= hw, `3D sign ${name}[${i}] inside ${r.id} (${d.toFixed(2)} < ${hw})`);
        }
      }
    }
  }
});

test('all major Purwokerto intersections have synchronized cantilever APILL poles clearing asphalt', (t) => {
  const allRoads = loadAllRoads();
  const required = [
    'alun-alun-sudirman',
    'simpang-sawangan',
    'pasar-wage-mt-haryono',
    'simpang-kebondalem',
    'gor-soeharso-soeparno',
    'dr-angka-a-yani',
    'a-yani-uin-saizu',
    'gerilya-andhang-pangrenan',
  ];
  for (const id of required) {
    assert.ok(SIGNALIZED_INTERSECTIONS.some((ix) => ix.id === id), `missing signalized intersection ${id}`);
  }
  // No APILL pole base sits inside any OSM road carriageway
  for (const ix of SIGNALIZED_INTERSECTIONS) {
    for (const [x, z] of ix.poles) {
      for (const r of allRoads) {
        if (r.underground || !r.p) continue;
        const hw = roadWidth(r) * 0.5;
        for (let k = 0; k < r.p.length - 2; k += 2) {
          const x0 = r.p[k], z0 = r.p[k + 1], x1 = r.p[k + 2], z1 = r.p[k + 3];
          const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
          if (!l2) continue;
          const u = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
          const d = Math.hypot(x - (x0 + u * dx), z - (z0 + u * dz));
          assert.ok(d >= hw, `APILL pole ${ix.id} [${x},${z}] inside ${r.id} (${d.toFixed(2)} < ${hw})`);
        }
      }
    }
  }
  // Cycle safety including all-red clearance and negative wrap
  assert.equal(getSignalCycleState(19.5).isAllRed, true);
  assert.equal(signalPhase(-1, true), 'red');
  assert.equal(signalPhase(SIGNAL_CYCLE_SEC, true), 'green');

  // Cantilever APILL mast + overhanging arm dimensions
  globalThis.document = makeMockDocument();
  t.after(() => { delete globalThis.document; });
  const street = buildPilotStreetscape(allRoads, [], { getTerrainHeight: () => 75 }, [], 1, allRoads);
  const poles = street.group.getObjectByName('streetscape-traffic-signal-poles');
  assert.ok(poles && poles.count >= 28);
  poles.geometry.computeBoundingBox();
  const bb = poles.geometry.boundingBox;
  assert.ok(bb.max.y >= 5.8, `expected tall cantilever APILL mast >= 5.8 m, got ${bb.max.y}`);
  assert.ok(bb.max.z >= 2.8, `expected overhanging cantilever arm >= 2.8 m, got ${bb.max.z}`);
});

test('Bundaran Tugu Gada uses a smooth 48-segment concentric circular ring matching island R_in=12.50 m', () => {
  assert.equal(TUGU_ROUNDABOUT_ID, 'w779485041');
  assert.deepEqual([...TUGU_CENTER], [-1214.5, -22.3]);
  assert.equal(TUGU_RING_SEGMENTS, 48);
  assert.equal(TUGU_RING_INNER_R, 12.5);
  assert.equal(TUGU_RING_OUTER_R, 21.5);
  assert.equal(TUGU_RING_CENTER_R, 17.0);
  assert.equal(TUGU_SIDEWALK_OUTER_R, 23.1);

  const circle = buildCircularPolylineFlat(TUGU_CENTER[0], TUGU_CENTER[1], TUGU_RING_CENTER_R, TUGU_RING_SEGMENTS);
  assert.equal(circle.length, (TUGU_RING_SEGMENTS + 1) * 2);
  for (let i = 0; i < circle.length; i += 2) {
    const r = Math.hypot(circle[i] - TUGU_CENTER[0], circle[i + 1] - TUGU_CENTER[1]);
    assert.ok(Math.abs(r - TUGU_RING_CENTER_R) < 1e-6);
  }
});
