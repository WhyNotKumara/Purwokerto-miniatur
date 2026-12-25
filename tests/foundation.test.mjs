import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { hashString, mulberry32, pointInFlatRing } from '../src/core/math.js';
import { createTerrainSampler } from '../src/core/terrain-sampler.js';
import { DEFAULT_VISUAL_MODE } from '../src/config.js';

const ROOT = process.cwd();

test('default visual mode is ilustrasi', () => {
  assert.equal(DEFAULT_VISUAL_MODE, 'ilustrasi');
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

test('pilot Alun-alun dataset has zero duplicate bespoke IDs and all 5 research dossiers exist', () => {
  const pilot = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'pilot-alun-alun.json'), 'utf8'));
  assert.ok(pilot.buildings.length >= 5000);
  const bespokeSet = new Set(pilot.bespokeIds);
  for (const b of pilot.buildings) {
    assert.equal(bespokeSet.has(b.id), false, `Bespoke ID ${b.id} leaked into generic buildings`);
  }
  const researchDocs = [
    'alun-alun-purwokerto.md',
    'menara-teratai.md',
    'stasiun-purwokerto.md',
    'rita-supermall.md',
    'gor-satria.md',
  ];
  for (const f of researchDocs) {
    const p = path.join(ROOT, 'docs', 'research', f);
    assert.equal(fs.existsSync(p), true, `Missing research dossier: ${f}`);
    const txt = fs.readFileSync(p, 'utf8');
    assert.ok(/UNKNOWN/.test(txt), `Research dossier ${f} must explicitly mark unverified details UNKNOWN`);
  }
});
