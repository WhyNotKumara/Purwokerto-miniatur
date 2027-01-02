function clipLine(feature, bounds) {
  const { p } = feature;
  if (!p || p.length < 4) return [];
  const inside = (i) => p[i] >= bounds[0] && p[i] <= bounds[2]
    && p[i + 1] >= bounds[1] && p[i + 1] <= bounds[3];
  let firstOutside = 0;
  while (firstOutside < p.length && inside(firstOutside)) firstOutside += 2;
  if (firstOutside === p.length) return [feature];

  const pieces = [];
  let run;
  for (let i = 0; i + 3 < p.length; i += 2) {
    // Intersect the segment's parameter interval with both coordinate slabs.
    let enter = 0, exit = 1;
    for (let axis = 0; axis < 2; axis++) {
      const start = p[i + axis];
      const delta = p[i + 2 + axis] - start;
      if (delta === 0) {
        if (start < bounds[axis] || start > bounds[axis + 2]) exit = 0;
        continue;
      }
      const a = (bounds[axis] - start) / delta;
      const b = (bounds[axis + 2] - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    if (enter >= exit) {
      run = null;
      continue;
    }
    const x = p[i], z = p[i + 1], dx = p[i + 2] - x, dz = p[i + 3] - z;
    if (!dx && !dz) continue;
    if (!run || enter > 0) {
      run = [x + enter * dx, z + enter * dz];
      pieces.push({ ...feature, p: run });
    }
    if (exit < 1) {
      run.push(x + exit * dx, z + exit * dz);
      run = null;
    } else {
      run.push(p[i + 2], p[i + 3]);
    }
  }
  return pieces;
}

export function clipNetwork(data, bounds) {
  const result = { ...data };
  for (const key of ['roads', 'rails', 'bridges', 'waterways']) {
    if (data[key]) result[key] = data[key].flatMap(feature => clipLine(feature, bounds));
  }
  return result;
}
