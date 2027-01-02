// Illustrative timing: 16 seconds green, 3 amber, then 1 second all red.
export const SIGNAL_CYCLE_SEC = 40;

export function signalPhase(seconds, firstAxis) {
  const t = (((seconds + (firstAxis ? 0 : 20)) % SIGNAL_CYCLE_SEC) + SIGNAL_CYCLE_SEC) % SIGNAL_CYCLE_SEC;
  return t < 16 ? 'green' : t < 19 ? 'amber' : 'red';
}

export function getSignalCycleState(seconds) {
  const phaseA = signalPhase(seconds, true);
  const phaseB = signalPhase(seconds, false);
  return { cycleSec: SIGNAL_CYCLE_SEC, phaseA, phaseB, isAllRed: phaseA === 'red' && phaseB === 'red' };
}

/**
 * Verified OSM coordinates of major Purwokerto signalized intersections (APILL).
 * Each entry provides the common OSM node center and cantilever pole placements
 * `[x, z, rotY, firstAxis]` where `+Z` arm reaches over the left approach lane
 * and the 3-lens vertical head faces oncoming left-hand traffic.
 */
export const SIGNALIZED_INTERSECTIONS = Object.freeze([
  {
    id: 'alun-alun-sudirman',
    name: 'Alun-alun / Jl. Jend. Soedirman × Jl. Masjid',
    center: [-541.2, 81.5],
    district: 'purwokerto-timur',
    poles: [
      [-532.0, 78.0, -0.22, true],
      [-548.8, 76.0, -Math.PI * 0.5, false],
      [-431.0, 126.0, Math.PI - 0.22, true],
    ],
  },
  {
    id: 'simpang-sawangan',
    name: 'Simpang Sawangan (Jl. Jend. Sudirman × Jl. Mayjen Sutoyo)',
    center: [-844.3, 29.8],
    district: 'purwokerto-barat',
    poles: [
      [-836.0, 21.8, 0.22, true],
      [-851.8, 37.8, Math.PI + 0.22, true],
      [-851.2, 41.5, Math.PI * 0.5 - 0.12, false],
    ],
  },
  {
    id: 'pasar-wage-mt-haryono',
    name: 'Pasar Wage / Jl. Jend. Sudirman × Jl. MT Haryono',
    center: [1848.1, 392.2],
    district: 'purwokerto-timur',
    poles: [
      [1839.2, 384.2, 0, true],
      [1856.2, 384.0, -Math.PI * 0.5, false],
      [1856.2, 400.2, Math.PI, true],
    ],
  },
  {
    id: 'simpang-kebondalem',
    name: 'Simpang Kebondalem (Jl. Kombas / Isdiman / Suprapto / Gatot Subroto)',
    center: [1050.3, -95.2],
    district: 'purwokerto-timur',
    poles: [
      [1058.5, -104.5, -Math.PI * 0.5, false],
      [1057.2, -84.2, Math.PI, true],
      [1041.8, -86.2, Math.PI * 0.5, false],
      [1043.2, -106.2, 0, true],
    ],
  },
  {
    id: 'gor-soeharso-soeparno',
    name: 'GOR Satria / Jl. Prof. Dr. Soeharso × Jl. Dr. Soeparno',
    center: [2184.9, -711.2],
    district: 'purwokerto-timur',
    poles: [
      [2178.2, -704.2, Math.PI * 0.5, false],
      [2178.8, -717.8, 0, true],
      [2192.2, -703.2, Math.PI, true],
    ],
  },
  {
    id: 'dr-angka-a-yani',
    name: 'Jl. Dr. Angka × Jl. A. Yani (Koridor Masjid 17 & RSUD Margono Abiyasa)',
    center: [-422.3, -874.6],
    district: 'purwokerto-timur',
    poles: [
      [-415.8, -882.2, 0.06, true],
      [-436.2, -879.0, Math.PI + 0.06, true],
      [-435.8, -857.5, Math.PI * 0.5, false],
      [-415.2, -867.5, -Math.PI * 0.5, false],
    ],
  },
  {
    id: 'a-yani-uin-saizu',
    name: 'Jl. A. Yani / Kampus I UIN Saizu',
    center: [-394.3, -1496.4],
    district: 'purwokerto-utara',
    poles: [
      [-399.5, -1488.0, -Math.PI * 0.5, false],
      [-389.0, -1504.5, Math.PI * 0.5, false],
    ],
  },
  {
    id: 'gerilya-andhang-pangrenan',
    name: 'Jl. Gerilya × Jl. KH. Wahid Hasyim × Jl. S. Parman (Andhang Pangrenan)',
    center: [1091.4, 1718.8],
    district: 'purwokerto-selatan',
    poles: [
      [1112.5, 1692.5, 0.08, true],
      [1117.5, 1747.5, Math.PI + 0.08, true],
      [1084.5, 1757.0, -Math.PI * 0.5, false],
      [1071.5, 1689.5, Math.PI * 0.5, false],
    ],
  },
  {
    id: 'stasiun-pemuda-kober',
    name: 'Jl. Stasiun × Jl. Pemuda (Stasiun Purwokerto)',
    center: [-1344.8, -396.0],
    district: 'purwokerto-barat',
    poles: [
      [-1338.8, -396.5, Math.PI * 0.5, false],
      [-1351.2, -406.0, -Math.PI * 0.5, false],
    ],
  },
  {
    id: 'pasar-pon-sudirman',
    name: 'Jl. Jenderal Sudirman × Pasar Pon',
    center: [-1499.6, -45.5],
    district: 'purwokerto-barat',
    poles: [
      [-1492.0, -52.5, 0, true],
      [-1507.5, -38.5, Math.PI, true],
    ],
  },
]);

export const SIGNAL_STOP_LINES = Object.freeze([
  // Jl. Dr. Angka × Jl. A. Yani approaches
  { x: -411.5, z: -878.1, tx: -0.998, tz: 0.06, firstAxis: true },
  { x: -426.2, z: -863.2, tx: 0.05, tz: -0.999, firstAxis: false },
  { x: -418.2, z: -885.5, tx: -0.05, tz: 0.999, firstAxis: false },
  // Simpang Sawangan approaches
  { x: -830.0, z: 26.2, tx: -0.975, tz: -0.22, firstAxis: true },
  { x: -855.0, z: 33.4, tx: 0.975, tz: 0.22, firstAxis: true },
  { x: -849.0, z: 42.5, tx: 0.12, tz: -0.993, firstAxis: false },
  // Jl. A. Yani / UIN Saizu pedestrian crossing
  { x: -397.8, z: -1484.0, tx: 0.03, tz: -0.999, firstAxis: false },
  { x: -390.8, z: -1508.5, tx: -0.03, tz: 0.999, firstAxis: false },
  // Jl. Gerilya × Andhang Pangrenan approaches
  { x: 1126.0, z: 1698.0, tx: -0.996, tz: 0.09, firstAxis: true },
  { x: 1118.0, z: 1738.0, tx: 0.996, tz: -0.09, firstAxis: true },
  { x: 1086.0, z: 1756.0, tx: 0.05, tz: -0.999, firstAxis: false },
  { x: 1074.5, z: 1684.5, tx: -0.05, tz: 0.999, firstAxis: false },
]);

// Project the stop line onto the incoming side of a route, once at load time.
function locateStops(poly, dir, lines) {
  const stops = [];
  for (const { x, z, tx, tz, firstAxis } of lines) {
    let best = 4, distance;
    for (let i = 1; i < poly.pts.length; i++) {
      const [ax, az] = poly.pts[i - 1];
      const [bx, bz] = poly.pts[i];
      const dx = bx - ax, dz = bz - az;
      const len = poly.cum[i] - poly.cum[i - 1];
      if (!len || dir * (dx * tx + dz * tz) < len * 0.85) continue;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
      const error = Math.hypot(ax + dx * u - x, az + dz * u - z);
      if (error >= best) continue;
      best = error;
      distance = poly.cum[i - 1] + u * len;
    }
    if (distance !== undefined) stops.push({ distance, firstAxis });
  }
  return stops;
}

export function createSignalQueues(fleets, lines) {
  const lanes = new Map();
  for (const [vehicles, halfLength] of fleets) {
    for (const car of vehicles) {
      const { poly, dir } = car;
      if (!lanes.has(poly)) lanes.set(poly, new Map());
      const directions = lanes.get(poly);
      if (!directions.has(dir)) directions.set(dir, { cars: [], stops: locateStops(poly, dir, lines) });
      const lane = directions.get(dir);
      if (!lane.stops.length) continue;
      car.halfLength = halfLength;
      car.distance = car.dist0;
      lane.cars.push(car);
    }
  }
  const controlled = [...lanes.values()].flatMap(d => [...d.values()]).filter(l => l.cars.length);
  let previous = 0;
  return function advance(time) {
    const dt = Math.min(0.25, Math.max(0, time - previous));
    previous = time;
    for (const { cars, stops } of controlled) {
      const { poly, dir } = cars[0];
      const length = poly.totalLen;
      cars.sort((a, b) => dir * (a.distance - b.distance));
      for (let i = 0; i < cars.length; i++) {
        const car = cars[i];
        const ahead = cars[(i + 1) % cars.length];
        let gap = length;
        if (ahead !== car) {
          gap = dir * (ahead.distance - car.distance) + (i === cars.length - 1 ? length : 0)
            - car.halfLength - ahead.halfLength - 1.5;
        }
        for (const stop of stops) {
          if (signalPhase(time, stop.firstAxis) === 'green') continue;
          const remaining = dir * (stop.distance - car.distance) - car.halfLength - 0.6;
          if (remaining >= -0.001) gap = Math.min(gap, remaining);
        }
        const speed = Math.min(car.speedMps, Math.sqrt(7 * Math.max(0, gap)));
        car.step = Math.max(0, Math.min(gap, speed * dt));
      }
      for (const car of cars) car.distance = (car.distance + dir * car.step + length) % length;
    }
  };
}
