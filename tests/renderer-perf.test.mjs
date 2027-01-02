import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeShadowAutoUpdate,
  hasPerceptibleCameraMotion,
  resolveDynamicPixelRatio,
  shouldUsePostComposer,
} from '../src/engine/renderer.js';

test('shouldUsePostComposer bypasses EffectComposer when bloomPass is disabled', () => {
  const composer = {};
  const renderPass = {};
  assert.equal(shouldUsePostComposer(composer, renderPass, { enabled: false }), false);
  assert.equal(shouldUsePostComposer(composer, renderPass, null), false);
  assert.equal(shouldUsePostComposer(null, renderPass, { enabled: true }), false);
  assert.equal(shouldUsePostComposer(composer, null, { enabled: true }), false);
  assert.equal(shouldUsePostComposer(composer, renderPass, { enabled: true }), true);
});

test('computeShadowAutoUpdate never enables autoUpdate when activeShadows is false', () => {
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: false,
      moving: false,
      daylightIllustration: false,
      now: 1000,
      lastShadowFrame: 0,
    }),
    false
  );
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: false,
      moving: true,
      daylightIllustration: true,
      now: 1000,
      lastShadowFrame: 0,
    }),
    false
  );
});

test('computeShadowAutoUpdate throttles daytime illustration shadows to 30 Hz while moving', () => {
  const intervalMs = 1000 / 30;
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: true,
      moving: true,
      daylightIllustration: true,
      now: 100 + 16,
      lastShadowFrame: 100,
      intervalMs,
    }),
    false
  );
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: true,
      moving: true,
      daylightIllustration: true,
      now: 100 + intervalMs,
      lastShadowFrame: 100,
      intervalMs,
    }),
    true
  );
  // Stationary camera or non-daylight-illustration keeps autoUpdate active every frame.
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: true,
      moving: false,
      daylightIllustration: true,
      now: 100 + 5,
      lastShadowFrame: 100,
      intervalMs,
    }),
    true
  );
  assert.equal(
    computeShadowAutoUpdate({
      activeShadows: true,
      moving: true,
      daylightIllustration: false,
      now: 100 + 5,
      lastShadowFrame: 100,
      intervalMs,
    }),
    true
  );
});

test('resolveDynamicPixelRatio drops to DPR 1 during motion and restores after 140 ms stillness', () => {
  const start = resolveDynamicPixelRatio({
    moving: true,
    targetDpr: 2,
    motionDprActive: false,
    now: 500,
    lastMotionTime: -Infinity,
  });
  assert.deepEqual(start, { dpr: 1, motionDprActive: true, lastMotionTime: 500 });

  const waiting = resolveDynamicPixelRatio({
    moving: false,
    targetDpr: 2,
    motionDprActive: start.motionDprActive,
    now: 639,
    lastMotionTime: start.lastMotionTime,
  });
  assert.deepEqual(waiting, { dpr: 1, motionDprActive: true, lastMotionTime: 500 });

  const restored = resolveDynamicPixelRatio({
    moving: false,
    targetDpr: 2,
    motionDprActive: waiting.motionDprActive,
    now: 640,
    lastMotionTime: waiting.lastMotionTime,
  });
  assert.deepEqual(restored, { dpr: 2, motionDprActive: false, lastMotionTime: 500 });

  // When target DPR is already <= 1, motion never activates downscaling.
  const lowDpr = resolveDynamicPixelRatio({
    moving: true,
    targetDpr: 1,
    motionDprActive: false,
    now: 700,
    lastMotionTime: -Infinity,
  });
  assert.deepEqual(lowDpr, { dpr: 1, motionDprActive: false, lastMotionTime: 700 });
});

test('hasPerceptibleCameraMotion ignores tiny damping drift and catches real pan/orbit/zoom/tween', () => {
  const base = {
    posDelta: 0,
    tgtDelta: 0,
    zoomRelDelta: 0,
    quatAngle: 0,
    viewHalfH: 200,
    hasTween: false,
  };
  assert.equal(hasPerceptibleCameraMotion(base), false);
  assert.equal(
    hasPerceptibleCameraMotion({ ...base, posDelta: 0.25, tgtDelta: 0.2, zoomRelDelta: 0.001, quatAngle: 0.0005 }),
    false
  );
  assert.equal(hasPerceptibleCameraMotion({ ...base, posDelta: 0.35 }), true);
  assert.equal(hasPerceptibleCameraMotion({ ...base, tgtDelta: 0.35 }), true);
  assert.equal(hasPerceptibleCameraMotion({ ...base, zoomRelDelta: 0.002 }), true);
  assert.equal(hasPerceptibleCameraMotion({ ...base, quatAngle: 0.0015 }), true);
  assert.equal(hasPerceptibleCameraMotion({ ...base, hasTween: true }), true);
});
