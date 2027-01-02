import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { roadSurfaceWidth } from '../src/core/road-profile.js';

const bespoke = JSON.parse(fs.readFileSync(new URL('../public/data/bespoke-shapes.json', import.meta.url)));
const pt = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-timur.json', import.meta.url)));
const pb = JSON.parse(fs.readFileSync(new URL('../public/data/districts/purwokerto-barat.json', import.meta.url)));

function ptSegDist(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / l2));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

function minDistToRoad(px, pz, road) {
  let d = Infinity;
  for (let i = 0; i < road.p.length - 2; i += 2) {
    d = Math.min(d, ptSegDist(px, pz, road.p[i], road.p[i + 1], road.p[i + 2], road.p[i + 3]));
  }
  return d;
}

test('Jembatan Ir. Soekarno aligns on OSM bridge w997599878 with >= 5.8 m carriageway clearance', async () => {
  const { buildAlunAlunLandmarks } = await import('../src/world/landmarks/alun-alun-landmarks.js');
  const sampler = { getTerrainHeight: () => 0 };
  const { group: root, setDuskGlow } = buildAlunAlunLandmarks(bespoke, sampler, {});
  const bridge = pb.roads.find((r) => r.id === 'w997599878');
  assert.ok(bridge, 'OSM bridge w997599878 must exist in purwokerto-barat.json');

  const obj = root.getObjectByName('landmark-jembatan-ir-soekarno');
  assert.ok(obj, 'landmark-jembatan-ir-soekarno must be built');
  const midX = (bridge.p[0] + bridge.p[2]) * 0.5;
  const midZ = (bridge.p[1] + bridge.p[3]) * 0.5;
  assert.ok(Math.abs(obj.position.x - midX) < 0.05);
  assert.ok(Math.abs(obj.position.z - midZ) < 0.05);

  const expectedYaw = Math.atan2(bridge.p[2] - bridge.p[0], bridge.p[3] - bridge.p[1]);
  assert.ok(Math.abs(obj.rotation.y - expectedYaw) < 0.01);

  assert.ok(obj.userData.archRadius >= 8.5 && obj.userData.archRadius <= 9.5);
  assert.ok(obj.userData.minCarriagewayClearance >= 5.8, `clearance ${obj.userData.minCarriagewayClearance} < 5.8`);

  const ribs = [];
  const leds = [];
  obj.traverse((child) => {
    if (child.name === 'soekarno-arch-rib') ribs.push(child);
    if (child.name === 'soekarno-arch-led') leds.push(child);
  });
  const frame = obj.getObjectByName('soekarno-arch-frame');
  assert.equal(frame.scale.y, 1.14);
  assert.equal(frame.scale.x, 1);
  assert.ok([...ribs,...leds].every(part => part.parent === frame));
  assert.ok(ribs.length >= 5, `expected >= 5 arch ribs, got ${ribs.length}`);
  assert.equal(leds.length, ribs.length, 'each arch rib should carry dusk LED accent');
  assert.ok(obj.getObjectByName('soekarno-side-railings'));

  // Verify setDuskGlow modulates arch LED emissive intensity
  setDuskGlow(0);
  const dayE = leds[0].material.emissiveIntensity;
  setDuskGlow(1);
  const nightE = leds[0].material.emissiveIntensity;
  assert.ok(nightE > dayE + 0.5, `expected night glow ${nightE} >> day glow ${dayE}`);
});

test('Menara Teratai compound includes full plaza, radial walkways, parking, fence, gate & basin clearing OSM roads', async () => {
  const { buildAlunAlunLandmarks } = await import('../src/world/landmarks/alun-alun-landmarks.js');
  const sampler = { getTerrainHeight: () => 0 };
  const { group: root } = buildAlunAlunLandmarks(bespoke, sampler, {});
  const teratai = root.getObjectByName('landmark-menara-teratai');
  assert.ok(teratai);
  for (const part of [
    'menara-teratai-compound',
    'menara-teratai-radial-walkways',
    'menara-teratai-driveway-parking',
    'menara-teratai-perimeter-fence',
    'menara-teratai-main-gate',
    'menara-teratai-ticket-booth',
    'menara-teratai-retention-basin',
  ]) {
    assert.ok(teratai.getObjectByName(part), `missing ${part}`);
  }

  const lot = teratai.getObjectByName('menara-teratai-driveway-parking');
  assert.ok(lot.position.x > 0 && lot.position.z < 0, 'parkir di timur laut menara');
  for (const name of ['convention-hall', 'dprd-banyumas', 'madhang-maning-park', 'akses-kolam-retensi']) {
    assert.equal(teratai.getObjectsByProperty('name', name).length, 1, name);
  }
  assert.ok(teratai.getObjectByName('dprd-banyumas').position.x > teratai.getObjectByName('convention-hall').position.x);

  // Verify west fence world X (-202.4 - 73.5 = -275.9) clears Jl. Bung Karno w997599875
  const bungKarno = pb.roads.find((r) => r.id === 'w997599875');
  const bkHalf = roadSurfaceWidth(bungKarno) * 0.5;
  for (const lz of [-66.0, -30, 0, 30, 84]) {
    const d = minDistToRoad(-202.4 - 73.5, 812.7 + lz, bungKarno);
    assert.ok(d > bkHalf + 1.5, `west fence at lz=${lz} too close to Jl. Bung Karno (${d.toFixed(2)} <= ${(bkHalf + 1.5).toFixed(2)})`);
  }

  // Verify north fence world Z (812.7 - 66.0 = 746.7) clears north service road w1154995806
  const northRoad = pt.roads.find((r) => r.id === 'w1154995806');
  const nrHalf = roadSurfaceWidth(northRoad) * 0.5;
  for (const lx of [-73.5, -30, 0, 30, 60.5]) {
    const d = minDistToRoad(-202.4 + lx, 812.7 - 66.0, northRoad);
    assert.ok(d > nrHalf + 1.0, `north fence at lx=${lx} too close to w1154995806 (${d.toFixed(2)})`);
  }
});

test('Alun-alun, Pendopo Si Panji, and Rita SuperMall complete 1-compound parcels without encroaching roads', async () => {
  const { buildAlunAlunLandmarks } = await import('../src/world/landmarks/alun-alun-landmarks.js');
  const sampler = { getTerrainHeight: () => 0 };
  const { group: root } = buildAlunAlunLandmarks(bespoke, sampler, {});

  assert.ok(root.getObjectByName('alun-perimeter-granite-curb'));
  assert.ok(root.getObjectByName('alun-perimeter-hedges'));
  assert.ok(root.getObjectByName('pendopo-perimeter-fence'));
  assert.ok(root.getObjectByName('pendopo-internal-driveway'));
  assert.ok(root.getObjectByName('pendopo-vip-parking'));
  assert.ok(root.getObjectByName('rita-front-dropoff-apron'));
  assert.ok(root.getObjectByName('rita-perimeter-bollards'));
  assert.ok(root.getObjectByName('rita-rear-service-apron'));

  // Pendopo front fence clears Jl. Kabupaten w189196437
  const jlKab = pt.roads.find((r) => r.id === 'w189196437');
  const kabHalf = roadSurfaceWidth(jlKab) * 0.5;
  for (const [fx, fz] of [[-527.5, -35], [-490, -35], [-459.7, -34.2], [-448.2, -33.2], [-429.8, -33], [-402, -33]]) {
    const d = minDistToRoad(fx, fz, jlKab);
    assert.ok(d > kabHalf + 3.0, `pendopo fence [${fx},${fz}] too close to Jl. Kabupaten (${d.toFixed(2)})`);
  }

  // Rita front bollards clear Jl. Jend. Soedirman w1140694513 & w1140694512 and rear road w182797766 stays clear
  const sud1 = pt.roads.find((r) => r.id === 'w1140694513');
  const sud2 = pt.roads.find((r) => r.id === 'w1140694512');
  const slamet = pt.roads.find((r) => r.id === 'w182797766');
  const bol = root.getObjectByName('rita-perimeter-bollards');
  bol.traverse((m) => {
    if (!m.isMesh) return;
    m.updateWorldMatrix(true, false);
    const pos = m.geometry.getAttribute('position');
    const mw = m.matrixWorld.elements;
    for (let i = 0; i < pos.count; i += 6) {
      const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
      const vx = mw[0] * lx + mw[4] * ly + mw[8] * lz + mw[12];
      const vz = mw[2] * lx + mw[6] * ly + mw[10] * lz + mw[14];
      assert.ok(minDistToRoad(vx, vz, sud1) > roadSurfaceWidth(sud1) * 0.5, `bollard encroaches sud1 at ${vx.toFixed(1)},${vz.toFixed(1)}`);
      assert.ok(minDistToRoad(vx, vz, sud2) > roadSurfaceWidth(sud2) * 0.5, `bollard encroaches sud2 at ${vx.toFixed(1)},${vz.toFixed(1)}`);
      assert.ok(minDistToRoad(vx, vz, slamet) > roadSurfaceWidth(slamet) * 0.5, `bollard encroaches rear Slamet Riyadi at ${vx.toFixed(1)},${vz.toFixed(1)}`);
    }
  });
});
