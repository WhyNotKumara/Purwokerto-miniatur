import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { roadSurfaceWidth } from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';
import {
  ANDHANG_PANGRENAN_PARK_ID,
  TUGU_ESTAFET_CENTER,
  buildBerkohGerilyaLandmarks,
} from '../src/world/landmarks/civic-corridor-landmarks.js';

const selatan = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-selatan.json', import.meta.url)));
const sampler = { getTerrainHeight: () => 0 };

function maxRadiusXZ(obj, cx, cz) {
  let maxR = 0;
  obj.updateWorldMatrix(true, true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry?.getAttribute('position')) return;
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

function meshBoundsRing(mesh) {
  mesh.updateWorldMatrix(true, false);
  const e = mesh.matrixWorld.elements;
  if (mesh.geometry?.type === 'BoxGeometry' && mesh.geometry.parameters) {
    const hw = mesh.geometry.parameters.width * 0.5;
    const hd = mesh.geometry.parameters.depth * 0.5;
    const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    return corners.flatMap(([lx, lz]) => [
      lx * e[0] + lz * e[8] + e[12],
      lx * e[2] + lz * e[10] + e[14],
    ]);
  }
  const pos = mesh.geometry.getAttribute('position');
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

test('Tugu Estafet sits centered inside Gerilya x Wahid Hasyim x S. Parman roundabout clearing carriageway', () => {
  const rbIds = ['w1146029532', 'w1146029533', 'w1146029543', 'w224707360', 'w1146029545', 'w1146029546', 'w1227374236'];
  const segs = rbIds.map((id) => selatan.roads.find((r) => r.id === id));
  const [cx, cz] = TUGU_ESTAFET_CENTER;
  let minDist = Infinity;
  for (const r of segs) {
    assert.ok(r, `missing roundabout segment ${r}`);
    for (let i = 0; i < r.p.length; i += 2) {
      minDist = Math.min(minDist, Math.hypot(r.p[i] - cx, r.p[i + 1] - cz));
    }
  }
  const innerRoadEdge = minDist - roadSurfaceWidth(segs[0]) / 2;
  const grp = buildBerkohGerilyaLandmarks(selatan, sampler, {});
  const tugu = grp.getObjectByName('landmark-tugu-estafet');
  assert.ok(tugu, 'missing landmark-tugu-estafet');
  assert.ok(tugu.getObjectByName('tugu-estafet-column'), 'missing tugu-estafet-column');
  assert.ok(tugu.getObjectByName('tugu-estafet-flame-accent'), 'missing tugu-estafet-flame-accent');
  const tuguR = maxRadiusXZ(tugu, cx, cz);
  assert.ok(tuguR < innerRoadEdge - 1.5, `Tugu Estafet radius ${tuguR.toFixed(2)} must clear roundabout edge ${innerRoadEdge.toFixed(2)} with buffer`);
});

test('Taman Kota Andhang Pangrenan is a complete 1-compound park with zero at-grade road overlap', () => {
  const parkPoly = selatan.landPolys.find((lp) => lp.id === ANDHANG_PANGRENAN_PARK_ID);
  assert.ok(parkPoly, 'missing w295950197 in purwokerto-selatan.json');

  const grp = buildBerkohGerilyaLandmarks(selatan, sampler, {});
  const park = grp.getObjectByName('landmark-andhang-pangrenan');
  assert.ok(park, 'missing landmark-andhang-pangrenan');

  for (const name of [
    'andhang-pangrenan-fence',
    'ap-fence-north',
    'ap-fence-east-north',
    'ap-fence-east-south',
    'ap-fence-south',
    'ap-fence-west',
    'andhang-pangrenan-main-gate',
    'andhang-pangrenan-loket',
    'andhang-pangrenan-east-gate',
    'andhang-pangrenan-parking-apron',
    'andhang-pangrenan-central-plaza',
    'andhang-pangrenan-east-promenade',
    'andhang-pangrenan-plaza-stage',
    'andhang-pangrenan-stage',
    'ap-lampion-walkway',
    'ap-gazebo-1',
    'ap-gazebo-4',
  ]) {
    assert.ok(park.getObjectByName(name), `missing ${name}`);
  }

  const roads = selatan.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const bad = [];

  // Check all fence meshes (rails, plinths, pillars) and extruded ground polygons against all roads
  for (const fName of ['ap-fence-north', 'ap-fence-ne1', 'ap-fence-ne2', 'ap-fence-ne3', 'ap-fence-east-north', 'ap-fence-east-south', 'ap-fence-south', 'ap-fence-west']) {
    const fg = park.getObjectByName(fName);
    fg.updateWorldMatrix(true, true);
    fg.traverse((m) => {
      if (!m.isMesh) return;
      const hit = auditPlacements([{ id: fName, r: meshBoundsRing(m) }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ fName, area: +hit.atGrade.road.toFixed(2), hits: hit.hits.map((h) => h.id) });
    });
  }

  park.updateWorldMatrix(true, true);
  park.traverse((m) => {
    if (!m.isMesh) return;
    if (m.userData?.isTerrainConforming && m.userData.footprintRing) {
      const hit = auditPlacements([{ id: m.name || 'park-apron', r: m.userData.footprintRing }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ name: m.name, area: +hit.atGrade.road.toFixed(2), hits: hit.hits.map((h) => h.id) });
      return;
    }
    if (m.geometry?.type !== 'ExtrudeGeometry') return;
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    const seen = new Set();
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
      const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
      const key = `${Math.round(vx * 10)},${Math.round(vz * 10)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const hit = auditPlacements([{ id: 'pt', r: [vx - 0.05, vz - 0.05, vx + 0.05, vz - 0.05, vx + 0.05, vz + 0.05, vx - 0.05, vz + 0.05] }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ name: m.name, vx: +vx.toFixed(1), vz: +vz.toFixed(1), hits: hit.hits.map((h) => h.id) });
    }
  });

  // Also check both gates & loket booth clear surrounding roads
  for (const gName of ['andhang-pangrenan-main-gate', 'andhang-pangrenan-east-gate', 'andhang-pangrenan-loket']) {
    const obj = park.getObjectByName(gName);
    obj.updateWorldMatrix(true, true);
    obj.traverse((m) => {
      if (!m.isMesh) return;
      const hit = auditPlacements([{ id: gName, r: meshBoundsRing(m) }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ gName, area: +hit.atGrade.road.toFixed(2), hits: hit.hits.map((h) => h.id) });
    });
  }

  assert.equal(bad.length, 0, `Andhang Pangrenan overlaps roads: ${JSON.stringify(bad.slice(0, 6))}`);
});

test('Andhang Pangrenan parking bays and aprons conform above sloped DEM', () => {
  const slopedSampler = {
    getTerrainHeight: (x, z) => 61.5 + (x - 1010) * 0.015 + (1820 - z) * 0.012,
  };
  const grp = buildBerkohGerilyaLandmarks(selatan, slopedSampler, {});
  const park = grp.getObjectByName('landmark-andhang-pangrenan');
  park.updateWorldMatrix(true, true);
  let bayCount = 0;
  let apronCount = 0;
  park.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    if (m.userData?.isParkingBays) {
      bayCount++;
      const norm = m.geometry.getAttribute('normal');
      for (let i = 0; i < pos.count; i++) {
        assert.ok(norm.getY(i) > 0.5, `${m.name} stripe normal[${i}].y must face +Y up, got ${norm.getY(i).toFixed(3)}`);
        const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
        const vy = pos.getX(i) * e[1] + pos.getY(i) * e[5] + pos.getZ(i) * e[9] + e[13];
        const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
        const groundY = slopedSampler.getTerrainHeight(vx, vz);
        assert.ok(vy > groundY + 0.11, `${m.name} stripe buried: ${vy.toFixed(3)} <= ${groundY.toFixed(3)}`);
      }
    }
    if (m.userData?.isTerrainConforming) {
      apronCount++;
      const norm = m.geometry.getAttribute('normal');
      for (let i = 0; i < 49; i++) {
        assert.ok(norm.getY(i) > 0.5, `${m.name} top normal[${i}].y must face +Y up, got ${norm.getY(i).toFixed(3)}`);
        const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
        const vy = pos.getX(i) * e[1] + pos.getY(i) * e[5] + pos.getZ(i) * e[9] + e[13];
        const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
        const groundY = slopedSampler.getTerrainHeight(vx, vz);
        assert.ok(vy > groundY + 0.05, `${m.name} vertex buried: ${vy.toFixed(3)} <= ${groundY.toFixed(3)}`);
      }
    }
  });
  assert.equal(bayCount, 2);
  assert.equal(apronCount, 5);
});
