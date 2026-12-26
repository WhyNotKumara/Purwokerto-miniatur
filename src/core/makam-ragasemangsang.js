// Shared OSM vertex of Jalan Kabupaten w189196128 and Ragasemangsang w189170975.
export const tombCenter = Object.freeze([-350.8, -14.4]);
const [x, z] = tombCenter;
export const tombFootprint = Object.freeze([x - 0.75, z - 1, x + 0.75, z - 1, x + 0.75, z + 1, x - 0.75, z + 1]);
const west = [x - 3.2, z];

export function roadsAroundMakam(road) {
  if (road.id === 'w189196128') {
    if (road.p.at(-2) !== x || road.p.at(-1) !== z) return [road];
    return [{ ...road, p: [...road.p.slice(0, -2), x - 7, z - 2.7, ...west] }];
  }
  if (road.id !== 'w189170975') return [road];
  const i = road.p.findIndex((value, index) => index % 2 === 0 && value === x && road.p[index + 1] === z);
  if (i < 2 || i + 3 >= road.p.length) return [road];
  const along = (j) => {
    const dx = road.p[j] - x, dz = road.p[j + 1] - z;
    const t = Math.min(1, 9 / Math.hypot(dx, dz));
    return [x + dx * t, z + dz * t];
  };
  const south = along(i - 2), north = along(i + 2);
  const lane = (side) => ({
    ...road, w: 3.15, junctionLane: true,
    p: [...south, x + side * 2.7, z + 4.6, x + side * 3.2, z, x + side * 2.7, z - 4.6, ...north],
  });
  return [
    { ...road, p: [...road.p.slice(0, i), ...south] },
    lane(-1), lane(1),
    { ...road, p: [...north, ...road.p.slice(i + 2)] },
  ];
}
