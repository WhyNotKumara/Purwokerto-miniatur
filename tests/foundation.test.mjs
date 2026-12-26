import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import { hashString, mulberry32, pointInFlatRing } from '../src/core/math.js';
import { createTerrainSampler } from '../src/core/terrain-sampler.js';
import {
  ACTIVE_DISTRICT_SLUGS,
  DEFAULT_VISUAL_MODE,
  DISABLED_DISTRICT_SLUGS,
  HARDWARE_PROFILE,
  isDistrictActive,
} from '../src/config.js';
import { buildRiverChannels, cutTerrainChannels } from '../src/world/river-channels.js';
import { inactiveOsmKinds } from '../scripts/lib/osm-lifecycle.mjs';

const ROOT = process.cwd();

test('default visual mode is ilustrasi', () => {
  assert.equal(DEFAULT_VISUAL_MODE, 'ilustrasi');
});

test('hardware profile caps pixel ratio at 2 for HD sharpness', () => {
  assert.equal(HARDWARE_PROFILE.maxPixelRatio, 2);
});

test('v0.1 active region config enables 5 districts and disables Baturraden without deleting its data', () => {
  assert.deepEqual([...ACTIVE_DISTRICT_SLUGS], [
    'purwokerto-timur',
    'purwokerto-barat',
    'purwokerto-utara',
    'purwokerto-selatan',
    'dukuhwaluh',
  ]);
  assert.deepEqual([...DISABLED_DISTRICT_SLUGS], ['baturraden']);
  assert.equal(isDistrictActive('baturraden'), false);
  for (const slug of ACTIVE_DISTRICT_SLUGS) {
    assert.equal(isDistrictActive(slug), true);
  }
  assert.equal(
    fs.existsSync(path.join(ROOT, 'public', 'data', 'districts', 'baturraden.json')),
    true,
    'baturraden.json compiled data must remain preserved on disk'
  );
});

test('seeded PRNG is deterministic', () => {
  const a = mulberry32(hashString('purwokerto-seed'));
  const b = mulberry32(hashString('purwokerto-seed'));
  for (let i = 0; i < 10; i++) {
    assert.equal(a(), b());
  }
});

test('pointInFlatRing detects interior and exterior', () => {
  const sq = [0, 0, 10, 0, 10, 10, 0, 10];
  assert.equal(pointInFlatRing(5, 5, sq), true);
  assert.equal(pointInFlatRing(15, 5, sq), false);
});

test('terrain sampler interpolates bilinear elevation accurately', () => {
  const dem = {
    bounds: [0, 0, 100, 100],
    grid: { width: 2, height: 2 },
    baseDatumM: 100,
    minElevationM: 100,
    maxElevationM: 500,
    slametSummit: { x: 50, z: 0, elevationM: 500 },
    elevations: [200, 400, 100, 300],
  };
  const s = createTerrainSampler(dem, 1.0);
  assert.equal(s.sampleElevationM(0, 0), 200);
  assert.equal(s.sampleElevationM(100, 100), 300);
  assert.equal(s.sampleElevationM(50, 50), 250);
  assert.equal(s.getTerrainHeight(50, 50), 150);
});

test('a channel cuts through the terrain and leaves water below the bank grade', () => {
  const rig = buildRiverChannels([{ p: [0, -12, 0, 12], w: 8 }],
    { bounds: [-15, -9, 15, 9], getTerrainHeight: () => 0 }, {}, 'ilustrasi',
    [{ r: [7, 1, 11, 1, 11, 6, 7, 6, 7, 1] }]);
  for (const mesh of rig.group.children) {
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) assert.ok(Math.abs(position.getZ(i)) <= 9);
  }
  const terrain = new THREE.PlaneGeometry(30, 30, 3, 3);
  terrain.rotateX(-Math.PI / 2);
  cutTerrainChannels(terrain, rig.cuts, [-15, -15, 15, 15], 3, 3);
  const ground = new THREE.Mesh(terrain, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(new THREE.Vector3(0, 10, 0), new THREE.Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(ground).length, 0);
  assert.ok(ray.intersectObject(rig.group.children[1])[0].point.y < -1);
  ray.ray.origin.x = 9;
  ray.ray.origin.z = 4;
  assert.equal(ray.intersectObject(ground).length, 0);
  assert.ok(ray.intersectObject(rig.group.children[1])[0].point.y < -2);
  ray.ray.origin.z = -3;
  assert.ok(Math.abs(ray.intersectObject(ground)[0].point.y) < 1e-6);
});

test('all raw data files match immutable SHA-256 manifest', () => {
  const mPath = path.join(ROOT, 'data', 'raw', 'manifest.json');
  assert.equal(fs.existsSync(mPath), true, 'data/raw/manifest.json missing');
  const manifest = JSON.parse(fs.readFileSync(mPath, 'utf8'));
  const entries = Object.entries(manifest.files || {});
  assert.ok(entries.length >= 8, `expected >= 8 raw files, got ${entries.length}`);
  for (const [rel, meta] of entries) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    const digest = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(digest, meta.sha256, `SHA-256 mismatch for ${rel}`);
  }
});

test('compiled world contains all 6 regions + Gunung Slamet north backdrop', () => {
  const wi = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'world-index.json'), 'utf8'));
  const slugs = wi.districts.map((d) => d.slug).sort();
  assert.deepEqual(slugs, [
    'baturraden',
    'dukuhwaluh',
    'purwokerto-barat',
    'purwokerto-selatan',
    'purwokerto-timur',
    'purwokerto-utara',
  ]);
  const btr = wi.districts.find((d) => d.slug === 'baturraden');
  const pwtSel = wi.districts.find((d) => d.slug === 'purwokerto-selatan');
  assert.ok(wi.slametSummit.elevationM >= 3000);
  assert.ok(wi.slametSummit.z < btr.centroid[1], 'Gunung Slamet must be north of Baturraden');
  assert.ok(btr.elevation.maxM > pwtSel.elevation.meanM + 100, 'Baturraden must rise above Purwokerto');
});

test('lifecycle flags exclude old rail infrastructure without suppressing buildings with only a former shop', () => {
  assert.deepEqual([...inactiveOsmKinds({ railway: 'rail', 'abandoned:railway': 'rail' })], ['rails']);
  assert.deepEqual([...inactiveOsmKinds({ building: 'yes', 'disused:railway': 'station' })], ['rails', 'buildings']);
  assert.deepEqual([...inactiveOsmKinds({ highway: 'construction', construction: 'tertiary' })], ['roads']);
  assert.equal(inactiveOsmKinds({ building: 'yes', 'disused:shop': 'clothes' }).size, 0);
  const read = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', name + '.json'), 'utf8'));
  const world = read('world-index');
  assert.ok(world.spine.rails.every((rail) => !/Purwokerto[–-]Wonosobo|Jalur Trem Maos|Lori PLTA/i.test(rail.n)));
  assert.ok(world.spine.rails.length > 0);
  for (const district of world.districts) {
    assert.ok(district.lifecycleFiltered);
    const data = read(`districts/${district.slug}`);
    assert.ok(data.buildings.every((b) => b.id !== 'w1137973194' && !/Bekas Stasiun Purwokerto Timur/i.test(b.n)));
  }
});

test('bespoke-shapes.json exists, zero BESPOKE_IDS leak into districts, buildings have varied heights/roofs/v, and osmGapReport covers all 6 districts', () => {
  const BESPOKE_IDS = [
    'w774902102',
    'w190870205',
    'w193845415',
    'w196614979',
    'w190400100',
    'w867542859',
    'w874773228',
    'w1573340770',
    'w194870438',
    'w211424676',
    'w1320772638',
    'w863181568',
    'w190030574',
    'w988461595',
    'w916796106',
  ];
  const bespokeSet = new Set(BESPOKE_IDS);
  const bespokePath = path.join(ROOT, 'public', 'data', 'bespoke-shapes.json');
  assert.equal(fs.existsSync(bespokePath), true, 'public/data/bespoke-shapes.json missing');

  const bespoke = JSON.parse(fs.readFileSync(bespokePath, 'utf8'));
  assert.equal(bespoke.schema, 'purwokertosim.bespoke.v1');
  assert.deepEqual(bespoke.bespokeIds, BESPOKE_IDS);
  for (const wid of ['w196614979', 'w774902102', 'w193845415', 'w190870205', 'w211424676', 'w863181568', 'w190030574']) {
    const sh = bespoke.shapes?.[wid];
    assert.ok(sh, `bespoke-shapes.json missing ${wid}`);
    assert.ok(Array.isArray(sh.r) && sh.r.length >= 6, `${wid} polygon ring too short`);
    assert.ok(Number.isFinite(sh.cx) && Number.isFinite(sh.cz), `${wid} centroid must be finite`);
  }

  const wi = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'world-index.json'), 'utf8'));
  const validRoofs = new Set(['flat', 'gable', 'hip']);
  let totalBuildings = 0;

  for (const d of wi.districts) {
    assert.ok(d.osmGapReport, `${d.slug} missing osmGapReport`);
    for (const k of ['areaKm2', 'buildings', 'buildingsPerKm2', 'roads', 'landPolys', 'waterways']) {
      assert.ok(Number.isFinite(d.osmGapReport[k]), `${d.slug} invalid osmGapReport.${k}`);
    }
    assert.ok(Array.isArray(d.osmGapReport.notes) && d.osmGapReport.notes.length > 0, `${d.slug} osmGapReport.notes empty`);

    const dd = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', d.file.replace(/^\//, '')), 'utf8'));
    const heights = new Set();
    for (const b of dd.buildings) {
      assert.equal(bespokeSet.has(b.id), false, `Bespoke ID ${b.id} leaked into ${d.slug} generic buildings`);
      assert.ok(validRoofs.has(b.rf), `${d.slug} building ${b.id} invalid roof type ${b.rf}`);
      assert.ok(Number.isInteger(b.v) && b.v >= 0 && b.v <= 6, `${d.slug} building ${b.id} invalid variation ${b.v}`);
      assert.ok(Number.isFinite(b.h) && b.h > 0, `${d.slug} building ${b.id} invalid height ${b.h}`);
      heights.add(b.h);
    }
    assert.ok(heights.size >= 10, `${d.slug} building heights must not be uniform`);
    totalBuildings += dd.buildings.length;
  }
  assert.ok(totalBuildings >= 80000, `Expected >= 80000 total buildings across 6 districts, got ${totalBuildings}`);
});

test('Tier A research dossiers explicitly mark UNKNOWN items', () => {
  const researchDocs = [
    'alun-alun-purwokerto.md',
    'menara-teratai.md',
    'stasiun-purwokerto.md',
    'rita-supermall.md',
    'gor-satria.md',
    'ump-dukuhwaluh.md',
    'unsoed.md',
    'lokawisata-baturraden.md',
  ];
  for (const f of researchDocs) {
    const p = path.join(ROOT, 'docs', 'research', f);
    assert.equal(fs.existsSync(p), true, `Missing research dossier: ${f}`);
    const txt = fs.readFileSync(p, 'utf8');
    assert.ok(/UNKNOWN/.test(txt), `Research dossier ${f} must explicitly mark unverified details UNKNOWN`);
  }
});

test('world-index records Overture attribution, totals, and per-district dedup accounting', () => {
  const wi = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'world-index.json'), 'utf8'));
  assert.ok(/Overture Maps/i.test(wi.attribution?.overture || ''), 'missing Overture attribution');
  assert.ok(/ODbL/i.test(wi.attribution?.overture || ''), 'Overture attribution must cite ODbL');
  assert.ok(wi.overture?.totals, 'missing world-index overture.totals');

  let sumOsm = 0;
  let sumEnriched = 0;
  let sumAdded = 0;
  let sumTotal = 0;
  for (const d of wi.districts) {
    const c = d.counts;
    assert.equal(c.osmBuildings + c.overtureAdded, c.totalAfterDedup, `${d.slug} counts dedup sum mismatch`);
    assert.equal(d.osmGapReport.osmBuildings, c.osmBuildings);
    assert.equal(d.osmGapReport.overtureAdded, c.overtureAdded);
    assert.equal(d.osmGapReport.overtureEnriched, c.overtureEnriched);
    assert.equal(d.osmGapReport.totalAfterDedup, c.totalAfterDedup);
    sumOsm += c.osmBuildings;
    sumEnriched += c.overtureEnriched;
    sumAdded += c.overtureAdded;
    sumTotal += c.totalAfterDedup;
  }
  assert.equal(wi.overture.totals.osmBuildings, sumOsm);
  assert.equal(wi.overture.totals.overtureEnriched, sumEnriched);
  assert.equal(wi.overture.totals.overtureAdded, sumAdded);
  assert.equal(wi.overture.totals.totalAfterDedup, sumTotal);
});
