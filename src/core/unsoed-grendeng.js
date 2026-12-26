export const GRAHA_WIDYATAMA_ID = 'w190031944';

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

export function stadiumTrack(roads) {
  const a = roads.find(({ id }) => id === 'w191195967');
  const b = roads.find(({ id }) => id === 'w1312239169');
  return a && b ? [...a.p, ...b.p.slice(2, -2)] : [];
}
