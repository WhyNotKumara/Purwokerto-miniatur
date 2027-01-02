import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { pointInFlatRing } from '../src/core/math.js';
import { buildOuterLandmarks } from '../src/world/landmarks/outer-landmarks.js';

const districtUrl = new URL('../public/data/districts/dukuhwaluh.json', import.meta.url);
const bespokeUrl = new URL('../public/data/bespoke-shapes.json', import.meta.url);
const district = JSON.parse(fs.readFileSync(districtUrl));
const bespoke = JSON.parse(fs.readFileSync(bespokeUrl));
const campus = buildOuterLandmarks(bespoke, { getTerrainHeight: () => 90 }).group;
campus.updateMatrixWorld(true);

const spine = JSON.parse(fs.readFileSync(new URL('../public/data/world-index.json', import.meta.url))).spine;
test('Jl. KH Ahmad Dahlan links Senopati, Nangka, both gate lanes and the Gatramas access at local zoom', async () => {
  const { umpApproaches } = await import('../src/core/road-profile.js');
  const road = umpApproaches(spine.roads).find(r => r.id === 'w277183434');
  assert.equal(road.w, 8.5);
  for (const id of ['w191344810', 'w193632657', 'w193632713', 'w193632714', 'w193632685']) {
    const { p } = district.roads.find(r => r.id === id);
    assert.ok(road.p.some((x, i, a) => !(i % 2) && [0, p.length - 2].some(j => p[j] === x && p[j + 1] === a[i + 1])), id);
  }
});

test('The opposite frontage leaves the UMP carriageway and sidewalk open without editing source rings', async () => {
  const { umpApproaches, umpFrontage } = await import('../src/core/road-profile.js');
  const road = umpApproaches(spine.roads).find(r => r.id === 'w277183434');
  const lot = district.buildings.find(b => b.id === 'w969877405');
  const original = lot.r.slice();
  const ring = umpFrontage(lot, road);
  assert.deepEqual(lot.r, original);
  assert.equal(ring.length, original.length);
  for (let i = 0; i < ring.length; i += 2) {
    assert.ok((4128.2 - ring[i]) * 0.612 + (-1369.4 - ring[i + 1]) * 0.791 > 5.85);
  }
});

test('Simpang Dukuhwaluh has four left-side signals facing incoming traffic', async () => {
  const { umpApproaches } = await import('../src/core/road-profile.js');
  const { buildUmpJunction } = await import('../src/world/district-builder.js');
  const roads = district.roads.concat(umpApproaches(spine.roads));
  const junction = buildUmpJunction(roads, { getTerrainHeight: () => 90 });
  const signals = junction.getObjectsByProperty('name', 'apill');
  assert.equal(signals.length, 4);
  for (const signal of signals) {
    const toward = signal.getWorldDirection(new Vector3());
    const delta = signal.position.clone().sub(new Vector3(3910, 90, -1194.5));
    assert.ok(delta.dot(toward) > 8 && delta.z * toward.x - delta.x * toward.z > 4.25);
    assert.equal(signal.children.filter(c => c.geometry.type === 'CylinderGeometry').length, 3);
  }
});

test('Gerbang utama UMP spans the mapped access with an open vehicle bay', () => {
  const gate = campus.getObjectByName('gerbang-utama-ump');
  assert.ok(gate, 'missing campus gate');
  const [nx2, nz2, nx1, nz1] = district.roads.find(({ id }) => id === 'w193632714').p.slice(-4);
  const southbound = district.roads.find(({ id }) => id === 'w193632713').p.slice(0, 4);
  for (const [x1, z1, x2, z2] of [southbound, [nx1, nz1, nx2, nz2]]) {
    const direction = new Vector3(x2 - x1, 0, z2 - z1).normalize();
    const clearance = new Raycaster(new Vector3(x1, 93.8, z1), direction, 0, 16);
    assert.equal(clearance.intersectObject(gate).length, 0);
    const beam = new Raycaster(new Vector3(x1, 98.6, z1), direction, 0, 16);
    assert.ok(beam.intersectObject(gate).length > 0);
  }
});

test('The gate follows the highway and the office faces north behind the name garden', () => {
  const gate = campus.getObjectByName('gerbang-utama-ump');
  const office = campus.getObjectByName('kantor-pusat-ump');
  const north = office.getWorldDirection(new Vector3());
  assert.ok(north.z < -0.999);
  const garden = gate.localToWorld(new Vector3(17.3, 0, -3.5));
  assert.ok(garden.z < office.position.z && Math.abs(garden.x - office.position.x) < 4);
  const direction = gate.getWorldDirection(new Vector3());
  assert.ok(direction.dot(new Vector3(-7.2, 0, -9.3).normalize()) > 0.999);
  assert.ok(new Vector3(4128.2, 0, -1369.4).sub(gate.position).dot(direction) > 6);
});

test('Kantor Pusat has a three-storey frontage on the L-shaped campus lot', () => {
  const office = campus.getObjectByName('kantor-pusat-ump');
  assert.ok(office, 'missing Kantor Pusat');
  const lot = district.buildings.find(({ id }) => id === 'w863177424');
  assert.ok(Math.hypot(lot.cx - office.position.x, lot.cz - office.position.z) < 7);
  const height = new Box3().setFromObject(office).max.y - office.position.y;
  assert.ok(height >= 13 && height < 21);
});

test('Gedung Serbaguna faces its separate roundabout fountain', () => {
  const hall = campus.getObjectByName('gedung-serbaguna-ump');
  const basin = campus.getObjectByName('kolam-serbaguna-ump');
  assert.ok(hall && basin, 'missing hall or fountain');
  const water = new Box3().setFromObject(basin);
  const mosque = bespoke.shapes.w211424676;
  assert.ok(water.max.x < bounds(mosque.r).minX);
  const towardBasin = basin.position.clone().sub(hall.position);
  assert.ok(towardBasin.dot(hall.getWorldDirection(new Vector3())) > 20);
});

test('Gedung Prof. Baedhowi sits north of the tower and faces the east field', () => {
  const hall = campus.getObjectByName('gedung-prof-baedhowi');
  assert.ok(hall, 'missing Baedhowi');
  const tower = bespoke.shapes.w863181568;
  assert.ok(hall.position.z < tower.cz && Math.abs(hall.position.x - tower.cx) < 5);
  assert.ok(hall.getWorldDirection(new Vector3()).x > 0.95);
});

test('Masjid keeps the exact OSM prayer hall and two minarets', () => {
  const mosque = campus.getObjectByName('masjid-ahmad-dahlan-ump');
  const hall = mosque?.getObjectByName('w211424676');
  assert.ok(hall, 'missing preserved mosque footprint');
  const world = new Box3().setFromObject(hall);
  const osm = bounds(bespoke.shapes.w211424676.r);
  for (const [actual, expected] of [[world.min.x, osm.minX], [world.max.x, osm.maxX], [world.min.z, osm.minZ], [world.max.z, osm.maxZ]]) {
    assert.ok(Math.abs(actual - expected) < 0.01);
  }
  const minarets = mosque.getObjectsByProperty('name', 'menara-masjid-ump');
  assert.equal(minarets.length, 2);
  assert.ok(minarets.every((tower) => new Box3().setFromObject(tower).max.y > 108));
});

test('UMP Tower keeps its surveyed base, roof and crown elevations', () => {
  const tower = campus.getObjectByName('landmark-ump-tower');
  const shell = tower?.getObjectByName('w863181568');
  assert.ok(shell, 'missing exact tower shell');
  const body = new Box3().setFromObject(shell);
  const osm = bounds(bespoke.shapes.w863181568.r);
  assert.ok(Math.abs(body.min.x - osm.minX) < 0.01 && Math.abs(body.max.x - osm.maxX) < 0.01);
  assert.ok(Math.abs(body.min.z - osm.minZ) < 0.01 && Math.abs(body.max.z - osm.maxZ) < 0.01);
  assert.ok(Math.abs(body.max.y - 131.1) < 0.01);
  assert.ok(Math.abs(new Box3().setFromObject(tower).max.y - 143.3) < 0.01);
});

test('Auditorium and field render together outside the mapped village, without a district expansion', () => {
  const field = campus.getObjectByName('lapangan-timur-ump');
  const hall = campus.getObjectByName('auditorium-ukhuwah-islamiyah');
  assert.ok(field && hall, 'missing east-campus landmark block');
  assert.ok(new Box3().setFromObject(field).max.x < new Box3().setFromObject(hall).min.x);
  for (const name of [
    'lapangan-timur-ump',
    'auditorium-ukhuwah-islamiyah',
    'gedung-utara-lapangan-ump',
    'gedung-fibk-selatan-ump',
    'gedung-timur-utara-ump',
    'lapangan-olahraga-selatan-auditorium',
  ]) {
    const obj = campus.getObjectByName(name);
    assert.ok(obj, `missing east-campus structure ${name}`);
    const { x, z } = obj.position;
    assert.ok(!district.boundary.some((ring) => pointInFlatRing(x, z, ring)), `${name} inside district boundary`);
    assert.ok(!district.buildings.some((building) => pointInFlatRing(x, z, building.r)), `${name} overlaps district building`);
  }
});

test('Fakultas Teknik dan Sains replaces the matched lot and has real roster openings', () => {
  const faculty = campus.getObjectByName('fakultas-teknik-dan-sains-ump');
  const lot = district.buildings.find(({ id }) => id === 'w863177436');
  assert.ok(faculty, 'missing matched FTS campus building');
  assert.ok(pointInFlatRing(faculty.position.x, faculty.position.z, lot.r));
  const panels = faculty.getObjectsByProperty('name', 'roster-fts');
  assert.ok(panels.length >= 4 && panels.every(({ geometry }) => geometry.parameters.shapes.holes.length > 0));
});

test('WE ARE UMP is mounted on the roof beyond Gedung Serbaguna', () => {
  const building = campus.getObjectByName('atap-we-are-ump');
  const lettering = building?.getObjectByName('huruf-atap-we-are-ump');
  assert.ok(lettering, 'missing rooftop lettering');
  assert.ok(building.position.x > campus.getObjectByName('gedung-serbaguna-ump').position.x);
  assert.ok(lettering.rotation.x < -0.8 && lettering.position.y > 9);
});

test('Campus landmark solids leave mapped road surfaces and their edges clear', () => {
  const group = campus.getObjectByName('landmark-ump-dukuhwaluh');
  for (const [x, z, road] of [
    [4139.81, -1365.09, 'w193632685: gate display'],
    [4207.87, -1298.08, 'w193632685: Serbaguna rear'],
    [4152.0, -1114.75, 'w661367010: green quad'],
    [4179.4, -1089.78, 'w193632716: roundabout'],
    [4180, -1198.0, 'w193632648: boulevard median'],
    [4180, -1159.45, 'w193632733: boulevard median'],
  ]) {
    const sample = new Raycaster(new Vector3(x, 95, z), new Vector3(0, -1, 0), 0, 4.78);
    assert.equal(sample.intersectObject(group).length, 0, road);
  }
});

function bounds(r) {
  const xs = r.filter((_, i) => i % 2 === 0);
  const zs = r.filter((_, i) => i % 2 === 1);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

test('Kampus I UMP retains exact bespoke footprints and building count', () => {
  assert.equal(district.buildings.length, 3363);
  assert.equal(district.roads.length, 182);

  const masjid = bespoke.shapes.w211424676;
  const tower = bespoke.shapes.w863181568;
  assert.equal(masjid.cx, 4228.5);
  assert.equal(masjid.cz, -1253);
  assert.equal(tower.cx, 4231.9);
  assert.equal(tower.cz, -1115.3);

  assert.deepEqual(bounds(masjid.r), { minX: 4212.8, maxX: 4244.3, minZ: -1268.7, maxZ: -1237.3 });
  assert.deepEqual(bounds(tower.r), { minX: 4220, maxX: 4243.7, minZ: -1137.6, maxZ: -1093 });
});

test('UMP roundabouts keep their surveyed centres and east-campus field stays outside existing data gap', () => {
  assert.ok(district.roads.some((r) => r.id === 'w193632679'));
  assert.ok(district.roads.some((r) => r.id === 'w193632738'));

  const roundaboutNorth = district.roads.find((r) => r.id === 'w193632679');
  const roundaboutSouth = district.roads.find((r) => r.id === 'w193632738');
  assert.ok(roundaboutNorth.p.some((value, i) => i % 2 === 0 && Math.abs(value - 4186) < 5));
  assert.ok(roundaboutSouth.p.some((value, i) => i % 2 === 0 && Math.abs(value - 4182.5) < 5));

  const field = { minX: 4283, maxX: 4377, minZ: -1248, maxZ: -1107 };
  assert.ok(field.minX > 4253.6);
  assert.ok(field.maxX < 4402.9);
  assert.ok(!district.buildings.some((b) => b.cx >= field.minX && b.cx <= field.maxX && b.cz >= field.minZ && b.cz <= field.maxZ));
});

test('Mapped UMP core building footprints do not overlap internal OSM road centre lines', () => {
  const coreIds = new Set(['w211424676', 'w863181568']);
  for (const id of coreIds) {
    const shape = bespoke.shapes[id];
    if (!shape) continue;
    const ring = bounds(shape.r);
    for (const road of district.roads) {
      for (let i = 0; i < road.p.length; i += 2) {
        const x = road.p[i];
        const z = road.p[i + 1];
        assert.ok(!(x >= ring.minX && x <= ring.maxX && z >= ring.minZ && z <= ring.maxZ), `${id} overlaps ${road.id}`);
      }
    }
  }
});

test('UMP Kampus I complete compound includes perimeter fences, parking aprons, entry connectors, and east guardhouse', async () => {
  const { roadSurfaceWidth } = await import('../src/core/road-profile.js');
  const { auditPlacements } = await import('../scripts/lib/placement-overlap.mjs');
  for (const name of [
    'pagar-keliling-ump',
    'koneksi-jalan-ump-selatan',
    'koneksi-jalan-ump-tengah',
    'parkir-auditorium-ump',
    'marka-parkir-auditorium-ump',
    'parkir-selatan-tower-ump',
    'marka-parkir-selatan-tower-ump',
    'pos-jaga-timur-ump',
  ]) {
    assert.ok(campus.getObjectByName(name), `missing UMP compound group ${name}`);
  }
  const roads = district.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const hits = [];
  for (const name of ['pagar-keliling-ump', 'parkir-auditorium-ump', 'parkir-selatan-tower-ump', 'pos-jaga-timur-ump']) {
    const grp = campus.getObjectByName(name);
    grp.traverse((m) => {
      if (!m.isMesh || (m.isInstancedMesh && m.count > 25)) return;
      const checkMat = (wm) => {
        const p = m.geometry.parameters;
        if (m.geometry.type !== 'BoxGeometry' || !p) return;
        const hw = p.width / 2;
        const hd = p.depth / 2;
        const e = wm.elements;
        const pt = (x, z) => [x * e[0] + z * e[8] + e[12], x * e[2] + z * e[10] + e[14]];
        const r = [...pt(-hw, -hd), ...pt(hw, -hd), ...pt(hw, hd), ...pt(-hw, hd)];
        const res = auditPlacements([{ id: name, r }], roads)[0];
        if (res.atGrade.road > 0.01) hits.push({ name, area: +res.atGrade.road.toFixed(2), roads: res.hits.map((h) => h.id) });
      };
      if (m.isInstancedMesh) {
        const tmp = m.matrixWorld.clone();
        for (let k = 0; k < m.count; k++) {
          m.getMatrixAt(k, tmp);
          checkMat(m.matrixWorld.clone().multiply(tmp));
        }
      } else {
        checkMat(m.matrixWorld);
      }
    });
  }
  assert.equal(hits.length, 0, `UMP compound road overlaps: ${JSON.stringify(hits)}`);
});
