import * as THREE from 'three';
import { hashString, mulberry32 } from '../../core/math.js';

function makeBeringinSungsang(x, y, z, addMesh) {
  const g = new THREE.Group();
  const rng = mulberry32(hashString('alun-beringin-sungsang-v2'));
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3726', roughness: 0.95 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#1c4c20', roughness: 0.88 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#2d6c2c', roughness: 0.85 });
  const leafHi = new THREE.MeshStandardMaterial({ color: '#3f8436', roughness: 0.84 });
  const planterMat = new THREE.MeshStandardMaterial({ color: '#e6dfd1', roughness: 0.82 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#463829', roughness: 0.96 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#2b3137', roughness: 0.55, metalness: 0.45 });

  // The planter fits the paving while the canopy keeps its larger proportions.
  const planter = new THREE.Group();
  planter.name = 'alun-bak-beringin';
  planter.scale.set(0.46, 1, 0.46);
  addMesh(planter, new THREE.CylinderGeometry(6.2, 6.5, 1.05, 12), planterMat, 0, 0.52, 0);
  addMesh(planter, new THREE.CylinderGeometry(5.6, 5.6, 0.2, 12), soilMat, 0, 1.0, 0);
  addMesh(planter, new THREE.TorusGeometry(6.0, 0.1, 6, 20), railMat, 0, 1.48, 0, Math.PI / 2, 0, 0);

  g.add(planter);

  // Massive central trunk + banyan aerial roots
  addMesh(g, new THREE.CylinderGeometry(1.5, 2.5, 7.6, 10), trunkMat, 0, 4.4, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.25;
    const rad = 2.0 + rng() * 1.4;
    addMesh(
      g,
      new THREE.CylinderGeometry(0.18, 0.34, 6.8, 5),
      trunkMat,
      Math.cos(a) * rad,
      4.1,
      Math.sin(a) * rad,
      Math.sin(a) * 0.16,
      0,
      -Math.cos(a) * 0.16
    );
  }

  // Rich multi-lobe beringin canopy
  const lobes = [
    [0, 11.2, 0, 7.6, 1.18, 0.74, 1.16, leafDark],
    [4.4, 9.8, 2.4, 5.6, 1.12, 0.72, 1.05, leafMid],
    [-4.5, 9.5, -2.1, 5.4, 1.08, 0.72, 1.08, leafMid],
    [2.2, 10.0, -4.4, 5.1, 1.05, 0.7, 1.05, leafDark],
    [-3.1, 10.2, 4.0, 5.0, 1.08, 0.72, 1.0, leafHi],
    [0.6, 13.8, -0.5, 5.2, 1.12, 0.62, 1.08, leafHi],
  ];
  for (const [lx, ly, lz, r, sx, sy, sz, m] of lobes) {
    const lobe = addMesh(g, new THREE.IcosahedronGeometry(r, 1), m, lx, ly, lz);
    lobe.scale.set(sx, sy, sz);
  }

  g.position.set(x, y, z);
  return g;
}

// Sizes are inherited model units or proportions of those units.
export function buildAlunAlunPurwokerto(ring, sampler, materials, geometry) {
  const {
    brightWhiteMat, creamMat, concreteMat, darkIronMat, darkRecessMat, goldMat, grassMat,
    lampGlowMat, pavingMat, ritaBlueMat, slateMat, videotronMat, woodMat,
  } = materials;
  const {
    addMesh, extrudePolygonMesh, extrudePolygonRim, flatRingToPairs, insetPolygonRing,
    make3DChannelSign, makeOrnateLamp, makeParkBench, minTerrainAlongRing, pushAxisBox, ringBounds,
  } = geometry;
  const b = ringBounds(ring);
  const flagX = -474.6; // Midpoint of the Bupati gate piers in the existing landmark.
  const flagZ = b.cz - 42.0;
  const signX = b.cx - 4.0;
  const signZ = 78.8; // South curb at signX after the apron setback.
  // Expand the paved margin up to the existing streets, keeping the Sudirman edge fixed.
  const apronRing = flatRingToPairs(ring).map(([x, z]) => {
    const taper = THREE.MathUtils.clamp((70 - z) / 20, 0, 1);
    const west = Math.max(0, b.cx - x) / (b.cx - b.minX);
    const east = Math.max(0, x - b.cx) / (b.maxX - b.cx);
    const north = Math.max(0, -z) / -b.minZ;
    return [x + taper * (2.8 * east - 2.2 * west), z - 1.4 * north];
  }).flat();
  const { minY, maxY } = minTerrainAlongRing(ring, sampler);
  const baseY = minY - 1.5;
  const deckTopY = maxY + 0.45;
  const deckH = Math.max(1.2, deckTopY - baseY);

  // Clean centroid-inset trapezoid for inner lawn (avoids chamfered corner miter flips!)
  const walkwayInset = 4.2;
  const apronSetback = 3;
  const insetRing = insetPolygonRing(ring, 0.7);
  const lawnRing = (scaleX, scaleZ) => insetRing.map(([x, z]) => {
    const dx = (x - b.cx) * scaleX;
    const dz = (z - b.cz) * scaleZ;
    const west = Math.max(0, -dx) / (b.cx - b.minX);
    const southSpan = b.maxZ - b.cz;
    const firstSouthEdge = dz - walkwayInset * Math.max(0, dz) / southSpan;
    return [
      b.cx + dx + apronSetback * west,
      b.cz + firstSouthEdge - apronSetback * Math.max(0, firstSouthEdge) / southSpan,
    ];
  }).flat();
  const lawnPts = lawnRing(0.875, 0.885);
  const lawnCurbPts = lawnRing(0.888, 0.896);

  const grp = new THREE.Group();
  grp.name = 'landmark-alun-alun-purwokerto';

  // Keep the existing paving inset and continuous curb on the expanded margin.
  const outerWalk = extrudePolygonMesh(apronRing, baseY, deckH, pavingMat, 0.7, 10);
  if (outerWalk) {
    outerWalk.name = 'alun-perimeter-paving';
    grp.add(outerWalk);
  }

  // Complete dark granite perimeter curb edging the sidewalk (Apr 2026 photos #02 & #03)
  const perimCurbMat = new THREE.MeshStandardMaterial({ color: '#3b4046', roughness: 0.78 });
  const perimCurb = extrudePolygonRim(apronRing, deckTopY - 0.18, 0.24, 0.38, perimCurbMat, 0.68, 8);
  if (perimCurb) {
    perimCurb.name = 'alun-perimeter-granite-curb';
    grp.add(perimCurb);
  }

  // Unified open manicured lawn sitting cleanly ABOVE paving on all 4 corners
  const lawn = extrudePolygonMesh(lawnPts, deckTopY + 0.04, 0.24, grassMat, 0, 14);
  if (lawn) grp.add(lawn);

  // Low crisp white curb edging the lawn
  const lawnCurb = extrudePolygonRim(lawnCurbPts, deckTopY + 0.02, 0.3, 0.42, concreteMat, 0, 8);
  if (lawnCurb) grp.add(lawnCurb);

  const lawnTop = deckTopY + 0.30;
  const walkPts = insetPolygonRing(ring, walkwayInset);

  // Low manicured perimeter garden hedge along lawn edges (Apr 2026 photos #02, #03, #05)
  const hedgeGreenMat = new THREE.MeshStandardMaterial({ color: '#36682c', roughness: 0.92 });
  const hedgeFlowerMat = new THREE.MeshStandardMaterial({ color: '#b94434', roughness: 0.85 });
  const hedgePts = flatRingToPairs(lawnCurbPts);
  const hPos = [];
  const hNorm = [];
  const flPos = [];
  const flNorm = [];
  const hRng = mulberry32(hashString('alun-perim-hedge-v1'));
  for (let i = 0; i < hedgePts.length; i++) {
    const a = hedgePts[i];
    const bPt = hedgePts[(i + 1) % hedgePts.length];
    const dx = bPt[0] - a[0];
    const dz = bPt[1] - a[1];
    const segLen = Math.hypot(dx, dz);
    if (segLen < 8) continue;
    const count = Math.floor(segLen / 5.2);
    for (let k = 1; k < count; k++) {
      const t = k / count;
      const hx = a[0] + dx * t;
      const hz = a[1] + dz * t;
      if (hz < b.cz - 30 && Math.abs(hx - flagX) < 12.5) continue;
      if (hz > b.cz + 24 && Math.abs(hx - signX) < 15.0) continue;
      const hedgeWidth = 2.5 + hRng() * 0.7;
      const hedgeHeight = 0.58 + hRng() * 0.2;
      const edgePlanter = Math.abs(dz) > Math.abs(dx);
      if (edgePlanter) {
        const planterHeight = lawnTop - deckTopY;
        addMesh(grp, new THREE.BoxGeometry(1.35, planterHeight, hedgeWidth), darkIronMat, hx, deckTopY + planterHeight / 2, hz);
        addMesh(grp, new THREE.BoxGeometry(1.37, planterHeight * 0.16, hedgeWidth), goldMat, hx, lawnTop - planterHeight * 0.22, hz);
      }
      pushAxisBox(hPos, hNorm, hx, lawnTop + 0.32, hz,
        edgePlanter ? 1.35 : hedgeWidth, hedgeHeight, edgePlanter ? hedgeWidth : 1.35);
      if (hRng() > 0.52) {
        pushAxisBox(flPos, flNorm, hx + (hRng() - 0.5) * 0.6, lawnTop + 0.62 + hRng() * 0.1, hz, 0.65, 0.28, 0.65);
      }
    }
  }
  if (hPos.length > 0) {
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.Float32BufferAttribute(hPos, 3));
    hGeo.setAttribute('normal', new THREE.Float32BufferAttribute(hNorm, 3));
    const hMesh = new THREE.Mesh(hGeo, hedgeGreenMat);
    hMesh.name = 'alun-perimeter-hedges';
    hMesh.castShadow = true;
    hMesh.receiveShadow = true;
    grp.add(hMesh);
  }
  if (flPos.length > 0) {
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(flPos, 3));
    fGeo.setAttribute('normal', new THREE.Float32BufferAttribute(flNorm, 3));
    grp.add(new THREE.Mesh(fGeo, hedgeFlowerMat));
  }

  // Paving pattern stays on the southern apron rather than crossing the lawn.
  for (let i = 0; i < 9; i++) {
    const x = -500 + i * 6.3;
    const z = 84 + (x + 500) * 0.19;
    addMesh(grp, new THREE.BoxGeometry(3.9, 0.07, 0.16), concreteMat, x, deckTopY + 0.045, z, 0, 0.72);
    addMesh(grp, new THREE.BoxGeometry(3.9, 0.07, 0.16), concreteMat, x, deckTopY + 0.045, z, 0, -0.72);
  }
  const benchRows = [
    { side: 'selatan', yaw: Math.PI - 0.22, sites: [[-513, 80.48], [-493, 84.86], [-478, 88.15], [-465, 91], [-452, 93.85], [-444, 95.6]] },
    { side: 'utara', yaw: 0, sites: [[-519, -15.51], [-447, -13.82]] },
    { side: 'barat', yaw: Math.PI / 2, sites: [[-526.58, 10], [-526.47, 60]] },
    { side: 'timur', yaw: -Math.PI / 2, sites: [[-428.1, 15], [-428.47, 63]] },
  ];
  for (const { side, yaw, sites } of benchRows) {
    const row = new THREE.Group();
    row.name = 'alun-bangku-' + side;
    for (const [x, z] of sites) {
      const bench = makeParkBench(woodMat, darkIronMat);
      bench.position.set(x, deckTopY, z);
      bench.rotation.y = yaw;
      row.add(bench);
    }
    grp.add(row);
  }

  // Potted ornamental plants along south promenade (Apr 2026 photo #02)
  const potMat = new THREE.MeshStandardMaterial({ color: '#7a4832', roughness: 0.88 });
  for (const px of [-504, -496, -482, -448]) {
    const pz = 84.5 + (px + 504) * 0.21;
    addMesh(grp, new THREE.CylinderGeometry(0.42, 0.30, 0.62, 8), potMat, px, deckTopY + 0.31, pz);
    addMesh(grp, new THREE.IcosahedronGeometry(0.55, 0), hedgeGreenMat, px, deckTopY + 0.82, pz);
  }

  // Corner + south/east promenade lamp posts (Apr 2026 photo #03)
  for (const [wx, wz] of walkPts.slice(0, 4)) {
    const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
    lamp.position.set(wx, deckTopY, wz);
    grp.add(lamp);
  }
  for (const lx of [-506, -488, -470, -452]) {
    const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
    lamp.position.set(lx, deckTopY, 80.5 + (lx + 506) * 0.20);
    lamp.rotation.y = -0.22;
    grp.add(lamp);
  }
  for (const ez of [4, 28, 52]) {
    const lamp = makeOrnateLamp(darkIronMat, lampGlowMat);
    lamp.position.set(-427.5, deckTopY, ez);
    lamp.rotation.y = Math.PI * 0.5;
    grp.add(lamp);
  }

  const treeSites = [
    ['utara', -502, -15.11, 0],
    ['timur', -428.31, 43, Math.PI / 2],
    ['selatan', -485, 86.62, Math.PI],
    ['barat', -526.52, 36, -Math.PI / 2],
  ];
  for (const [side, x, z, angle] of treeSites) {
    const tree = makeBeringinSungsang(x, deckTopY, z, addMesh);
    tree.name = 'alun-pohon-' + side;
    tree.rotation.y = angle;
    tree.scale.setScalar(0.75);
    grp.add(tree);
  }

  const pos = new THREE.Group();
  pos.name = 'pos-alun-alun-atap-biru';
  pos.position.set(-520, deckTopY, 76);
  addMesh(pos, new THREE.BoxGeometry(4.9, 2.8, 3.7), creamMat, 0, 1.4, 0);
  addMesh(pos, new THREE.BoxGeometry(4.0, 0.9, 0.48), darkRecessMat, 0, 1.9, 1.65);
  addMesh(pos, new THREE.BoxGeometry(5.3, 0.52, 4.1), ritaBlueMat, 0, 2.9, 0);
  // Only the green mural field is resolved; fine lettering is unreadable.
  for (const [x, w, h] of [[-1.7, 1.2, 0.7], [-0.4, 1.25, 1.05], [1, 1.4, 0.65]]) {
    addMesh(pos, new THREE.BoxGeometry(w, h, 0.05), grassMat, x, h * 0.5 + 0.18, 1.88, 0, 0, 0.17);
  }
  grp.add(pos);

  // SW corner zebra crossing & 3 orange/chevron water barriers (Apr 2026 photo #02)
  const barrierOrangeMat = new THREE.MeshStandardMaterial({ color: '#d44c22', roughness: 0.62 });
  for (let zi = 0; zi < 6; zi++) {
    addMesh(grp, new THREE.BoxGeometry(0.62, 0.05, 3.2), brightWhiteMat, -522.4 + zi * 1.15, deckTopY - 0.18, 86.2, 0, -0.22);
  }
  for (const bx of [-518.5, -513.0, -507.5]) {
    const bz = 84.8 + (bx + 518.5) * 0.22;
    addMesh(grp, new THREE.BoxGeometry(1.5, 0.85, 0.55), barrierOrangeMat, bx, deckTopY + 0.32, bz, 0, -0.22);
    addMesh(grp, new THREE.BoxGeometry(0.95, 0.2, 0.58), darkIronMat, bx, deckTopY + 0.58, bz, 0, -0.22);
  }

  // Flush dry-fountain grate strip (air mancur kering; exact nozzle count/active state UNKNOWN)
  const fountainGrp = new THREE.Group();
  fountainGrp.name = 'alun-dry-fountain-strip';
  fountainGrp.position.set(b.cx - 4.0, deckTopY + 0.03, 90.2);
  fountainGrp.rotation.y = -0.22;
  addMesh(fountainGrp, new THREE.BoxGeometry(16.4, 0.06, 2.8), slateMat, 0, 0.02, 0);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      addMesh(
        fountainGrp,
        new THREE.CylinderGeometry(0.14, 0.16, 0.07, 10),
        darkIronMat,
        -6.3 + c * 1.8,
        0.035,
        -0.65 + r * 1.3
      );
    }
  }
  grp.add(fountainGrp);

  // Ceremonial flagpole on northern axial plaza
  // North access path from Jl. Kabupaten to the flag steps (photo 05).
  addMesh(grp, new THREE.BoxGeometry(23, 0.33, 12), pavingMat, flagX, deckTopY + 0.16, flagZ - 11);
  addMesh(grp, new THREE.BoxGeometry(14.8, 0.28, 10.8), pavingMat, flagX, lawnTop + 0.12, flagZ);
  for (const [w, d, lift] of [[10.4, 7.6, 0.43], [8.6, 6.0, 0.68], [6.8, 4.5, 0.93]]) {
    addMesh(grp, new THREE.BoxGeometry(w, 0.25, d), slateMat, flagX, lawnTop + lift, flagZ);
  }
  const pavingColor = [concreteMat, pavingMat];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 4; column++) {
        const u = (column - 1.5) * 0.56;
        const v = (row - 2) * 0.56;
        addMesh(grp, new THREE.BoxGeometry(0.54, 0.04, 0.54), pavingColor[(row + column) % 2],
          flagX + side * 5.5 + u - v, lawnTop + 0.27, flagZ + u + v, 0, Math.PI / 4);
      }
    }
  }
  const bollardMat = new THREE.MeshStandardMaterial({ color: '#b74034', roughness: 0.8 });
  const tactileYellowMat = new THREE.MeshStandardMaterial({ color: '#d9ad26', roughness: 0.78 });
  addMesh(grp, new THREE.BoxGeometry(23, 0.07, 0.42), tactileYellowMat, flagX, lawnTop + 0.07, flagZ - 8.75);
  addMesh(grp, new THREE.BoxGeometry(23, 0.07, 0.24), goldMat, flagX, lawnTop + 0.07, flagZ - 9.12);
  for (let i = 0; i < 14; i++) {
    addMesh(grp, new THREE.CylinderGeometry(0.11, 0.14, 0.88, 8), bollardMat, flagX + (i - 6.5) * 1.42, lawnTop + 0.47, flagZ - 7.3);
    addMesh(grp, new THREE.CylinderGeometry(0.145, 0.146, 0.055, 8), brightWhiteMat, flagX + (i - 6.5) * 1.42, lawnTop + 0.73, flagZ - 7.3);
  }
  addMesh(grp, new THREE.CylinderGeometry(0.09, 0.22, 17.5, 8), brightWhiteMat, flagX, lawnTop + 9.6, flagZ, 0, 0, 0, 'alun-tiang-bendera');
  addMesh(grp, new THREE.SphereGeometry(0.24, 8, 8), goldMat, flagX, lawnTop + 18.4, flagZ);
  const flagRedMat = new THREE.MeshStandardMaterial({ color: '#c82626', roughness: 0.72 });
  addMesh(grp, new THREE.BoxGeometry(2.6, 0.85, 0.08), flagRedMat, flagX + 1.35, lawnTop + 17.55, flagZ);
  addMesh(grp, new THREE.BoxGeometry(2.6, 0.85, 0.08), brightWhiteMat, flagX + 1.35, lawnTop + 16.7, flagZ);

  // Use the existing screen envelope and the street frames for proportions.
  const vGrp = new THREE.Group();
  vGrp.name = 'alun-videotron-kab-banyumas';
  vGrp.position.set(-434.5, deckTopY, 90.5);
  const previousVideotronYaw = -0.22;
  vGrp.rotation.y = -0.68;
  const screenWidth = 7.6;
  const screenHeight = 4.6;
  for (let i = 0; i < 5; i++) {
    const x = -screenWidth / 2 - (5 - i) * 0.55;
    const height = screenHeight + 2.6 + i * 0.1;
    addMesh(vGrp, new THREE.BoxGeometry(0.48, height, 0.55), brightWhiteMat, x, height / 2, -0.5);
    addMesh(vGrp, new THREE.BoxGeometry(0.49, 0.72, 0.57), darkIronMat, x, 0.36, -0.5);
  }
  addMesh(vGrp, new THREE.BoxGeometry(0.65, 7.6, 0.78), brightWhiteMat, screenWidth / 2 + 0.44, 3.8, -0.55);
  addMesh(vGrp, new THREE.BoxGeometry(0.82, 0.72, 0.86), darkIronMat, screenWidth / 2 + 0.44, 0.36, -0.55);
  for (const x of [-1.5, 1.5]) {
    addMesh(vGrp, new THREE.BoxGeometry(0.76, screenHeight, 0.72), bollardMat, x, screenHeight / 2, 0);
  }
  addMesh(vGrp, new THREE.BoxGeometry(screenWidth, screenHeight, 0.65), bollardMat, 0, 6.8, 0);
  addMesh(vGrp, new THREE.BoxGeometry(6.9, 3.9, 0.14), videotronMat, 0, 6.8, 0.34);
  const rearWidth = screenWidth / 9;
  for (const x of [-screenWidth / 3, 0, screenWidth / 3]) {
    addMesh(vGrp, new THREE.BoxGeometry(rearWidth, rearWidth * 0.58, 0.23), concreteMat, x, 5.8, -0.38);
  }
  const kab = make3DChannelSign('KAB. BANYUMAS', 0.95, 0.19, brightWhiteMat);
  kab.name = 'alun-tulisan-kab-banyumas';
  kab.position.copy(vGrp.position).add(new THREE.Vector3(Math.sin(previousVideotronYaw), 0.35, Math.cos(previousVideotronYaw)));
  kab.rotation.y = vGrp.rotation.y;
  grp.add(vGrp, kab);

  // 3D Channel-Letter Identity Sign: "ALUN-ALUN PURWOKERTO" facing Jl. Jend. Soedirman (south)
  const signPlinth = new THREE.Group();
  signPlinth.name = 'alun-tulisan-purwokerto';
  signPlinth.position.set(signX, deckTopY, signZ);
  signPlinth.rotation.y = -0.22; // aligned with Jl. Jenderal Soedirman slant
  const alunSign = make3DChannelSign('PURWOKERTO', 1.35, 0.38, brightWhiteMat);
  alunSign.position.set(0, 0.25, 0.25);
  signPlinth.add(alunSign);
  grp.add(signPlinth);

  return grp;
}
