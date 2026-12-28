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
