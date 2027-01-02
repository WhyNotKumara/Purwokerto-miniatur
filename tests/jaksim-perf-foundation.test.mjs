import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  indexStaticTriangles,
  quantizeStaticGeometry,
  wrapSharedGeometry,
} from '../src/core/geometry-opt.js';
import { createChunkColdStore } from '../src/core/geometry-cold-store.js';
import { createTerrainSampler } from '../src/core/terrain-sampler.js';
import { batchStaticLandmarkGroup } from '../src/world/landmark-batcher.js';
import { buildPurwokertoBaratLandmarks } from '../src/world/landmarks/purwokerto-barat-landmarks.js';

const ROOT = process.cwd();

test('indexStaticTriangles reduces duplicate vertices while preserving triangle count and attributes', () => {
  // 2 triangles forming a quad (6 non-indexed vertices -> 4 unique vertices)
  const positions = new Float32Array([
    0, 0, 0,
    1, 0, 0,
    1, 1, 0,
    0, 0, 0,
    1, 1, 0,
    0, 1, 0,
  ]);
  const normals = new Float32Array([
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
    0, 0, 1,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));

  indexStaticTriangles(g);
  assert.ok(g.index, 'expected index buffer to be created');
  assert.equal(g.index.count, 6);
  assert.equal(g.attributes.position.count, 4);
  assert.equal(g.attributes.normal.count, 4);
  assert.ok(g.index.array instanceof Uint16Array);
});

test('quantizeStaticGeometry converts Float32 normals/colors safely and skips HDR colors', () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 1, 0, 0, 0, 0, -1]), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0, 0.5, 1, 1, 1, 1, 0.25, 0.75, 0]), 3));

  quantizeStaticGeometry(g);
  assert.ok(g.attributes.normal.array instanceof Int8Array);
  assert.equal(g.attributes.normal.normalized, true);
  assert.ok(g.attributes.color.array instanceof Uint8Array);
  assert.equal(g.attributes.color.normalized, true);

  const hdr = new THREE.BufferGeometry();
  hdr.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  hdr.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1.8, 0.2, 0.1, 1.5, 0, 0, 2.0, 0.5, 0.2]), 3));
  quantizeStaticGeometry(hdr);
  assert.ok(hdr.attributes.color.array instanceof Float32Array, 'HDR color must stay Float32');
});

test('wrapSharedGeometry gives unique geometry.id sharing attribute buffers and disposes safely', () => {
  const base = new THREE.BoxGeometry(2, 2, 2);
  const w1 = wrapSharedGeometry(base);
  const w2 = wrapSharedGeometry(base);
  assert.notEqual(w1.id, w2.id);
  assert.notEqual(w1.id, base.id);
  assert.equal(w1.attributes.position, base.attributes.position);
  assert.equal(w1.index, base.index);

  w1.dispose();
  assert.ok(base.attributes.position.array.length > 0, 'base attributes must survive wrapper dispose');
  assert.ok(w2.attributes.position.array.length > 0, 'sibling wrapper must survive dispose');
});

test('batchStaticLandmarkGroup collapses Purwokerto Barat draw calls >=85% preserving tris, bbox, and materials', () => {
  const dem = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/terrain-dem.json'), 'utf8'));
  const bespoke = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/bespoke-shapes.json'), 'utf8'));
  const pwtBarat = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/districts/purwokerto-barat.json'), 'utf8'));
  const sampler = createTerrainSampler(dem, 1.0);
  const rig = buildPurwokertoBaratLandmarks(bespoke, pwtBarat, sampler, {});

  const measure = (grp) => {
    grp.updateMatrixWorld(true);
    let meshes = 0;
    let tris = 0;
    const mats = new Set();
    const box = new THREE.Box3();
    grp.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh) {
        meshes++;
        const g = o.geometry;
        tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
        mats.add(o.material);
        g.computeBoundingBox();
        const p = g.attributes.position;
        const v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
          v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(o.matrixWorld);
          box.expandByPoint(v);
        }
      }
    });
    return { meshes, tris: Math.round(tris), mats, box };
  };

  const before = measure(rig.group);
  const stats = batchStaticLandmarkGroup(rig.group, { namePrefix: 'pwt-barat' });
  const after = measure(rig.group);

  assert.equal(stats.beforeMeshes, before.meshes);
  assert.equal(stats.afterMeshes, after.meshes);
  assert.ok(
    after.meshes <= before.meshes * 0.15,
    `expected >=85% reduction, got ${before.meshes} -> ${after.meshes}`
  );
  assert.equal(after.tris, before.tris);
  assert.equal(after.mats.size, before.mats.size);
  for (const m of before.mats) {
    assert.ok(after.mats.has(m), 'shared material reference must be preserved for dusk glow');
  }
  assert.ok(after.box.min.distanceTo(before.box.min) < 0.05);
  assert.ok(after.box.max.distanceTo(before.box.max) < 0.05);

  // Confirm dusk glow setter still mutates preserved materials without error
  rig.setDuskGlow(0.8);
});

test('createChunkColdStore enforces LRU cap, skips active chunks, and evicts distant/all', () => {
  const store = createChunkColdStore({ maxResidentChunks: 2, evictRadiusM: 1000 });
  const makeChunk = (cx, cz) => ({
    cx,
    cz,
    detailHydrated: true,
    inActiveRange: false,
    evictCount: 0,
    evictDetail() {
      this.detailHydrated = false;
      this.evictCount++;
    },
  });

  const c1 = makeChunk(0, 0);
  const c2 = makeChunk(500, 0);
  const c3 = makeChunk(1500, 0);

  store.registerHydrated(c1);
  store.registerHydrated(c2);
  store.touch(c1); // c2 is now LRU
  store.registerHydrated(c3); // should evict c2

  assert.equal(c2.detailHydrated, false);
  assert.equal(c1.detailHydrated, true);
  assert.equal(c3.detailHydrated, true);
  assert.equal(store.getStats().residentChunks, 2);
  assert.equal(store.getStats().totalEvictions, 1);

  // evictDistant from (0,0) evicts c3 (dist 1500 > 1000), keeps c1
  store.evictDistant({ x: 0, z: 0 }, false);
  assert.equal(c3.detailHydrated, false);
  assert.equal(c1.detailHydrated, true);
  assert.equal(store.getStats().residentChunks, 1);

  // forceAll evicts remaining c1
  c1.inActiveRange = true;
  store.evictDistant({ x: 0, z: 0 }, true);
  assert.equal(c1.detailHydrated, false);
  assert.equal(store.getStats().residentChunks, 0);
  assert.equal(store.getStats().totalEvictions, 3);
});
