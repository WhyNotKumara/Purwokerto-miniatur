import { clamp } from './math.js';

/**
 * Bilinear elevation sampler built from compiled Copernicus DEM (`terrain-dem.json`).
 * Returns metric Y height in world units relative to `baseDatumM`.
 */
export function createTerrainSampler(terrainData, elevScale = 1.0) {
  const [x0, z0, x1, z1] = terrainData.bounds;
  const w = terrainData.grid.width;
  const h = terrainData.grid.height;
  const elev = terrainData.elevations;
  const datum = terrainData.baseDatumM;
  const dx = x1 - x0;
  const dz = z1 - z0;

  function sampleElevationM(x, z) {
    const u = clamp(((x - x0) / dx) * (w - 1), 0, w - 1);
    const v = clamp(((z - z0) / dz) * (h - 1), 0, h - 1);
    const i0 = Math.floor(u);
    const j0 = Math.floor(v);
    const i1 = Math.min(w - 1, i0 + 1);
    const j1 = Math.min(h - 1, j0 + 1);
    const fx = u - i0;
    const fy = v - j0;

    const e00 = elev[j0 * w + i0];
    const e10 = elev[j0 * w + i1];
    const e01 = elev[j1 * w + i0];
    const e11 = elev[j1 * w + i1];
    const top = e00 * (1 - fx) + e10 * fx;
    const bot = e01 * (1 - fx) + e11 * fx;
    return top * (1 - fy) + bot * fy;
  }

  function getTerrainHeight(x, z) {
    return (sampleElevationM(x, z) - datum) * elevScale;
  }

  function getSlope(x, z, eps = 120) {
    const hl = getTerrainHeight(x - eps, z);
    const hr = getTerrainHeight(x + eps, z);
    const hu = getTerrainHeight(x, z - eps);
    const hd = getTerrainHeight(x, z + eps);
    const gx = (hr - hl) / (2 * eps);
    const gz = (hd - hu) / (2 * eps);
    return Math.hypot(gx, gz);
  }

  return {
    bounds: terrainData.bounds,
    datum,
    elevScale,
    minElevationM: terrainData.minElevationM,
    maxElevationM: terrainData.maxElevationM,
    slametSummit: terrainData.slametSummit,
    sampleElevationM,
    getTerrainHeight,
    getSlope,
  };
}
