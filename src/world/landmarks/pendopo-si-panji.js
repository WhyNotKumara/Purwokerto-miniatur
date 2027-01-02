
import * as THREE from 'three';

function makeRoof(profile) {
  const positions = [];
  const uv = [];
  const signs = [[-1, -1], [-1, 1], [1, 1], [1, -1]];
  const corners = profile.map(([width, height, depth]) =>
    signs.map(([x, z]) => [x * width, height, z * depth]));
  const emit = (a, b, c) => {
    for (const [x, y, z] of [a, b, c]) {
      positions.push(x, y, z);
      uv.push(x / 8, (z + y) / 8);
    }
  };
  for (let level = 1; level < corners.length; level++) {
    const lower = corners[level - 1];
    const upper = corners[level];
    for (let side = 0; side < signs.length; side++) {
      const next = (side + 1) % signs.length;
      emit(lower[side], lower[next], upper[side]);
      if (upper[side][0] !== upper[next][0] || upper[side][2] !== upper[next][2]) {
        emit(lower[next], upper[next], upper[side]);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildPendopoSiPanji(x, grade, { creamMat, teakDarkMat, woodMat, tileMat }, addMesh) {
  const group = new THREE.Group();
  group.name = 'pendopo-si-panji-bangunan';
  // Preserve the site anchor and keep the model envelope inside its southern OSM frontage.
  group.position.set(x, grade, -101);
  const floor = 0.95;
  addMesh(group, new THREE.BoxGeometry(18.4, floor, 20.8), creamMat, 0, floor / 2, 0);
  const posts = new THREE.Group();
  posts.name = 'pendopo-si-panji-tiang';
  group.add(posts);
  for (const px of [-3.4, 3.4]) {
    for (const pz of [-3.4, 3.4]) {
      addMesh(posts, new THREE.BoxGeometry(0.56, 5.8, 0.56), teakDarkMat, px, floor + 2.9, pz);
    }
  }
  addMesh(group, new THREE.BoxGeometry(7.2, 1.1, 7.2), teakDarkMat, 0, floor + 6.1, 0);

  const eave = floor + 3.8;
  const bend = floor + 5.7;
  const roofProfile = [[9.4, eave, 10.7], [4.9, bend, 5.5], [0, floor + 9.2, 0]];
  for (const [xs, zs, topRadius, baseRadius] of [
    [[-6.8, -2.3, 2.3, 6.8], [-6.8, -2.3, 2.3, 6.8], 0.2, 0.24],
    [[-8.6, -5.2, -1.7, 1.7, 5.2, 8.6], [-9.8, -6, -2, 2, 6, 9.8], 0.16, 0.2],
  ]) {
    for (const px of xs) {
      for (const pz of zs) {
        if (Math.abs(px) < xs.at(-1) && Math.abs(pz) < zs.at(-1)) continue;
        const inset = Math.min((9.4 - Math.abs(px)) / 4.5, (10.7 - Math.abs(pz)) / 5.2);
        const height = eave + (bend - eave) * inset - floor;
        addMesh(posts, new THREE.CylinderGeometry(topRadius, baseRadius, height, 8),
          woodMat, px, floor + height / 2, pz);
      }
    }
  }

  const roofTile = tileMat.clone();
  roofTile.side = THREE.DoubleSide;
  addMesh(group, makeRoof(roofProfile), roofTile, 0, 0, 0, 0, 0, 0, 'pendopo-si-panji-atap');

  for (const side of [-1, 1]) {
    addMesh(group, new THREE.BoxGeometry(18.6, 0.14, 0.14), teakDarkMat, 0, eave - 0.07, side * 10.63);
    addMesh(group, new THREE.BoxGeometry(0.14, 0.14, 21.4), teakDarkMat, side * 9.33, eave - 0.07, 0);
  }

  const porch = new THREE.Group();
  porch.name = 'pendopo-si-panji-kuncungan-timur';
  porch.position.x = 9.52;
  addMesh(porch, new THREE.BoxGeometry(0.8, floor, 8.2), creamMat, 0.08, floor / 2, 0);
  for (const px of [-0.42, 0.6]) {
    for (const pz of [-3.2, 3.2]) {
      addMesh(porch, new THREE.CylinderGeometry(0.17, 0.21, 3.0, 6),
        teakDarkMat, px, floor + 1.5, pz);
    }
  }
  addMesh(porch, makeRoof([[0.86, floor + 2.92, 4.1], [0, floor + 3.85, 2.4]]), roofTile, 0, 0, 0);
  group.add(porch);
  return group;
}
