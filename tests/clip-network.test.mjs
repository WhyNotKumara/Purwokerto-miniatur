import assert from 'node:assert/strict';
import test from 'node:test';
import { clipNetwork } from '../src/core/clip-network.js';

test('network clipping keeps crossings and splits roads that leave and re-enter the board', () => {
  const road = { id: 'w1', w: 6, p: [2, 3, 12, 3, 12, 7, 5, 7, 2, 7] };
  const rail = { p: [3, 2, 3, 8] };
  const result = clipNetwork({
    roads: [road, { p: [-1, -1, 0, 0] }],
    rails: [rail, { p: [4, 12, 4, -2] }],
    bridges: [{ p: [-3, 1, -3, 8] }],
  }, [0, 0, 10, 10]);
  assert.deepEqual(result.roads, [
    { id: 'w1', w: 6, p: [2, 3, 10, 3] },
    { id: 'w1', w: 6, p: [10, 7, 5, 7, 2, 7] },
  ]);
  assert.equal(road.p.length, 10);
  assert.equal(result.rails[0], rail);
  assert.deepEqual(result.rails[1].p, [4, 10, 4, 0]);
  assert.deepEqual(result.bridges, []);
});

test('clipLine splits polylines that exit on the border and re-enter on the border', () => {
  const result = clipNetwork({
    roads: [{ id: 'border-reentry', p: [2, 5, 10, 5, 14, 5, 14, 8, 10, 8, 2, 8] }],
  }, [0, 0, 10, 10]);
  assert.deepEqual(result.roads, [
    { id: 'border-reentry', p: [2, 5, 10, 5] },
    { id: 'border-reentry', p: [10, 8, 2, 8] },
  ]);

  const corner = clipNetwork({
    roads: [{ id: 'corner-touch', p: [2, 5, 10, 5, 12, 6, 10, 7, 2, 7] }],
  }, [0, 0, 10, 10]);
  assert.deepEqual(corner.roads, [
    { id: 'corner-touch', p: [2, 5, 10, 5] },
    { id: 'corner-touch', p: [10, 7, 2, 7] },
  ]);
});
