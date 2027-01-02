/**
 * JakSim-aligned LRU Cold Store for on-demand district building chunk hydration.
 *
 * Keeps only nearby detailed building chunks hydrated on GPU/RAM (bounded by
 * `maxResidentChunks`), while distant and overview chunks keep their ultra-light
 * merged `farMesh` proxy visible (ZERO disappearing buildings at any zoom).
 */

export function createChunkColdStore({ maxResidentChunks = 24, evictRadiusM = 2400 } = {}) {
  // Insertion order is LRU order: oldest at start, most recently used at end.
  const resident = new Map();
  let totalHydrations = 0;
  let totalEvictions = 0;

  function touch(chunk) {
    if (!chunk || !resident.has(chunk)) return;
    resident.delete(chunk);
    resident.set(chunk, chunk);
  }

  function evictOne(chunk) {
    if (!chunk) return false;
    resident.delete(chunk);
    if (chunk.detailHydrated && typeof chunk.evictDetail === 'function') {
      chunk.evictDetail();
      totalEvictions++;
      return true;
    }
    return false;
  }

  function trim() {
    if (resident.size <= maxResidentChunks) return 0;
    let evicted = 0;
    for (const chunk of [...resident.values()]) {
      if (resident.size <= maxResidentChunks) break;
      if (chunk.inActiveRange) continue;
      if (evictOne(chunk)) evicted++;
    }
    return evicted;
  }

  function registerHydrated(chunk) {
    if (!chunk) return;
    if (resident.has(chunk)) {
      resident.delete(chunk);
    } else {
      totalHydrations++;
    }
    resident.set(chunk, chunk);
    trim();
  }

  function unregister(chunk) {
    if (!chunk) return;
    if (resident.has(chunk)) {
      resident.delete(chunk);
    }
  }

  function evictDistant(targetPos, forceAll = false) {
    let evicted = 0;
    for (const chunk of [...resident.values()]) {
      if (forceAll) {
        chunk.inActiveRange = false;
        if (evictOne(chunk)) evicted++;
        continue;
      }
      if (!targetPos) continue;
      const dist = Math.hypot(chunk.cx - targetPos.x, chunk.cz - targetPos.z);
      if (dist > evictRadiusM) {
        chunk.inActiveRange = false;
        if (evictOne(chunk)) evicted++;
      }
    }
    return evicted;
  }

  function getStats() {
    return {
      residentChunks: resident.size,
      totalHydrations,
      totalEvictions,
      maxResidentChunks,
      evictRadiusM,
    };
  }

  return {
    touch,
    registerHydrated,
    unregister,
    trim,
    evictDistant,
    getStats,
    evictRadiusM,
    maxResidentChunks,
  };
}
