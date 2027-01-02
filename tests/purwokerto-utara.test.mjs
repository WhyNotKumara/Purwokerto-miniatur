import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pointInFlatRing } from '../src/core/math.js';
import { roadSurfaceWidth } from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';

const district = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-utara.json', import.meta.url)));

test('Gerbang Unsoed spans the mapped campus driveway with vehicle clearance and the 2026 colors', async () => {
  const { campusGate } = await import('../src/core/unsoed-grendeng.js');
  const gate = campusGate(district.roads);
  assert.ok(gate.x > 1202 && gate.x < 1220);
  assert.ok(gate.z > -2152 && gate.z < -2148);
  assert.ok(gate.heightAt(3.5) >= 4.2 && gate.heightAt(-3.5) >= 4.2);
  assert.deepEqual(gate.colors, ['#ad2831', '#f5eee1']);
  assert.equal(gate.name, 'UNIVERSITAS JENDERAL SOEDIRMAN');
});

test('East Karangwangkal gate spans w1251105140 and Part 3 assemblies keep zero road overlap', async () => {
  const { eastCampusGate } = await import('../src/core/unsoed-grendeng.js');
  const { buildUnsoedGrendeng } = await import('../src/world/landmarks/outer-landmarks.js');
  const east = eastCampusGate(district.roads);
  assert.ok(east);
  assert.ok(east.heightAt(2.5) >= 4.2 && east.heightAt(-2.5) >= 4.2);
  assert.deepEqual(east.colors, ['#4c5258', '#c75b2b']);
  const root = buildUnsoedGrendeng(district, { getTerrainHeight: () => 0 }, {});
  for (const name of [
    'gerbang-lengkung-unsoed',
    'unsoed-west-gate-videotron',
    'gerbang-lengkung-unsoed-karangwangkal',
    'graha-widyatama-guardhouse',
    'landmark-fisip-front',
    'landmark-fisip-rear',
    'landmark-pkm-unsoed',
    'pkm-rock-climbing-wall',
    'landmark-fapet-unsoed',
    'landmark-fmipa-unsoed',
    'landmark-masjid-fatimatuzzahra',
  ]) {
    assert.ok(root.getObjectByName(name), `missing ${name}`);
  }
  const roads = district.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const boxOf = (m) => {
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
      const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
      if (vx < x0) x0 = vx; if (vx > x1) x1 = vx;
      if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
    }
    return [x0, z0, x1, z0, x1, z1, x0, z1];
  };
  for (const name of [
    'unsoed-west-gate-videotron',
    'graha-widyatama-guardhouse',
    'pkm-rock-climbing-wall',
    'unsoed-board-fh',
    'unsoed-board-feb',
    'unsoed-board-faperta',
    'unsoed-board-fkik',
  ]) {
    const grp = root.getObjectByName(name);
    const hits = [];
    grp.traverse((m) => {
      if (!m.isMesh) return;
      const res = auditPlacements([{ id: name, r: boxOf(m) }], roads)[0];
      if (res.atGrade.road > 0) hits.push({ area: res.atGrade.road, roads: res.hits.map((h) => h.id) });
    });
    assert.equal(hits.length, 0, `${name} overlaps road: ${JSON.stringify(hits)}`);
  }
});

test('Stadion Soesilo Soedarman closes both mapped tracks around a real open field', async () => {
  const { stadiumTrack } = await import('../src/core/unsoed-grendeng.js');
  const track = stadiumTrack(district.roads);
  assert.ok(pointInFlatRing(1857, -1760, track));
  assert.ok(!pointInFlatRing(1776, -1760, track));
  assert.ok(!district.buildings.some((b) => pointInFlatRing(b.cx, b.cz, track)));
});

test('Graha Widyatama resolves to one existing footprint suitable for replacement', async () => {
  const { grahaWidyatama } = await import('../src/core/unsoed-grendeng.js');
  const graha = grahaWidyatama(district.buildings);
  assert.equal(graha.id, 'w190031944');
  assert.ok(pointInFlatRing(graha.cx, graha.cz, graha.r));
});

test('UIN Saizu Kampus 1 assemblies keep zero at-grade road overlap', async () => {
  const { buildUinSaizuPurwokerto } = await import('../src/world/landmarks/outer-landmarks.js');
  const root = buildUinSaizuPurwokerto(district, { getTerrainHeight: () => 0 }, {});
  for (const name of [
    'gerbang-uin-saizu',
    'uin-saizu-nameplate',
    'uin-saizu-rektorat',
    'uin-saizu-perpustakaan',
    'uin-saizu-akademik-a',
    'uin-saizu-akademik-b',
    'uin-saizu-akademik-c',
    'uin-saizu-masjid-darunnajah',
  ]) {
    assert.ok(root.getObjectByName(name), `missing ${name}`);
  }
  const roads = district.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const boxOf = (m) => {
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
      const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
      if (vx < x0) x0 = vx; if (vx > x1) x1 = vx;
      if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
    }
    return [x0, z0, x1, z0, x1, z1, x0, z1];
  };
  // Check nameplate wall & gate ground piers (y < 2.5) + all building ExtrudeGeometry vertices
  const hits = [];
  for (const name of [
    'uin-saizu-nameplate',
    'uin-saizu-rektorat',
    'uin-saizu-perpustakaan',
    'uin-saizu-akademik-a',
    'uin-saizu-akademik-b',
    'uin-saizu-akademik-c',
    'uin-saizu-masjid-darunnajah',
  ]) {
    const grp = root.getObjectByName(name);
    grp.traverse((m) => {
      if (!m.isMesh) return;
      m.updateWorldMatrix(true, false);
      const pos = m.geometry.getAttribute('position');
      const e = m.matrixWorld.elements;
      if (m.geometry.type === 'ExtrudeGeometry') {
        const seen = new Set();
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
          const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
          const key = `${Math.round(vx * 10)},${Math.round(vz * 10)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const res = auditPlacements([{ id: 'pt', r: [vx - 0.05, vz - 0.05, vx + 0.05, vz - 0.05, vx + 0.05, vz + 0.05, vx - 0.05, vz + 0.05] }], roads)[0];
          if (res.atGrade.road > 0) hits.push({ name, vx: +vx.toFixed(1), vz: +vz.toFixed(1), roads: res.hits.map((h) => h.id) });
        }
      } else {
        const res = auditPlacements([{ id: name, r: boxOf(m) }], roads)[0];
        if (res.atGrade.road > 0) hits.push({ name, area: res.atGrade.road, roads: res.hits.map((h) => h.id) });
      }
    });
  }
  const gate = root.getObjectByName('gerbang-uin-saizu');
  gate.traverse((m) => {
    if (!m.isMesh || m.position.y > 4.0 || Math.abs(m.position.x) < 2.0) return;
    const res = auditPlacements([{ id: 'pier', r: boxOf(m) }], roads)[0];
    if (res.atGrade.road > 0) hits.push({ name: 'gerbang-uin-saizu-pier', area: res.atGrade.road, roads: res.hits.map((h) => h.id) });
  });
  assert.equal(hits.length, 0, `UIN Saizu road overlaps: ${JSON.stringify(hits.slice(0, 6))}`);
});

function orientedBoxRing(geo, m) {
  const p = geo.parameters;
  if (geo.type === 'BoxGeometry' && p) {
    const hw = p.width / 2;
    const hd = p.depth / 2;
    const e = m.elements;
    const pt = (x, z) => [x * e[0] + z * e[8] + e[12], x * e[2] + z * e[10] + e[14]];
    return [...pt(-hw, -hd), ...pt(hw, -hd), ...pt(hw, hd), ...pt(-hw, hd)];
  }
  const pos = geo.getAttribute('position');
  const e = m.elements;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
    const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
    if (vx < x0) x0 = vx; if (vx > x1) x1 = vx;
    if (vz < z0) z0 = vz; if (vz > z1) z1 = vz;
  }
  return [x0, z0, x1, z0, x1, z1, x0, z1];
}

function findCompoundRoadOverlaps(root, groupNames, roadList) {
  root.updateMatrixWorld(true);
  const roads = roadList.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const hits = [];
  for (const name of groupNames) {
    const grp = root.getObjectByName(name);
    assert.ok(grp, `missing compound group ${name}`);
    grp.traverse((m) => {
      if (!m.isMesh || (m.isInstancedMesh && m.count > 25)) return;
      if (m.isInstancedMesh) {
        const tmp = m.matrixWorld.clone();
        const base = m.matrixWorld.clone();
        for (let k = 0; k < m.count; k++) {
          m.getMatrixAt(k, tmp);
          const wm = base.clone().multiply(tmp);
          const res = auditPlacements([{ id: name, r: orientedBoxRing(m.geometry, wm) }], roads)[0];
          if (res.atGrade.road > 0.01) hits.push({ name, inst: k, area: +res.atGrade.road.toFixed(2), roads: res.hits.map((h) => h.id) });
        }
      } else {
        const res = auditPlacements([{ id: name, r: orientedBoxRing(m.geometry, m.matrixWorld) }], roads)[0];
        if (res.atGrade.road > 0.01) hits.push({ name, area: +res.atGrade.road.toFixed(2), roads: res.hits.map((h) => h.id) });
      }
    });
  }
  return hits;
}

test('UNSOED complete compounds include perimeter fences, guardhouses, parking bays, and stadium markings with zero road overlap', async () => {
  const { buildUnsoedGrendeng } = await import('../src/world/landmarks/outer-landmarks.js');
  const root = buildUnsoedGrendeng(district, { getTerrainHeight: () => 0 }, {});
  const names = [
    'unsoed-rektorat-fence',
    'unsoed-graha-wall',
    'unsoed-fisip-fence',
    'unsoed-soeparno-fence',
    'pos-jaga-gerbang-barat-unsoed',
    'pos-jaga-gerbang-timur-unsoed',
    'parkir-rektorat-unsoed',
    'jalur-rektorat-taman-soedirman',
    'jalur-rektorat-utara-plaza',
    'parkir-graha-widyatama',
    'graha-widyatama-sliding-gate',
    'parkir-fisip-unsoed',
    'pelataran-masjid-fatimatuzzahra',
    'pagar-masjid-fatimatuzzahra',
    'parkir-pkm-unsoed',
    'parkir-fapet-unsoed',
    'parkir-fmipa-unsoed',
    'stadion-soesilo-lapangan',
    'pagar-stadion-soesilo',
  ];
  const hits = findCompoundRoadOverlaps(root, names, district.roads);
  assert.equal(hits.length, 0, `UNSOED compound road overlaps: ${JSON.stringify(hits)}`);
});

test('UIN Saizu Kampus 1 complete compound includes perimeter fence, guardhouse, open-book canopy, and courtyard plaza with zero road overlap', async () => {
  const { buildUinSaizuPurwokerto } = await import('../src/world/landmarks/outer-landmarks.js');
  const root = buildUinSaizuPurwokerto(district, { getTerrainHeight: () => 0 }, {});
  const names = [
    'uin-saizu-perimeter-fence',
    'uin-saizu-guardhouse',
    'uin-saizu-courtyard-plaza',
    'uin-saizu-perpustakaan-canopy',
  ];
  const hits = findCompoundRoadOverlaps(root, names, district.roads);
  assert.equal(hits.length, 0, `UIN Saizu compound road overlaps: ${JSON.stringify(hits)}`);
});
