import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { pointInFlatRing } from '../src/core/math.js';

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
