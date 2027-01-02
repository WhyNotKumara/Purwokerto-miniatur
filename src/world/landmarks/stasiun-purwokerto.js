import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { hashString, mulberry32 } from '../../core/math.js';
import { KOBER_APPROACH_IDS, KOBER_SPAN, koberDeckY, koberRoadOffset, roadSurfaceWidth } from '../../core/road-profile.js';
import { extrudePolygonMesh, extrudePolygonRim, flatRingToPairs, getShapeRing, insetPolygonRing, make3DChannelSign, ringBounds } from './alun-alun-landmarks.js';

/* Exterior station compound and Kober bridge. See docs/research/dossier-stasiun-purwokerto.md. */

export const STATION_EXIT_NODE = Object.freeze([-1346, -401.5]);
export const STATION_EXIT_CENTER = Object.freeze([-1342.25, -408]);
export const STATION_EXIT_TURN_RADIUS = 4.75;
export const STATION_EXIT_PAVEMENT_RADIUS = 7.65;

function addParkedMotorcycle(parent, addMesh, x, y, z, tireMat, bodyMat) {
  for (const offset of [-0.57, 0.57]) {
    addMesh(parent, new THREE.CylinderGeometry(0.23, 0.23, 0.14, 10), tireMat,
      x + offset, y + 0.23, z, Math.PI / 2);
  }
  addMesh(parent, new THREE.BoxGeometry(1.1, 0.26, 0.36), bodyMat, x, y + 0.47, z);
  addMesh(parent, new THREE.BoxGeometry(0.51, 0.11, 0.32), tireMat, x + 0.14, y + 0.65, z);
  addMesh(parent, new THREE.BoxGeometry(0.10, 0.37, 0.14), bodyMat, x - 0.44, y + 0.60, z, 0, 0, 0.24);
  addMesh(parent, new THREE.BoxGeometry(0.10, 0.07, 0.49), tireMat, x - 0.48, y + 0.81, z);
}

export function buildStasiunPurwokerto(bespokeShapes, roads, sampler, {
  addMesh, minTerrainAlongRing, getPbRing, makeTropicalTree, make3DTextMesh, makeKai3DEmblem,
  whiteWallMat,
  brightWhiteMat,
  creamWallMat,
  concreteMat,
  concreteLightMat,
  concreteDarkMat,
  slateSteelMat,
  darkRecessMat,
  blueGlassMat,
  spiderGlassMat,
  darkRoofCharcoalMat,
  woodEaveMat,
  acpSilverMat,
  acpDarkGreyMat,
  ribbedMetalMat,
  solarPanelMat,
  batuKaliMat,
  darkPlinthStoneMat,
  kaiCobaltMat,
  kaiNavyTotemMat,
  kaiOrangeMat,
  exitRedMat,
  signWhiteFrontMat,
  fenceGreenMat,
  darkIronMat,
  yellowTactileMat,
  goldAccentMat,
  terracottaTileMat,
  asphaltParkMat,
  curbBlackYellowMat,
  muralWallMat,
  barrierOrangeMat,
  lampGlowMat,
  treeMats,
}) {
  const mainRing = getShapeRing(bespokeShapes, 'w190400100');
  const hallRing = getShapeRing(bespokeShapes, 'w867542859');
  const skyRing = getShapeRing(bespokeShapes, 'w874773228');
  const westRing = getShapeRing(bespokeShapes, 'w1573340770');
  const northWingRing = getPbRing('w1573340747');
  const musholaRing = getPbRing('w255666186');

  const baseY = sampler.getTerrainHeight(-1376.8, -547.4);
  const groundY = baseY + 0.36;
  const railAng = 0.136; // exact OSM track alignment (+7.8 deg: +Z -> +X)

  const stGrp = new THREE.Group();
  stGrp.name = 'landmark-stasiun-purwokerto';

  // -----------------------------------------------------------------------
  // (1A) Main Station Building (w190400100 + w1573340747 + south concourse)
  //      Photo #05: crisp white wall, ~1.1 m dark batu kali plinth, columned
  //      east porch, grey cantilevered eave canopy, recessed >=0.55 m 3D windows
  //      & AC condensers, LOW-PITCHED RIBBED GREY METAL ROOF + SOLAR PANELS!
  // -----------------------------------------------------------------------
  const mainMin = minTerrainAlongRing(mainRing, sampler);
  const mainBody = extrudePolygonMesh(mainRing, mainMin.minY - 1.2, (groundY + 7.2) - (mainMin.minY - 1.2), whiteWallMat, 0.45, 14);
  if (mainBody) stGrp.add(mainBody);
  const mainPlinth = extrudePolygonMesh(mainRing, mainMin.minY - 1.2, (groundY + 1.15) - (mainMin.minY - 1.2), darkPlinthStoneMat, 0.30, 8);
  if (mainPlinth) stGrp.add(mainPlinth);

  // North main wing (w1573340747) connecting main building to North Skybridge
  const nwMin = minTerrainAlongRing(northWingRing, sampler);
  const nwBody = extrudePolygonMesh(northWingRing, nwMin.minY - 1.2, (groundY + 8.0) - (nwMin.minY - 1.2), whiteWallMat, 0.45, 14);
  if (nwBody) stGrp.add(nwBody);
  const nwPlinth = extrudePolygonMesh(northWingRing, nwMin.minY - 1.2, (groundY + 1.15) - (nwMin.minY - 1.2), darkPlinthStoneMat, 0.30, 8);
  if (nwPlinth) stGrp.add(nwPlinth);
  const nwRoof = extrudePolygonMesh(northWingRing, groundY + 7.9, 0.55, ribbedMetalMat, 0.25, 12);
  if (nwRoof) stGrp.add(nwRoof);

  // Aligned main-building east concourse, porch, recessed glazing, ribbed grey roof & solar panels
  const eastWingGrp = new THREE.Group();
  eastWingGrp.position.set(-1372.0, groundY, -518.0);
  eastWingGrp.rotation.y = railAng;

  // South concourse extension matching east side of w1573340746 (z_local = +14..+102)
  addMesh(eastWingGrp, new THREE.BoxGeometry(10.5, 6.6, 86.0), whiteWallMat, -1.6, 3.3, 56.0);
  addMesh(eastWingGrp, new THREE.BoxGeometry(10.8, 1.2, 86.4), darkPlinthStoneMat, -1.6, 0.55, 56.0);

  // East facade cantilevered porch canopy & white square columns facing Jl. Pemuda (+X)
  const eastFaceX = 3.85;
  addMesh(eastWingGrp, new THREE.BoxGeometry(2.8, 0.38, 174.0), acpDarkGreyMat, eastFaceX + 1.2, 4.45, 12.0);
  addMesh(eastWingGrp, new THREE.BoxGeometry(0.28, 0.62, 174.4), brightWhiteMat, eastFaceX + 2.55, 4.60, 12.0);
  // Low stone porch curb & rhythmic square white columns (matching photo #05)
  addMesh(eastWingGrp, new THREE.BoxGeometry(2.7, 0.42, 174.0), darkPlinthStoneMat, eastFaceX + 1.2, 0.18, 12.0);
  for (let lz = -72; lz <= 96; lz += 6.5) {
    addMesh(eastWingGrp, new THREE.BoxGeometry(0.38, 4.3, 0.38), brightWhiteMat, eastFaceX + 2.25, 2.35, lz);
    // Recessed (>=0.55 m deep) dark glazed windows & louver strips between columns
    if (lz <= 90) {
      const midZ = lz + 3.25;
      addMesh(eastWingGrp, new THREE.BoxGeometry(0.32, 2.1, 3.6), darkRecessMat, eastFaceX - 0.15, 2.35, midZ);
      addMesh(eastWingGrp, new THREE.BoxGeometry(0.18, 1.9, 3.4), blueGlassMat, eastFaceX - 0.04, 2.35, midZ);
      // Projecting concrete sill & lintel creating >=0.55 m crisp shadow reveal
      addMesh(eastWingGrp, new THREE.BoxGeometry(0.68, 0.18, 3.9), brightWhiteMat, eastFaceX + 0.18, 3.46, midZ);
      addMesh(eastWingGrp, new THREE.BoxGeometry(0.64, 0.16, 3.9), concreteMat, eastFaceX + 0.16, 1.26, midZ);
      // Subtle ventilation slits + mounted white AC condenser units under eaves (photo #05!)
      if (Math.abs(lz) % 13 < 6.6) {
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.55, 0.72, 1.1), brightWhiteMat, eastFaceX + 0.42, 3.85, midZ - 0.8);
        addMesh(eastWingGrp, new THREE.BoxGeometry(0.12, 0.48, 0.52), darkRecessMat, eastFaceX + 0.71, 3.85, midZ - 0.8);
      }
    }
  }

  // Low-pitched ribbed light-grey metal roof (atap metal abu) sloping gently east toward Jl. Pemuda
  // + DARK BLUE-BLACK PHOTOVOLTAIC SOLAR PANEL ARRAYS (verified #05 & #03 — NOT red tiles!)
  const mainRoofW = 14.8;
  const mainRoofLen = 115.0;
  const metalRoofMid = 44.5;
  addMesh(eastWingGrp, new THREE.BoxGeometry(mainRoofW, 0.45, mainRoofLen), ribbedMetalMat, -0.6, 7.65, metalRoofMid, 0, 0, -0.14);
  addMesh(eastWingGrp, new THREE.BoxGeometry(0.35, 0.72, mainRoofLen + 0.4), acpSilverMat, 6.65, 6.62, metalRoofMid);
  // Longitudinal standing-seam roof ridges
  for (let rz = -10; rz <= 98; rz += 12) {
    addMesh(eastWingGrp, new THREE.BoxGeometry(mainRoofW - 0.4, 0.18, 0.22), acpDarkGreyMat, -0.6, 7.92, rz, 0, 0, -0.14);
  }
  // Dark blue-black Photovoltaic Solar Panel Arrays mounted flush along the east roof slope (#05)
  for (const [szStart, szLen] of [[-10, 36], [38, 36]]) {
    const szMid = szStart + szLen * 0.5;
    // Upper bank of solar panels
    addMesh(eastWingGrp, new THREE.BoxGeometry(4.4, 0.14, szLen), solarPanelMat, -2.0, 8.18, szMid, 0, 0, -0.14);
    // Lower bank of solar panels
    addMesh(eastWingGrp, new THREE.BoxGeometry(4.4, 0.14, szLen), solarPanelMat, 2.9, 7.49, szMid, 0, 0, -0.14);
  }

  // Roof silhouette from stasiun-atap-01; eaves retain the existing model datum.
  const tileMat = terracottaTileMat.clone();
  tileMat.color.set('#77534c');
  const eaves = [
    [-8, 7.45, -77], [6.4, 7.45, -77], [-8, 7.45, -12], [6.4, 7.45, -12],
    [-0.8, 9.65, -69.5], [-0.8, 9.65, -21.5],
  ];
  const tiles = new ConvexGeometry(eaves.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  tiles.setAttribute('uv', new THREE.Float32BufferAttribute(
    Array.from({ length: tiles.attributes.position.count }, (_, i) => [
      tiles.attributes.position.getX(i) / 10, tiles.attributes.position.getZ(i) / 10,
    ]).flat(), 2,
  ));
  addMesh(eastWingGrp, tiles, tileMat, 0, 0, 0, 0, 0, 0, 'stasiun-atap-limasan');
  addMesh(eastWingGrp, new THREE.BoxGeometry(14.4, 0.23, 65), woodEaveMat, -0.8, 7.39, -44.5);
  stGrp.add(eastWingGrp);

  // Continue the photographed entrance rhythm across the projected edge in w190400100.
  if (mainRing?.length >= 16) {
    const [ax, az, bx, bz] = mainRing.slice(6, 10);
    const length = Math.hypot(bx - ax, bz - az);
    const facade = new THREE.Group();
    facade.position.set((ax + bx) / 2, groundY, (az + bz) / 2);
    facade.rotation.y = Math.atan2(bx - ax, bz - az);
    addMesh(facade, new THREE.BoxGeometry(1.16, 0.34, length), acpDarkGreyMat, 0.57, 4.38, 0);
    for (let z = -length / 2 + 2.2; z <= length / 2 - 2; z += 4.3) {
      addMesh(facade, new THREE.BoxGeometry(0.045, 2.76, 2.92), darkRecessMat, 0.035, 2.0, z);
      addMesh(facade, new THREE.BoxGeometry(0.045, 2.57, 2.62), blueGlassMat, 0.06, 2.0, z);
      addMesh(facade, new THREE.BoxGeometry(0.16, 2.68, 0.12), acpSilverMat, 0.10, 2.0, z);
      addMesh(facade, new THREE.BoxGeometry(0.25, 4.21, 0.29), brightWhiteMat, 0.96, 2.15, z - 2.01);
    }
    stGrp.add(facade);
  }

  // -----------------------------------------------------------------------
  // (1B) Long ~265 m Dual-Bay Ribbed Light-Grey Metal Overcapping Canopy
  //      & Raised Platforms spanning Active Tracks 1-5 (w1573340746, #03)
  //      Centered on active tracks at (-1396.5, -510) aligned railAng=+0.136.
  // -----------------------------------------------------------------------
  const ovGrp = new THREE.Group();
  ovGrp.name = 'stasiun-peron-barat';
  const ovY = sampler.getTerrainHeight(-1396.5, -510.0) + 0.34;
  ovGrp.position.set(-1396.5, ovY, -510.0);
  ovGrp.rotation.y = railAng;

  const canopyLen = 266.0; // covers z ≈ -642 (north) to z ≈ -378 (south)
  // Raised 1.0 m concrete island platforms cleanly BETWEEN active tracks
  // Track X at z=-510: T1=-1384.0, T2=-1392.1, T3=-1399.7, T4=-1405.8, T5=-1412.8
  // Relative to ovGrp x=-1396.5: T1=+12.5, T2=+4.4, T3=-3.2, T4=-9.3, T5=-16.3
  const platforms = [
    { bx: 15.8, w: 3.4, len: canopyLen - 16 }, // East side platform (adjacent to main building)
    { bx: 8.4,  w: 4.3, len: canopyLen },      // Island Platform 1-2 (between T1 & T2)
    { bx: 0.6,  w: 3.9, len: canopyLen },      // Island Platform 2-3 (between T2 & T3)
    { bx: -6.3, w: 2.9, len: canopyLen - 12 }, // Island Platform 3-4 (between T3 & T4)
    { bx: -12.8, w: 3.4, len: canopyLen - 24 },// Island Platform 4-5 (between T4 & T5)
  ];
  for (const pf of platforms) {
    addMesh(ovGrp, new THREE.BoxGeometry(pf.w, 1.05, pf.len), concreteMat, pf.bx, 0.50, 0);
    addMesh(ovGrp, new THREE.BoxGeometry(0.22, 0.05, pf.len), yellowTactileMat, pf.bx - pf.w * 0.44, 1.04, 0);
    addMesh(ovGrp, new THREE.BoxGeometry(0.22, 0.05, pf.len), yellowTactileMat, pf.bx + pf.w * 0.44, 1.04, 0);
  }

  // Dual parallel pitched ribbed light-grey metal overcapping bays (#03 satellite match!)
  const bays = [
    { cx: 9.2, halfW: 9.6, len: canopyLen },       // East overcapping bay (Tracks 1-2 & east platform)
    { cx: -8.6, halfW: 9.2, len: canopyLen - 18 }, // West overcapping bay (Tracks 3-5)
  ];
  for (const bay of bays) {
    // Gently pitched twin roof slopes meeting at central ridge
    addMesh(
      ovGrp,
      new THREE.BoxGeometry(bay.halfW + 0.4, 0.34, bay.len),
      ribbedMetalMat,
      bay.cx - bay.halfW * 0.5,
      8.65,
      0,
      0,
      0,
      0.13
    );
    addMesh(
      ovGrp,
      new THREE.BoxGeometry(bay.halfW + 0.4, 0.34, bay.len),
      ribbedMetalMat,
      bay.cx + bay.halfW * 0.5,
      8.65,
      0,
      0,
      0,
      -0.13
    );
    // Continuous raised ridge skylight / clerestory vent strip (distinctive dark-slot row in #03!)
    addMesh(ovGrp, new THREE.BoxGeometry(2.6, 0.72, bay.len - 6), slateSteelMat, bay.cx, 9.48, 0);
    addMesh(ovGrp, new THREE.BoxGeometry(3.2, 0.24, bay.len - 4), acpSilverMat, bay.cx, 9.90, 0);
    // Segmented skylight glazing slots along the ridge monitor
    for (let sz = -bay.len * 0.45; sz <= bay.len * 0.45; sz += 14) {
      addMesh(ovGrp, new THREE.BoxGeometry(2.75, 0.42, 7.5), darkRecessMat, bay.cx, 9.52, sz);
    }
    // Side steel fascia eaves
    addMesh(ovGrp, new THREE.BoxGeometry(0.32, 0.65, bay.len), acpDarkGreyMat, bay.cx - bay.halfW, 8.0, 0);
    addMesh(ovGrp, new THREE.BoxGeometry(0.32, 0.65, bay.len), acpDarkGreyMat, bay.cx + bay.halfW, 8.0, 0);
  }

  // Structural steel H-columns & overhead roof trusses along platforms every 18 m
  const colXs = [15.8, 8.4, 0.6, -12.8];
  for (let pz = -124; pz <= 124; pz += 18) {
    for (const cx of colXs) {
      addMesh(ovGrp, new THREE.BoxGeometry(0.42, 7.6, 0.42), slateSteelMat, cx, 4.7, pz);
    }
    // Horizontal truss chords & roof struts spanning each bay
    addMesh(ovGrp, new THREE.BoxGeometry(18.6, 0.42, 0.32), slateSteelMat, 9.2, 8.15, pz);
    addMesh(ovGrp, new THREE.BoxGeometry(17.8, 0.42, 0.32), slateSteelMat, -8.6, 8.15, pz);
    // Platform overhead warm LED luminaire bar
    addMesh(ovGrp, new THREE.BoxGeometry(0.4, 0.14, 2.2), lampGlowMat, 8.4, 7.85, pz);
    addMesh(ovGrp, new THREE.BoxGeometry(0.4, 0.14, 2.2), lampGlowMat, 0.6, 7.85, pz);
  }

  stGrp.add(ovGrp);

  // -----------------------------------------------------------------------
  // (1C) Hall Timur (w867542859, [-1335.0, -610.3]) — Photos #03, #06, #07
  //      Crisp white walls, dark charcoal pitched roof w/ brown eaves,
  //      north-facing gold-framed arched glass doors & curved white canopy!
  // -----------------------------------------------------------------------
  {
    const hMin = minTerrainAlongRing(hallRing, sampler);
    const hY = hMin.meanY + 0.34;
    const hallB = ringBounds(hallRing);

    const hApron = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY - (hMin.minY - 1.0)) + 0.12, concreteLightMat, -1.6, 12);
    if (hApron) stGrp.add(hApron);
    const hWall = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY + 8.4) - (hMin.minY - 1.0), whiteWallMat, 0.55, 12);
    if (hWall) stGrp.add(hWall);
    const hPlinth = extrudePolygonMesh(hallRing, hMin.minY - 1.0, (hY + 1.05) - (hMin.minY - 1.0), darkPlinthStoneMat, 0.40, 8);
    if (hPlinth) stGrp.add(hPlinth);

    // Pitched dark-charcoal hip/gable roof with warm brown wood eaves (visible left of #06 & #07!)
    const hRoofGrp = new THREE.Group();
    hRoofGrp.position.set(hallB.cx, hY + 8.4, hallB.cz);
    hRoofGrp.rotation.y = railAng;
    addMesh(hRoofGrp, new THREE.BoxGeometry(27.5, 0.42, 37.5), woodEaveMat, 0, 0.15, 0);
    const hipRoof = addMesh(hRoofGrp, new THREE.ConeGeometry(22.2, 4.4, 4), darkRoofCharcoalMat, 0, 2.45, 0, 0, Math.PI / 4, 0);
    hipRoof.scale.set(0.88, 1.0, 1.18);
    // North entrance facing Gerbang Timur (#07 left): recessed arched glazing w/ gold trim + curved white canopy
    addMesh(hRoofGrp, new THREE.BoxGeometry(15.2, 4.6, 0.8), darkRecessMat, 0, -5.8, -17.3);
    addMesh(hRoofGrp, new THREE.BoxGeometry(14.6, 4.3, 0.35), blueGlassMat, 0, -5.8, -17.5);
    for (const ax of [-4.6, 0, 4.6]) {
      addMesh(hRoofGrp, new THREE.TorusGeometry(1.75, 0.18, 6, 14, Math.PI), goldAccentMat, ax, -5.4, -17.72);
      addMesh(hRoofGrp, new THREE.BoxGeometry(0.24, 3.6, 0.32), goldAccentMat, ax - 1.75, -6.5, -17.72);
      addMesh(hRoofGrp, new THREE.BoxGeometry(0.24, 3.6, 0.32), goldAccentMat, ax + 1.75, -6.5, -17.72);
    }
    // Curved white drop-off canopy projecting north from Hall Timur (#07 left)
    const curveCanopy = addMesh(
      hRoofGrp,
      new THREE.CylinderGeometry(8.6, 8.6, 4.2, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56),
      brightWhiteMat,
      0,
      -5.15,
      -19.8,
      Math.PI / 2,
      0,
      0
    );
    curveCanopy.scale.set(1.0, 1.0, 0.22);
    addMesh(hRoofGrp, new THREE.BoxGeometry(16.6, 0.34, 4.2), brightWhiteMat, 0, -3.6, -19.8);
    for (const cx of [-7.4, -2.5, 2.5, 7.4]) {
      addMesh(hRoofGrp, new THREE.CylinderGeometry(0.18, 0.22, 4.8, 8), brightWhiteMat, cx, -6.0, -21.5);
    }
    // Recessed east & west glazing bays (>=0.55 m)
    for (const ez of [-10, -2, 6, 12]) {
      addMesh(hRoofGrp, new THREE.BoxGeometry(0.65, 3.4, 5.2), darkRecessMat, 12.6, -5.6, ez);
      addMesh(hRoofGrp, new THREE.BoxGeometry(0.28, 3.1, 4.8), blueGlassMat, 12.75, -5.6, ez);
    }
    stGrp.add(hRoofGrp);
  }

  // -----------------------------------------------------------------------
  // (1D) TWO BRIDGES:
  //      (i) North Glass Skybridge (w874773228, [-1365.6, -618.2])
  //      (ii) South Covered Footbridge (w1573340772, [-1416.6,-404.3]->[-1388.4,-407.9])
  // -----------------------------------------------------------------------
  {
    // (i) North Glass Skybridge over Jl. Stasiun access drive (w1573340749)
    const skyGrp = new THREE.Group();
    skyGrp.name = 'stasiun-north-skybridge';
    const skyY = sampler.getTerrainHeight(-1365.6, -618.2) + 0.36;
    const skyDeck = extrudePolygonMesh(skyRing, skyY + 8.4, 0.72, concreteMat, 0.25, 10);
    if (skyDeck) skyGrp.add(skyDeck);
    const skyGlass = extrudePolygonMesh(skyRing, skyY + 9.1, 3.7, spiderGlassMat, 0.65, 10);
    if (skyGlass) skyGrp.add(skyGlass);
    const skyRoof = extrudePolygonMesh(skyRing, skyY + 12.8, 0.72, brightWhiteMat, 0.20, 10);
    if (skyRoof) skyGrp.add(skyRoof);

    // Grounded Vertical Lift & Escalator Core Towers at BOTH ends
    for (const [ti, [tx, tz]] of [[-1381.8, -616.5], [-1349.6, -620.2]].entries()) {
      const ty = sampler.getTerrainHeight(tx, tz);
      addMesh(skyGrp, new THREE.BoxGeometry(7.2, 15.2, 8.6), whiteWallMat, tx, ty + 6.4, tz, 0, railAng, 0);
      addMesh(skyGrp, new THREE.BoxGeometry(5.6, 11.4, 8.9), blueGlassMat, tx, ty + 6.8, tz, 0, railAng, 0);
      addMesh(skyGrp, new THREE.BoxGeometry(7.6, 0.92, 9.0), kaiCobaltMat, tx, ty + 14.1, tz, 0, railAng, 0);
      // Horizontal architectural spandrel fins along lift tower shaft
      for (const fy of [3.8, 7.6, 11.2]) {
        addMesh(skyGrp, new THREE.BoxGeometry(7.5, 0.22, 9.1), acpSilverMat, tx, ty + fy, tz, 0, railAng, 0);
      }
      // East Lift Tower (Jl. Kober side) gets ground-level glazed lobby, canopy,
      // paved drop-off bay & pedestrian safety bollards tying into Hall Timur plaza
      if (ti === 1) {
        const dropGrp = new THREE.Group();
        dropGrp.name = 'stasiun-skybridge-east-dropoff';
        dropGrp.position.set(tx + 4.4, ty + 0.26, tz);
        dropGrp.rotation.y = railAng;
        addMesh(dropGrp, new THREE.BoxGeometry(10.8, 0.22, 13.6), asphaltParkMat, 2.2, 0.0, 0);
        addMesh(dropGrp, new THREE.BoxGeometry(4.2, 0.28, 13.6), concreteLightMat, -2.0, 0.05, 0);
        addMesh(dropGrp, new THREE.BoxGeometry(5.4, 0.34, 8.8), brightWhiteMat, -1.2, 4.15, 0);
        addMesh(dropGrp, new THREE.BoxGeometry(0.18, 0.42, 8.9), kaiCobaltMat, 1.48, 4.18, 0);
        for (const cz of [-3.6, 3.6]) {
          addMesh(dropGrp, new THREE.CylinderGeometry(0.14, 0.16, 4.1, 8), slateSteelMat, 1.2, 2.05, cz);
        }
        // Ground glass entrance vestibule + subtle warm entrance soffit light
        addMesh(dropGrp, new THREE.BoxGeometry(0.32, 3.2, 5.2), blueGlassMat, -3.7, 1.65, 0);
        addMesh(dropGrp, new THREE.BoxGeometry(0.85, 0.10, 3.6), lampGlowMat, -0.8, 3.94, 0);
        // Pedestrian queue bollard row separating drop-off curb from driveway
        for (let bz = -5.2; bz <= 5.2; bz += 2.6) {
          addMesh(dropGrp, new THREE.CylinderGeometry(0.09, 0.10, 0.88, 8), slateSteelMat, 0.2, 0.48, bz);
          addMesh(dropGrp, new THREE.CylinderGeometry(0.095, 0.095, 0.14, 8), kaiOrangeMat, 0.2, 0.82, bz);
        }
        skyGrp.add(dropGrp);
      }
    }
    // Structural white steel portal frames, mullions & subtle roof edge trim along skybridge span
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const sx = -1381.5 + t * 32.0;
      const sz = -616.2 - t * 4.0;
      addMesh(skyGrp, new THREE.BoxGeometry(0.42, 4.6, 6.8), brightWhiteMat, sx, skyY + 11.0, sz, 0, railAng, 0);
      if (s < 6) {
        const tMid = (s + 0.5) / 6;
        const mx = -1381.5 + tMid * 32.0;
        const mz = -616.2 - tMid * 4.0;
        for (const side of [-1, 1]) {
          const ox = mx + Math.sin(railAng) * side * 3.1;
          const oz = mz + Math.cos(railAng) * side * 3.1;
          addMesh(skyGrp, new THREE.BoxGeometry(5.3, 0.14, 0.14), slateSteelMat, ox, skyY + 10.95, oz, 0, railAng, 0.48);
          addMesh(skyGrp, new THREE.BoxGeometry(5.3, 0.14, 0.14), slateSteelMat, ox, skyY + 10.95, oz, 0, railAng, -0.48);
        }
      }
    }
    stGrp.add(skyGrp);

    // (ii) South Covered Footbridge across active rail yard to Pintu Barat (w1573340772, photo #03!)
    const sfAx = -1416.6, sfAz = -404.3;
    const sfBx = -1387.8, sfBz = -408.0;
    const sfCx = (sfAx + sfBx) * 0.5;
    const sfCz = (sfAz + sfBz) * 0.5;
    const sfLen = Math.hypot(sfBx - sfAx, sfBz - sfAz);
    const sfAng = -Math.atan2(sfBz - sfAz, sfBx - sfAx);
    const sfY = sampler.getTerrainHeight(sfCx, sfCz) + 0.34;

    const sfGrp = new THREE.Group();
    sfGrp.name = 'stasiun-south-footbridge';
    sfGrp.position.set(sfCx, sfY, sfCz);
    sfGrp.rotation.y = sfAng;
    // Elevated steel-concrete footbridge deck (clear 7.4 m over tracks!)
    addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 2.0, 0.68, 6.4), concreteMat, 0, 7.6, 0);
    // Recessed glazing & white cladding walls
    addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 1.2, 3.1, 5.4), whiteWallMat, 0, 9.45, 0);
    addMesh(sfGrp, new THREE.BoxGeometry(sfLen - 2.0, 1.55, 5.65), blueGlassMat, 0, 9.65, 0);
    // Light-grey ribbed metal pitched cover roof matching photo #03
    addMesh(sfGrp, new THREE.BoxGeometry(sfLen + 2.4, 0.36, 7.2), ribbedMetalMat, 0, 11.2, 0);
    // Grounded vertical access stair/lift towers at west & east ends
    for (const sx of [-sfLen * 0.5, sfLen * 0.5]) {
      addMesh(sfGrp, new THREE.BoxGeometry(5.6, 12.6, 7.4), whiteWallMat, sx, 5.1, 0);
      addMesh(sfGrp, new THREE.BoxGeometry(4.2, 8.6, 7.65), blueGlassMat, sx, 5.6, 0);
      addMesh(sfGrp, new THREE.BoxGeometry(6.0, 0.55, 7.8), acpSilverMat, sx, 11.55, 0);
    }
    stGrp.add(sfGrp);
  }

  // -----------------------------------------------------------------------
  // (1E) Pintu Barat (w1573340770, [-1416.8, -376.0]) — Complete 1-Compound
  //      Drop-Off Yard, Shelter, Pos Jaga, Entry Boom Gate & Perimeter Fence
  // -----------------------------------------------------------------------
  {
    const wMin = minTerrainAlongRing(westRing, sampler);
    const wY = wMin.meanY + 0.34;
    const westB = ringBounds(westRing);

    const wBody = extrudePolygonMesh(westRing, wMin.minY - 1.0, (wY + 7.6) - (wMin.minY - 1.0), whiteWallMat, 0.55, 12);
    if (wBody) stGrp.add(wBody);
    const wParapet = extrudePolygonRim(westRing, wY + 7.4, 0.95, 0.55, acpSilverMat, 0.50, 10);
    if (wParapet) stGrp.add(wParapet);
    const wRoof = extrudePolygonMesh(westRing, wY + 7.35, 0.32, ribbedMetalMat, 1.0, 10);
    if (wRoof) stGrp.add(wRoof);

    // Clean neutral drop-off plaza + Grab / Trans Banyumas passenger shelter bay on SW apron
    // (Exact colors/signage UNKNOWN per #25 -> clean neutral architectural white/grey!)
    const wbGrp = new THREE.Group();
    wbGrp.name = 'stasiun-pintu-barat-compound';
    wbGrp.position.set(westB.cx, wY, westB.cz);
    wbGrp.rotation.y = railAng;
    // Paved asphalt internal drop-off driveway + concrete apron west of Pintu Barat
    addMesh(wbGrp, new THREE.BoxGeometry(10.0, 0.22, 54.0), concreteLightMat, -10.8, -0.04, 0);
    addMesh(wbGrp, new THREE.BoxGeometry(10.5, 0.20, 56.0), asphaltParkMat, -18.5, -0.05, 0);
    // Crisp drop-off bay stripe & concrete wheel stops
    addMesh(wbGrp, new THREE.BoxGeometry(0.18, 0.04, 42.0), brightWhiteMat, -14.2, 0.08, 0);
    for (let sz = -16; sz <= 16; sz += 6.4) {
      addMesh(wbGrp, new THREE.BoxGeometry(0.24, 0.16, 1.9), yellowTactileMat, -15.6, 0.13, sz);
    }
    // Clean neutral Grab / Trans Banyumas passenger drop-off shelter
    addMesh(wbGrp, new THREE.BoxGeometry(4.4, 0.32, 18.0), acpSilverMat, -15.8, 3.55, -6.0);
    addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, -13.5);
    addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, -6.0);
    addMesh(wbGrp, new THREE.BoxGeometry(0.28, 3.5, 0.28), slateSteelMat, -15.8, 1.75, 1.5);
    addMesh(wbGrp, new THREE.BoxGeometry(0.85, 0.45, 12.0), concreteMat, -14.8, 0.28, -6.0);

    // Pintu Barat Security Post (pos jaga) & Entry/Exit Boom Barrier Gate
    addMesh(wbGrp, new THREE.BoxGeometry(2.3, 2.65, 2.3), whiteWallMat, -22.2, 1.32, 18.5);
    addMesh(wbGrp, new THREE.BoxGeometry(2.75, 0.22, 2.75), acpDarkGreyMat, -22.2, 2.76, 18.5);
    addMesh(wbGrp, new THREE.BoxGeometry(2.36, 0.92, 1.15), blueGlassMat, -22.2, 1.65, 18.5);
    addMesh(wbGrp, new THREE.BoxGeometry(0.45, 1.15, 0.45), kaiOrangeMat, -22.2, 0.58, 16.4);
    addMesh(wbGrp, new THREE.BoxGeometry(0.11, 0.11, 4.2), barrierOrangeMat, -22.2, 1.08, 14.1);

    // Complete Pintu Barat Perimeter Security Fence (west/south/north edges, wide gate opening)
    const wbFenceGrp = new THREE.Group();
    wbFenceGrp.name = 'stasiun-pintu-barat-fence';
    const addWbFenceSeg = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ang = -Math.atan2(z1 - z0, x1 - x0);
      const bays = Math.max(1, Math.round(len / 4.2));
      for (let b = 0; b <= bays; b++) {
        const t = b / bays;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        addMesh(wbFenceGrp, new THREE.BoxGeometry(0.50, 2.05, 0.50), creamWallMat, px, 0.95, pz);
        addMesh(wbFenceGrp, new THREE.BoxGeometry(0.62, 0.14, 0.62), concreteLightMat, px, 2.02, pz);
        if (b < bays) {
          const tm = (b + 0.5) / bays;
          const mx = x0 + (x1 - x0) * tm;
          const mz = z0 + (z1 - z0) * tm;
          const bw = len / bays - 0.44;
          addMesh(wbFenceGrp, new THREE.BoxGeometry(bw, 0.56, 0.22), darkPlinthStoneMat, mx, 0.22, mz, 0, ang, 0);
          addMesh(wbFenceGrp, new THREE.BoxGeometry(bw, 0.08, 0.08), darkIronMat, mx, 1.72, mz, 0, ang, 0);
          addMesh(wbFenceGrp, new THREE.BoxGeometry(bw, 0.08, 0.08), darkIronMat, mx, 0.78, mz, 0, ang, 0);
          addMesh(wbFenceGrp, new THREE.BoxGeometry(bw, 0.94, 0.04), darkIronMat, mx, 1.24, mz, 0, ang, 0);
        }
      }
    };
    // West fence split for open driveway gate (z = +8..+19 open toward w924350284/w190403441)
    addWbFenceSeg(-23.6, -27.0, -23.6, -11.0);
    addWbFenceSeg(-23.6, 20.5, -23.6, 27.0);
    // South & north return fences enclosing the drop-off apron
    addWbFenceSeg(-23.6, 27.0, -6.5, 27.0);
    addWbFenceSeg(-23.6, -27.0, -6.5, -27.0);
    wbGrp.add(wbFenceGrp);

    stGrp.add(wbGrp);
  }

  // -----------------------------------------------------------------------
  // (1F) 3D "KAI Purwokerto" Monument Sign on Jl. Kober (#06 Apr 2026)
  //      Location: x = -1315.8, z = -638.5 facing East (+X) onto Jl. Kober
  //      River-stone masonry wall + black-yellow curb + cobalt/orange KAI +
  //      3D title-case "Purwokerto" (white front, cobalt-blue side returns!)
  //      + crisp white gable-roofed annex directly behind (#06).
  // -----------------------------------------------------------------------
  {
    const kx = -1315.6;
    const kz = -634.8;
    const ky = sampler.getTerrainHeight(kx, kz);
    const kaiWallGrp = new THREE.Group();
    kaiWallGrp.name = 'stasiun-kai-purwokerto-sign';
    kaiWallGrp.position.set(kx, ky, kz);
    kaiWallGrp.rotation.y = Math.PI / 2; // +Z local faces East (+X) toward Jl. Kober!

    // Low river-stone (batu kali) retaining wall (~15.4 m long × 1.55 m tall above road)
    addMesh(kaiWallGrp, new THREE.BoxGeometry(15.4, 2.55, 1.35), batuKaliMat, 0, 0.28, 0);
    addMesh(kaiWallGrp, new THREE.BoxGeometry(15.7, 0.18, 1.55), concreteMat, 0, 1.60, 0);
    // Black-and-yellow striped roadside curb running directly in front along Jl. Kober
    addMesh(kaiWallGrp, new THREE.BoxGeometry(16.4, 0.42, 0.45), curbBlackYellowMat, 0, 0.16, 1.05);

    // Sculpted 3D "KAI" emblem on left side (south end, local -X)
    const kaiLogo = makeKai3DEmblem(1.95, 0.46, kaiCobaltMat, kaiOrangeMat);
    kaiLogo.position.set(-5.3, 1.68, 0.10);
    kaiWallGrp.add(kaiLogo);

    // Sculpted 3D Title-Case "Purwokerto": BRIGHT WHITE front face + COBALT-BLUE 3D side returns!
    const pwtWord = make3DTextMesh(
      'Purwokerto',
      1.56,
      0.46,
      [signWhiteFrontMat, kaiCobaltMat],
      5
    );
    pwtWord.position.set(1.55, 1.68, 0.10);
    kaiWallGrp.add(pwtWord);

    // Crisp white gable-roofed annex building directly behind the sign (visible in #06!)
    const annexGrp = new THREE.Group();
    annexGrp.position.set(-2.5, 0, -6.2);
    addMesh(annexGrp, new THREE.BoxGeometry(9.2, 5.0, 7.6), brightWhiteMat, 0, 1.9, 0);
    addMesh(annexGrp, new THREE.BoxGeometry(9.4, 0.85, 7.8), darkPlinthStoneMat, 0, 0.1, 0);
    // Gable roof slopes + triangular white gable pediment facing east (+Z local)
    const gShape = new THREE.Shape();
    gShape.moveTo(-4.6, 0);
    gShape.lineTo(4.6, 0);
    gShape.lineTo(0, 2.65);
    gShape.closePath();
    const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 7.6, bevelEnabled: false });
    gGeo.translate(0, 4.4, -3.8);
    const gMesh = new THREE.Mesh(gGeo, brightWhiteMat);
    gMesh.castShadow = true;
    gMesh.receiveShadow = true;
    annexGrp.add(gMesh);
    addMesh(annexGrp, new THREE.BoxGeometry(5.6, 0.24, 8.6), darkRoofCharcoalMat, -2.55, 5.72, 0, 0, 0, 0.52);
    addMesh(annexGrp, new THREE.BoxGeometry(5.6, 0.24, 8.6), darkRoofCharcoalMat, 2.55, 5.72, 0, 0, 0, -0.52);
    addMesh(annexGrp, new THREE.BoxGeometry(5.7, 0.16, 0.35), woodEaveMat, -2.55, 5.62, 4.2, 0, 0, 0.52);
    addMesh(annexGrp, new THREE.BoxGeometry(5.7, 0.16, 0.35), woodEaveMat, 2.55, 5.62, 4.2, 0, 0, -0.52);
    kaiWallGrp.add(annexGrp);

    // Decorative planter shrub strip behind KAI logo
    for (let sx = -7.2; sx <= 6.8; sx += 2.8) {
      const sh = addMesh(kaiWallGrp, new THREE.IcosahedronGeometry(0.65, 1), treeMats.leafMid, sx, 1.85, -1.05);
      sh.scale.set(1.2, 0.72, 0.9);
    }

    stGrp.add(kaiWallGrp);
  }

  // -----------------------------------------------------------------------
  // (1G) Gerbang Timur on Jl. Kober (#07 Apr 2024) + KAI Blue Pylon Totem +
  //      Dark-Green Fence w/ White Tips + Masjid Al Ikhlas Mushola (w255666186)
  // -----------------------------------------------------------------------
  {
    const gx = -1318.2;
    const gz = -651.2;
    const gy = sampler.getTerrainHeight(gx, gz);
    const gateGrp = new THREE.Group();
    gateGrp.name = 'stasiun-gerbang-timur-kober';
    gateGrp.position.set(gx, gy, gz);
    // Local +Z faces East (+X) toward Jl. Kober; local X runs along Jl. Kober (South=-X, North=+X)
    gateGrp.rotation.y = Math.PI / 2;

    // Two massive textured medium-grey stone rectangular piers flanking the wide driveway
    for (const sx of [-1, 1]) {
      const px = sx * 6.5;
      addMesh(gateGrp, new THREE.BoxGeometry(2.7, 6.2, 3.1), acpDarkGreyMat, px, 2.2, 0);
      // Dark-brown vertical slatted timber inner reveal facing the roadway (#07!)
      addMesh(gateGrp, new THREE.BoxGeometry(0.24, 4.9, 2.5), woodEaveMat, px - sx * 1.28, 2.55, 0);
      // Ground stone base skirt
      addMesh(gateGrp, new THREE.BoxGeometry(2.9, 0.7, 3.3), concreteDarkMat, px, 0.1, 0);
    }
    // Wide flat cantilevered silver-grey ACP canopy slab (matching #07!)
    addMesh(gateGrp, new THREE.BoxGeometry(17.8, 1.38, 5.6), acpSilverMat, 0, 5.72, 0.25);
    addMesh(gateGrp, new THREE.BoxGeometry(18.0, 0.16, 5.8), concreteLightMat, 0, 6.42, 0.25);
    // Subtle recessed panel joint trim along ACP fascia
    for (let fx = -6.5; fx <= 6.5; fx += 3.25) {
      addMesh(gateGrp, new THREE.BoxGeometry(0.08, 1.36, 5.66), concreteDarkMat, fx, 5.72, 0.25);
    }
    // Under-canopy warm LED soffit lights
    for (const lx of [-3.2, 0, 3.2]) {
      addMesh(gateGrp, new THREE.BoxGeometry(0.9, 0.10, 0.9), lampGlowMat, lx, 5.01, 0.25);
    }

    // Central guard/ticket island + parking boom gate barriers (#07)
    addMesh(gateGrp, new THREE.BoxGeometry(1.1, 0.36, 4.4), concreteMat, 0, 0.16, -0.4);
    addMesh(gateGrp, new THREE.BoxGeometry(0.55, 1.45, 0.55), kaiCobaltMat, 0, 0.95, 0.6);
    addMesh(gateGrp, new THREE.BoxGeometry(0.55, 1.45, 0.55), kaiOrangeMat, 0, 0.95, -1.4);
    // Boom arms extending across entry & exit lanes
    addMesh(gateGrp, new THREE.BoxGeometry(3.8, 0.11, 0.11), barrierOrangeMat, -2.1, 1.15, 0.55);
    addMesh(gateGrp, new THREE.BoxGeometry(3.8, 0.11, 0.11), barrierOrangeMat, 2.1, 1.15, -1.35);

    // Tall Curved-Top Navy-Blue KAI Pylon Totem standing North/Right of East Gate (#07!)
    const totem = new THREE.Group();
    totem.position.set(8.8, 0, 3.2);
    totem.rotation.y = -0.18; // slightly angled toward approaching Jl. Kober traffic
    // Base stepped plinth
    addMesh(totem, new THREE.BoxGeometry(2.15, 0.72, 0.85), darkIronMat, 0, 0.05, 0);
    // Main vertical navy-blue pylon body
    addMesh(totem, new THREE.BoxGeometry(1.85, 4.9, 0.52), kaiNavyTotemMat, 0, 2.85, 0);
    // Curved rounded crown top arching over +Y (matching #07 iconic rounded KAI totem silhouette!)
    const crown = addMesh(
      totem,
      new THREE.CylinderGeometry(0.925, 0.925, 0.52, 16, 1, false, Math.PI * 0.5, Math.PI),
      kaiNavyTotemMat,
      0,
      5.30,
      0,
      Math.PI / 2,
      0,
      0
    );
    crown.scale.set(1.0, 1.0, 0.58);
    // 3D KAI logo near top of totem (front +Z & back -Z)
    for (const fz of [0.29, -0.29]) {
      const dir = Math.sign(fz);
      const tLogo = makeKai3DEmblem(0.52, 0.12, brightWhiteMat, kaiOrangeMat);
      tLogo.position.set(0, 4.82, fz);
      if (dir < 0) tLogo.rotation.y = Math.PI;
      totem.add(tLogo);
      // Horizontal white divider stripe
      addMesh(totem, new THREE.BoxGeometry(1.62, 0.08, 0.06), brightWhiteMat, 0, 4.46, fz);
      // White "P+R" badge & directional circle icon
      addMesh(totem, new THREE.BoxGeometry(0.54, 0.62, 0.06), brightWhiteMat, -0.46, 3.82, fz);
      addMesh(totem, new THREE.CylinderGeometry(0.28, 0.28, 0.06, 12), brightWhiteMat, -0.46, 1.65, fz, Math.PI / 2, 0, 0);
      // Vertical white 3D channel "STASIUN PURWOKERTO" lettering along right column of totem
      const vText = make3DChannelSign('STASIUN', 0.24, 0.06, signWhiteFrontMat, null);
      vText.position.set(0.28, 3.25, fz);
      vText.rotation.z = Math.PI / 2;
      if (dir < 0) vText.rotation.y = Math.PI;
      totem.add(vText);
      // Bright orange diagonal base stripe (#07!)
      addMesh(totem, new THREE.BoxGeometry(1.92, 0.28, 0.08), kaiOrangeMat, 0, 0.72, fz, 0, 0, -0.22 * dir);
    }
    gateGrp.add(totem);

    // Dark-green wrought-iron fence with white pointed spear tips between white pillars (#07)
    // Running along Jl. Kober north of the gate (local X = +10.2 .. +25.0) and south to KAI wall (-10.2 .. -12.8)
    const buildGreenFenceRun = (xStart, xEnd, zLine) => {
      const span = Math.abs(xEnd - xStart);
      const dir = Math.sign(xEnd - xStart);
      const baysCnt = Math.max(1, Math.round(span / 3.4));
      const bayW = span / baysCnt;
      // Black-yellow striped curb along road edge
      addMesh(gateGrp, new THREE.BoxGeometry(span, 0.36, 0.42), curbBlackYellowMat, (xStart + xEnd) * 0.5, 0.14, zLine + 0.55);
      for (let b = 0; b <= baysCnt; b++) {
        const px = xStart + dir * b * bayW;
        // White square concrete pillar with stepped cap (#07)
        addMesh(gateGrp, new THREE.BoxGeometry(0.68, 2.35, 0.68), brightWhiteMat, px, 0.85, zLine);
        addMesh(gateGrp, new THREE.BoxGeometry(0.84, 0.18, 0.84), concreteLightMat, px, 2.08, zLine);
        if (b < baysCnt) {
          const mx = px + dir * bayW * 0.5;
          // Low concrete fence wall plinth
          addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.5, 0.55, 0.24), brightWhiteMat, mx, 0.22, zLine);
          // Dark-green horizontal rails
          addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.6, 0.09, 0.09), fenceGreenMat, mx, 1.72, zLine);
          addMesh(gateGrp, new THREE.BoxGeometry(bayW - 0.6, 0.09, 0.09), fenceGreenMat, mx, 0.72, zLine);
          // Dark-green vertical iron pickets with WHITE pointed tips (#07!)
          const pCount = 7;
          for (let k = 0; k < pCount; k++) {
            const kx = px + dir * (0.45 + ((bayW - 0.9) * k) / Math.max(1, pCount - 1));
            addMesh(gateGrp, new THREE.BoxGeometry(0.07, 1.38, 0.07), fenceGreenMat, kx, 1.24, zLine);
            addMesh(gateGrp, new THREE.ConeGeometry(0.06, 0.18, 4), brightWhiteMat, kx, 1.98, zLine);
          }
        }
      }
    };
    // North of Gerbang Timur along Jl. Kober (z = -661..-675) and South of KAI Purwokerto wall
    // (z = -627..-613). Continue further south (-613..-595) angled west clear of Jl. Kober sidewalk!
    buildGreenFenceRun(10.0, 23.6, 2.8);
    buildGreenFenceRun(-24.4, -38.0, 2.8);
    buildGreenFenceRun(-38.0, -56.0, -0.6);

    // North compound boundary fence behind Masjid Al Ikhlas (clearing w941122251 & w851094905)
    addMesh(gateGrp, new THREE.BoxGeometry(1.1, 0.22, 12.0), concreteLightMat, 27.2, 0.08, -19.5);
    for (let fz = -24.5; fz <= -6.0; fz += 3.7) {
      addMesh(gateGrp, new THREE.BoxGeometry(0.56, 2.05, 0.56), brightWhiteMat, 27.6, 0.90, fz);
      addMesh(gateGrp, new THREE.BoxGeometry(0.70, 0.14, 0.70), concreteLightMat, 27.6, 1.98, fz);
      if (fz < -6.5) {
        addMesh(gateGrp, new THREE.BoxGeometry(0.22, 0.55, 3.2), brightWhiteMat, 27.6, 0.22, fz + 1.85);
        addMesh(gateGrp, new THREE.BoxGeometry(0.08, 0.08, 3.2), fenceGreenMat, 27.6, 1.65, fz + 1.85);
        addMesh(gateGrp, new THREE.BoxGeometry(0.08, 0.08, 3.2), fenceGreenMat, 27.6, 0.72, fz + 1.85);
      }
    }

    stGrp.add(gateGrp);

    // Masjid Al Ikhlas — Mushola inside-right of Gerbang Timur (w255666186, #07!)
    // Cream walls, recessed veranda arches, TWO-TIERED TERRACOTTA RED CLAY-TILE ROOF!
    const mMin = minTerrainAlongRing(musholaRing, sampler);
    const mY = mMin.meanY + 0.34;
    const mB = ringBounds(musholaRing);
    const mGrp = new THREE.Group();
    mGrp.name = 'stasiun-masjid-al-ikhlas';

    // Paved courtyard apron & low perimeter knee-wall around Masjid Al Ikhlas
    addMesh(mGrp, new THREE.BoxGeometry(27.0, 0.22, 23.0), concreteLightMat, mB.cx, mY + 0.04, mB.cz, 0, 0.25, 0);
    addMesh(mGrp, new THREE.BoxGeometry(0.32, 0.85, 22.8), brightWhiteMat, mB.cx - 13.4, mY + 0.45, mB.cz, 0, 0.25, 0);
    addMesh(mGrp, new THREE.BoxGeometry(26.8, 0.85, 0.32), brightWhiteMat, mB.cx, mY + 0.45, mB.cz - 11.4, 0, 0.25, 0);

    const mPlinth = extrudePolygonMesh(musholaRing, mMin.minY - 1.0, (mY + 0.75) - (mMin.minY - 1.0), concreteLightMat, -0.55, 10);
    if (mPlinth) mGrp.add(mPlinth);
    const mWall = extrudePolygonMesh(musholaRing, mY + 0.55, 4.35, creamWallMat, 0.75, 10);
    if (mWall) mGrp.add(mWall);

    // Oriented veranda arches & signature two-tiered terracotta red clay-tile roof (#07 right!)
    const mLocal = new THREE.Group();
    mLocal.position.set(mB.cx, mY, mB.cz);
    mLocal.rotation.y = 0.25; // matches exact w255666186 polygon orientation
    // Compact wudhu (ablution) canopy awning on west side of mushola
    addMesh(mLocal, new THREE.BoxGeometry(2.6, 0.20, 7.6), acpSilverMat, -10.8, 2.75, 1.5);
    for (const wz of [-1.8, 4.8]) {
      addMesh(mLocal, new THREE.CylinderGeometry(0.11, 0.12, 2.7, 6), slateSteelMat, -11.9, 1.4, wz);
    }
    // Veranda columns & recessed dark shaded openings around south & east facades
    for (const sx of [-7.8, -3.9, 0, 3.9, 7.8]) {
      addMesh(mLocal, new THREE.BoxGeometry(0.45, 4.3, 0.45), creamWallMat, sx, 2.85, 7.6);
      addMesh(mLocal, new THREE.BoxGeometry(0.45, 4.3, 0.45), creamWallMat, sx, 2.85, -7.6);
    }
    addMesh(mLocal, new THREE.BoxGeometry(13.8, 3.4, 0.55), darkRecessMat, 0, 2.4, 6.8);
    addMesh(mLocal, new THREE.BoxGeometry(0.55, 3.4, 11.4), darkRecessMat, 8.6, 2.4, 0);
    // Lower skirt of two-tiered terracotta red clay-tile pyramidal roof
    const tier1 = addMesh(mLocal, new THREE.ConeGeometry(14.8, 3.4, 4), terracottaTileMat, 0, 6.55, 0, 0, Math.PI / 4, 0);
    tier1.scale.set(1.08, 1.0, 0.94);
    // Clerestory neck with dark louver vents between lower and upper red-tile tiers
    addMesh(mLocal, new THREE.BoxGeometry(9.2, 1.35, 8.0), creamWallMat, 0, 8.15, 0);
    addMesh(mLocal, new THREE.BoxGeometry(9.4, 0.65, 8.2), darkRecessMat, 0, 8.2, 0);
    // Upper pyramidal terracotta red clay-tile roof tier
    const tier2 = addMesh(mLocal, new THREE.ConeGeometry(8.2, 3.5, 4), terracottaTileMat, 0, 10.45, 0, 0, Math.PI / 4, 0);
    tier2.scale.set(1.06, 1.0, 0.94);
    // Subtle metallic dome mustaka finial at roof apex
    addMesh(mLocal, new THREE.SphereGeometry(0.62, 10, 8), acpSilverMat, 0, 12.45, 0);
    addMesh(mLocal, new THREE.CylinderGeometry(0.06, 0.14, 1.15, 6), acpSilverMat, 0, 13.35, 0);

    mGrp.add(mLocal);
    stGrp.add(mGrp);
  }

  // -----------------------------------------------------------------------
  // (1H) East Side Jl. Pemuda Parking Lot, Globe-Finial Pillar Fence & Trees (#05)
  // -----------------------------------------------------------------------
  {
    // Paved interior parking apron & continuous internal driveway connecting
    // Hall Timur / Skybridge drop-off -> East Parking -> PINTU KELUAR (Jl. Stasiun)
    const pCx = -1351.0, pCz = -492.0;
    const pY = sampler.getTerrainHeight(pCx, pCz) + 0.24;
    const parkGrp = new THREE.Group();
    parkGrp.name = 'stasiun-east-internal-driveway';
    parkGrp.position.set(pCx, pY, pCz);
    parkGrp.rotation.y = railAng;
    addMesh(parkGrp, new THREE.BoxGeometry(22.0, 0.18, 134.0), asphaltParkMat, 0, 0, 3.0);
    // North connecting driveway lane bridging parking lot up toward Hall Timur & Skybridge
    addMesh(parkGrp, new THREE.BoxGeometry(16.0, 0.16, 48.0), asphaltParkMat, 0.8, -0.01, -88.0);
    // Crisp painted parking stall divider lines
    for (let pz = -56; pz <= 56; pz += 4.2) {
      addMesh(parkGrp, new THREE.BoxGeometry(4.6, 0.04, 0.12), brightWhiteMat, -5.5, 0.11, pz);
      addMesh(parkGrp, new THREE.BoxGeometry(4.6, 0.04, 0.12), brightWhiteMat, 4.5, 0.11, pz);
    }
    // Subtle yellow aisle directional centerline inside east parking driveway
    for (let pz = -76; pz <= 62; pz += 8.0) {
      addMesh(parkGrp, new THREE.BoxGeometry(0.16, 0.04, 3.6), yellowTactileMat, -0.5, 0.11, pz);
    }
    // Security Post (pos jaga) at east parking entry north edge
    addMesh(parkGrp, new THREE.BoxGeometry(2.2, 2.55, 2.2), whiteWallMat, 7.6, 1.32, -59.5);
    addMesh(parkGrp, new THREE.BoxGeometry(2.65, 0.22, 2.65), acpDarkGreyMat, 7.6, 2.68, -59.5);
    addMesh(parkGrp, new THREE.BoxGeometry(2.26, 0.90, 1.2), blueGlassMat, 7.6, 1.62, -59.5);
    // Deterministic parked miniature cars inside the parking lot (#05)
    const carRng = mulberry32(hashString('pb-stasiun-parked-cars'));
    const carPalette = ['#d8dde2', '#353a40', '#8f969e', '#2d4b73', '#a8342e', '#d6c656'];
    for (const cx of [-5.5, 4.5]) {
      for (let pz = -46; pz < 47; pz += 4.2) {
        if (carRng() < 0.42 || (cx > 0 && Math.abs(pz + 36) < 8)) continue;
        const cMat = new THREE.MeshStandardMaterial({
          color: carPalette[Math.floor(carRng() * carPalette.length)],
          roughness: 0.46,
          metalness: 0.2,
        });
        addMesh(parkGrp, new THREE.BoxGeometry(4.1, 0.82, 1.76), cMat, cx, 0.64, pz);
        addMesh(parkGrp, new THREE.BoxGeometry(2.1, 0.62, 1.54), darkRecessMat, cx - 0.15, 1.28, pz);
        for (const dx of [-1.16, 1.16]) {
          for (const dz of [-0.76, 0.76]) {
            addMesh(parkGrp, new THREE.CylinderGeometry(0.29, 0.29, 0.23, 10), darkIronMat,
              cx + dx, 0.32, pz + dz, Math.PI / 2);
          }
        }
      }
    }
    for (let row = 0; row < 7; row++) {
      addParkedMotorcycle(parkGrp, addMesh, 7.6, 0.1, 45 + row * 1.15, darkIronMat,
        row % 3 === 0 ? exitRedMat : acpDarkGreyMat);
    }

    // Livery and placement observed in stasiun-depan-02, with an unmarked cab.
    const display = new THREE.Group();
    display.name = 'stasiun-lokomotif-pajangan';
    display.position.set(7, 0, -36);
    const locoCream = new THREE.MeshStandardMaterial({ color: '#be9b60', roughness: 0.68 });
    const locoGreen = new THREE.MeshStandardMaterial({ color: '#29382b', roughness: 0.72 });
    addMesh(display, new THREE.BoxGeometry(2.7, 0.48, 8.2), concreteDarkMat, 0, 0.24, 0);
    addMesh(display, new THREE.BoxGeometry(2.15, 0.62, 7.55), exitRedMat, 0, 0.98, 0);
    addMesh(display, new THREE.BoxGeometry(2.04, 0.76, 7.28), locoGreen, 0, 1.62, 0);
    addMesh(display, new THREE.BoxGeometry(1.78, 1.24, 4.6), locoCream, 0, 2.54, 1.05);
    addMesh(display, new THREE.BoxGeometry(2, 2.12, 2.25), locoCream, 0, 2.93, -2.36);
    addMesh(display, new THREE.BoxGeometry(2.15, 0.16, 2.45), darkIronMat, 0, 4.04, -2.36);
    for (const side of [-1, 1]) {
      addMesh(display, new THREE.BoxGeometry(0.035, 0.76, 1.68), darkRecessMat, side * 1.01, 3.48, -2.36);
      for (let louver = 0; louver < 7; louver++) {
        addMesh(display, new THREE.BoxGeometry(0.06, 0.038, 3.0), woodEaveMat,
          side * 0.90, 2.23 + louver * 0.088, 1.12);
      }
      for (const z of [-2.3, 0, 2.3]) {
        addMesh(display, new THREE.CylinderGeometry(0.35, 0.35, 0.18, 12), darkIronMat,
          side * 0.95, 0.73, z, 0, 0, Math.PI / 2);
      }
    }
    parkGrp.add(display);
    stGrp.add(parkGrp);

    // Jl. Pemuda iron picket fence with white concrete pillars & GLOBE FINIALS (#05!)
    // Extended north-to-south connecting cleanly toward PINTU KELUAR east pillar!
    const fenceGrp = new THREE.Group();
    fenceGrp.name = 'stasiun-perimeter-fence-pemuda';
    const fencePts = [
      [-1340.5, -534.0],
      [-1341.2, -514.0],
      [-1340.4, -490.0],
      [-1339.4, -464.0],
      [-1338.8, -442.0],
      [-1344.2, -431.2],
    ];
    for (let i = 0; i < fencePts.length - 1; i++) {
      const [x0, z0] = fencePts[i];
      const [x1, z1] = fencePts[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const segAng = -Math.atan2(z1 - z0, x1 - x0);
      const bays = Math.max(2, Math.round(segLen / 4.2));
      for (let b = 0; b <= bays; b++) {
        const t = b / bays;
        const px = x0 + (x1 - x0) * t;
        const pz = z0 + (z1 - z0) * t;
        const py = sampler.getTerrainHeight(px, pz);
        // Cream/white concrete pillar + GLOBE BALL FINIAL (#05!)
        addMesh(fenceGrp, new THREE.BoxGeometry(0.62, 2.35, 0.62), creamWallMat, px, py + 0.85, pz);
        addMesh(fenceGrp, new THREE.BoxGeometry(0.76, 0.16, 0.76), concreteLightMat, px, py + 2.06, pz);
        addMesh(fenceGrp, new THREE.SphereGeometry(0.24, 10, 8), concreteMat, px, py + 2.36, pz);

        if (b < bays) {
          const tMid = (b + 0.5) / bays;
          const mx = x0 + (x1 - x0) * tMid;
          const mz = z0 + (z1 - z0) * tMid;
          const my = sampler.getTerrainHeight(mx, mz);
          const bw = segLen / bays - 0.55;
        addMesh(fenceGrp, new THREE.BoxGeometry(bw, 0.38, 0.24), concreteMat, mx, my + 0.14, mz, 0, segAng, 0);
        addMesh(fenceGrp, new THREE.BoxGeometry(bw, 0.07, 0.07), acpDarkGreyMat, mx, my + 1.66, mz, 0, segAng, 0);
        addMesh(fenceGrp, new THREE.BoxGeometry(bw, 0.07, 0.07), acpDarkGreyMat, mx, my + 0.49, mz, 0, segAng, 0);
        const rings = Math.max(1, Math.round(bw / 0.27));
        for (let k = 0; k < rings; k++) {
          const off = bw * ((k + 0.5) / rings - 0.5);
          const x = mx + (x1 - x0) * off / segLen;
          const z = mz + (z1 - z0) * off / segLen;
          addMesh(fenceGrp, new THREE.BoxGeometry(0.04, 1.39, 0.04), acpDarkGreyMat, x, my + 1.12, z);
          addMesh(fenceGrp, new THREE.TorusGeometry(0.103, 0.022, 4, 9), acpDarkGreyMat, x, my + 1.54, z, 0, segAng, 0);
        }
        }
      }
    }
    stGrp.add(fenceGrp);

    // Lush roadside trees lining Jl. Pemuda & east parking strip (#05!)
    const pemudaTrees = [
      [-1343.2, -528.0, 1.05],
      [-1343.0, -508.0, 1.18],
      [-1342.4, -486.0, 1.10],
      [-1341.8, -462.0, 1.22],
      [-1341.4, -445.0, 1.02],
      [-1328.5, -524.0, 1.15],
      [-1327.0, -496.0, 1.24],
      [-1326.5, -468.0, 1.16],
      [-1326.8, -438.0, 1.10],
      [-1324.5, -605.0, 0.95],
    ];
    pemudaTrees.forEach(([tx, tz, sc], idx) => {
      const ty = sampler.getTerrainHeight(tx, tz);
      const tree = makeTropicalTree(`pb-pemuda-tree-${idx}`, sc, treeMats);
      tree.position.set(tx, ty - 0.15, tz);
      stGrp.add(tree);
    });
  }

  // -----------------------------------------------------------------------
  // (1I) Exit Gate "PINTU KELUAR" (Jl. Stasiun, #04 Apr 2026) +
  //      Green-Teal Wave/Foliage Mural Wall + Shade Tree + Orange Barriers!
  // -----------------------------------------------------------------------
  {
    // Portal arch spanning station exit driveway w211570895 at (-1350.6, -430.5)
    const ex = -1350.6;
    const ez = -430.5;
    const ey = sampler.getTerrainHeight(ex, ez);
    const exitGrp = new THREE.Group();
    exitGrp.name = 'stasiun-pintu-keluar-jl-stasiun';
    exitGrp.position.set(ex, ey, ez);
    exitGrp.rotation.y = railAng; // +Z local faces south down Jl. Stasiun toward photo #04 camera!

    // Two clean square medium-grey concrete pillars flanking exit lanes
    addMesh(exitGrp, new THREE.BoxGeometry(1.35, 5.6, 1.35), concreteMat, -5.8, 2.2, 0);
    addMesh(exitGrp, new THREE.BoxGeometry(1.35, 5.6, 1.35), concreteMat, 5.8, 2.2, 0);
    // Flat medium-grey concrete/ACP portal arch header beam
    addMesh(exitGrp, new THREE.BoxGeometry(14.2, 1.48, 1.85), concreteMat, 0, 5.35, 0);
    addMesh(exitGrp, new THREE.BoxGeometry(14.5, 0.22, 2.05), concreteLightMat, 0, 6.14, 0);
    // Compact central exit booth & boom arm inside portal
    addMesh(exitGrp, new THREE.BoxGeometry(1.25, 2.3, 1.65), brightWhiteMat, 0.4, 1.15, -0.3);
    addMesh(exitGrp, new THREE.BoxGeometry(3.4, 0.11, 0.11), barrierOrangeMat, -2.0, 1.12, 0.2);

    // BOLD RED 3D CHANNEL LETTERS "PINTU KELUAR" centered on portal beam (#04!)
    const redSignSouth = make3DTextMesh('PINTU KELUAR', 0.78, 0.24, exitRedMat, 4);
    redSignSouth.position.set(0, 4.92, 0.96);
    exitGrp.add(redSignSouth);
    const redSignNorth = make3DTextMesh('PINTU KELUAR', 0.78, 0.24, exitRedMat, 4);
    redSignNorth.position.set(0, 4.92, -0.96);
    redSignNorth.rotation.y = Math.PI;
    exitGrp.add(redSignNorth);

    stGrp.add(exitGrp);

    // Long GREEN-TEAL WAVE/FOLIAGE MURAL WALL along west edge of Jl. Stasiun (#04 left!)
    const mx = -1356.2;
    const mz = -412.5;
    const my = sampler.getTerrainHeight(mx, mz);
    const muralGrp = new THREE.Group();
    muralGrp.name = 'stasiun-green-mural-wall';
    muralGrp.position.set(mx, my, mz);
    muralGrp.rotation.y = railAng;

    // Structural concrete wall + procedural green-teal mural face on East (+X) street side
    addMesh(muralGrp, new THREE.BoxGeometry(0.45, 3.1, 32.0), concreteMat, 0, 1.0, 0);
    addMesh(muralGrp, new THREE.BoxGeometry(0.58, 0.18, 32.3), concreteLightMat, 0, 2.58, 0);
    const muralPlane = new THREE.Mesh(new THREE.PlaneGeometry(31.8, 2.35), muralWallMat);
    muralPlane.position.set(0.25, 1.32, 0);
    muralPlane.rotation.y = Math.PI / 2;
    muralPlane.receiveShadow = true;
    muralGrp.add(muralPlane);

    // Neat motorcycle parking bay lined up alongside the green mural wall (#04!)
    const motoRng = mulberry32(hashString('pb-stasiun-motorcycles'));
    const motoColors = ['#26292d', '#b82c26', '#264d8c', '#d8d9d4', '#383d42'];
    for (let mzOff = -10.5; mzOff <= 9.5; mzOff += 1.65) {
      const mc = new THREE.MeshStandardMaterial({
        color: motoColors[Math.floor(motoRng() * motoColors.length)],
        roughness: 0.48,
      });
      addMesh(muralGrp, new THREE.BoxGeometry(1.55, 0.72, 0.46), mc, 1.35, 0.42, mzOff, 0, -0.32, 0);
      addMesh(muralGrp, new THREE.BoxGeometry(0.32, 0.45, 0.52), darkIronMat, 1.95, 0.88, mzOff + 0.1, 0, -0.32, 0);
    }
    stGrp.add(muralGrp);

    // Large overhanging shade tree arching right over the mural wall (#04!)
    const bigTree = makeTropicalTree('pb-stasiun-mural-shade-tree', 1.48, treeMats);
    bigTree.position.set(-1357.2, sampler.getTerrainHeight(-1357.2, -415.0) - 0.15, -415.0);
    stGrp.add(bigTree);

    // Orange-and-white plastic water-barrier mini-roundabout island at Jl. Stasiun junction (#04 & #03!)
    const [bx, bz] = STATION_EXIT_CENTER;
    const by = sampler.getTerrainHeight(bx, bz) + 0.42;
    const barrierGrp = new THREE.Group();
    barrierGrp.name = 'stasiun-orange-barrier-island';
    barrierGrp.position.set(bx, by, bz);
    const bCount = 8;
    const bRad = 2.05;
    for (let i = 0; i < bCount; i++) {
      const a = (i / bCount) * Math.PI * 2;
      const bMat = i % 3 === 0 ? brightWhiteMat : barrierOrangeMat;
      addMesh(
        barrierGrp,
        new THREE.BoxGeometry(1.25, 0.88, 0.48),
        bMat,
        Math.cos(a) * bRad,
        0.44,
        Math.sin(a) * bRad,
        0,
        -a + Math.PI / 2,
        0
      );
    }
    // Small blue circular roundabout sign pole in center of orange barrier ring (#04!)
    addMesh(barrierGrp, new THREE.CylinderGeometry(0.06, 0.06, 1.9, 6), slateSteelMat, 0, 0.95, 0);
    addMesh(barrierGrp, new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), kaiCobaltMat, 0, 1.85, 0, Math.PI / 2, 0, 0);
    stGrp.add(barrierGrp);

    // Line of alternating orange/white barriers edging the exit lane west shoulder (#04!)
    for (let k = 0; k < 5; k++) {
      const lx = -1353.2 + k * 0.25;
      const lz = -422.0 + k * 2.1;
      const ly = sampler.getTerrainHeight(lx, lz) + 0.34;
      addMesh(stGrp, new THREE.BoxGeometry(0.46, 0.82, 1.35), k % 2 === 0 ? barrierOrangeMat : brightWhiteMat, lx, ly + 0.41, lz, 0, railAng, 0);
    }
  }

  // Bentang w188869091. Detail beton dan warung mengikuti frame jembatan 01–03.
  const [ax, az, bx, bz] = KOBER_SPAN;
  const length = Math.hypot(bx - ax, bz - az);
  const angle = -Math.atan2(bz - az, bx - ax);
  const half = length / 2;
  const width = 10.40;
  const bridge = new THREE.Group();
  bridge.name = 'landmark-jembatan-kober';
  bridge.rotation.y = angle;
  bridge.position.set((ax + bx) / 2, koberDeckY(sampler), (az + bz) / 2);
  stGrp.add(bridge);

  const archBottom = (x) => -1.04 - 3.0 * Math.pow(Math.abs(x) / half, 5);
  for (const [offset, ribWidth] of [[-5, 0.40], [-2.55, 0.62], [0, 0.62], [2.55, 0.62], [5, 0.40]]) {
    const arch = new THREE.Shape();
    arch.moveTo(-half, -0.24);
    arch.lineTo(half, -0.24);
    for (let segment = 40; segment >= 0; segment--) {
      const x = (segment / 20 - 1) * half;
      arch.lineTo(x, archBottom(x));
    }
    arch.closePath();

    if (Math.abs(offset) === 5) {
      for (const end of [-1, 1]) {
        for (const magnitude of [9.1, 9.63, 10.16, 10.69, 11.22, 11.75]) {
          const x = end * magnitude;
          const low = archBottom(magnitude - 0.16) + 0.24;
          const high = -1.21;
          const hole = new THREE.Path();
          hole.moveTo(x - 0.15, low);
          hole.lineTo(x - 0.15, high);
          hole.lineTo(x + 0.15, high);
          hole.lineTo(x + 0.15, low);
          hole.closePath();
          if (high > low + 0.08) arch.holes.push(hole);
        }
      }
    }

    addMesh(bridge, new THREE.ExtrudeGeometry(arch, { depth: ribWidth, bevelEnabled: false }),
      concreteLightMat, 0, 0, offset - ribWidth / 2, 0, 0, 0, 'kober-arch-rib');
  }

  addMesh(bridge, new THREE.BoxGeometry(length, 0.44, width), concreteMat, 0, -0.39, 0);
  for (const side of [-1, 1]) {
    const edge = side * 5.02;
    addMesh(bridge, new THREE.BoxGeometry(length, 0.33, 0.36), concreteMat, 0, 0.06, edge);
    addMesh(bridge, new THREE.BoxGeometry(length, 0.16, 0.43), concreteLightMat, 0, 1.42, edge);
    const openings = 46;
    const interval = length / openings;
    for (let i = 0; i <= openings; i++) {
      const postWidth = i === 0 || i === openings ? 0.24 : 0.32;
      addMesh(bridge, new THREE.BoxGeometry(postWidth, 1.12, 0.31), concreteLightMat,
        -half + interval * i, 0.75, edge, 0, 0, 0, 'kober-parapet-pier');
    }

    const label = new THREE.Group();
    label.name = 'jembatan-kober-plaque';
    label.position.set(-1.15, -0.68, side * (width / 2 + 0.018));
    label.rotation.y = side < 0 ? Math.PI : 0;
    const date = make3DTextMesh('17-8-1967', 0.43, 0.025, darkIronMat);
    const lower = make3DTextMesh('+280 M', 0.18, 0.022, darkIronMat);
    lower.position.y = -0.24;
    label.add(date, lower);
    bridge.add(label);
  }

  for (const end of [-1, 1]) {
    const x = end * (half - 0.82);
    addMesh(bridge, new THREE.BoxGeometry(1.64, 5.6, 9.9), concreteLightMat, x, -5.34, 0);
    for (let course = 0; course < 4; course++) {
      addMesh(bridge, new THREE.BoxGeometry(1.69, 0.43, 10.0), darkIronMat,
        x, -3.03 - course * 0.50, 0);
    }

    const stall = new THREE.Group();
    stall.name = 'kober-warung';
    const along = end * (half - 1.82);
    const across = end * 3.75;
    const wx = bridge.position.x + along * Math.cos(angle) + across * Math.sin(angle);
    const wz = bridge.position.z - along * Math.sin(angle) + across * Math.cos(angle);
    stall.position.set(along, sampler.getTerrainHeight(wx, wz) - bridge.position.y + 0.26, across);
    addMesh(stall, new THREE.BoxGeometry(1.5, 2.0, 2.35), woodEaveMat, 0, 1, 0);
    addMesh(stall, new THREE.BoxGeometry(0.11, 1.58, 1.45), kaiNavyTotemMat, -end * 0.78, 0.87, 0.18);
    addMesh(stall, new THREE.BoxGeometry(2.06, 0.12, 2.7), ribbedMetalMat, -end * 0.18, 2.03, 0, 0, 0, end * 0.12);
    addParkedMotorcycle(stall, addMesh, -end * 1.43, 0, 1.08, darkIronMat, acpSilverMat);
    bridge.add(stall);
  }

  // Retaining walls under the raised Kober approaches share the roadway's OSM line and grade.
  const retainingMat = darkPlinthStoneMat.clone();
  retainingMat.side = THREE.DoubleSide;
  for (const road of (roads ?? []).filter(({ id }) => KOBER_APPROACH_IDS.includes(id))) {
    const offset = koberRoadOffset(road.id, sampler);
    const edge = roadSurfaceWidth(road) / 2 - 0.05;
    const positions = [];
    const uvs = [];
    for (let i = 0; i < road.p.length - 2; i += 2) {
      const [x0, z0, x1, z1] = road.p.slice(i, i + 4);
      const segmentLength = Math.hypot(x1 - x0, z1 - z0);
      if (!segmentLength) continue;
      const steps = Math.ceil(segmentLength / 4);
      for (const side of [-1, 1]) {
        const dx = side * edge * (z0 - z1) / segmentLength;
        const dz = side * edge * (x1 - x0) / segmentLength;
        let last = null;
        for (let step = 0; step <= steps; step++) {
          const t = step / steps;
          const x = x0 + (x1 - x0) * t;
          const z = z0 + (z1 - z0) * t;
          const rise = offset(x, z);
          const y = sampler.getTerrainHeight(x + dx, z + dz);
          const current = [x + dx, y - 0.13, y + rise + 0.17, z + dz, rise];
          if (last && (rise > 0.03 || last[4] > 0.03)) {
            const [lx, low, high, lz] = last;
            const [cx, bottom, top, cz] = current;
            positions.push(lx, low, lz, cx, bottom, cz, cx, top, cz, lx, low, lz, cx, top, cz, lx, high, lz);
            const u0 = step * segmentLength / steps / 5;
            const u1 = u0 + segmentLength / steps / 5;
            uvs.push(u0, 0, u1, 0, u1, (top - bottom) / 5, u0, 0, u1, (top - bottom) / 5, u0, (high - low) / 5);
          }
          last = current;
        }
      }
    }
    if (positions.length) {
      const wall = new THREE.BufferGeometry();
      wall.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      wall.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      wall.computeVertexNormals();
      addMesh(stGrp, wall, retainingMat, 0, 0, 0, 0, 0, 0, 'kober-approach-retaining-wall');
    }
  }

  return stGrp;
}
