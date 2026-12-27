export const GRAHA_WIDYATAMA_ID = 'w190031944';

export const UNSOED_UPGRADED_IDS = Object.freeze(new Set([
  GRAHA_WIDYATAMA_ID,
  'w219612464',    // Dekanat FISIP Unsoed (1-story orange/terracotta front block)
  'w219612474',    // Gedung Kuliah FISIP Unsoed (5-story white rear block)
  'w219612469',    // Masjid Fatimatuzzahroh (Mafaza)
  'w190159238',    // Gedung UKM / PKM Unsoed
  'w190159327',    // Fakultas Peternakan Unsoed
  'ov_d307124c9b', // MIPA FST Unsoed
]));

export function grahaWidyatama(buildings) {
  return buildings.find((building) => building.id === GRAHA_WIDYATAMA_ID);
}

export function campusGate(roads) {
  const driveway = roads.find(({ id }) => id === 'w190030594');
  if (!driveway) return null;
  const [x, z] = driveway.p.slice(-2);
  const [ax, az] = driveway.p.slice(-4, -2);
  const t = 12 / Math.hypot(ax - x, az - z);
  const halfSpan = 19;
  return {
    x: x + (ax - x) * t, z: z + (az - z) * t, halfSpan,
    angle: Math.atan2(x - ax, z - az),
    colors: ['#ad2831', '#f5eee1'], name: 'UNIVERSITAS JENDERAL SOEDIRMAN',
    heightAt: (lateral) => 8.7 * Math.max(0, 1 - (lateral / halfSpan) ** 2),
  };
}

/**
 * East / Karangwangkal Campus Gate (photo #13 Feb 2024) on Jl. Dr. Soeparno entry w1251105140
 * leading directly east into Fakultas MIPA (ov_d307124c9b).
 */
export function eastCampusGate(roads) {
  const driveway = roads.find(({ id }) => id === 'w1251105140');
  if (!driveway || driveway.p.length < 4) return null;
  const [x0, z0, x1, z1] = driveway.p;
  const len = Math.hypot(x1 - x0, z1 - z0) || 1;
  const t = 12.5 / len;
  const halfSpan = 10.5;
  return {
    x: x0 + (x1 - x0) * t,
    z: z0 + (z1 - z0) * t,
    halfSpan,
    angle: Math.atan2(x0 - x1, z0 - z1),
    colors: ['#4c5258', '#c75b2b'],
    name: 'UNIVERSITAS JENDERAL SOEDIRMAN',
    motto: 'MERDEKA - MAJU - MENDUNIA',
    heightAt: (lateral) => 7.4 * Math.max(0, 1 - (lateral / halfSpan) ** 2),
  };
}

export function stadiumTrack(roads) {
  const a = roads.find(({ id }) => id === 'w191195967');
  const b = roads.find(({ id }) => id === 'w1312239169');
  return a && b ? [...a.p, ...b.p.slice(2, -2)] : [];
}
