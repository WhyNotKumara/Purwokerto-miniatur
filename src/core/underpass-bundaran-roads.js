import * as THREE from 'three';

/**
 * Pure geometry & trimming helpers strictly scoped to:
 *   1. Bundaran Tugu Gada Rujak Polo (w779485041 + legs w774907066, w771943999, w749670392, w774905366)
 *   2. Underpass Jenderal Soedirman (w749670387..w749670395)
 *   3. Render-only clip of stray OSM stub w774908333 where it crosses the underpass trench & river bank
 *
 * Raw OSM/Overture files are NEVER modified. All other roads/districts bypass this module.
 * ZERO Math.random, ZERO shader patches.
 */

export const BUNDARAN_APPROACH_IDS = Object.freeze(new Set([
  'w774907066',
  'w771943999',
  'w749670392',
  'w774905366',
]));

export const UNDERPASS_SMOOTH_IDS = Object.freeze(new Set([
  'w749670387',
  'w749670388',
  'w749670389',
  'w749670390',
  'w749670393',
  'w749670395',
]));

export const STRAY_UNDERPASS_CROSSING_ID = 'w774908333';
export const STRAY_CLIP_MIN_Z = 250;

/**
 * Resample a flat XZ polyline [x0, z0, x1, z1, ...] along a centripetal Catmull-Rom curve.
 * Preserves exact start & end points and handles 2-point segments linearly.
 */
export function smoothRoadPolyline(ptsFlat, spacing = 2.8) {
  if (!Array.isArray(ptsFlat) || ptsFlat.length < 4) return ptsFlat || [];
  const n = Math.floor(ptsFlat.length / 2);
  if (n <= 2) {
    const x0 = ptsFlat[0], z0 = ptsFlat[1];
    const x1 = ptsFlat[2], z1 = ptsFlat[3];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const steps = Math.max(1, Math.ceil(len / spacing));
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      out.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t);
    }
    return out;
  }

  const vecs = [];
  for (let i = 0; i < n; i++) {
    const x = ptsFlat[i * 2];
    const z = ptsFlat[i * 2 + 1];
    const prev = vecs[vecs.length - 1];
    if (!prev || Math.hypot(x - prev.x, z - prev.z) > 0.05) {
      vecs.push(new THREE.Vector3(x, 0, z));
    }
  }
  if (vecs.length < 2) return ptsFlat;
  if (vecs.length === 2) {
    return smoothRoadPolyline([vecs[0].x, vecs[0].z, vecs[1].x, vecs[1].z], spacing);
  }

  const curve = new THREE.CatmullRomCurve3(vecs, false, 'centripetal', 0.5);
  const totalLen = curve.getLength();
  const count = Math.max(4, Math.ceil(totalLen / spacing));
  const sampled = curve.getPoints(count);
  const out = [];
  for (const p of sampled) {
    out.push(p.x, p.z);
  }
  // Guarantee exact endpoints
  out[0] = vecs[0].x;
  out[1] = vecs[0].z;
  out[out.length - 2] = vecs[vecs.length - 1].x;
  out[out.length - 1] = vecs[vecs.length - 1].z;
  return out;
}

/**
 * Splits a flat XZ polyline and keeps ONLY sub-polylines strictly outside the circle (cx, cz, radius),
 * inserting exact boundary intersection points so approach ribbons & markings stop cleanly at the rim.
 */
export function trimPolylineOutsideCircle(ptsFlat, cx, cz, radius) {
  if (!Array.isArray(ptsFlat) || ptsFlat.length < 4) return [];
  const r2 = radius * radius;
  const n = Math.floor(ptsFlat.length / 2);
  const outRuns = [];
  let cur = null;

  const pushPt = (x, z) => {
    if (!cur) cur = [];
    const m = cur.length;
    if (m >= 2 && Math.hypot(x - cur[m - 2], z - cur[m - 1]) < 0.02) return;
    cur.push(x, z);
  };
  const closeRun = () => {
    if (cur && cur.length >= 4) outRuns.push(cur);
    cur = null;
  };

  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2], z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2], z1 = ptsFlat[(i + 1) * 2 + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const fx = x0 - cx, fz = z0 - cz;
    const d0In = fx * fx + fz * fz < r2;
    const d1In = (x1 - cx) * (x1 - cx) + (z1 - cz) * (z1 - cz) < r2;

    if (!d0In && !d1In) {
      // Check chord dipping inside circle
      const a = dx * dx + dz * dz;
      let tDip = false;
      let t1 = 0, t2 = 0;
      if (a > 1e-6) {
        const b = 2 * (fx * dx + fz * dz);
        const c = fx * fx + fz * fz - r2;
        const disc = b * b - 4 * a * c;
        if (disc > 0) {
          const sq = Math.sqrt(disc);
          t1 = (-b - sq) / (2 * a);
          t2 = (-b + sq) / (2 * a);
          if (t1 > 0 && t2 < 1 && t2 > t1) tDip = true;
        }
      }
      if (!tDip) {
        pushPt(x0, z0);
        pushPt(x1, z1);
      } else {
        pushPt(x0, z0);
        pushPt(x0 + dx * t1, z0 + dz * t1);
        closeRun();
        pushPt(x0 + dx * t2, z0 + dz * t2);
        pushPt(x1, z1);
      }
    } else if (d0In && d1In) {
      closeRun();
    } else {
      const a = dx * dx + dz * dz;
      const b = 2 * (fx * dx + fz * dz);
      const c = fx * fx + fz * fz - r2;
      const disc = Math.max(0, b * b - 4 * a * c);
      const sq = Math.sqrt(disc);
      const rA = (-b - sq) / (2 * a);
      const rB = (-b + sq) / (2 * a);
      const tHit = rA >= 0 && rA <= 1 ? rA : Math.max(0, Math.min(1, rB));
      const hx = x0 + dx * tHit, hz = z0 + dz * tHit;
      if (!d0In && d1In) {
        pushPt(x0, z0);
        pushPt(hx, hz);
        closeRun();
      } else {
        closeRun();
        pushPt(hx, hz);
        pushPt(x1, z1);
      }
    }
  }
  closeRun();
  return outRuns;
}

/**
 * Render-only clip for stray OSM residential stub w774908333 where it crosses the
 * Underpass east curve and Kali Banjaran bank (raw/compiled data remain untouched).
 */
export function clipStrayUnderpassCrossing(ptsFlat, minZ = STRAY_CLIP_MIN_Z) {
  if (!Array.isArray(ptsFlat) || ptsFlat.length < 4) return [];
  const n = Math.floor(ptsFlat.length / 2);
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const x0 = ptsFlat[i * 2], z0 = ptsFlat[i * 2 + 1];
    const x1 = ptsFlat[(i + 1) * 2], z1 = ptsFlat[(i + 1) * 2 + 1];
    const in0 = z0 >= minZ;
    const in1 = z1 >= minZ;
    if (in0 && in1) {
      if (out.length === 0) out.push(x0, z0);
      out.push(x1, z1);
    } else if (!in0 && in1) {
      const t = (minZ - z0) / (z1 - z0 || 1);
      out.push(x0 + (x1 - x0) * t, minZ, x1, z1);
    } else if (in0 && !in1) {
      const t = (minZ - z0) / (z1 - z0 || 1);
      if (out.length === 0) out.push(x0, z0);
      out.push(x0 + (x1 - x0) * t, minZ);
      break;
    }
  }
  return out.length >= 4 ? out : [];
}

/**
 * Compute shared left/right vertex pairs along a polyline with clamped miter normals.
 * Shared vertices guarantee ZERO V-gaps and ZERO overlapping pointy spikes at bends.
 */
export function computeMiteredRibbonFrames(ptsFlat, width, lateral = 0) {
  const n = Math.floor(ptsFlat.length / 2);
  if (n < 2) return [];
  const hw = width * 0.5;
  const segNx = [];
  const segNz = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = ptsFlat[(i + 1) * 2] - ptsFlat[i * 2];
    const dz = ptsFlat[(i + 1) * 2 + 1] - ptsFlat[i * 2 + 1];
    const len = Math.hypot(dx, dz) || 1;
    segNx.push(-dz / len);
    segNz.push(dx / len);
  }

  const frames = [];
  let accS = 0;
  for (let i = 0; i < n; i++) {
    const x = ptsFlat[i * 2];
    const z = ptsFlat[i * 2 + 1];
    if (i > 0) {
      accS += Math.hypot(x - ptsFlat[(i - 1) * 2], z - ptsFlat[(i - 1) * 2 + 1]);
    }
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(n - 2, i);
    let mx = segNx[i0] + segNx[i1];
    let mz = segNz[i0] + segNz[i1];
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-5) {
      mx = segNx[i1];
      mz = segNz[i1];
    } else {
      mx /= ml;
      mz /= ml;
    }
    const dot = Math.max(0.78, mx * segNx[i1] + mz * segNz[i1]);
    const scale = Math.min(1.28, 1 / dot);
    const sx = mx * scale;
    const sz = mz * scale;
    const cx = x + sx * lateral;
    const cz = z + sz * lateral;
    frames.push({
      cx,
      cz,
      lx: cx + sx * hw,
      lz: cz + sz * hw,
      rx: cx - sx * hw,
      rz: cz - sz * hw,
      s: accS,
    });
  }
  return frames;
}

/**
 * Push a smooth continuous shared-vertex mitered ribbon into (pos, uv).
 * Defaults uMin=0.16, uMax=0.84 to sample ONLY the unpainted interior of textures.roadMajor,
 * preventing baked white edge stripes from bleeding into curves or roundabout throats.
 */
export function pushSmoothMiteredRibbon(
  pos,
  uv,
  ptsFlat,
  width,
  yLift,
  sampler,
  {
    spacing = 2.8,
    uvScale = 18,
    lateral = 0,
    yOffsetFn = null,
    yLiftFn = null,
    uMin = 0.0,
    uMax = 1.0,
    clipBounds = null,
  } = {}
) {
  if (!Array.isArray(ptsFlat) || ptsFlat.length < 4) return 0;
  const smooth = spacing > 0 ? smoothRoadPolyline(ptsFlat, spacing) : ptsFlat;
  const frames = computeMiteredRibbonFrames(smooth, width, lateral);
  if (frames.length < 2) return 0;

  const bounds = clipBounds || sampler.bounds;
  const margin = width * 0.5 + Math.abs(lateral);
  const inBounds = (x, z) => !bounds || (x >= bounds[0] + margin && x <= bounds[2] - margin && z >= bounds[1] + margin && z <= bounds[3] - margin);

  let emitted = 0;
  for (let i = 0; i < frames.length - 1; i++) {
    const f0 = frames[i];
    const f1 = frames[i + 1];
    if (!inBounds(f0.cx, f0.cz) || !inBounds(f1.cx, f1.cz)) continue;
    const lift0 = yLiftFn ? yLiftFn(f0.cx, f0.cz, f0.s) : yLift;
    const lift1 = yLiftFn ? yLiftFn(f1.cx, f1.cz, f1.s) : yLift;
    const dy0 = yOffsetFn ? yOffsetFn(f0.cx, f0.cz) : 0;
    const dy1 = yOffsetFn ? yOffsetFn(f1.cx, f1.cz) : 0;

    const ya = sampler.getTerrainHeight(f0.lx, f0.lz) + lift0 + dy0;
    const yb = sampler.getTerrainHeight(f0.rx, f0.rz) + lift0 + dy0;
    const yc = sampler.getTerrainHeight(f1.rx, f1.rz) + lift1 + dy1;
    const yd = sampler.getTerrainHeight(f1.lx, f1.lz) + lift1 + dy1;

    pos.push(
      f0.lx, ya, f0.lz,
      f0.rx, yb, f0.rz,
      f1.rx, yc, f1.rz,
      f0.lx, ya, f0.lz,
      f1.rx, yc, f1.rz,
      f1.lx, yd, f1.lz
    );
    if (uv) {
      const v0 = f0.s / uvScale;
      const v1 = f1.s / uvScale;
      uv.push(
        uMin, v0, uMax, v0, uMax, v1,
        uMin, v0, uMax, v1, uMin, v1
      );
    }
    emitted++;
  }
  return emitted;
}

/**
 * Push a clean concentric circular ring ribbon with configurable UV horizontal range
 * so Bundaran Tugu samples unpainted interior asphalt without double shoulder stripes.
 */
export function pushSmoothCircularRingRibbon(
  pos,
  uv,
  cx,
  cz,
  innerR,
  outerR,
  yLift,
  sampler,
  segments = 64,
  uvScale = 18,
  uMin = 0.16,
  uMax = 0.84
) {
  const avgR = (innerR + outerR) * 0.5;
  const stepLen = (Math.PI * 2 * avgR) / segments;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const ax = cx + c0 * outerR, az = cz + s0 * outerR;
    const bx = cx + c0 * innerR, bz = cz + s0 * innerR;
    const cxp = cx + c1 * innerR, czp = cz + s1 * innerR;
    const dxp = cx + c1 * outerR, dzp = cz + s1 * outerR;
    const ya = sampler.getTerrainHeight(ax, az) + yLift;
    const yb = sampler.getTerrainHeight(bx, bz) + yLift;
    const yc = sampler.getTerrainHeight(cxp, czp) + yLift;
    const yd = sampler.getTerrainHeight(dxp, dzp) + yLift;
    pos.push(ax, ya, az, bx, yb, bz, cxp, yc, czp, ax, ya, az, cxp, yc, czp, dxp, yd, dzp);
    if (uv) {
      const v0 = (i * stepLen) / uvScale;
      const v1 = ((i + 1) * stepLen) / uvScale;
      uv.push(uMin, v0, uMax, v0, uMax, v1, uMin, v0, uMax, v1, uMin, v1);
    }
  }
}
