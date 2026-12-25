import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { lerp, smoothstep } from '../core/math.js';

/**
 * Architectural diorama terrain mesh built strictly from genuine Copernicus DEM
 * (`terrain-dem.json`), covering all 6 PurwokertoSim regions and rising continuously
 * north through Baturraden up to Gunung Slamet's volcanic summit cone.
 * Includes a tabletop diorama plinth skirt around all four edges.
 */
function pickTerrainColor(elevM, slope, mode) {
  const isIlus = mode === 'ilustrasi';
  // Clean layered diorama elevation ramp:
  //   Low basin (< 120m): warm cream-sage urban plain
  //   Semi-urban foothills (120..300m): lush soft green
  //   Baturraden hills (300..900m): vibrant tropical pine green
  //   Lower montane Slamet (900..1800m): rich deep forest green
  //   Upper montane (1800..2600m): cool olive-slate forest
  //   Sub-alpine volcanic ridge (2600..3100m): muted volcanic rock-brown
  //   Summit cone (> 3100m): warm basalt ash grey-brown
  const cPlain = new THREE.Color(isIlus ? '#e2dfcf' : '#c4bfaa');
  const cFoothill = new THREE.Color(isIlus ? '#b8d49c' : '#8ea874');
  const cBaturraden = new THREE.Color(isIlus ? '#6ea86d' : '#4f7d4c');
  const cMontane = new THREE.Color(isIlus ? '#3f7653' : '#2e573c');
  const cUpper = new THREE.Color(isIlus ? '#4f6e5c' : '#3d5245');
  const cRock = new THREE.Color(isIlus ? '#83786e' : '#635950');
  const cPeak = new THREE.Color(isIlus ? '#a99e92' : '#7a7066');

  const out = new THREE.Color();
  if (elevM < 130) {
    out.copy(cPlain).lerp(cFoothill, smoothstep(65, 130, elevM));
  } else if (elevM < 340) {
    out.copy(cFoothill).lerp(cBaturraden, smoothstep(130, 340, elevM));
  } else if (elevM < 950) {
    out.copy(cBaturraden).lerp(cMontane, smoothstep(340, 950, elevM));
  } else if (elevM < 1900) {
    out.copy(cMontane).lerp(cUpper, smoothstep(950, 1900, elevM));
  } else if (elevM < 2700) {
    out.copy(cUpper).lerp(cRock, smoothstep(1900, 2700, elevM));
  } else {
    out.copy(cRock).lerp(cPeak, smoothstep(2700, 3350, elevM));
  }

  // Gentle contour-band stepping in Mode Ilustrasi for architectural maquette look
  if (isIlus && elevM > 180) {
    const band = Math.floor(elevM / 180) % 2 === 0 ? 1.03 : 0.96;
    out.multiplyScalar(band);
  }

  // Slight slope darkening on steep ravines/ridges
  const shade = lerp(1.0, 0.82, smoothstep(0.18, 0.58, slope));
  out.multiplyScalar(shade);
  return out;
}

export function buildTerrainGroup(terrainData, sampler, mode = 'ilustrasi') {
  const group = new THREE.Group();
  group.name = 'terrain-diorama';

  const [x0, z0, x1, z1] = terrainData.bounds;
  const w = terrainData.grid.width;
  const h = terrainData.grid.height;
  const widthM = x1 - x0;
  const depthM = z1 - z0;

  const geom = new THREE.PlaneGeometry(widthM, depthM, w - 1, h - 1);
  geom.rotateX(-Math.PI / 2);

  // PlaneGeometry after rotateX(-PI/2): row 0 = -depth/2 (North), col 0 = -width/2 (West)
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const idx = j * w + i;
      const wx = cx + pos.getX(idx);
      const wz = cz + pos.getZ(idx);
      const wy = sampler.getTerrainHeight(wx, wz);
      pos.setXYZ(idx, wx, wy, wz);
    }
  }
  geom.computeVertexNormals();

  function colorize(targetMode) {
    const norm = geom.attributes.normal;
    for (let idx = 0; idx < pos.count; idx++) {
      const wx = pos.getX(idx);
      const wz = pos.getZ(idx);
      const elevM = sampler.sampleElevationM(wx, wz);
      const slope = Math.acos(Math.min(1, Math.max(0, norm.getY(idx))));
      const c = pickTerrainColor(elevM, slope, targetMode);
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
    }
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  colorize(mode);

  const pal = PALETTE[mode];
  const terrainMat = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.FrontSide,
  });
  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.name = 'copernicus-terrain';
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Architectural diorama plinth skirt (bottom y = -480m so tabletop base feels solid)
  const baseY = -480;
  const skirtVerts = [];
  const pushQuad = (a, b, c, d) => {
    skirtVerts.push(...a, ...b, ...c, ...a, ...c, ...d);
  };

  // North edge (j=0, left->right)
  for (let i = 0; i < w - 1; i++) {
    const i0 = i;
    const i1 = i + 1;
    const xA = pos.getX(i0), yA = pos.getY(i0), zA = pos.getZ(i0);
    const xB = pos.getX(i1), yB = pos.getY(i1), zB = pos.getZ(i1);
    pushQuad([xA, yA, zA], [xB, yB, zB], [xB, baseY, zB], [xA, baseY, zA]);
  }
  // South edge (j=h-1, right->left)
  for (let i = w - 1; i > 0; i--) {
    const i0 = (h - 1) * w + i;
    const i1 = (h - 1) * w + (i - 1);
    const xA = pos.getX(i0), yA = pos.getY(i0), zA = pos.getZ(i0);
    const xB = pos.getX(i1), yB = pos.getY(i1), zB = pos.getZ(i1);
    pushQuad([xA, yA, zA], [xB, yB, zB], [xB, baseY, zB], [xA, baseY, zA]);
  }
  // West edge (i=0, south->north)
  for (let j = h - 1; j > 0; j--) {
    const i0 = j * w;
    const i1 = (j - 1) * w;
    const xA = pos.getX(i0), yA = pos.getY(i0), zA = pos.getZ(i0);
    const xB = pos.getX(i1), yB = pos.getY(i1), zB = pos.getZ(i1);
    pushQuad([xA, yA, zA], [xB, yB, zB], [xB, baseY, zB], [xA, baseY, zA]);
  }
  // East edge (i=w-1, north->south)
  for (let j = 0; j < h - 1; j++) {
    const i0 = j * w + (w - 1);
    const i1 = (j + 1) * w + (w - 1);
    const xA = pos.getX(i0), yA = pos.getY(i0), zA = pos.getZ(i0);
    const xB = pos.getX(i1), yB = pos.getY(i1), zB = pos.getZ(i1);
    pushQuad([xA, yA, zA], [xB, yB, zB], [xB, baseY, zB], [xA, baseY, zA]);
  }

  const skirtGeom = new THREE.BufferGeometry();
  skirtGeom.setAttribute('position', new THREE.Float32BufferAttribute(skirtVerts, 3));
  skirtGeom.computeVertexNormals();
  const skirtMat = new THREE.MeshLambertMaterial({ color: pal.plinthSide, side: THREE.DoubleSide });
  const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
  skirtMesh.name = 'diorama-plinth-skirt';
  group.add(skirtMesh);

  // Solid underside cap
  const capGeom = new THREE.PlaneGeometry(widthM, depthM);
  capGeom.rotateX(Math.PI / 2);
  const capMat = new THREE.MeshBasicMaterial({ color: pal.plinthBottom });
  const capMesh = new THREE.Mesh(capGeom, capMat);
  capMesh.position.set(cx, baseY, cz);
  group.add(capMesh);

  // Subtle North-direction summit pin beacon at Gunung Slamet peak
  const sm = terrainData.slametSummit;
  if (sm) {
    const smY = sampler.getTerrainHeight(sm.x, sm.z);
    const pinGroup = new THREE.Group();
    pinGroup.name = 'gunung-slamet-beacon';
    const poleGeo = new THREE.CylinderGeometry(18, 22, 260, 8);
    const poleMat = new THREE.MeshLambertMaterial({ color: '#c9643b' });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(sm.x, smY + 130, sm.z);
    pinGroup.add(pole);

    const tipGeo = new THREE.OctahedronGeometry(75, 0);
    const tipMat = new THREE.MeshLambertMaterial({ color: '#fff3d6' });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(sm.x, smY + 290, sm.z);
    pinGroup.add(tip);
    group.add(pinGroup);
  }

  function applyMode(nextMode) {
    const p = PALETTE[nextMode];
    colorize(nextMode);
    skirtMat.color.set(p.plinthSide);
    capMat.color.set(p.plinthBottom);
  }

  return { group, applyMode };
}
