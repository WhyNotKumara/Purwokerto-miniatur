import * as THREE from 'three';
import { optimizeStaticGeometry } from '../core/geometry-opt.js';

/**
 * Static Landmark Draw-Call Batcher.
 *
 * Collapses thousands of individual static landmark sub-meshes that share the
 * same Material reference, shadow flags, and vertex-attribute layout into a
 * handful of merged indexed BufferGeometries (relative to rootGroup).
 * Preserves exact Material references so dynamic setters (e.g. setDuskGlow)
 * continue to mutate emissiveIntensity seamlessly.
 */

function copyColorComponent(attr, idx, dst, dstIdx) {
  if (attr.normalized) {
    const scale = attr.array instanceof Uint8Array
      ? 1 / 255
      : attr.array instanceof Uint16Array
        ? 1 / 65535
        : attr.array instanceof Int8Array
          ? 1 / 127
          : 1;
    dst[dstIdx] = Math.max(0, Math.min(1, attr.getX(idx) * scale));
    dst[dstIdx + 1] = Math.max(0, Math.min(1, attr.getY(idx) * scale));
    dst[dstIdx + 2] = Math.max(0, Math.min(1, attr.getZ(idx) * scale));
    return;
  }
  dst[dstIdx] = attr.getX(idx);
  dst[dstIdx + 1] = attr.getY(idx);
  dst[dstIdx + 2] = attr.getZ(idx);
}

function mergeBucketGeometries(entries, rootInv, hasUv, hasColor) {
  let totalVerts = 0;
  let totalIndices = 0;
  const prepared = [];

  for (let i = 0; i < entries.length; i++) {
    const mesh = entries[i];
    const g = mesh.geometry;
    const pos = g.attributes.position;
    if (!pos || pos.count === 0) continue;
    const idx = g.index;
    const triIndexCount = idx ? idx.count : pos.count;
    if (triIndexCount === 0) continue;

    // Ensure normals exist if needed so every merged mesh has consistent shading.
    let norm = g.attributes.normal;
    let tempGeo = null;
    if (!norm) {
      tempGeo = g.clone();
      tempGeo.computeVertexNormals();
      norm = tempGeo.attributes.normal;
    }

    const relMat = new THREE.Matrix4().multiplyMatrices(rootInv, mesh.matrixWorld);
    const normalMat = new THREE.Matrix3().getNormalMatrix(relMat);
    const flipWinding = relMat.determinant() < 0;

    prepared.push({
      g,
      tempGeo,
      pos,
      norm,
      uv: hasUv ? g.attributes.uv : null,
      color: hasColor ? g.attributes.color : null,
      idx,
      vCount: pos.count,
      iCount: triIndexCount,
      relMat,
      normalMat,
      flipWinding,
    });
    totalVerts += pos.count;
    totalIndices += triIndexCount;
  }

  if (!prepared.length || totalVerts === 0 || totalIndices === 0) return null;

  const outPos = new Float32Array(totalVerts * 3);
  const outNorm = new Float32Array(totalVerts * 3);
  const outUv = hasUv ? new Float32Array(totalVerts * 2) : null;
  const outColor = hasColor ? new Float32Array(totalVerts * 3) : null;
  const outIndex = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  const tmpV = new THREE.Vector3();
  const tmpN = new THREE.Vector3();
  let vOff = 0;
  let iOff = 0;

  for (let pIdx = 0; pIdx < prepared.length; pIdx++) {
    const p = prepared[pIdx];
    const { pos, norm, uv, color, idx, vCount, iCount, relMat, normalMat, flipWinding } = p;

    for (let v = 0; v < vCount; v++) {
      const dst3 = (vOff + v) * 3;
      tmpV.set(pos.getX(v), pos.getY(v), pos.getZ(v)).applyMatrix4(relMat);
      outPos[dst3] = tmpV.x;
      outPos[dst3 + 1] = tmpV.y;
      outPos[dst3 + 2] = tmpV.z;

      if (norm) {
        tmpN.set(norm.getX(v), norm.getY(v), norm.getZ(v)).applyMatrix3(normalMat);
        if (flipWinding) tmpN.negate();
        const len = tmpN.length();
        if (len > 1e-8) {
          tmpN.multiplyScalar(1 / len);
        } else {
          tmpN.set(0, 1, 0);
        }
        outNorm[dst3] = tmpN.x;
        outNorm[dst3 + 1] = tmpN.y;
        outNorm[dst3 + 2] = tmpN.z;
      } else {
        outNorm[dst3] = 0;
        outNorm[dst3 + 1] = 1;
        outNorm[dst3 + 2] = 0;
      }

      if (outUv && uv) {
        const dst2 = (vOff + v) * 2;
        outUv[dst2] = uv.getX(v);
        outUv[dst2 + 1] = uv.getY(v);
      }

      if (outColor && color) {
        copyColorComponent(color, v, outColor, dst3);
      }
    }

    if (idx) {
      for (let t = 0; t + 2 < iCount; t += 3) {
        const a = vOff + idx.getX(t);
        const b = vOff + idx.getX(t + 1);
        const c = vOff + idx.getX(t + 2);
        if (flipWinding) {
          outIndex[iOff + t] = a;
          outIndex[iOff + t + 1] = c;
          outIndex[iOff + t + 2] = b;
        } else {
          outIndex[iOff + t] = a;
          outIndex[iOff + t + 1] = b;
          outIndex[iOff + t + 2] = c;
        }
      }
    } else {
      for (let t = 0; t + 2 < iCount; t += 3) {
        const a = vOff + t;
        const b = vOff + t + 1;
        const c = vOff + t + 2;
        if (flipWinding) {
          outIndex[iOff + t] = a;
          outIndex[iOff + t + 1] = c;
          outIndex[iOff + t + 2] = b;
        } else {
          outIndex[iOff + t] = a;
          outIndex[iOff + t + 1] = b;
          outIndex[iOff + t + 2] = c;
        }
      }
    }

    if (p.tempGeo) p.tempGeo.dispose();
    vOff += vCount;
    iOff += iCount;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  if (outUv) merged.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  if (outColor) merged.setAttribute('color', new THREE.BufferAttribute(outColor, 3));
  merged.setIndex(new THREE.BufferAttribute(outIndex, 1));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();

  return {
    geometry: merged,
    triangleCount: Math.floor(totalIndices / 3),
  };
}

function isObjectEffectivelyVisible(obj, rootGroup) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    if (cur === rootGroup) break;
    cur = cur.parent;
  }
  return true;
}

function pruneEmptyGroups(group, rootGroup) {
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    if (child.isGroup || child.type === 'Group' || child.type === 'Object3D') {
      pruneEmptyGroups(child, rootGroup);
      if (child !== rootGroup && child.children.length === 0) {
        group.remove(child);
      }
    }
  }
}

export function batchStaticLandmarkGroup(rootGroup, opts = {}) {
  if (!rootGroup) return { beforeMeshes: 0, afterMeshes: 0, mergedTriangles: 0 };

  rootGroup.updateMatrixWorld(true);
  const rootInv = rootGroup.matrixWorld.clone().invert();
  const matIds = new Map();
  let nextMatId = 1;
  const buckets = new Map();
  const eligible = [];
  let beforeMeshes = 0;

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;
    beforeMeshes++;
    if (Array.isArray(obj.material) || !obj.material) return;
    const g = obj.geometry;
    if (!g?.attributes?.position || g.attributes.position.count === 0) return;
    if (obj.userData?.dynamic === true || obj.userData?.noBatch === true) return;
    if (!isObjectEffectivelyVisible(obj, rootGroup)) return;
    if (Object.keys(g.morphAttributes || {}).length > 0) return;

    let matId = matIds.get(obj.material);
    if (!matId) {
      matId = nextMatId++;
      matIds.set(obj.material, matId);
    }

    const hasUv = Boolean(g.attributes.uv);
    const hasColor = Boolean(g.attributes.color);
    const cSh = obj.castShadow ? 1 : 0;
    const rSh = obj.receiveShadow ? 1 : 0;
    const key = `${matId}|${cSh}|${rSh}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}`;

    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: obj.material,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        hasUv,
        hasColor,
        meshes: [],
      };
      buckets.set(key, bucket);
    }
    bucket.meshes.push(obj);
    eligible.push(obj);
  });

  const label = opts.namePrefix || rootGroup.name || 'landmark';
  let batchIdx = 0;
  let mergedTriangles = 0;
  const geometriesToDispose = new Set();

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length === 1) {
      const single = bucket.meshes[0];
      optimizeStaticGeometry(single.geometry, { index: true, quantize: true, cpuDrop: true });
      continue;
    }

    const res = mergeBucketGeometries(bucket.meshes, rootInv, bucket.hasUv, bucket.hasColor);
    if (!res) continue;

    optimizeStaticGeometry(res.geometry, { index: false, quantize: true, cpuDrop: true });
    const batched = new THREE.Mesh(res.geometry, bucket.material);
    batched.name = `batched-${label}-${batchIdx++}`;
    batched.castShadow = bucket.castShadow;
    batched.receiveShadow = bucket.receiveShadow;
    rootGroup.add(batched);

    mergedTriangles += res.triangleCount;
    for (let i = 0; i < bucket.meshes.length; i++) {
      const m = bucket.meshes[i];
      if (m.parent) m.parent.remove(m);
      geometriesToDispose.add(m.geometry);
    }
  }

  for (const g of geometriesToDispose) {
    if (g && typeof g.dispose === 'function') g.dispose();
  }

  pruneEmptyGroups(rootGroup, rootGroup);

  let afterMeshes = 0;
  rootGroup.traverse((obj) => {
    if (obj.isMesh && !obj.isInstancedMesh) afterMeshes++;
  });

  return { beforeMeshes, afterMeshes, mergedTriangles };
}
