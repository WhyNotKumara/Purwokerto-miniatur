import { clipNetwork } from './clip-network.js';

/**
 * Client wrapper for off-main-thread district JSON decoding & network clipping.
 * Gracefully falls back to synchronous main-thread decoding when Worker is unavailable.
 */
export function createDistrictPrepClient() {
  let worker = null;
  let nextId = 1;
  const pending = new Map();

  if (typeof Worker !== 'undefined') {
    try {
      worker = new Worker(new URL('../workers/district-prep.worker.js', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event) => {
        const { id, payload, error } = event.data || {};
        const entry = pending.get(id);
        if (!entry) return;
        pending.delete(id);
        if (error) {
          entry.reject(new Error(error));
        } else {
          entry.resolve(payload);
        }
      };
      worker.onerror = (err) => {
        // Fallback any queued calls to reject cleanly and disable broken worker.
        const msg = err?.message || 'district-prep worker error';
        for (const entry of pending.values()) {
          entry.reject(new Error(msg));
        }
        pending.clear();
        try {
          worker?.terminate();
        } catch {
          // ignore
        }
        worker = null;
      };
    } catch {
      worker = null;
    }
  }

  function decodeOnMainThread(arrayBuffer, activeBounds) {
    const text = new TextDecoder().decode(arrayBuffer);
    const rawPayload = JSON.parse(text);
    return activeBounds ? clipNetwork(rawPayload, activeBounds) : rawPayload;
  }

  async function prepareDistrict(arrayBuffer, activeBounds) {
    if (!worker) {
      return decodeOnMainThread(arrayBuffer, activeBounds);
    }
    const id = nextId++;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      try {
        // Transfer ArrayBuffer zero-copy to worker.
        worker.postMessage({ id, buffer: arrayBuffer, activeBounds }, [arrayBuffer]);
      } catch {
        pending.delete(id);
        try {
          resolve(decodeOnMainThread(arrayBuffer, activeBounds));
        } catch (err) {
          reject(err);
        }
      }
    });
  }

  function dispose() {
    if (worker) {
      try {
        worker.terminate();
      } catch {
        // ignore
      }
      worker = null;
    }
    for (const entry of pending.values()) {
      entry.reject(new Error('district-prep worker disposed'));
    }
    pending.clear();
  }

  return {
    prepareDistrict,
    dispose,
    hasWorker: () => worker !== null,
  };
}
