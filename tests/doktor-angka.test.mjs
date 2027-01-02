import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import east from '../public/data/districts/purwokerto-timur.json' with { type: 'json' };
import { buildGatotSubrotoCorridor, GATOT_SUBROTO_UPGRADED_IDS } from '../src/world/landmarks/civic-corridor-landmarks.js';
import { roadSurfaceWidth } from '../src/core/road-profile.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';
import { insetPolygonRing } from '../src/world/landmarks/alun-alun-landmarks.js';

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

function collectRoadOverlaps(obj, roads, label) {
  const bad = [];
  obj.updateWorldMatrix(true, true);
  obj.traverse((m) => {
    if (!m.isMesh || !m.geometry?.getAttribute('position')) return;
    if (m.userData?.isTerrainConforming && m.userData.footprintRing) {
      const hit = auditPlacements([{ id: m.name || label, r: m.userData.footprintRing }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ label, name: m.name, area: +hit.atGrade.road.toFixed(2), hits: hit.hits.map((h) => h.id) });
    } else if (m.geometry.type === 'ExtrudeGeometry') {
      const pos = m.geometry.getAttribute('position');
      const e = m.matrixWorld.elements;
      const seen = new Set();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const vx = x * e[0] + y * e[4] + z * e[8] + e[12];
        const vz = x * e[2] + y * e[6] + z * e[10] + e[14];
        const key = `${Math.round(vx * 10)},${Math.round(vz * 10)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const hit = auditPlacements([{ id: 'pt', r: [vx - 0.05, vz - 0.05, vx + 0.05, vz - 0.05, vx + 0.05, vz + 0.05, vx - 0.05, vz + 0.05] }], roads)[0];
        if (hit.atGrade.road > 0) bad.push({ label, name: m.name, type: m.geometry.type, vx: +vx.toFixed(1), vz: +vz.toFixed(1), hits: hit.hits.map((h) => h.id) });
      }
    } else if (m.name && (m.name.includes('fence') || m.name.includes('apron') || m.name.includes('drive') || m.name.includes('lawn'))) {
      const hit = auditPlacements([{ id: m.name, r: meshBoundsRing(m) }], roads)[0];
      if (hit.atGrade.road > 0) bad.push({ label, name: m.name, area: hit.atGrade.road, hits: hit.hits.map((h) => h.id) });
    }
  });
  return bad;
}

test('Masjid 17 faces Abiyasa across Dr Angka and uses dedicated building footprints', () => {
  const group = buildGatotSubrotoCorridor(east, { getTerrainHeight: () => 0 }, {});
  const mosque = group.getObjectByName('landmark-masjid-17');
  const hospital = group.getObjectByName('landmark-margono-abiyasa');
  const bounds = new Box3().setFromObject(mosque);
  assert.ok(bounds.max.z < -888);
  assert.ok(new Box3().setFromObject(hospital).min.z > -882);
  assert.equal(mosque.children.filter((m) => m.geometry?.parameters?.depth === 0.42).length, 17);
  for (const id of ['w851621400', 'w851621399', 'ov_717b24b1e0', 'w189647157']) {
    assert.ok(GATOT_SUBROTO_UPGRADED_IDS.has(id));
    assert.equal(east.buildings.filter((b) => b.id === id).length, 1);
  }
  const ward = east.buildings.find((b) => b.id === 'w189647157');
  const roads = east.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));
  const hits = auditPlacements([
    { id: 'ward', r: insetPolygonRing(ward.r, 0.8).flat() },
    { id: 'hall', r: [bounds.min.x, bounds.min.z, bounds.max.x, bounds.min.z, bounds.max.x, bounds.max.z, bounds.min.x, bounds.max.z] },
  ], roads);
  for (const hit of hits) assert.equal(hit.atGrade.road, 0);
});

test('Masjid 17 and Abiyasa are complete 1-compound parcels with zero at-grade road overlap', () => {
  const group = buildGatotSubrotoCorridor(east, { getTerrainHeight: () => 0 }, {});
  const roads = east.roads.filter((r) => !r.underground).map((r) => ({ ...r, kind: 'road', width: roadSurfaceWidth(r) }));

  // Masjid 17 compound essentials
  const m17Compound = group.getObjectByName('masjid-17-compound');
  assert.ok(m17Compound, 'missing masjid-17-compound');
  for (const name of [
    'masjid-17-courtyard-apron',
    'masjid-17-driveway',
    'masjid-17-parking-west',
    'masjid-17-parking-east',
    'masjid-17-fence',
    'm17-fence-west',
    'm17-fence-north',
    'm17-fence-east',
    'm17-fence-south',
    'masjid-17-main-gate',
  ]) {
    assert.ok(m17Compound.getObjectByName(name), `missing ${name}`);
  }

  // Abiyasa hospital compound essentials
  const abCompound = group.getObjectByName('abiyasa-compound');
  assert.ok(abCompound, 'missing abiyasa-compound');
  for (const name of [
    'abiyasa-forecourt-lawn',
    'abiyasa-parking-apron',
    'abiyasa-internal-driveway',
    'abiyasa-dropoff-apron',
    'abiyasa-ambulance-drive',
    'abiyasa-fence',
    'abiyasa-fence-north',
    'abiyasa-fence-east',
    'abiyasa-fence-west',
    'abiyasa-fence-west-flank',
    'abiyasa-entry-gate',
    'abiyasa-exit-gate',
    'abiyasa-pos-satpam',
  ]) {
    assert.ok(abCompound.getObjectByName(name), `missing ${name}`);
  }

  // Strict zero at-grade road overlap for both compound ground polygons & fences
  const badM17 = collectRoadOverlaps(m17Compound, roads, 'masjid-17-compound');
  const badAb = collectRoadOverlaps(abCompound, roads, 'abiyasa-compound');
  const badWings = [
    ...collectRoadOverlaps(group.getObjectByName('masjid-17-w851621399'), roads, 'masjid-17-w851621399'),
    ...collectRoadOverlaps(group.getObjectByName('masjid-17-ov_717b24b1e0'), roads, 'masjid-17-ov_717b24b1e0'),
  ];
  assert.equal(badM17.length, 0, `Masjid 17 compound overlaps roads: ${JSON.stringify(badM17.slice(0, 5))}`);
  assert.equal(badAb.length, 0, `Abiyasa compound overlaps roads: ${JSON.stringify(badAb.slice(0, 5))}`);
  assert.equal(badWings.length, 0, `Masjid 17 wings overlap roads: ${JSON.stringify(badWings.slice(0, 5))}`);

  // Verify fence pillar bounding boxes stay strictly off roads
  const fenceCheck = [];
  for (const fName of ['m17-fence-west', 'm17-fence-north', 'm17-fence-east', 'm17-fence-south', 'abiyasa-fence-north', 'abiyasa-fence-east', 'abiyasa-fence-west', 'abiyasa-fence-west-flank']) {
    const fg = group.getObjectByName(fName);
    fg.traverse((m) => {
      if (!m.isMesh) return;
      const hit = auditPlacements([{ id: fName, r: meshBoundsRing(m) }], roads)[0];
      if (hit.atGrade.road > 0) fenceCheck.push({ fName, area: +hit.atGrade.road.toFixed(2), hits: hit.hits.map((h) => h.id) });
    });
  }
  assert.equal(fenceCheck.length, 0, `Doktor Angka fences overlap roads: ${JSON.stringify(fenceCheck.slice(0, 5))}`);
});

test('Masjid 17 and Abiyasa aprons and parking bays conform above sloped Copernicus DEM', () => {
  // Mirrors real Dr. Angka slope (~74.9 m east to ~77.1 m NW)
  const slopedSampler = {
    getTerrainHeight: (x, z) => 74.91 + Math.max(0, (-317 - x) * 0.04) + Math.max(0, (-823 - z) * 0.008),
  };
  const group = buildGatotSubrotoCorridor(east, slopedSampler, {});
  group.updateWorldMatrix(true, true);

  let checkedAprons = 0;
  let checkedBays = 0;
  for (const compoundName of ['masjid-17-compound', 'abiyasa-compound']) {
    const compound = group.getObjectByName(compoundName);
    assert.ok(compound, `missing ${compoundName}`);
    compound.traverse((m) => {
      if (!m.isMesh) return;
      const pos = m.geometry.getAttribute('position');
      const e = m.matrixWorld.elements;
      if (m.userData?.isTerrainConforming) {
        checkedAprons++;
        const norm = m.geometry.getAttribute('normal');
        for (let i = 0; i < 49; i++) {
          assert.ok(norm.getY(i) > 0.5, `${m.name} top normal[${i}].y must face +Y up, got ${norm.getY(i).toFixed(3)}`);
          const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
          const vy = pos.getX(i) * e[1] + pos.getY(i) * e[5] + pos.getZ(i) * e[9] + e[13];
          const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
          const groundY = slopedSampler.getTerrainHeight(vx, vz);
          assert.ok(vy > groundY + 0.03, `${m.name} vertex ${i} buried: ${vy.toFixed(3)} <= ${groundY.toFixed(3)}`);
          assert.ok(vy < groundY + 0.45, `${m.name} vertex ${i} floating: ${vy.toFixed(3)} vs ${groundY.toFixed(3)}`);
        }
      }
      if (m.userData?.isParkingBays) {
        checkedBays++;
        const norm = m.geometry.getAttribute('normal');
        for (let i = 0; i < pos.count; i++) {
          assert.ok(norm.getY(i) > 0.5, `${m.name} stripe normal[${i}].y must face +Y up, got ${norm.getY(i).toFixed(3)}`);
          const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
          const vy = pos.getX(i) * e[1] + pos.getY(i) * e[5] + pos.getZ(i) * e[9] + e[13];
          const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
          const groundY = slopedSampler.getTerrainHeight(vx, vz);
          assert.ok(vy > groundY + 0.12, `${m.name} stripe buried: ${vy.toFixed(3)} <= ${groundY.toFixed(3)}`);
        }
      }
    });
  }
  assert.ok(checkedAprons >= 9, `expected >= 9 terrain-conforming aprons, got ${checkedAprons}`);
  assert.equal(checkedBays, 4, `expected 4 parking bay meshes, got ${checkedBays}`);
});
