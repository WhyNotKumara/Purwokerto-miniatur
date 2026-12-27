import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { roadSurfaceWidth } from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';
import {
  MONUMEN_GATOT_SOEBROTO_CENTER,
  TUGU_PEMBANGUNAN_CENTER,
  buildBerkohGerilyaLandmarks,
  buildGatotSubrotoCorridor,
} from '../src/world/landmarks/civic-corridor-landmarks.js';

const timur = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-timur.json', import.meta.url)));
const selatan = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-selatan.json', import.meta.url)));
const sampler = { getTerrainHeight: () => 0 };

function maxRadiusXZ(obj, cx, cz) {
  let maxR = 0;
  obj.traverse((m) => {
    if (!m.isMesh) return;
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
      const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
      const r = Math.hypot(vx - cx, vz - cz);
      if (r > maxR) maxR = r;
    }
  });
  return maxR;
}

test('Tugu Pembangunan sits centered inside w1146029535 clearing its carriageway', () => {
  const rb = timur.roads.find((r) => r.id === 'w1146029535');
  const [cx, cz] = TUGU_PEMBANGUNAN_CENTER;
  let minDist = Infinity;
  for (let i = 0; i < rb.p.length; i += 2) {
    minDist = Math.min(minDist, Math.hypot(rb.p[i] - cx, rb.p[i + 1] - cz));
  }
  const innerRoadEdge = minDist - roadSurfaceWidth(rb) / 2;
  const grp = buildGatotSubrotoCorridor(timur, sampler, {});
  const tugu = grp.getObjectByName('landmark-tugu-pembangunan');
  assert.ok(tugu);
  const tuguR = maxRadiusXZ(tugu, cx, cz);
  assert.ok(tuguR < innerRoadEdge, `Tugu radius ${tuguR.toFixed(2)} must clear roundabout edge ${innerRoadEdge.toFixed(2)}`);
  for (const name of [
    'landmark-gki-gatot-subroto',
    'landmark-katedral-kristus-raja',
    'landmark-smp-susteran',
    'landmark-smp-bruderan',
    'landmark-sman-2-purwokerto',
    'landmark-sman-1-purwokerto',
    'sman2-arched-wuwungan-gate',
  ]) {
    assert.ok(grp.getObjectByName(name), `missing ${name}`);
  }
});

test('Monumen Gatot Soebroto clears w181772829 and PN sits south of Jl. Gerilya', () => {
  const segs = ['w181772829', 'w1373000972', 'w1373000973'].map((id) => selatan.roads.find((r) => r.id === id));
  const [cx, cz] = MONUMEN_GATOT_SOEBROTO_CENTER;
  let minDist = Infinity;
  for (const r of segs) {
    for (let i = 0; i < r.p.length; i += 2) {
      minDist = Math.min(minDist, Math.hypot(r.p[i] - cx, r.p[i + 1] - cz));
    }
  }
  const innerRoadEdge = minDist - roadSurfaceWidth(segs[0]) / 2;
  const grp = buildBerkohGerilyaLandmarks(selatan, sampler, {});
  const mon = grp.getObjectByName('landmark-monumen-gatot-soebroto');
  assert.ok(mon);
  assert.ok(grp.getObjectByName('patung-kuda-gatot-soebroto'));
  const monR = maxRadiusXZ(mon, cx, cz);
  assert.ok(monR < innerRoadEdge, `Monumen radius ${monR.toFixed(2)} must clear Berkoh roundabout edge ${innerRoadEdge.toFixed(2)}`);

  const pn = grp.getObjectByName('landmark-pengadilan-negeri');
  assert.ok(pn);
  const gerilya = selatan.roads.find((r) => r.id === 'w193066613');
  const roadEdgeZ = Math.max(...gerilya.p.filter((_, i) => i % 2 === 1 && gerilya.p[i - 1] >= 1120 && gerilya.p[i - 1] <= 1175)) + roadSurfaceWidth(gerilya) / 2;
  let pnMinZ = Infinity;
  pn.traverse((m) => {
    if (!m.isMesh) return;
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
      if (vz < pnMinZ) pnMinZ = vz;
    }
  });
  assert.ok(pnMinZ > roadEdgeZ, `PN minZ ${pnMinZ.toFixed(2)} must stay south of Jl. Gerilya edge ${roadEdgeZ.toFixed(2)}`);
});

function meshBoundsRing(mesh) {
  mesh.updateWorldMatrix(true, false);
  const pos = mesh.geometry.getAttribute('position');
  const e = mesh.matrixWorld.elements;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
    const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
    if (vx < minX) minX = vx;
    if (vx > maxX) maxX = vx;
    if (vz < minZ) minZ = vz;
    if (vz > maxZ) maxZ = vz;
  }
  return [minX, minZ, maxX, minZ, maxX, maxZ, minX, maxZ];
}

test('Part 2 upgraded buildings, gates and nameplates have zero at-grade road overlap', () => {
  const timurRoads = timur.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const selatanRoads = selatan.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const gTimur = buildGatotSubrotoCorridor(timur, sampler, {});
  const gSelatan = buildBerkohGerilyaLandmarks(selatan, sampler, {});
  const cases = [
    [gTimur, 'landmark-gki-gatot-subroto', timurRoads],
    [gTimur, 'landmark-katedral-kristus-raja', timurRoads],
    [gTimur, 'landmark-smp-susteran', timurRoads],
    [gTimur, 'landmark-smp-bruderan', timurRoads],
    [gTimur, 'landmark-sman-2-purwokerto', timurRoads],
    [gTimur, 'landmark-sman-1-purwokerto', timurRoads],
    [gSelatan, 'landmark-pengadilan-negeri', selatanRoads],
  ];
  for (const [root, name, roads] of cases) {
    const grp = root.getObjectByName(name);
    const bad = [];
    grp.traverse((m) => {
      if (!m.isMesh) return;
      m.updateWorldMatrix(true, false);
      const pos = m.geometry.getAttribute('position');
      const e = m.matrixWorld.elements;
      if (m.geometry.type === 'ExtrudeGeometry') {
        const seen = new Set();
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
          const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
          const key = `${Math.round(vx * 10)},${Math.round(vz * 10)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const hit = auditPlacements([{ id: 'pt', r: [vx - 0.05, vz - 0.05, vx + 0.05, vz - 0.05, vx + 0.05, vz + 0.05, vx - 0.05, vz + 0.05] }], roads)[0];
          if (hit.atGrade.road > 0) bad.push({ name, mesh: m.geometry.type, vx: +vx.toFixed(1), vz: +vz.toFixed(1), hits: hit.hits.map((h) => h.id) });
        }
      } else {
        const hit = auditPlacements([{ id: name, r: meshBoundsRing(m) }], roads)[0];
        if (hit.atGrade.road > 0) bad.push({ name, mesh: m.geometry.type, area: hit.atGrade.road, hits: hit.hits.map((h) => h.id) });
      }
    });
    assert.equal(bad.length, 0, `${name} overlaps roads: ${JSON.stringify(bad.slice(0, 5))}`);
  }
});
