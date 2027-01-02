import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  buildUnderpassBundaranLandmarks,
  mountUnderpassBundaranLandmark,
  EAST_MEDIAN_SPINE,
  WEST_MEDIAN_SPINE,
  SOUTH_SPLITTER_RING,
} from '../src/world/landmarks/underpass-bundaran-landmarks.js';
import {
  BUNDARAN_APPROACH_IDS,
  STRAY_UNDERPASS_CROSSING_ID,
  UNDERPASS_SMOOTH_IDS,
  clipStrayUnderpassCrossing,
  computeMiteredRibbonFrames,
  pushSmoothMiteredRibbon,
  trimPolylineOutsideCircle,
} from '../src/core/underpass-bundaran-roads.js';
import { buildPurwokertoBaratLandmarks } from '../src/world/landmarks/purwokerto-barat-landmarks.js';
import { TUGU_CENTER, TUGU_RING_INNER_R, TUGU_RING_OUTER_R } from '../src/core/road-profile.js';
import { UNDERPASS_TRENCH_SPINE } from '../src/core/underpass-jenderal-soedirman.js';
import { auditPlacements } from '../scripts/lib/placement-overlap.mjs';

const load = (file) => JSON.parse(fs.readFileSync(new URL(`../public/data/${file}`, import.meta.url)));

function minDistToPoly(x, z, p) {
  let best = Infinity;
  for (let i = 0; i < p.length - 2; i += 2) {
    const x0 = p[i], z0 = p[i + 1], x1 = p[i + 2], z1 = p[i + 3];
    const dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz)));
  }
  return best;
}

test('Underpass + Bundaran standalone module replaces legacy groups cleanly without duplicates', () => {
  const barat = load('districts/purwokerto-barat.json');
  const bespoke = load('bespoke-shapes.json');
  const sampler = { getTerrainHeight: () => 0 };
  const rig = buildPurwokertoBaratLandmarks(bespoke, barat, sampler, {});
  assert.ok(rig.group.getObjectByName('landmark-tugu-gada-rujak-polo'));
  assert.ok(rig.group.getObjectByName('landmark-underpass-jenderal-soedirman'));

  const mounted = mountUnderpassBundaranLandmark(rig, barat, sampler, {});
  assert.ok(mounted);
  let tuguCount = 0;
  let upCount = 0;
  rig.group.traverse((obj) => {
    if (obj.name === 'landmark-tugu-gada-rujak-polo') tuguCount++;
    if (obj.name === 'landmark-underpass-jenderal-soedirman') upCount++;
  });
  assert.equal(tuguCount, 1, 'must have exactly 1 Tugu group after mount');
  assert.equal(upCount, 1, 'must have exactly 1 Underpass group after mount');
  assert.ok(rig.group.getObjectByName('underpass-median-east'), 'missing continuous east median');
  assert.ok(rig.group.getObjectByName('underpass-median-west'), 'missing continuous west median');
  assert.ok(rig.group.getObjectByName('bundaran-south-splitter-island'), 'missing south splitter island');
  assert.equal(rig.group.getObjectByName('bundaran-ne-splitter-island'), undefined, 'stray NE wedge must be removed');
  assert.ok(rig.group.getObjectByName('underpass-verified-road-signs'), 'missing verified road signs group');
});

test('Smooth mitered ribbons share vertices with zero V-gaps and trim markings cleanly outside Bundaran', () => {
  const barat = load('districts/purwokerto-barat.json');
  const ew = barat.roads.find((r) => r.id === 'w749670389').p;
  const pos = [];
  const uv = [];
  const emitted = pushSmoothMiteredRibbon(pos, uv, ew, 6.8, 0.34, { getTerrainHeight: () => 0 }, {
    spacing: 2.8, uvScale: 18, uMin: 0.16, uMax: 0.84,
  });
  assert.ok(emitted >= 50, `expected smooth resampled ribbon (>=50 quads), got ${emitted}`);
  // Every quad samples strictly unpainted interior UV (0.16..0.84)
  for (let i = 0; i < uv.length; i += 2) {
    assert.ok(uv[i] >= 0.159 && uv[i] <= 0.841, `UV u=${uv[i]} leaks baked shoulder edge`);
  }
  // Adjacent quads share exact left/right vertices (zero V-gaps)
  const stride = 18; // 6 vertices * 3 floats per quad
  for (let q = 0; q < emitted - 1; q++) {
    const o0 = q * stride;
    const o1 = (q + 1) * stride;
    // q's f1.rx, f1.rz = indices +6..+8; q+1's f0.rx, f0.rz = indices +3..+5
    assert.ok(Math.hypot(pos[o0 + 6] - pos[o1 + 3], pos[o0 + 8] - pos[o1 + 5]) < 1e-4, 'gap on right edge');
    // q's f1.lx, f1.lz = indices +15..+17; q+1's f0.lx, f0.lz = indices +0..+2
    assert.ok(Math.hypot(pos[o0 + 15] - pos[o1 + 0], pos[o0 + 17] - pos[o1 + 2]) < 1e-4, 'gap on left edge');
  }
  // Check miter frame width stays near constant (within clamped miter bounds)
  const frames = computeMiteredRibbonFrames(ew, 6.8, 0);
  for (const f of frames) {
    const w = Math.hypot(f.lx - f.rx, f.lz - f.rz);
    assert.ok(w >= 6.75 && w <= 8.75, `abnormal mitered width: ${w.toFixed(2)} m`);
  }

  // All approach markings trimmed outside R_outer + 1.8 m (23.3 m) stay completely out of the ring
  const markR = TUGU_RING_OUTER_R + 1.8;
  for (const id of [...BUNDARAN_APPROACH_IDS, ...UNDERPASS_SMOOTH_IDS]) {
    const road = barat.roads.find((r) => r.id === id);
    if (!road) continue;
    for (const run of trimPolylineOutsideCircle(road.p, TUGU_CENTER[0], TUGU_CENTER[1], markR)) {
      for (let i = 0; i < run.length; i += 2) {
        const d = Math.hypot(run[i] - TUGU_CENTER[0], run[i + 1] - TUGU_CENTER[1]);
        assert.ok(d >= markR - 0.05, `${id} marking intrudes into roundabout ring: d=${d.toFixed(2)} m`);
      }
    }
  }

  // Stray OSM stub w774908333 is clipped cleanly south of underpass trench & river bank
  const stub = barat.roads.find((r) => r.id === STRAY_UNDERPASS_CROSSING_ID);
  assert.ok(stub, 'raw compiled w774908333 must remain intact in data');
  const clipped = clipStrayUnderpassCrossing(stub.p);
  assert.ok(clipped.length >= 4, 'southern portion of w774908333 should still render');
  for (let i = 1; i < clipped.length; i += 2) {
    assert.ok(clipped[i] >= 249.99, `w774908333 still crosses underpass trench at z=${clipped[i]}`);
  }
});

test('Continuous center median connects south splitter island to east portal with vehicle clearance', () => {
  const barat = load('districts/purwokerto-barat.json');
  const ew = barat.roads.find((r) => r.id === 'w749670389').p;
  const we = barat.roads.find((r) => r.id === 'w749670390').p;
  const wn = barat.roads.find((r) => r.id === 'w749670393').p;
  const ws = barat.roads.find((r) => r.id === 'w749670395').p;

  const [ex0, ez0] = EAST_MEDIAN_SPINE[0];
  const [ex1, ez1] = EAST_MEDIAN_SPINE.at(-1);
  assert.ok(Math.hypot(ex0 - SOUTH_SPLITTER_RING[2][0], ez0 - SOUTH_SPLITTER_RING[2][1]) < 0.5);
  assert.ok(Math.hypot(ex1 - UNDERPASS_TRENCH_SPINE[4][0], ez1 - UNDERPASS_TRENCH_SPINE[4][1]) < 0.5);

  for (const [x, z] of EAST_MEDIAN_SPINE) {
    assert.ok(minDistToPoly(x, z, ew) >= 3.9, `east median too close to w749670389 at (${x},${z})`);
    assert.ok(minDistToPoly(x, z, we) >= 3.9, `east median too close to w749670390 at (${x},${z})`);
  }

  const [wx0, wz0] = WEST_MEDIAN_SPINE[0];
  assert.ok(Math.hypot(wx0 - UNDERPASS_TRENCH_SPINE[6][0], wz0 - UNDERPASS_TRENCH_SPINE[6][1]) < 0.5);
  for (const [x, z] of WEST_MEDIAN_SPINE) {
    assert.ok(minDistToPoly(x, z, wn) >= 3.8, `west median too close to w749670393 at (${x},${z})`);
    assert.ok(minDistToPoly(x, z, ws) >= 3.8, `west median too close to w749670395 at (${x},${z})`);
  }
});

test('Verified road signs sit on correct outer sides and clear all asphalt carriageways', () => {
  const barat = load('districts/purwokerto-barat.json');
  const { group } = buildUnderpassBundaranLandmarks(barat, { getTerrainHeight: () => 0 }, {});
  const mustExist = [
    'sign-bundaran-prohibition',
    'sign-no-stop-east',
    'sign-no-stop-west',
    'sign-steep-grade-west',
    'sign-chevron-east',
    'sign-chevron-west',
  ];
  for (const name of mustExist) {
    assert.ok(group.getObjectByName(name), `missing verified sign: ${name}`);
  }

  // East chevron & no-stop must be on the SOUTH side (higher Z than trench spine midpoint ~189)
  const eastNoStop = group.getObjectByName('sign-no-stop-east');
  const eastChev = group.getObjectByName('sign-chevron-east');
  assert.ok(eastNoStop.position.z > 180, `east no-stop sign on wrong side: z=${eastNoStop.position.z}`);
  assert.ok(eastChev.position.z > 194, `east chevron on wrong side (must be south outer curve): z=${eastChev.position.z}`);

  // Bundaran prohibition sign stays strictly outside outer roundabout carriageway (R > 21.5 m)
  const bSign = group.getObjectByName('sign-bundaran-prohibition');
  const bR = Math.hypot(bSign.position.x - TUGU_CENTER[0], bSign.position.z - TUGU_CENTER[1]);
  assert.ok(bR > TUGU_RING_OUTER_R + 1.0, `bundaran sign enters carriageway: r=${bR.toFixed(2)} m`);

  // Check south splitter vertices clear roundabout & approaches
  const ew = barat.roads.find((r) => r.id === 'w749670389').p;
  const we = barat.roads.find((r) => r.id === 'w749670390').p;
  for (const [x, z] of SOUTH_SPLITTER_RING) {
    assert.ok(Math.hypot(x - TUGU_CENTER[0], z - TUGU_CENTER[1]) > TUGU_RING_OUTER_R + 0.5);
    assert.ok(minDistToPoly(x, z, ew) >= 3.4);
    assert.ok(minDistToPoly(x, z, we) >= 3.4);
  }
});

test('Underpass + Bundaran buildings audit: zero overlap with nearby OSM buildings & clean invariants', () => {
  const barat = load('districts/purwokerto-barat.json');
  const { group } = buildUnderpassBundaranLandmarks(barat, { getTerrainHeight: () => 0 }, {});
  const nearby = barat.buildings.filter((b) => b.cx >= -1400 && b.cx <= -1160 && b.cz >= -70 && b.cz <= 220);

  const tugu = group.getObjectByName('landmark-tugu-gada-rujak-polo');
  tugu.updateMatrixWorld(true);
  let maxR = 0;
  tugu.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.getAttribute('position');
    const e = m.matrixWorld.elements;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) * e[0] + pos.getY(i) * e[4] + pos.getZ(i) * e[8] + e[12];
      const vz = pos.getX(i) * e[2] + pos.getY(i) * e[6] + pos.getZ(i) * e[10] + e[14];
      maxR = Math.max(maxR, Math.hypot(vx - TUGU_CENTER[0], vz - TUGU_CENTER[1]));
    }
  });
  assert.ok(maxR <= 12.75, `Tugu central island extends into carriageway: maxR=${maxR.toFixed(2)} m`);

  const medRoad = { id: 'med', kind: 'road', p: EAST_MEDIAN_SPINE.flat(), width: 1.2 };
  const hits = auditPlacements(nearby, [medRoad]).filter((h) => h.atGrade.road > 0);
  assert.equal(hits.length, 0, `Buildings overlap east median: ${JSON.stringify(hits.map((h) => h.id))}`);

  for (const rel of [
    '../src/core/underpass-bundaran-roads.js',
    '../src/world/landmarks/underpass-bundaran-landmarks.js',
  ]) {
    const src = fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.ok(!/\bMath\.random\s*\(/.test(src), `Math.random in ${rel}`);
    assert.ok(!/\bonBeforeCompile\b|\bcustomProgramCacheKey\b/.test(src), `shader patch in ${rel}`);
    assert.ok(!/gacoan|dikichi/i.test(src), `forbidden brand in ${rel}`);
  }
  const dossier = fs.readFileSync(new URL('../docs/research/dossier-underpass-purwokerto.md', import.meta.url), 'utf8');
  assert.ok(!/gacoan|dikichi/i.test(dossier));
  assert.ok(dossier.includes('UNKNOWN'));
});
