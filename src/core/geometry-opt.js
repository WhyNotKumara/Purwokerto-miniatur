import * as THREE from 'three';

/**
 * JakSim-aligned static geometry optimization helpers (pure Three.js, zero shader patches):
 *   - indexStaticTriangles: sliding-window vertex deduplication on non-indexed static meshes
 *   - quantizeStaticGeometry: Float32 normal -> Int8 normalized, Float32 [0..1] color -> Uint8 normalized
 *   - attachCpuDropOnUpload: release CPU TypedArray backing stores after GPU bufferData upload (browser only)
 *   - wrapSharedGeometry: per-InstancedMesh VAO wrapper sharing underlying VBOs (zero duplicate VRAM)
 */

export function indexStaticTriangles(g, windowSize = 4) {
  if (!g || !g.attributes?.position) return g;
  const n = g.attributes.position.count;
  const attrs = Object.values(g.attributes);
  if (
    g.index ||
    !n ||
    g.attributes.position.itemSize !== 3 ||
    !(g.attributes.position.array instanceof Float32Array) ||
    Object.keys(g.morphAttributes || {}).length > 0 ||
    attrs.some(
      (a) =>
        a.isInterleavedBufferAttribute ||
        a.isInstancedBufferAttribute ||
        a.count !== n ||
        !(a.array instanceof Float32Array || a.array instanceof Int8Array || a.array instanceof Uint8Array)
    )
  ) {
    return g;
  }

  const bits = attrs.map((a) =>
    a.array instanceof Float32Array
      ? new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)
      : a.array
  );
  const pos = bits[attrs.indexOf(g.attributes.position)];
  const Index = n >= 65535 ? Uint32Array : Uint16Array;
  const indices = new Index(n);
  const source = new Index(n);
  let unique = 0;

  for (let i = 0; i < n; i++) {
    let match = -1;
    const minJ = Math.max(0, unique - windowSize);
    candidate: for (let j = unique - 1; j >= minJ; j--) {
      const prev = source[j];
      if (
        pos[i * 3] !== pos[prev * 3] ||
        pos[i * 3 + 1] !== pos[prev * 3 + 1] ||
        pos[i * 3 + 2] !== pos[prev * 3 + 2]
      ) {
        continue;
      }
      for (let k = 0; k < attrs.length; k++) {
        const size = attrs[k].itemSize;
        const words = bits[k];
        for (let c = 0; c < size; c++) {
          if (words[i * size + c] !== words[prev * size + c]) continue candidate;
        }
      }
      match = j;
      break;
    }
    if (match < 0) {
      match = unique++;
      source[match] = i;
    }
    indices[i] = match;
  }

  const stride = attrs.reduce((bytes, a) => bytes + a.array.BYTES_PER_ELEMENT * a.itemSize, 0);
  if ((n - unique) * stride <= indices.byteLength) return g;

  for (let k = 0; k < attrs.length; k++) {
    const a = attrs[k];
    const size = a.itemSize;
    const packed = new bits[k].constructor(unique * size);
    const src = bits[k];
    for (let j = 0; j < unique; j++) {
      const sBase = source[j] * size;
      const dBase = j * size;
      for (let c = 0; c < size; c++) {
        packed[dBase + c] = src[sBase + c];
      }
    }
    a.array = new a.array.constructor(packed.buffer);
    a.count = unique;
    a.needsUpdate = true;
  }
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  return g;
}

export function quantizeStaticGeometry(geometry) {
  if (!geometry || !geometry.attributes) return geometry;
  const attrs = geometry.attributes;

  const nAttr = attrs.normal;
  if (nAttr && nAttr.itemSize === 3 && nAttr.array instanceof Float32Array) {
    const src = nAttr.array;
    const len = src.length;
    const dst = new Int8Array(len);
    for (let i = 0; i < len; i++) {
      const v = src[i];
      dst[i] = v >= 1 ? 127 : v <= -1 ? -127 : (v * 127 + (v >= 0 ? 0.5 : -0.5)) | 0;
    }
    geometry.setAttribute('normal', new THREE.BufferAttribute(dst, 3, true));
  }

  const cAttr = attrs.color;
  if (cAttr && cAttr.itemSize === 3 && cAttr.array instanceof Float32Array) {
    const src = cAttr.array;
    const len = src.length;
    let isHdr = false;
    for (let i = 0; i < len; i++) {
      if (src[i] > 1.01 || src[i] < -0.01) {
        isHdr = true;
        break;
      }
    }
    if (!isHdr) {
      const dst = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        const v = src[i];
        dst[i] = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
      }
      geometry.setAttribute('color', new THREE.BufferAttribute(dst, 3, true));
    }
  }

  return geometry;
}

export function attachCpuDropOnUpload(geometry, keepForPicking = false) {
  if (!geometry || !geometry.attributes) return geometry;
  if (!geometry.boundingBox && geometry.attributes.position?.array) {
    geometry.computeBoundingBox();
  }
  if (!geometry.boundingSphere && geometry.attributes.position?.array) {
    geometry.computeBoundingSphere();
  }
  // Browser-only guard so Node unit tests can still inspect TypedArrays.
  if (typeof window === 'undefined') return geometry;

  const attrs = geometry.attributes;
  for (const name in attrs) {
    if (keepForPicking && name === 'position') continue;
    const attr = attrs[name];
    if (attr && typeof attr.onUpload === 'function' && !attr._cpuDropBound) {
      attr._cpuDropBound = true;
      attr.onUpload(function dropAfterUpload() {
        this.array = null;
      });
    }
  }
  if (
    !keepForPicking &&
    geometry.index &&
    typeof geometry.index.onUpload === 'function' &&
    !geometry.index._cpuDropBound
  ) {
    geometry.index._cpuDropBound = true;
    geometry.index.onUpload(function dropIdxAfterUpload() {
      this.array = null;
    });
  }
  return geometry;
}

export function wrapSharedGeometry(baseGeo) {
  if (!baseGeo || !baseGeo.isBufferGeometry) return baseGeo;
  if (!baseGeo.boundingBox && baseGeo.attributes?.position?.array) {
    baseGeo.computeBoundingBox();
  }
  if (!baseGeo.boundingSphere && baseGeo.attributes?.position?.array) {
    baseGeo.computeBoundingSphere();
  }
  const g = new THREE.BufferGeometry();
  g.index = baseGeo.index;
  g.attributes = Object.assign({}, baseGeo.attributes);
  g.morphAttributes = baseGeo.morphAttributes;
  g.morphTargetsRelative = baseGeo.morphTargetsRelative;
  g.groups = baseGeo.groups;
  if (baseGeo.boundingBox) g.boundingBox = baseGeo.boundingBox.clone();
  if (baseGeo.boundingSphere) g.boundingSphere = baseGeo.boundingSphere.clone();
  g.userData = { _sharedBase: baseGeo };
  // Detach shared attribute refs before dispose so only this wrapper's VAO is released.
  g.dispose = function disposeSharedWrapper() {
    this.attributes = {};
    this.index = null;
    THREE.BufferGeometry.prototype.dispose.call(this);
  };
  return g;
}

export function optimizeStaticGeometry(
  geometry,
  { index = true, quantize = true, cpuDrop = true, keepForPicking = false } = {}
) {
  if (!geometry) return geometry;
  if (index) indexStaticTriangles(geometry);
  if (quantize) quantizeStaticGeometry(geometry);
  if (cpuDrop) attachCpuDropOnUpload(geometry, keepForPicking);
  return geometry;
}
