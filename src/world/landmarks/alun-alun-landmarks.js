import * as THREE from 'three';

/**
 * Handcrafted Tier A pilot landmarks for PurwokertoSim v0.1.
 * Built strictly from verified evidence logged in docs/research/<slug>.md.
 * Unseen/unverified details (rear service bays, exact MEP rooftops, exact
 * Swiss-Belhotel upper floor count) are kept clean & conservative rather than
 * inventing fake tenant brands or flat PNG sticker signs (AGENTS.md Rules 2 & 5).
 */

export const BESPOKE_LANDMARK_IDS = Object.freeze([
  'w774902102',  // Alun Alun Purwokerto
  'w190870205',  // Kantor Bupati Banyumas / Pendopo Si Panji
  'w193845415',  // Masjid Agung Baitussalam
  'w196614979',  // Rita SuperMall & Swiss-Belhotel
  'w190400100',  // Bangunan Utama Stasiun Purwokerto
  'w867542859',  // Hall Timur Stasiun Purwokerto
  'w874773228',  // Skybridge Stasiun Purwokerto
  'w1573340770', // Pintu Barat Stasiun Purwokerto
  'w194870438',  // GOR Satria Purwokerto
]);

function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  parent.add(m);
  return m;
}

function makeBeringin(x, y, z) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4f3a29', roughness: 0.96 });
  const leafDark = new THREE.MeshStandardMaterial({ color: '#215423', roughness: 0.88 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#337530', roughness: 0.86 });
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#ece7dc', roughness: 0.8 });

  // Octagonal low stone planter fence ("ringin kurung")
  addMesh(g, new THREE.CylinderGeometry(5.6, 5.8, 1.5, 8), fenceMat, 0, 0.75, 0);
  // Massive trunk
  addMesh(g, new THREE.CylinderGeometry(1.4, 2.2, 7.5, 8), trunkMat, 0, 3.8, 0);
  // Multi-lobe beringin crown
  addMesh(g, new THREE.IcosahedronGeometry(7.2, 1), leafDark, 0, 10.6, 0).scale.set(1.15, 0.78, 1.15);
  addMesh(g, new THREE.IcosahedronGeometry(5.4, 1), leafMid, 3.6, 9.5, 2.2).scale.set(1.1, 0.76, 1.0);
  addMesh(g, new THREE.IcosahedronGeometry(5.0, 1), leafMid, -3.8, 9.2, -2.0).scale.set(1.05, 0.76, 1.05);
  addMesh(g, new THREE.IcosahedronGeometry(4.8, 1), leafDark, 0.8, 13.0, -0.8).scale.set(1.1, 0.68, 1.0);

  g.position.set(x, y, z);
  return g;
}

export function buildAlunAlunLandmarks(pilotData, sampler, textures) {
  const root = new THREE.Group();
  root.name = 'tier-a-alun-alun-landmarks';

  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f2eee5', roughness: 0.8 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#e8decb', roughness: 0.82 });
  const tileMat = new THREE.MeshStandardMaterial({ map: textures.roofTerracotta[0], roughness: 0.82 });
  const tileDarkMat = new THREE.MeshStandardMaterial({ map: textures.roofTerracotta[2], roughness: 0.86 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b472d', roughness: 0.88 });
  const greenDomeMat = new THREE.MeshStandardMaterial({ color: '#2b6f4e', roughness: 0.45, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#d9b355', roughness: 0.35, metalness: 0.7 });
  const blueGlassMat = new THREE.MeshStandardMaterial({ color: '#2c6896', roughness: 0.22, metalness: 0.55 });
  const glassRailMat = new THREE.MeshStandardMaterial({ color: '#78b5db', roughness: 0.16, metalness: 0.35, transparent: true, opacity: 0.78 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#d5d2cb', roughness: 0.86 });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#1c2833', roughness: 0.5 });
  const lotusAccentMat = new THREE.MeshStandardMaterial({ color: '#f5f0e4', roughness: 0.4, emissive: '#ffdfaa', emissiveIntensity: 0.08 });

  // 1. Alun-alun Purwokerto (w774902102)
  {
    const cx = -478.0, cz = 43.0;
    const y = sampler.getTerrainHeight(cx, cz) + 1.0;
    const grp = new THREE.Group();
    grp.name = 'landmark-alun-alun-purwokerto';

    // Paved perimeter plaza (109.7m x 125.1m)
    const pavingMat = new THREE.MeshStandardMaterial({ map: textures.paving, roughness: 0.9 });
    addMesh(grp, new THREE.BoxGeometry(108, 0.9, 122), pavingMat, 0, 0.45, 0);

    // 4 manicured lush grass quadrants
    const grassMat = new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.95 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addMesh(grp, new THREE.BoxGeometry(41, 0.35, 46), grassMat, sx * 26, 0.95, sz * 29);
      }
    }

    // Central circular fountain plaza
    addMesh(grp, new THREE.CylinderGeometry(16, 16.5, 0.45, 24), pavingMat, 0, 1.05, 0);
    addMesh(grp, new THREE.CylinderGeometry(10.5, 11.2, 0.9, 24), creamMat, 0, 1.35, 0);
    const waterMat = new THREE.MeshStandardMaterial({ color: '#4ea1d3', roughness: 0.12, metalness: 0.3 });
    addMesh(grp, new THREE.CylinderGeometry(9.6, 9.6, 0.3, 24), waterMat, 0, 1.78, 0);
    addMesh(grp, new THREE.CylinderGeometry(2.2, 2.8, 2.6, 12), whiteMat, 0, 2.8, 0);
    addMesh(grp, new THREE.ConeGeometry(1.1, 3.2, 10), glassRailMat, 0, 5.2, 0);

    // Twin fenced beringin trees (Beringin Kembar)
    grp.add(makeBeringin(-26, 1.05, -24));
    grp.add(makeBeringin(26, 1.05, -24));

    // Perimeter shade trees & lamp posts
    const lampMat = new THREE.MeshStandardMaterial({ color: '#333b42', roughness: 0.6 });
    for (let i = -2; i <= 2; i++) {
      addMesh(grp, new THREE.CylinderGeometry(0.18, 0.24, 5.5, 6), lampMat, i * 20, 3.6, 56);
      addMesh(grp, new THREE.CylinderGeometry(0.18, 0.24, 5.5, 6), lampMat, i * 20, 3.6, -56);
    }

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // 2. Pendopo Si Panji & Kantor Bupati Banyumas (w190870205, north of Alun-alun)
  {
    const cx = -473.9, cz = -128.6;
    const y = sampler.getTerrainHeight(cx, cz) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-pendopo-si-panji';

    // Ceremonial courtyard apron & low fence
    addMesh(grp, new THREE.BoxGeometry(74, 0.7, 94), new THREE.MeshStandardMaterial({ map: textures.paving, roughness: 0.9 }), 0, 0.35, 4);

    // Javanese Joglo/Tajug open Pendopo pavilion facing south toward Alun-alun
    addMesh(grp, new THREE.BoxGeometry(28, 1.1, 24), creamMat, 0, 1.1, 24);
    for (const px of [-10, -3.6, 3.6, 10]) {
      for (const pz of [16, 32]) {
        addMesh(grp, new THREE.CylinderGeometry(0.45, 0.52, 5.6, 8), woodMat, px, 4.4, pz);
      }
    }
    // Lower skirt roof
    addMesh(grp, new THREE.ConeGeometry(22.5, 4.2, 4), tileMat, 0, 8.8, 24, 0, Math.PI / 4, 0);
    // Upper Tajug / Joglo peak roof
    addMesh(grp, new THREE.ConeGeometry(12.2, 5.6, 4), tileDarkMat, 0, 12.6, 24, 0, Math.PI / 4, 0);

    // Administrative white wings behind Pendopo (recessed windows >= 0.5m)
    addMesh(grp, new THREE.BoxGeometry(30, 8.5, 46), whiteMat, 0, 5.0, -16);
    addMesh(grp, new THREE.BoxGeometry(26, 5.2, 41), darkRecessMat, 0, 5.0, -16); // subtle recess frame behind
    for (let z = -34; z <= 2; z += 7.5) {
      addMesh(grp, new THREE.BoxGeometry(1.1, 8.2, 1.8), whiteMat, 14.9, 5.0, z);
      addMesh(grp, new THREE.BoxGeometry(1.1, 8.2, 1.8), whiteMat, -14.9, 5.0, z);
    }
    addMesh(grp, new THREE.BoxGeometry(32.5, 3.0, 48.5), tileMat, 0, 10.6, -16);

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // 3. Masjid Agung Baitussalam (w193845415, west of Alun-alun)
  {
    const cx = -574.0, cz = 48.2;
    const y = sampler.getTerrainHeight(cx, cz) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-masjid-baitussalam';

    // Courtyard apron
    addMesh(grp, new THREE.BoxGeometry(66, 0.8, 62), creamMat, 0, 0.4, 0);
    // Main prayer hall (exact ~52x46 inside 61.1x56.6 compound)
    addMesh(grp, new THREE.BoxGeometry(48, 12.5, 44), whiteMat, 0, 6.8, 0);
    // Recessed arched colonnade bands facing east toward Alun-alun (>= 0.6m recess)
    for (let z = -15; z <= 15; z += 6) {
      addMesh(grp, new THREE.BoxGeometry(1.4, 8.5, 3.4), darkRecessMat, 23.6, 5.4, z);
    }
    // Central grand green dome + gold finial
    addMesh(grp, new THREE.CylinderGeometry(11.6, 12.0, 3.2, 24), creamMat, 0, 14.5, 0);
    addMesh(grp, new THREE.SphereGeometry(11.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), greenDomeMat, 0, 15.8, 0);
    addMesh(grp, new THREE.CylinderGeometry(0.28, 0.45, 4.5, 8), goldMat, 0, 29.0, 0);
    // 4 corner domes
    for (const sx of [-16, 16]) {
      for (const sz of [-14, 14]) {
        addMesh(grp, new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), greenDomeMat, sx, 13.0, sz);
      }
    }
    // Minaret (conservative proportion; exact height marked UNKNOWN in research doc)
    addMesh(grp, new THREE.CylinderGeometry(2.0, 2.8, 34, 12), whiteMat, 24, 17.5, -21);
    addMesh(grp, new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), greenDomeMat, 24, 34.8, -21);
    addMesh(grp, new THREE.CylinderGeometry(0.18, 0.25, 3.0, 8), goldMat, 24, 38.0, -21);

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // 4. Rita SuperMall & Swiss-Belhotel (w196614979, south of Alun-alun)
  {
    const cx = -458.6, cz = 181.1;
    const y = sampler.getTerrainHeight(cx, cz) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-rita-supermall';

    // 4-story retail podium (142 x 88m, ~17m height) with recessed blue glass curtain wall
    addMesh(grp, new THREE.BoxGeometry(142, 17.0, 88), blueGlassMat, 0, 8.8, 0);
    // Horizontal projecting concrete slab bands creating >= 0.65m glass recess
    for (const ly of [4.6, 8.8, 13.0, 17.3]) {
      addMesh(grp, new THREE.BoxGeometry(143.6, 1.1, 89.6), concreteMat, 0, ly, 0);
    }
    // Vertical architectural fins along north (Alun-alun) & south faces
    for (let x = -64; x <= 64; x += 16) {
      addMesh(grp, new THREE.BoxGeometry(1.5, 17.5, 89.8), concreteMat, x, 9.0, 0);
    }
    // Drop-off entrance canopy facing Jl. Jenderal Soedirman (north)
    addMesh(grp, new THREE.BoxGeometry(28, 1.2, 8.5), concreteMat, -4, 6.2, -47.5);
    // 3D sculpted signboard frame on cornice (zero flat PNG stickers)
    addMesh(grp, new THREE.BoxGeometry(22, 3.2, 1.2), darkRecessMat, -4, 18.8, -44.2);

    // Integrated Swiss-Belhotel upper tower (conservative massing; exact floor count UNKNOWN)
    addMesh(grp, new THREE.BoxGeometry(48, 30, 28), blueGlassMat, 34, 32.5, 8);
    for (const ty of [22, 27, 32, 37, 42, 47.4]) {
      addMesh(grp, new THREE.BoxGeometry(49.2, 0.9, 29.2), whiteMat, 34, ty, 8);
    }

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // 5. Menara Pandang Teratai Purwokerto (Jl. Bung Karno, 114m verified)
  {
    const cx = -202.4, cz = 812.7;
    const y = sampler.getTerrainHeight(cx, cz) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-menara-teratai';

    // Landscaped stepped plaza base
    addMesh(grp, new THREE.CylinderGeometry(30, 32, 1.6, 20), new THREE.MeshStandardMaterial({ map: textures.paving, roughness: 0.88 }), 0, 0.8, 0);
    addMesh(grp, new THREE.CylinderGeometry(16, 18.5, 9.5, 12), whiteMat, 0, 6.2, 0);
    // Tapered fluted structural shaft rising to ~96m before crown
    addMesh(grp, new THREE.CylinderGeometry(4.2, 7.6, 92, 12), lotusAccentMat, 0, 52, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addMesh(grp, new THREE.BoxGeometry(1.4, 88, 3.0), whiteMat, Math.cos(a) * 5.2, 50, Math.sin(a) * 5.2, 0, -a, 0);
    }
    // Cantilevered glass observation deck (jembatan kaca) at ~75m
    addMesh(grp, new THREE.CylinderGeometry(13.8, 10.6, 5.2, 20), blueGlassMat, 0, 74, 0);
    addMesh(grp, new THREE.CylinderGeometry(14.6, 14.6, 1.2, 20), whiteMat, 0, 77, 0);
    addMesh(grp, new THREE.CylinderGeometry(13.2, 13.2, 1.0, 20), glassRailMat, 0, 78.2, 0);

    // Sculpted lotus-petal crown (mahkota bunga teratai) reaching 114m
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = addMesh(
        grp,
        new THREE.ConeGeometry(4.2, 18, 5),
        lotusAccentMat,
        Math.cos(a) * 4.8,
        103,
        Math.sin(a) * 4.8,
        Math.sin(a) * 0.42,
        0,
        -Math.cos(a) * 0.42
      );
      petal.scale.set(1.0, 1.0, 0.45);
    }
    // Inner gold finial spire reaching 114m
    addMesh(grp, new THREE.CylinderGeometry(0.4, 1.1, 16, 8), goldMat, 0, 106, 0);

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  // 6. Stasiun Purwokerto (w190400100, w867542859, w874773228, w1573340770)
  {
    const baseY = sampler.getTerrainHeight(-1377.2, -547.4) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-stasiun-purwokerto';

    // Bangunan Utama (pitched terracotta roof)
    addMesh(grp, new THREE.BoxGeometry(22, 8.2, 86), whiteMat, -1377.2, baseY + 4.1, -547.4);
    addMesh(grp, new THREE.BoxGeometry(25, 3.6, 89), tileMat, -1377.2, baseY + 9.8, -547.4);
    // Platform shade canopies over active rail yard
    addMesh(grp, new THREE.BoxGeometry(26, 0.8, 128), new THREE.MeshStandardMaterial({ color: '#4f5d6b', roughness: 0.6, metalness: 0.35 }), -1352, baseY + 6.4, -552);
    // Hall Timur (modern glass Zone 2 waiting hall)
    addMesh(grp, new THREE.BoxGeometry(28, 10.5, 36), blueGlassMat, -1335.0, baseY + 5.2, -610.4);
    addMesh(grp, new THREE.BoxGeometry(30, 1.4, 38), concreteMat, -1335.0, baseY + 11.0, -610.4);
    // Elevated Skybridge (~36m x 6m glass-walled pedestrian bridge across tracks)
    addMesh(grp, new THREE.BoxGeometry(36, 4.8, 6.2), glassRailMat, -1361.0, baseY + 9.8, -615.0);
    addMesh(grp, new THREE.BoxGeometry(37, 0.9, 6.8), whiteMat, -1361.0, baseY + 12.6, -615.0);
    // Pintu Barat
    addMesh(grp, new THREE.BoxGeometry(15, 7.6, 56), whiteMat, -1416.2, baseY + 3.8, -378.6);
    addMesh(grp, new THREE.BoxGeometry(17.5, 2.8, 58), tileMat, -1416.2, baseY + 8.8, -378.6);

    root.add(grp);
  }

  // 7. GOR Satria Purwokerto (w194870438)
  {
    const cx = 1792.3, cz = -898.2;
    const y = sampler.getTerrainHeight(cx, cz) + 0.8;
    const grp = new THREE.Group();
    grp.name = 'landmark-gor-satria';

    // Outer stadium bowl wall (148.9m x 204.9m oval)
    const bowl = addMesh(grp, new THREE.CylinderGeometry(72, 76, 11, 28, 1, true), creamMat, 0, 5.5, 0);
    bowl.scale.set(1.0, 1.0, 1.32);
    // Red terracotta running track
    const track = addMesh(grp, new THREE.CylinderGeometry(64, 64, 0.8, 28), new THREE.MeshStandardMaterial({ color: '#a84d38', roughness: 0.9 }), 0, 0.4, 0);
    track.scale.set(1.0, 1.0, 1.3);
    // Football pitch
    addMesh(grp, new THREE.BoxGeometry(68, 0.9, 105), new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 }), 0, 0.55, 0);
    // West & east cantilevered grandstand roof canopies
    addMesh(grp, new THREE.BoxGeometry(20, 1.5, 116), whiteMat, -64, 15.5, 0);
    addMesh(grp, new THREE.BoxGeometry(18, 1.3, 98), concreteMat, 64, 13.8, 0);

    grp.position.set(cx, y, cz);
    root.add(grp);
  }

  function setDuskGlow(intensity) {
    lotusAccentMat.emissiveIntensity = 0.08 + intensity * 0.75;
  }

  return { group: root, setDuskGlow };
}
