import { clipNetwork } from '../core/clip-network.js';

/**
 * Off-main-thread district JSON decoding and active-board network clipping worker.
 * Receives transferred ArrayBuffer zero-copy from main thread and returns clipped payload.
 */
self.onmessage = (event) => {
  const { id, buffer, activeBounds } = event.data || {};
  try {
    const text = new TextDecoder().decode(buffer);
    const rawPayload = JSON.parse(text);
    const payload = activeBounds ? clipNetwork(rawPayload, activeBounds) : rawPayload;
    self.postMessage({ id, payload });
  } catch (err) {
    self.postMessage({ id, error: err?.message || String(err) });
  }
};
