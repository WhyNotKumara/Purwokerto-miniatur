import {
  getSignalCycleState,
  signalPhase,
  createSignalQueues,
  SIGNALIZED_INTERSECTIONS,
  SIGNAL_STOP_LINES,
} from '../core/traffic-signals.js';
import * as THREE from 'three';
import { stationExitApproach, stationOffsetPath } from './district-builder.js';
import { STATION_EXIT_CENTER, STATION_EXIT_TURN_RADIUS } from './landmarks/stasiun-purwokerto.js';
import { clamp, hashString, mulberry32 } from '../core/math.js';
import { getUnderpassTrenchDepth, UNDERPASS_ROAD_IDS, UNDERPASS_LEVELS } from '../core/underpass-jenderal-soedirman.js';
import {
  BRI_ROAD_ID,
  briRoadLaneOffset,
  computePedestrianWalkPosition,
  isUpgradedBriRoad,
  KOBER_APPROACH_IDS,
  KOBER_BRIDGE_ID,
  koberRoadOffset,
  roadSurfaceWidth,
  roadWidth,
  sidewalkLateralOffset,
  TUGU_CENTER,
  TUGU_ROUNDABOUT_ID,
} from '../core/road-profile.js';

export { computePedestrianWalkPosition, sidewalkLateralOffset };

/**
 * Verified OSM road IDs carrying animated street-sidewalk pedestrian fleets.
 * Every pedestrian placed along these roads is strictly locked inside
 * [roadWidth(r)/2 + 0.45, roadSurfaceWidth(r)/2 - 0.35] (NEVER on asphalt!).
 */
export const SIDEWALK_PEDESTRIAN_ROAD_SPECS = Object.freeze([
  { id: 'w189172274', side: -1, count: 14, speedMin: 1.05, speedSpan: 0.40 }, // Jl. Jend. Soedirman (Alun-alun north trotoar)
  { id: 'w774902100', side: 1, count: 16, speedMin: 1.10, speedSpan: 0.40 },  // Jl. Jend. Soedirman west (south trotoar)
  { id: 'w774902100', side: -1, count: 14, speedMin: 1.10, speedSpan: 0.40 }, // Jl. Jend. Soedirman west (north trotoar)
  { id: 'w188861358', side: 1, count: 12, speedMin: 1.05, speedSpan: 0.35 },  // Jl. Mesjid (Masjid Agung side)
  { id: 'w188861358', side: -1, count: 10, speedMin: 1.05, speedSpan: 0.35 }, // Jl. Mesjid (Alun-alun side)
  { id: 'w182797763', side: 1, count: 22, speedMin: 1.25, speedSpan: 0.55 },  // Jl. Prof. Dr. Soeharso (GOR Satria side)
  { id: 'w182797763', side: -1, count: 18, speedMin: 1.15, speedSpan: 0.45 }, // Jl. Prof. Dr. Soeharso (south trotoar)
  { id: 'w189172331', side: 1, count: 20, speedMin: 1.10, speedSpan: 0.40 },  // Jl. Jend. Sudirman timur / Pasar Wage (N)
  { id: 'w189172331', side: -1, count: 18, speedMin: 1.10, speedSpan: 0.40 }, // Jl. Jend. Sudirman timur / Pasar Wage (S)
  { id: 'w805942688', side: 1, count: 12, speedMin: 1.10, speedSpan: 0.35 },  // Jl. Jend. Sudirman east of MT Haryono
  { id: 'w188864660', side: -1, count: 18, speedMin: 1.10, speedSpan: 0.40 }, // Jl. Kombas (Kebondalem)
  { id: 'w188860061', side: 1, count: 14, speedMin: 1.10, speedSpan: 0.35 },  // Jl. Dr. Angka (Masjid 17 side)
  { id: 'w188860061', side: -1, count: 14, speedMin: 1.10, speedSpan: 0.35 }, // Jl. Dr. Angka (RSUD Margono Abiyasa side)
  { id: 'w188869542', side: 1, count: 16, speedMin: 1.12, speedSpan: 0.40 },  // Jl. Kober (Stasiun Purwokerto east gate)
  { id: 'w188869542', side: -1, count: 12, speedMin: 1.10, speedSpan: 0.38 }, // Jl. Kober (east sidewalk)
  { id: 'w190400092', side: 1, count: 14, speedMin: 1.12, speedSpan: 0.38, maxDist: 140 },  // Jl. Pemuda (Stasiun east trotoar, strictly south of Jembatan Kober w188869091)
  { id: 'w188868280', side: -1, count: 14, speedMin: 1.12, speedSpan: 0.40 }, // Jl. Stasiun (east trotoar)
  { id: 'w189171701', side: 1, count: 10, speedMin: 1.10, speedSpan: 0.35 },  // Jl. Panglima Besar Sudirman (S)
  { id: 'w189171701', side: -1, count: 10, speedMin: 1.10, speedSpan: 0.35 }, // Jl. Panglima Besar Sudirman (N)
  { id: 'w188867662', side: 1, count: 8, speedMin: 1.10, speedSpan: 0.35 },   // Jl. RA. Wiriatmaja / BRI (E)
  { id: 'w188867662', side: -1, count: 8, speedMin: 1.10, speedSpan: 0.35 },  // Jl. RA. Wiriatmaja / BRI (W)
  { id: 'w190210958', side: 1, count: 14, speedMin: 1.10, speedSpan: 0.40 },  // Jl. A. Yani / UIN Saizu (W)
  { id: 'w190210958', side: -1, count: 14, speedMin: 1.10, speedSpan: 0.40 }, // Jl. A. Yani / UIN Saizu (E)
]);

/**
 * Verified pedestrian-only civic plaza/park walkways (strictly inside Alun-alun,
 * Rita front plaza, Masjid Agung apron, Pendopo forecourt, UMP interior campus,
 * and GOR Satria running track perimeter — clearing ALL OSM road carriageways).
 */
export const PLAZA_PEDESTRIAN_ROUTES = Object.freeze([
  // Alun-alun Purwokerto granite perimeter & cross walks
  { count: 48, yLift: 0.56, spread: 1.4, pts: [[-526, -14], [-428, -14], [-428, 82], [-526, 70], [-526, -14]] },
  { count: 14, yLift: 0.56, spread: 1.2, pts: [[-524, 18], [-492, 18], [-432, 42]] },
  { count: 14, yLift: 0.56, spread: 1.2, pts: [[-478, -12], [-478, 70]] },
  // Rita SuperMall pedestrian forecourt (south of service drop-off loop w789736786)
  { count: 16, yLift: 0.50, spread: 1.0, pts: [[-502, 146], [-442, 150], [-502, 146]] },
  // Masjid Agung Baitussalam east apron (strictly west of Jl. Mesjid w188861358)
  { count: 16, yLift: 0.50, spread: 1.2, pts: [[-554, -4], [-554, 62]] },
  // Pendopo Si Panji ceremonial forecourt (north of Jl. Kabupaten)
  { count: 14, yLift: 0.50, spread: 1.2, pts: [[-516, -38], [-434, -38]] },
  // Kampus I UMP Dukuhwaluh interior pedestrian courtyard loop (strictly east of w193632714/w193632738)
  { count: 28, yLift: 0.52, spread: 1.0, pts: [[4208, -1290], [4274, -1290], [4274, -1202], [4208, -1202], [4208, -1290]] },
  { count: 12, yLift: 0.52, spread: 0.8, pts: [[4212, -1282], [4212, -1216]] },
  // GOR Satria interior park/stadium jogging walkways (clearing service roads w190867776 & w190029223)
  { count: 28, yLift: 0.40, spread: 1.2, speedMin: 1.50, speedSpan: 0.85, pts: [[1826, -804], [1720, -806], [1720, -856], [1732, -974]] },
  { count: 18, yLift: 0.40, spread: 1.0, speedMin: 1.35, speedSpan: 0.70, pts: [[1670, -772], [1670, -830], [1670, -876]] },
]);

// Exact continuous OSM one-way Underpass Jenderal Soedirman through-loops
// (w749670389 -> w749670387 -> w749670395 and w749670393 -> w749670388 -> w749670390)
const UNDERPASS_LOOP_EW = Object.freeze([
  [-1198.0, -18.3], [-1214.0, 75.1], [-1223.0, 122.0], [-1226.8, 149.7],
  [-1229.7, 158.3], [-1234.3, 166.8], [-1241.8, 177.8], [-1250.3, 184.8],
  [-1263.8, 191.3], [-1279.4, 194.8], [-1307.8, 191.7], [-1319.2, 190.5],
  [-1327.9, 189.6], [-1337.8, 187.3], [-1346.8, 183.8], [-1356.7, 175.9],
  [-1364.3, 164.5], [-1367.6, 151.4], [-1368.2, 119.0], [-1367.4, 94.4],
  [-1367.2, 65.3], [-1366.1, 33.2], [-1366.3, 13.9], [-1367.7, -7.6],
  [-1372.1, -17.9], [-1378.5, -26.3], [-1381.8, -29.4],
]);
const UNDERPASS_LOOP_WE = Object.freeze([
  [-1404.2, -44.2], [-1392.0, -43.6], [-1381.6, -41.1], [-1377.2, -37.8],
  [-1369.5, -30.4], [-1362.7, -18.9], [-1358.6, -7.4], [-1357.0, 26.1],
  [-1357.2, 66.9], [-1357.7, 114.5], [-1358.4, 149.6], [-1355.1, 163.5],
  [-1343.6, 175.8], [-1328.3, 180.6], [-1306.5, 183.5], [-1283.0, 186.1],
  [-1267.2, 182.4], [-1257.1, 177.8], [-1247.4, 169.6], [-1241.1, 159.3],
  [-1236.1, 145.5], [-1232.3, 117.9], [-1224.1, 71.5], [-1216.8, 34.0],
  [-1216.9, 26.0], [-1217.1, 15.8], [-1218.8, 6.1], [-1223.1, -3.2],
  [-1228.6, -11.5], [-1231.0, -18.2],
]);


/**
 * Purwokerto civic streetscape accents, lighting & animated transit vehicles:
 *   1. Crisp anisotropic white zebra crosswalks & stop lines flush with asphalt
 *      around Alun-alun Purwokerto and Purwokerto Timur (yLift = 0.48 m + polygonOffset).
 *   2. Civic streetlamps (PJU) & intersection traffic signals with subtle selective
 *      HDR emissive luminance ONLY on lamp bulbs & active traffic-signal lenses.
 *   3. Authentic Purwokerto procedural miniature vehicles grounded cleanly at yLift = 0.38 m:
 *      - Bus Trans Banyumas (blue/white livery)
 *      - Angkot Purwokerto (turquoise/cream)
 *      - Miniature private cars
 *      - 5-car KAI passenger train along the active Stasiun Purwokerto rail line
 *
 * Does NOT duplicate roads, sidewalks, rivers, ballast, or trees (handled across all 6 districts
 * by district-builder.js). ZERO Math.random, ZERO external transit brands.
 */

function sanitizeAnisotropy(maxAnisotropy = 16) {
  const val = Number(maxAnisotropy);
  return Number.isFinite(val) ? Math.max(1, val) : 16;
}

function createCrosswalkMarkingTexture(maxAnisotropy = 16) {
  const rng = mulberry32(hashString('crosswalk-thermoplastic-v1'));
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Crisp matte thermoplastic road marking paint (strictly below 1.22 bloom threshold)
  ctx.fillStyle = '#f0eee7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt aggregate micro-grit showing through paint for HD architectural crispness
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rng() > 0.55 ? 'rgba(255,254,250,0.08)' : 'rgba(46,50,56,0.12)';
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }
  // Fine brushed road-paint edge wear along perimeter
  ctx.fillStyle = 'rgba(40,44,50,0.18)';
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 506, 512, 6);
  ctx.fillRect(0, 0, 6, 512);
  ctx.fillRect(506, 0, 6, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = sanitizeAnisotropy(maxAnisotropy);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildStreetlampPoleGeo() {
  const pos = [], norm = [], col = [];
  // Concrete plinth collar + slim charcoal PJU steel post (height 6.4 m)
  pushColoredBox(pos, norm, col, 0, 0.24, 0, 0.34, 0.48, 0.34, '#6e7276');
  pushColoredBox(pos, norm, col, 0, 3.35, 0, 0.17, 6.10, 0.17, '#343a42');
  // Cantilevered horizontal mast arm extending over carriageway (+Z)
  pushColoredBox(pos, norm, col, 0, 6.26, 0.72, 0.12, 0.12, 1.48, '#383f48');
  // Cobra-head luminaire housing cap above emitter bulb
  pushColoredBox(pos, norm, col, 0, 6.32, 1.48, 0.34, 0.11, 0.54, '#2a3038');
  return finalizeColoredGeo(pos, norm, col);
}

function buildStreetlampBulbGeo() {
  const pos = [], norm = [], col = [];
  // Recessed LED luminaire diffuser lens directly beneath cobra-head housing
  pushColoredBox(pos, norm, col, 0, 6.23, 1.48, 0.24, 0.08, 0.40, '#fff4d8');
  return finalizeColoredGeo(pos, norm, col);
}

function buildTrafficSignalPoleGeo() {
  const pos = [], norm = [], col = [];
  // Concrete plinth collar + yellow-black hazard base band
  pushColoredBox(pos, norm, col, 0, 0.28, 0, 0.54, 0.56, 0.54, '#7a8086');
  pushColoredBox(pos, norm, col, 0, 0.76, 0, 0.30, 0.40, 0.30, '#e6b822');
  pushColoredBox(pos, norm, col, 0, 1.12, 0, 0.28, 0.22, 0.28, '#1e2228');
  // Galvanized dark-grey tapered steel mast (6.0 m)
  pushColoredBox(pos, norm, col, 0, 3.45, 0, 0.22, 5.10, 0.22, '#343b44');
  // Overhead L-shaped cantilever arm reaching +2.95 m over the left approach lane (+Z)
  pushColoredBox(pos, norm, col, 0, 5.88, 1.48, 0.16, 0.16, 3.12, '#38404a');
  // Angled gusset / bracing strut under cantilever corner (stepped boxes)
  pushColoredBox(pos, norm, col, 0, 5.36, 0.44, 0.10, 0.10, 0.92, '#2d343d');
  pushColoredBox(pos, norm, col, 0, 5.62, 0.88, 0.10, 0.10, 0.62, '#2d343d');
  // Vertical hanging bracket & wide matte-black backplate framing the 3-lens APILL head
  pushColoredBox(pos, norm, col, 0, 5.45, 2.86, 0.12, 0.76, 0.12, '#2a3038');
  pushColoredBox(pos, norm, col, 0, 4.82, 2.86, 0.06, 1.84, 0.84, '#14181d');
  // Vertical black-framed 3-lens signal head housing facing oncoming traffic (+X / -X)
  pushColoredBox(pos, norm, col, 0, 4.82, 2.86, 0.34, 1.62, 0.64, '#1a1f25');
  // Protruding lens visors/hoods shielding all 3 vertical lenses (green 4.32, amber 4.82, red 5.32)
  for (const ly of [4.32, 4.82, 5.32]) {
    for (const sideX of [1, -1]) {
      pushColoredBox(pos, norm, col, sideX * 0.28, ly + 0.20, 2.86, 0.26, 0.04, 0.42, '#15191e');
      pushColoredBox(pos, norm, col, sideX * 0.24, ly + 0.04, 2.66, 0.20, 0.26, 0.04, '#15191e');
      pushColoredBox(pos, norm, col, sideX * 0.24, ly + 0.04, 3.06, 0.20, 0.26, 0.04, '#15191e');
    }
  }
  // Secondary low mast-mounted signal head (2.9 m) for stopped front-row drivers
  pushColoredBox(pos, norm, col, 0, 2.95, 0.24, 0.26, 0.96, 0.34, '#1b2026');
  return finalizeColoredGeo(pos, norm, col);
}

function buildTrafficSignalLensGeo(yCenter) {
  const pos = [], norm = [], col = [];
  // Circular-style LED lens facing oncoming traffic (+X / -X) at cantilever tip (z=2.86)
  pushColoredBox(pos, norm, col, 0.19, yCenter, 2.86, 0.06, 0.28, 0.28, '#ffffff');
  pushColoredBox(pos, norm, col, -0.19, yCenter, 2.86, 0.06, 0.28, 0.28, '#ffffff');
  // Synchronized low secondary mast lens
  const lowY = 2.95 + (yCenter - 4.82) * 0.56;
  pushColoredBox(pos, norm, col, 0.14, lowY, 0.24, 0.04, 0.16, 0.16, '#ffffff');
  pushColoredBox(pos, norm, col, -0.14, lowY, 0.24, 0.04, 0.16, 0.16, '#ffffff');
  return finalizeColoredGeo(pos, norm, col);
}

/**
 * Pure 3D procedural Indonesian road sign geometries (ZERO flat PNG textures!):
 *   - Rambu STOP (octagonal red plate, white border, 3D white horizontal stop bar)
 *   - Rambu Peringatan (yellow diamond plate, black border, 3D black cross)
 *   - Rambu Penyeberangan (blue square plate, white border, 3D white zebra emblem)
 *   - RPPJ (green overhead L-cantilever directional guide sign, white border & 3D arrows)
 */
function buildStopSignGeo() {
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.16, 0, 0.28, 0.32, 0.28, '#767c82');
  pushColoredBox(pos, norm, col, 0, 1.38, 0, 0.08, 2.38, 0.08, '#9aa2aa');
  // White octagonal backing + slightly inset red octagonal face (simulated crisp 3D octagon)
  pushColoredBox(pos, norm, col, 0, 2.52, 0.05, 0.68, 0.28, 0.05, '#f2f2ee');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.05, 0.28, 0.68, 0.05, '#f2f2ee');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.05, 0.52, 0.52, 0.05, '#f2f2ee');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.08, 0.58, 0.22, 0.04, '#c8201d');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.08, 0.22, 0.58, 0.04, '#c8201d');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.08, 0.44, 0.44, 0.04, '#c8201d');
  // Crisp 3D white horizontal stop emblem relief (both faces)
  pushColoredBox(pos, norm, col, 0, 2.52, 0.11, 0.40, 0.10, 0.03, '#f7f7f2');
  return finalizeColoredGeo(pos, norm, col);
}

function pushRotatedQuadBox(pos, norm, col, cy, cz, size, depth, hex, rotZ = Math.PI * 0.25) {
  const g = new THREE.BoxGeometry(size, size, depth);
  g.rotateZ(rotZ);
  g.translate(0, cy, cz);
  const nonIdx = g.toNonIndexed();
  nonIdx.computeVertexNormals();
  const p = nonIdx.attributes.position;
  const nm = nonIdx.attributes.normal;
  const c = new THREE.Color(hex);
  for (let i = 0; i < p.count; i++) {
    pos.push(p.getX(i), p.getY(i), p.getZ(i));
    norm.push(nm.getX(i), nm.getY(i), nm.getZ(i));
    col.push(c.r, c.g, c.b);
  }
  nonIdx.dispose();
  g.dispose();
}

function buildWarningSignGeo() {
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.16, 0, 0.28, 0.32, 0.28, '#767c82');
  pushColoredBox(pos, norm, col, 0, 1.38, 0, 0.08, 2.38, 0.08, '#9aa2aa');
  // Black border diamond + yellow diamond plate + 3D black intersection cross emblem
  pushRotatedQuadBox(pos, norm, col, 2.52, 0.05, 0.56, 0.05, '#191c20');
  pushRotatedQuadBox(pos, norm, col, 2.52, 0.08, 0.48, 0.04, '#f0be1e');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.11, 0.08, 0.34, 0.03, '#1a1d22');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.11, 0.34, 0.08, 0.03, '#1a1d22');
  return finalizeColoredGeo(pos, norm, col);
}

function buildPedestrianSignGeo() {
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.16, 0, 0.28, 0.32, 0.28, '#767c82');
  pushColoredBox(pos, norm, col, 0, 1.38, 0, 0.08, 2.38, 0.08, '#9aa2aa');
  // White-framed Indonesian blue square crossing sign
  pushColoredBox(pos, norm, col, 0, 2.52, 0.05, 0.64, 0.64, 0.05, '#f2f2ee');
  pushColoredBox(pos, norm, col, 0, 2.52, 0.08, 0.56, 0.56, 0.04, '#1359ab');
  // 3D white inner triangle backdrop & dark zebra stripe bars
  pushRotatedQuadBox(pos, norm, col, 2.50, 0.10, 0.30, 0.03, '#f7f7f2', Math.PI * 0.25);
  for (const bx of [-0.14, -0.05, 0.05, 0.14]) {
    pushColoredBox(pos, norm, col, bx, 2.34, 0.115, 0.05, 0.08, 0.03, '#1a1f26');
  }
  // Tiny 3D stylized walker silhouette (torso + head)
  pushColoredBox(pos, norm, col, 0, 2.52, 0.12, 0.08, 0.16, 0.03, '#1a1f26');
  pushColoredBox(pos, norm, col, 0, 2.64, 0.12, 0.07, 0.07, 0.03, '#1a1f26');
  return finalizeColoredGeo(pos, norm, col);
}

function buildOverheadRppjSignGeo() {
  const pos = [], norm = [], col = [];
  // Concrete footing + tall galvanized L-cantilever gantry mast
  pushColoredBox(pos, norm, col, 0, 0.32, 0, 0.62, 0.64, 0.62, '#787e84');
  pushColoredBox(pos, norm, col, 0, 3.25, 0, 0.26, 5.90, 0.26, '#8f979f');
  pushColoredBox(pos, norm, col, 0, 5.88, 1.95, 0.18, 0.18, 4.05, '#8f979f');
  pushColoredBox(pos, norm, col, 0, 5.20, 1.95, 0.14, 0.14, 3.90, '#8f979f');
  // Green overhead directional panel (RPPJ: #146b3a) with crisp white aluminum frame
  pushColoredBox(pos, norm, col, 0, 5.56, 2.62, 0.14, 1.38, 2.86, '#f4f4ef');
  pushColoredBox(pos, norm, col, 0.05, 5.56, 2.62, 0.08, 1.24, 2.72, '#146b3a');
  pushColoredBox(pos, norm, col, -0.05, 5.56, 2.62, 0.08, 1.24, 2.72, '#146b3a');
  // Procedural 3D white directional guide bars & arrow chevrons (zero flat PNG / zero fake text!)
  for (const sX of [0.10, -0.10]) {
    pushColoredBox(pos, norm, col, sX, 5.88, 2.25, 0.03, 0.16, 1.15, '#f6f6f0');
    pushColoredBox(pos, norm, col, sX, 5.54, 2.48, 0.03, 0.16, 1.48, '#f6f6f0');
    pushColoredBox(pos, norm, col, sX, 5.20, 2.32, 0.03, 0.14, 0.96, '#f6f6f0');
    // Upward / forward white arrow chevron bars
    pushColoredBox(pos, norm, col, sX, 5.88, 3.35, 0.03, 0.34, 0.14, '#f6f6f0');
    pushColoredBox(pos, norm, col, sX, 5.54, 3.55, 0.03, 0.14, 0.38, '#f6f6f0');
    pushColoredBox(pos, norm, col, sX, 5.20, 3.35, 0.03, 0.34, 0.14, '#f6f6f0');
  }
  return finalizeColoredGeo(pos, norm, col);
}

function pushColoredBox(pos, norm, col, cx, cy, cz, w, h, d, hex) {
  const c = new THREE.Color(hex);
  const x0 = cx - w * 0.5, x1 = cx + w * 0.5;
  const y0 = cy - h * 0.5, y1 = cy + h * 0.5;
  const z0 = cz - d * 0.5, z1 = cz + d * 0.5;
  const faces = [
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], 0.96],
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], 0.88],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], 1.05],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], 0.65],
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], 0.92],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], 0.92],
  ];
  for (const [a, b, p, e, n, shade] of faces) {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], p[0], p[1], p[2],
      a[0], a[1], a[2], p[0], p[1], p[2], e[0], e[1], e[2]
    );
    const cr = Math.min(1, c.r * shade);
    const cg = Math.min(1, c.g * shade);
    const cb = Math.min(1, c.b * shade);
    for (let k = 0; k < 6; k++) {
      norm.push(n[0], n[1], n[2]);
      col.push(cr, cg, cb);
    }
  }
}

function finalizeColoredGeo(pos, norm, col) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

function buildTransBanyumasBusGeo() {
  const pos = [], norm = [], col = [];
  // Dark undercarriage & wheel pods
  pushColoredBox(pos, norm, col, 0, 0.34, 0, 2.28, 0.44, 8.3, '#23282e');
  // Lower Trans Banyumas blue body
  pushColoredBox(pos, norm, col, 0, 1.05, 0, 2.42, 1.05, 8.8, '#1663a8');
  // Tinted panoramic window belt
  pushColoredBox(pos, norm, col, 0, 1.92, 0.06, 2.36, 0.72, 8.55, '#1d3242');
  // Crisp white upper fascia, roof & roof AC pod
  pushColoredBox(pos, norm, col, 0, 2.46, 0, 2.4, 0.42, 8.75, '#f2f4f6');
  pushColoredBox(pos, norm, col, 0, 2.8, -0.4, 1.55, 0.28, 3.6, '#dde3e8');
  return finalizeColoredGeo(pos, norm, col);
}

function buildAngkotGeo() {
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.28, 0, 1.62, 0.34, 3.7, '#252a30');
  // Purwokerto Angkot turquoise body
  pushColoredBox(pos, norm, col, 0, 0.85, 0, 1.72, 0.82, 3.95, '#16968e');
  // Windows & cream/yellow roof band
  pushColoredBox(pos, norm, col, 0, 1.48, 0.05, 1.66, 0.48, 3.65, '#1e303c');
  pushColoredBox(pos, norm, col, 0, 1.82, 0, 1.68, 0.22, 3.75, '#e8c448');
  return finalizeColoredGeo(pos, norm, col);
}

function buildCarGeo() {
  // Neutral white body multiplied by InstancedMesh.setColorAt for crisp multi-color cars
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.24, 0, 1.66, 0.28, 3.65, '#2b3036');
  pushColoredBox(pos, norm, col, 0, 0.66, 0, 1.78, 0.58, 4.05, '#ffffff');
  pushColoredBox(pos, norm, col, 0, 1.14, -0.18, 1.56, 0.44, 2.15, '#5b6c7a');
  return finalizeColoredGeo(pos, norm, col);
}

function buildKaiTrainCarGeo() {
  // Neutral white/silver coach tinted via setColorAt (locomotive orange-red vs coaches white)
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, 0, 0.48, 0, 2.65, 0.62, 16.4, '#2a2e33');
  pushColoredBox(pos, norm, col, 0, 1.45, 0, 2.92, 1.38, 17.4, '#ffffff');
  pushColoredBox(pos, norm, col, 0, 2.48, 0, 2.86, 0.74, 16.8, '#233544');
  pushColoredBox(pos, norm, col, 0, 3.12, 0, 2.88, 0.56, 17.2, '#e6ecf0');
  pushColoredBox(pos, norm, col, 0, 3.5, 0, 1.9, 0.26, 12.0, '#cfd7de');
  return finalizeColoredGeo(pos, norm, col);
}

function buildPedestrianGeo() {
  // Miniature-readable stylized pedestrian (~1.94 m tall); torso white multiplied by setColorAt
  const pos = [], norm = [], col = [];
  pushColoredBox(pos, norm, col, -0.14, 0.36, 0, 0.20, 0.72, 0.24, '#2a2f36'); // left leg/shoe
  pushColoredBox(pos, norm, col, 0.14, 0.36, 0, 0.20, 0.72, 0.24, '#2a2f36');  // right leg/shoe
  pushColoredBox(pos, norm, col, 0, 0.92, 0, 0.52, 0.40, 0.30, '#485362');    // trousers/skirt
  pushColoredBox(pos, norm, col, 0, 1.35, 0, 0.58, 0.46, 0.32, '#ffffff');    // shirt/tunic (tinted)
  pushColoredBox(pos, norm, col, 0, 1.75, 0, 0.36, 0.28, 0.34, '#d6a684');    // head
  pushColoredBox(pos, norm, col, 0, 1.87, -0.02, 0.39, 0.14, 0.38, '#2d2928');// hair/hijab crown
  return finalizeColoredGeo(pos, norm, col);
}

/**
 * Normalizes any road/rail entry ({ p: [x0,z0,...] }, { pts: [[x,z],...] }, flat numeric array,
 * or [[x,z],...] array) into an arc-length parameterized polyline for constant-speed motion.
 */
function compilePolyline(item, minLen = 35) {
  let pts = null;
  if (Array.isArray(item?.pts) && item.pts.length >= 2) {
    pts = item.pts;
  } else if (Array.isArray(item?.p) && item.p.length >= 4) {
    pts = [];
    for (let i = 0; i < item.p.length; i += 2) pts.push([item.p[i], item.p[i + 1]]);
  } else if (Array.isArray(item) && item.length >= 2) {
    if (Array.isArray(item[0])) {
      pts = item;
    } else if (typeof item[0] === 'number' && item.length >= 4) {
      pts = [];
      for (let i = 0; i < item.length; i += 2) pts.push([item[i], item[i + 1]]);
    }
  }
  if (!pts || pts.length < 2) return null;

  const cum = [0];
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    totalLen += seg;
    cum.push(totalLen);
  }
  if (totalLen < minLen) return null;
  return { pts, cum, totalLen };
}

function stationTurnGate(approach, laneOffset) {
  const path = stationOffsetPath([...approach.patch, ...approach.tail.slice(1)], laneOffset);
  const center = new THREE.Vector2(...STATION_EXIT_CENTER);
  const gateRadius = STATION_EXIT_TURN_RADIUS + 7;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (a.distanceTo(center) >= gateRadius || b.distanceTo(center) < gateRadius) continue;
    const d = b.clone().sub(a);
    const u = a.clone().sub(center);
    const projection = u.dot(d);
    const t = (-projection + Math.sqrt(projection ** 2 - d.lengthSq() * (u.lengthSq() - gateRadius ** 2))) / d.lengthSq();
    const point = a.clone().lerp(b, t);
    const tail = point.distanceToSquared(b) < 1e-8 ? path.slice(i + 1) : path.slice(i);
    return { point, tangent: d.normalize(), tail };
  }
  return null;
}

export function stationTurningPath(from, to, laneOffset) {
  const entry = stationTurnGate(from, laneOffset);
  const exit = stationTurnGate(to, -laneOffset);
  if (!entry || !exit) return null;
  const center = new THREE.Vector2(...STATION_EXIT_CENTER);
  const radius = STATION_EXIT_TURN_RADIUS;
  const lead = 0.84;
  const start = entry.point.clone().sub(center).angle() + lead;
  const finish = exit.point.clone().sub(center).angle() - lead;
  const sweep = (finish - start + Math.PI * 4) % (Math.PI * 2);
  const at = (a) => center.clone().add(new THREE.Vector2(Math.cos(a), Math.sin(a)).multiplyScalar(radius));
  const tangent = (a) => new THREE.Vector2(-Math.sin(a), Math.cos(a));
  const first = at(start);
  const last = at(finish);
  const arrive = new THREE.CubicBezierCurve(
    entry.point, entry.point.clone().addScaledVector(entry.tangent, -5.6),
    first.clone().addScaledVector(tangent(start), -2.7), first,
  ).getPoints(20);
  const leave = new THREE.CubicBezierCurve(
    last, last.clone().addScaledVector(tangent(finish), 2.7),
    exit.point.clone().addScaledVector(exit.tangent, -5.6), exit.point,
  ).getPoints(20);
  const steps = Math.ceil(sweep / 0.055);
  const arc = Array.from({ length: steps - 1 }, (_, i) => at(start + (i + 1) * sweep / steps));
  return { entry: entry.tail, local: [...arrive, ...arc, ...leave], exit: exit.tail };
}

const STATION_TURN_DESTINATIONS = new Map([
  ['w188868280', 'w190400092'],
  ['w190400092', 'w188868280'],
  ['w778730746', 'w188868280'],
]);

function stationPathPrefix(points, distance) {
  const prefix = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const length = points[i - 1].distanceTo(points[i]);
    if (length >= distance) return [...prefix, points[i - 1].clone().lerp(points[i], distance / length)];
    prefix.push(points[i]);
    distance -= length;
  }
  return prefix;
}

function connectStationFleet(fleets, stationRoads, sampler) {
  const turns = new WeakMap();
  for (const fleet of fleets) {
    for (const vehicle of fleet) {
      const road = vehicle.poly.stationExitRoad;
      if (!road) continue;
      const own = stationExitApproach(road);
      const otherRoad = stationRoads.get(STATION_TURN_DESTINATIONS.get(road.id));
      const other = otherRoad && stationExitApproach(otherRoad);
      if (!own || !other) continue;
      const enters = own.isEnd === (vehicle.dir > 0);
      if (!turns.has(vehicle.poly)) turns.set(vehicle.poly, new Map());
      const routes = turns.get(vehicle.poly);
      const key = vehicle.dir + ':' + vehicle.laneOff;
      if (!routes.has(key)) {
        const turn = stationTurningPath(enters ? own : other, enters ? other : own, vehicle.laneOff);
        if (!turn) continue;
        const entry = enters ? turn.entry : stationPathPrefix([turn.local[0], ...turn.entry], 22).slice(1);
        const exit = enters ? stationPathPrefix([turn.local.at(-1), ...turn.exit], 22).slice(1) : turn.exit;
        const points = [...entry.slice().reverse(), ...turn.local, ...exit].map(({x,y}) => [x,y]);
        const joined = compilePolyline(points);
        if (!joined) continue;
        joined.heightOffset = vehicle.poly.heightOffset ?? koberRoadOffset(otherRoad.id, sampler);
        routes.set(key, joined);
      }
      const joined = routes.get(key);
      const progress = vehicle.dist0 / vehicle.poly.totalLen;
      vehicle.dist0 = (enters ? progress : 1 - progress) * joined.totalLen;
      vehicle.poly = joined;
      vehicle.dir = 1;
      vehicle.laneOff = 0;
      vehicle.speedMps = Math.min(vehicle.speedMps, 6.5);
    }
  }
}

function samplePolylineDist(poly, dist) {
  const { pts, cum, totalLen } = poly;
  let d = dist % totalLen;
  if (d < 0) d += totalLen;

  // Binary search segment containing d
  let lo = 0;
  let hi = cum.length - 2;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid + 1] < d) lo = mid + 1;
    else hi = mid;
  }
  const segStart = cum[lo];
  const segLen = Math.max(1e-5, cum[lo + 1] - segStart);
  const f = (d - segStart) / segLen;
  const a = pts[lo];
  const b = pts[lo + 1];
  const x = a[0] + (b[0] - a[0]) * f;
  const z = a[1] + (b[1] - a[1]) * f;
  const ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return { x, z, ang };
}

function joinRailWays(ways) {
  const ends = new Map();
  const used = new Set();
  const key = (x, z) => `${x},${z}`;
  for (const way of ways) {
    for (const end of [key(way.p[0], way.p[1]), key(way.p.at(-2), way.p.at(-1))]) {
      if (!ends.has(end)) ends.set(end, new Set());
      ends.get(end).add(way);
    }
  }
  const extend = (route) => {
    while (true) {
      const end = key(...route.at(-1));
      const links = ends.get(end);
      if (links?.size !== 2) return;
      const next = [...links].find((way) => !used.has(way));
      if (!next) return;
      used.add(next);
      const points = compilePolyline(next, 0).pts;
      if (key(...points[0]) !== end) points.reverse();
      route.push(...points.slice(1));
    }
  };
  return ways.filter((way) => way.p?.length >= 4).flatMap((way) => {
    if (used.has(way)) return [];
    used.add(way);
    const route = compilePolyline(way, 0).pts;
    extend(route);
    route.reverse();
    extend(route);
    return [route.reverse()];
  });
}

/**
 * Builds crisp anisotropic zebra crosswalks (yLift = 0.48 m), civic streetlamps &
 * intersection traffic signals, plus deterministic animated Purwokerto vehicles
 * (Trans Banyumas, Angkot, Cars, 5-car KAI train) at yLift = 0.38 m.
 */
export function buildPilotStreetscape(arterialRoads = [], railLines = [], sampler, bridges = [], maxAnisotropy = 16, umpRoads = []) {
  const group = new THREE.Group();
  group.name = 'pilot-streetscape';
  const rng = mulberry32(hashString('purwokertosim-streetscape-v2'));
  const aniso = sanitizeAnisotropy(maxAnisotropy);
  const crosswalkTex = createCrosswalkMarkingTexture(aniso);

  // -------------------------------------------------------------------------
  // 1. Zebra Crosswalks around ALL 4 sides of Alun-alun Purwokerto (yLift = 0.48 m)
  //    Aligned to real OSM bounding streets:
  //    North: Jl. Kabupaten, South: Jl. Jend. Soedirman (-13° slant),
  //    West: Jl. Masjid (Masjid Baitussalam), East: Jl. Pengadilan
  // -------------------------------------------------------------------------
  const pushOrientedQuad = (arr, uvArr, cx, cz, ux, uz, halfLenU, halfLenV, yLift) => {
    const vx = -uz;
    const vz = ux;
    const y = sampler.getTerrainHeight(cx, cz) + yLift;
    const ax = cx - ux * halfLenU - vx * halfLenV;
    const az = cz - uz * halfLenU - vz * halfLenV;
    const bx = cx + ux * halfLenU - vx * halfLenV;
    const bz = cz + uz * halfLenU - vz * halfLenV;
    const cxp = cx + ux * halfLenU + vx * halfLenV;
    const czp = cz + uz * halfLenU + vz * halfLenV;
    const dxp = cx - ux * halfLenU + vx * halfLenV;
    const dzp = cz - uz * halfLenU + vz * halfLenV;
    arr.push(
      ax, y, az, bx, y, bz, cxp, y, czp,
      ax, y, az, cxp, y, czp, dxp, y, dzp
    );
    uvArr.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  };

  const cwPos = [];
  const cwUv = [];
  const crosswalkDefs = [
    // Centre, road tangent, stripe count and length on each mapped approach.
    [-477, -25.8, 1, 0, 5, 3.2],
    [-476.5, 106.35, 0.976, 0.219, 20, 3.6],
    [-541.3, 42, 0.033, -0.999, 6, 3.2],
    [-415.6, 42, -0.037, 0.999, 5, 3.2],
  ];

  const stripePitch = 0.76;
  const stripeHalfW = 0.28;
  for (const [cx, cz, dx, dz, count, len] of crosswalkDefs) {
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * stripePitch;
      pushOrientedQuad(cwPos, cwUv, cx - dz * off, cz + dx * off, dx, dz, len / 2, stripeHalfW, 0.48);
    }
  }
  // Westbound stop before the junction with Jalan Mesjid.
  pushOrientedQuad(cwPos, cwUv, -529.1, 91.6, -0.92, -0.39, 0.24, 2.55, 0.48);

  const cwGeo = new THREE.BufferGeometry();
  cwGeo.setAttribute('position', new THREE.Float32BufferAttribute(cwPos, 3));
  cwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cwUv, 2));
  cwGeo.computeVertexNormals();
  const cwMat = new THREE.MeshStandardMaterial({
    map: crosswalkTex,
    color: '#f5f3ec',
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 0,
    polygonOffsetUnits: -9,
  });
  const cwMesh = new THREE.Mesh(cwGeo, cwMat);
  cwMesh.name = 'alun-alun-zebra-crosswalks';
  cwMesh.receiveShadow = true;
  group.add(cwMesh);

  // -------------------------------------------------------------------------
  // 1b. Purwokerto Timur Zebra Crosswalks & Left-Hand Stop Lines (yLift = 0.48 m)
  //     Exact OSM road coordinates & unit tangents (tx, tz) along carriageway:
  //     - Stripes run parallel to traffic (length along tangent) and repeat
  //       across the asphalt width (normal = (-tz, tx)), keeping inside curbs.
  //     - Crisp stop lines on both incoming left-hand approach lanes.
  // -------------------------------------------------------------------------
  const pwtCwPos = [];
  const pwtCwUv = [];

  // [cx, cz, roadTangentX, roadTangentZ, roadWidthM, stripeCount, stripeLenM]
  const pwtTimurCrosswalks = [
    // Jl. Prof. Dr. Soeharso (w182797763, tertiary rw=6.6m) — GOR Satria SW gate & Stadium main entrance
    [1713.9, -754.7, 0.9970, 0.0774, 6.6, 6, 3.4],
    [1821.5, -744.1, 0.9941, 0.1086, 6.6, 6, 3.4],
    // Jl. Prof. Dr. Soeharso × Jl. Dr. Soeparno intersection ([2184.9, -711.2])
    [2172.9, -712.1, 0.9972, 0.0753, 6.6, 6, 3.4], // West leg (Jl. Soeharso)
    [2186.3, -699.3, 0.1204, 0.9927, 6.6, 6, 3.4], // South leg (Jl. Soeparno)
    // Jl. Jend. Sudirman timur near Pasar Wage (w190144901) & MT Haryono junction
    [1765.0, 393.8, 0.9998, -0.0193, 11.5, 9, 4.0], // Pasar Wage main south frontage
    [1835.1, 392.4, 0.9998, -0.0177, 11.5, 9, 4.0], // Sudirman × MT Haryono (West leg)
    [1848.0, 378.2, 0.0137, 0.9999, 11.5, 9, 4.0],  // Sudirman × MT Haryono (North leg)
    // Simpang Kebondalem ([1050.3, -95.2]) — Jl. Kombas / Jl. Overste Isdiman / Suprapto / Gatot Subroto
    [1064.0, -92.2, 0.9770, 0.2131, 11.5, 9, 4.0],  // East leg (Jl. Komisaris Bambang Suprapto)
    [1052.0, -109.1, 0.1246, -0.9922, 8.5, 7, 3.6], // North leg (Jl. Overste Isdiman)
    [1048.6, -81.3, 0.1184, -0.9930, 8.5, 7, 3.6],  // South leg (Jl. Letjend Suprapto)
    [1036.7, -98.5, 0.9711, 0.2385, 11.5, 9, 4.0],  // West leg (Jl. Gatot Subroto)
    // Jl. Dr. Angka × Jl. A. Yani ([-422.3, -874.6] — Masjid 17 & RSUD Margono Abiyasa corridor)
    [-411.5, -874.6, 0.9982, -0.0599, 6.6, 6, 3.4], // East leg (Jl. Dr. Angka)
    [-421.8, -885.5, 0.0630, -0.9980, 6.6, 6, 3.4], // North leg (Jl. A. Yani)
    [-430.5, -862.5, 0.1450, -0.9894, 6.6, 6, 3.4], // South leg (Jl. A. Yani)
    // Jl. A. Yani / Kampus I UIN Saizu ([-394.3, -1496.4])
    [-394.3, -1496.4, 0.0286, -0.9996, 6.6, 6, 3.4],
    // Jl. Gerilya × Andhang Pangrenan ([1091.4, 1718.8])
    [1124.0, 1702.9, 0.9980, -0.0535, 14.0, 11, 4.0], // East leg (Jl. Gerilya north carriageway)
    [1078.2, 1682.5, 0.0040, -0.9999, 6.6, 6, 3.4],   // North leg (Jl. S. Parman)
    [1092.4, 1762.0, 0.0517, 0.9987, 8.5, 7, 3.6],    // South leg (Jl. KH. Wahid Hasyim)
  ];

  for (const [cx, cz, tx, tz, rw, count, sLen] of pwtTimurCrosswalks) {
    // Unit left-hand normal relative to +tangent: (lx, lz) = (tz, -tx)
    const lx = tz;
    const lz = -tx;
    const usableSpan = Math.max(3.6, rw - 1.2);
    const pitch = usableSpan / Math.max(1, count - 1);
    const halfStripeW = Math.min(0.27, pitch * 0.26);
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const off = (i - half) * pitch;
      pushOrientedQuad(pwtCwPos, pwtCwUv, cx + lx * off, cz + lz * off, tx, tz, sLen * 0.5, halfStripeW, 0.48);
    }
    // Left-hand approach stop lines 2.1 m upstream of crosswalk on both travel directions
    const stopDist = sLen * 0.5 + 2.1;
    const laneHalfW = Math.max(1.2, (rw * 0.5 - 0.65) * 0.5);
    const laneCenterOff = laneHalfW + 0.22;
    // Direction +tangent stops at -stopDist on +left side
    pushOrientedQuad(
      pwtCwPos, pwtCwUv,
      cx - tx * stopDist + lx * laneCenterOff,
      cz - tz * stopDist + lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
    // Direction -tangent stops at +stopDist on -left side
    pushOrientedQuad(
      pwtCwPos, pwtCwUv,
      cx + tx * stopDist - lx * laneCenterOff,
      cz + tz * stopDist - lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
  }

  const pwtCwGeo = new THREE.BufferGeometry();
  pwtCwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwtCwPos, 3));
  pwtCwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pwtCwUv, 2));
  pwtCwGeo.computeVertexNormals();
  const pwtCwMesh = new THREE.Mesh(pwtCwGeo, cwMat);
  pwtCwMesh.name = 'purwokerto-timur-zebra-crosswalks';
  pwtCwMesh.receiveShadow = true;
  group.add(pwtCwMesh);

  // -------------------------------------------------------------------------
  // 1b2. Purwokerto Barat Zebra Crosswalks & Left-Hand Stop Lines (yLift = 0.48 m)
  //      Exact OSM road coordinates & unit tangents at Tugu Gada Rujak Polo /
  //      Jl. Sudirman / Jl. Stasiun, Jl. Pemuda × Jl. Kober (Stasiun Purwokerto),
  //      Pasar Pon, and Jl. Yos Sudarso commercial strip.
  // -------------------------------------------------------------------------
  const pwbCwPos = [];
  const pwbCwUv = [];
  const pwtBaratCrosswalks = [
    // Tugu Gada Rujak Polo east approach (w749670392 Jl. Jenderal Sudirman, west of Jembatan Kali Banjaran)
    [-1182.8, -34.6, 0.9919, 0.1268, 11.5, 9, 4.0],
    // Tugu Gada Rujak Polo NW leg (w188868280 Jl. Stasiun)
    [-1259.6, -42.6, -0.9979, -0.0645, 8.5, 7, 3.6],
    // Jl. Stasiun × Jl. Pemuda × Jl. Kober (south of Stasiun Purwokerto)
    [-1344.8, -387.7, -0.0878, -0.9961, 8.5, 7, 3.6], // Jl. Stasiun south leg
    [-1336.1, -479.9, -0.0366, -0.9993, 8.5, 7, 3.6], // Jl. Pemuda east side of Stasiun
    [-1295.3, -564.8, 0.9397, -0.3419, 8.5, 7, 3.6],  // Jl. Pemuda east curve
    // Jl. Kober Stasiun Purwokerto north of Jembatan Kober (w188869091) & East Gate crossing
    [-1314.4, -578.0, 0.0512, -0.9987, 6.5, 6, 3.4],  // Jl. Kober (w188869542), cleanly north of Jembatan Kober
    [-1312.3, -621.3, 0.0490, -0.9988, 6.6, 6, 3.4],  // Jl. Kober East Gate crossing
    // Jl. Jenderal Sudirman Barat × Pasar Pon ([-1499.6, -45.5])
    [-1484.1, -45.2, 0.9998, 0.0174, 11.5, 9, 4.0],   // East leg (Pasar Pon frontage)
    [-1521.5, -47.0, 0.9977, 0.0678, 11.5, 9, 4.0],   // West leg (Sudirman Barat)
    // Jl. Yos Sudarso / Bantarsoka dual-carriageway commercial strip
    [-2705.1, -247.9, 0.9909, 0.1347, 13.5, 10, 4.0], // South carriageway
    [-2699.8, -239.5, -0.9887, -0.1501, 13.5, 10, 4.0], // North carriageway
    // Simpang Sawangan ([-844.3, 29.8] — Jl. Jend. Sudirman × Jl. Mayjen Sutoyo)
    [-826.5, 32.1, 0.9551, 0.2963, 11.5, 9, 4.0],     // East leg (Jl. Jend. Sudirman)
    [-857.5, 30.5, 0.9985, 0.0529, 11.5, 9, 4.0],     // West leg (Jl. Panglima Besar Sudirman)
    [-846.4, 43.2, -0.1441, -0.9896, 8.5, 7, 3.6],    // South leg (Jl. Mayjen Sutoyo)
  ];

  for (const [cx, cz, tx, tz, rw, count, sLen] of pwtBaratCrosswalks) {
    const lx = tz;
    const lz = -tx;
    const usableSpan = Math.max(3.6, rw - 1.2);
    const pitch = usableSpan / Math.max(1, count - 1);
    const halfStripeW = Math.min(0.27, pitch * 0.26);
    const half = (count - 1) * 0.5;
    for (let i = 0; i < count; i++) {
      const off = (i - half) * pitch;
      pushOrientedQuad(pwbCwPos, pwbCwUv, cx + lx * off, cz + lz * off, tx, tz, sLen * 0.5, halfStripeW, 0.48);
    }
    const stopDist = sLen * 0.5 + 2.1;
    const laneHalfW = Math.max(1.2, (rw * 0.5 - 0.65) * 0.5);
    const laneCenterOff = laneHalfW + 0.22;
    pushOrientedQuad(
      pwbCwPos, pwbCwUv,
      cx - tx * stopDist + lx * laneCenterOff,
      cz - tz * stopDist + lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
    pushOrientedQuad(
      pwbCwPos, pwbCwUv,
      cx + tx * stopDist - lx * laneCenterOff,
      cz + tz * stopDist - lz * laneCenterOff,
      tx, tz, 0.24, laneHalfW, 0.48
    );
  }

  const pwbCwGeo = new THREE.BufferGeometry();
  pwbCwGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwbCwPos, 3));
  pwbCwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pwbCwUv, 2));
  pwbCwGeo.computeVertexNormals();
  const pwbCwMesh = new THREE.Mesh(pwbCwGeo, cwMat);
  pwbCwMesh.name = 'purwokerto-barat-zebra-crosswalks';
  pwbCwMesh.receiveShadow = true;
  group.add(pwbCwMesh);

  // -------------------------------------------------------------------------
  // 1c. Civic Streetlamps (PJU) & Intersection Traffic Signals
  //     Selective HDR emissive luminance ONLY on lamp bulbs & active signal lenses
  //     (moderate warm bulbs by day -> >1.25 at dusk/night; crisp pinpoint LEDs on signals)
  // -------------------------------------------------------------------------
  const lampPlacements = []; // { x, z, rotY }
  const addLampLine = (pts, spacingM, armSideSign) => {
    const poly = compilePolyline(pts, 20);
    if (!poly) return;
    const count = Math.max(2, Math.floor(poly.totalLen / spacingM));
    for (let i = 0; i <= count; i++) {
      const d = (i + 0.5) * (poly.totalLen / (count + 1));
      const s = samplePolylineDist(poly, d);
      // armSideSign = +1 points +Z mast arm to left of travel; -1 to right
      const rotY = s.ang + armSideSign * (Math.PI * 0.5);
      lampPlacements.push({ x: s.x, z: s.z, rotY });
    }
  };
  // Alun-alun Purwokerto 4 sidewalk edges (mast arms reach outward over bounding streets)
  addLampLine([[-533, -20.5], [-421, -20.5]], 32, 1);  // North curb (Jl. Kabupaten)
  addLampLine([[-535, -14], [-535, 78]], 34, -1);     // West curb (Jl. Masjid)
  addLampLine([[-420, -14], [-420, 82]], 34, 1);      // East curb (Jl. Pengadilan)
  // Jl. Jend. Soedirman (Alun-alun / Rita SuperMall corridor)
  addLampLine([[-645, 62], [-542, 75], [-510, 89], [-432, 106], [-370, 121]], 32, -1);
  addLampLine([[-645, 75], [-556, 96], [-517, 107], [-433, 125], [-370, 134]], 32, 1);
  // Purwokerto Timur — Jl. Prof. Dr. Soeharso (GOR Satria frontage)
  addLampLine([[1570, -769.2], [1778, -753.8], [2170, -716.4]], 38, -1);
  addLampLine([[1570, -759.2], [1778, -743.8], [2170, -706.4]], 38, 1);
  // Purwokerto Timur — Jl. Jend. Sudirman timur (Pasar Wage corridor) & Jl. Kombas
  addLampLine([[1340, 394.8], [1728, 387.2], [1995, 379.6]], 40, -1);
  addLampLine([[1340, 409.2], [1728, 401.8], [1995, 394.2]], 40, 1);
  addLampLine([[1085, -96.2], [1309, -84.2], [1535, -94.0]], 42, -1);
  // Purwokerto Barat — Jl. Panglima Besar Sudirman (east of Tugu), Jl. Stasiun,
  // Jl. Pemuda, Jl. Kober (Stasiun Purwokerto), Jl. Jenderal Sudirman (Pasar Pon) & Jl. Yos Sudarso
  addLampLine([[-1055, -22.2], [-951, -1.8], [-850, 20.5]], 40, -1);
  addLampLine([[-1055, -8.5], [-951, 12.0], [-850, 34.0]], 40, 1);
  addLampLine([[-1318, -56.0], [-1335, -217.0], [-1349, -395.0]], 42, -1);
  addLampLine([[-1330, -439.0], [-1332, -529.0], [-1252, -576.0]], 38, -1);
  addLampLine([[-1309, -547.0], [-1308, -650.0], [-1296, -825.0]], 40, -1);
  addLampLine([[-1625, -60.5], [-1499, -52.5], [-1410, -51.2]], 40, -1);
  addLampLine([[-1625, -45.5], [-1499, -38.5], [-1410, -37.2]], 40, 1);
  addLampLine([[-3180, -322.0], [-2755, -262.0], [-2430, -218.0]], 52, -1);

  // Jl. RA. Wiriatmaja (Jalan Bank, w188867662) between Museum BRI & BRI KC Purwokerto
  const briRoad = (arterialRoads || []).find((r) => isUpgradedBriRoad(r));
  if (briRoad?.p?.length >= 4) {
    const briPoly = compilePolyline(briRoad, 20);
    if (briPoly) {
      const count = Math.max(2, Math.floor(briPoly.totalLen / 44));
      for (let i = 0; i <= count; i++) {
        const d = (i + 0.5) * (briPoly.totalLen / (count + 1));
        const s = samplePolylineDist(briPoly, d);
        for (const sideSign of [-1, 1]) {
          const lx = s.x + Math.cos(s.ang) * (sideSign * 4.4);
          const lz = s.z - Math.sin(s.ang) * (sideSign * 4.4);
          lampPlacements.push({ x: lx, z: lz, rotY: s.ang - sideSign * (Math.PI * 0.5) });
        }
      }
    }
  }

  // Follow the four Dukuhwaluh approaches, leaving the stop lines clear.
  for (const road of umpRoads) {
    if (!['w191344810', 'w190006397', 'w178418527', 'w277183434'].includes(road.id)) continue;
    const poly = compilePolyline(road);
    if (!poly) continue;
    for (let d = 23; d < poly.totalLen - 15; d += 38) {
      const { x, z, ang } = samplePolylineDist(poly, d);
      const offset = roadWidth(road) / 2 + 0.6;
      lampPlacements.push({ x: x + Math.cos(ang) * offset, z: z - Math.sin(ang) * offset, rotY: ang - Math.PI / 2 });
    }
  }

  // Verified major urban signalized intersections (APILL) sourced from traffic-signals.js:
  // [x, z, rotY (arm +Z over left approach lane), firstAxis]
  const signalPlacements = SIGNALIZED_INTERSECTIONS.flatMap((ix) => ix.poles);

  const fixturePoleMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.34,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: '#ffca72',
    emissiveIntensity: 0.58,
    roughness: 0.28,
    metalness: 0.02,
  });
  const fixtureDummy = new THREE.Object3D();
  if (lampPlacements.length > 0) {
    const lampPoleInst = new THREE.InstancedMesh(buildStreetlampPoleGeo(), fixturePoleMat, lampPlacements.length);
    const lampBulbInst = new THREE.InstancedMesh(buildStreetlampBulbGeo(), lampBulbMat, lampPlacements.length);
    lampPoleInst.name = 'streetscape-pju-poles';
    lampBulbInst.name = 'streetscape-pju-bulbs';
    lampPoleInst.castShadow = false;
    lampPoleInst.receiveShadow = true;
    lampBulbInst.castShadow = false;
    lampBulbInst.receiveShadow = false;
    for (let i = 0; i < lampPlacements.length; i++) {
      const lp = lampPlacements[i];
      const ly = sampler.getTerrainHeight(lp.x, lp.z) + 0.22;
      fixtureDummy.position.set(lp.x, ly, lp.z);
      fixtureDummy.rotation.set(0, lp.rotY, 0);
      fixtureDummy.scale.set(1, 1, 1);
      fixtureDummy.updateMatrix();
      lampPoleInst.setMatrixAt(i, fixtureDummy.matrix);
      lampBulbInst.setMatrixAt(i, fixtureDummy.matrix);
    }
    lampPoleInst.instanceMatrix.needsUpdate = true;
    lampBulbInst.instanceMatrix.needsUpdate = true;
    group.add(lampPoleInst, lampBulbInst);
  }

  const lightPool = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const colors = new Float32Array(lightPool.attributes.position.count * 3);
  colors.set([1, 0.68, 0.29]);
  lightPool.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pools = new THREE.InstancedMesh(lightPool, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
    opacity: 0, depthWrite: false, toneMapped: false,
  }), lampPlacements.length);
  pools.name = 'pju-road-light';
  pools.visible = false;
  lampPlacements.forEach(({ x, z, rotY }, i) => {
    const cx = x + Math.sin(rotY) * 2.7;
    const cz = z + Math.cos(rotY) * 2.7;
    fixtureDummy.position.set(cx, sampler.getTerrainHeight(cx, cz) + 0.49, cz);
    fixtureDummy.rotation.set(0, rotY, 0);
    fixtureDummy.scale.set(8, 1, 5);
    fixtureDummy.updateMatrix();
    pools.setMatrixAt(i, fixtureDummy.matrix);
  });
  group.add(pools);

  const signalBanks = [];
  if (signalPlacements.length > 0) {
    const sigPoleInst = new THREE.InstancedMesh(buildTrafficSignalPoleGeo(), fixturePoleMat, signalPlacements.length);
    sigPoleInst.name = 'streetscape-traffic-signal-poles';
    sigPoleInst.castShadow = false;
    sigPoleInst.receiveShadow = true;
    for (let i = 0; i < signalPlacements.length; i++) {
      const [sx, sz, sRot] = signalPlacements[i];
      const sy = sampler.getTerrainHeight(sx, sz) + 0.22;
      fixtureDummy.position.set(sx, sy, sz);
      fixtureDummy.rotation.set(0, sRot, 0);
      fixtureDummy.scale.set(1, 1, 1);
      fixtureDummy.updateMatrix();
      sigPoleInst.setMatrixAt(i, fixtureDummy.matrix);
    }
    sigPoleInst.instanceMatrix.needsUpdate = true;
    group.add(sigPoleInst);

    for (const firstAxis of [true, false]) {
      const heads = signalPlacements.filter(s => s[3] === firstAxis);
      for (const [phase, y, color] of [['green', 4.32, 0x39ff80], ['amber', 4.82, 0xffb31c], ['red', 5.32, 0xff3217]]) {
        const mat = new THREE.MeshStandardMaterial({ color: 0x141918, emissive: color });
        const lenses = new THREE.InstancedMesh(buildTrafficSignalLensGeo(y), mat, heads.length);
        lenses.name = 'streetscape-traffic-signal-' + phase;
        heads.forEach(([x, z, angle], i) => {
          fixtureDummy.position.set(x, sampler.getTerrainHeight(x, z) + 0.22, z);
          fixtureDummy.rotation.set(0, angle, 0);
          fixtureDummy.updateMatrix();
          lenses.setMatrixAt(i, fixtureDummy.matrix);
        });
        signalBanks.push({ firstAxis, phase, mat });
        group.add(lenses);
      }
    }
  }

  // -------------------------------------------------------------------------
  // 1d. Batched Instanced 3D Indonesian Road Signs (Rambu Lalu Lintas & RPPJ)
  //     Pure 3D procedural meshes mounted strictly on sidewalk verges.
  //     ZERO flat PNG stickers!
  // -------------------------------------------------------------------------
  const signMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.22,
  });
  const stopSignList = [];
  const warningSignList = [];
  const pedSignList = [];
  const rppjSignList = [];

  // Build lightweight clearance checker against all passed roads so ZERO road signs
  // ever stand inside an asphalt carriageway.
  const signCheckRoads = [...(arterialRoads || []), ...(umpRoads || []), ...(bridges || [])]
    .filter((r) => r && !r.underground && r.p?.length >= 4);
  const isClearOfAsphalt = (px, pz, margin = 0.25) => {
    for (let ri = 0; ri < signCheckRoads.length; ri++) {
      const r = signCheckRoads[ri];
      const hw = roadWidth(r) * 0.5 + margin;
      const p = r.p;
      for (let k = 0; k < p.length - 2; k += 2) {
        const x0 = p[k], z0 = p[k + 1], x1 = p[k + 2], z1 = p[k + 3];
        const dx = x1 - x0, dz = z1 - z0;
        const l2 = dx * dx + dz * dz;
        if (!l2) continue;
        const u = clamp(((px - x0) * dx + (pz - z0) * dz) / l2, 0, 1);
        const dist = Math.hypot(px - (x0 + u * dx), pz - (z0 + u * dz));
        if (dist < hw) return false;
      }
    }
    return true;
  };
  const pushSignOnVerge = (list, x, z, rotY) => {
    if (isClearOfAsphalt(x, z)) {
      list.push({ x, z, rotY });
      return;
    }
    // Search outward radially along 8 cardinal/diagonal steps to land strictly on a clear sidewalk verge
    for (const rad of [3.0, 5.5, 8.0, 11.0, 14.5]) {
      for (let aIdx = 0; aIdx < 8; aIdx++) {
        const ang = (aIdx / 8) * Math.PI * 2 + rotY;
        const cx = x + Math.cos(ang) * rad;
        const cz = z + Math.sin(ang) * rad;
        if (isClearOfAsphalt(cx, cz)) {
          list.push({ x: cx, z: cz, rotY });
          return;
        }
      }
    }
  };

  for (const ix of SIGNALIZED_INTERSECTIONS) {
    const [cx, cz] = ix.center;
    if (ix.poles[0]) {
      const [sx, sz, sRot] = ix.poles[0];
      pushSignOnVerge(warningSignList, sx + Math.sin(sRot + Math.PI * 0.5) * 6.5, sz + Math.cos(sRot + Math.PI * 0.5) * 6.5, sRot + Math.PI * 0.5);
    }
    if (ix.poles[1]) {
      const [sx, sz, sRot] = ix.poles[1];
      pushSignOnVerge(stopSignList, sx - Math.sin(sRot + Math.PI * 0.5) * 5.8, sz - Math.cos(sRot + Math.PI * 0.5) * 5.8, sRot + Math.PI * 0.5);
    }
    // Green overhead RPPJ directional guide sign on major arterial approaches
    if (ix.id !== 'a-yani-uin-saizu' && ix.id !== 'pasar-pon-sudirman') {
      const p0 = ix.poles[0];
      if (p0) {
        const [sx, sz, sRot] = p0;
        pushSignOnVerge(rppjSignList, sx + Math.cos(sRot) * 14.0, sz - Math.sin(sRot) * 14.0, sRot);
      } else {
        pushSignOnVerge(rppjSignList, cx + 10, cz + 10, 0);
      }
    }
  }
  // Additional blue pedestrian crossing signs right beside verified crosswalks
  const pedCrossSignAnchors = [
    [-476.5, 96.4, 0],
    [-535.2, 42.0, Math.PI * 0.5],
    [1713.9, -760.2, 0],
    [1821.5, -749.6, 0],
    [1765.0, 385.8, 0],
    [-1309.0, -578.0, Math.PI * 0.5],
    [-1330.2, -479.9, Math.PI * 0.5],
    [-353.8, -898.2, 0],
    [-400.5, -1496.4, Math.PI * 0.5],
    [3902.0, -1188.0, 0],
  ];
  for (const [x, z, rotY] of pedCrossSignAnchors) {
    pushSignOnVerge(pedSignList, x, z, rotY);
  }
  // Add Dukuhwaluh RPPJ approach gantry on Jl. KH Ahmad Dahlan / Simpang Dukuhwaluh verge
  pushSignOnVerge(rppjSignList, 3928.0, -1201.5, 0);

  const mountSignBatch = (name, geo, list) => {
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(geo, signMat, list.length);
    inst.name = name;
    inst.castShadow = false;
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      fixtureDummy.position.set(s.x, sampler.getTerrainHeight(s.x, s.z) + 0.22, s.z);
      fixtureDummy.rotation.set(0, s.rotY, 0);
      fixtureDummy.scale.set(1, 1, 1);
      fixtureDummy.updateMatrix();
      inst.setMatrixAt(i, fixtureDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  };
  mountSignBatch('streetscape-rambu-stop', buildStopSignGeo(), stopSignList);
  mountSignBatch('streetscape-rambu-peringatan', buildWarningSignGeo(), warningSignList);
  mountSignBatch('streetscape-rambu-penyeberangan', buildPedestrianSignGeo(), pedSignList);
  mountSignBatch('streetscape-rambu-rppj', buildOverheadRppjSignGeo(), rppjSignList);
  const signCount = stopSignList.length + warningSignList.length + pedSignList.length + rppjSignList.length;

  function setDuskGlow(nightAmt = 0) {
    const n = Math.max(0, Math.min(1, Number(nightAmt) || 0));
    // Moderate warm PJU bulbs by day (0.58), climbing cleanly above bloom threshold (1.22) at dusk/night (1.68)
    lampBulbMat.emissiveIntensity = 0.58 + n * 1.10;
    pools.visible = n > 0;
    pools.material.opacity = 0.25 * n;
  }

  // -------------------------------------------------------------------------
  // 2. Compile Arterial Road & Rail Polylines (constant-speed arc-length)
  // -------------------------------------------------------------------------
  const PWT_TIMUR_CORRIDOR_RE = /soeharso|suharso|soeparno|bambang\s+suprapto|kombas|overste\s+isdiman|d(?:r|okt(?:o|e)r)\.?\s*angka/i;
  const PWT_BARAT_CORRIDOR_RE = /pemuda|kober|stasiun|setasiun|yos\s+sudarso|patimura|wiriatmaja/i;
  const priorityRoads = [];
  const pwbPriorityRoads = [];
  const roadPolys = [];
  const seenRoadIds = new Set();
  const stationRoads = new Map(arterialRoads.filter((road) => STATION_TURN_DESTINATIONS.has(road.id)).map((road) => [road.id, road]));
  const bridgeRoads = bridges.filter((b) => ['trunk', 'primary', 'secondary'].includes(b.c))
    .map((b) => compilePolyline(b, 18)).filter(Boolean);
  for (const r of arterialRoads || []) {
    if (r?.underground) continue;
    if (r?.id === TUGU_ROUNDABOUT_ID || UNDERPASS_ROAD_IDS.has(r?.id)) continue;
    if (r?.id) {
      if (seenRoadIds.has(r.id)) continue;
      seenRoadIds.add(r.id);
    }
    const poly = compilePolyline(r);
    if (!poly || poly.totalLen < 110) continue;
    poly.heightOffset = koberRoadOffset(r.id, sampler);
    if (stationRoads.has(r.id)) poly.stationExitRoad = r;
    const isEastSudirman = /sudirman|soedirman/i.test(r?.n || '') && poly.pts.some(([x]) => x > 250);
    const isWestSudirman = /sudirman|soedirman/i.test(r?.n || '') && poly.pts.some(([x]) => x < -650);
    if (PWT_TIMUR_CORRIDOR_RE.test(r?.n || '') || isEastSudirman) {
      priorityRoads.push(poly);
    } else if (PWT_BARAT_CORRIDOR_RE.test(r?.n || '') || isWestSudirman) {
      pwbPriorityRoads.push(poly);
    } else {
      roadPolys.push(poly);
    }
  }
  // Prefer longer urban arterial corridors deterministically while NEVER starving Purwokerto Timur or Barat
  priorityRoads.sort((a, b) => b.totalLen - a.totalLen);
  pwbPriorityRoads.sort((a, b) => b.totalLen - a.totalLen);
  roadPolys.sort((a, b) => b.totalLen - a.totalLen);
  const activeRoads = [...priorityRoads, ...pwbPriorityRoads, ...bridgeRoads, ...roadPolys].slice(0, 84);

  const underpassLoops = [
    compilePolyline(UNDERPASS_LOOP_EW, 100),
    compilePolyline(UNDERPASS_LOOP_WE, 100),
  ].filter(Boolean);

  // Stitch active Cirebon-Kroya double-track through-lines FIRST (excluding yard switches
  // so trains glide smoothly through Stasiun Purwokerto AND over Underpass Jenderal Soedirman!)
  const distinctRail = [...new Map(railLines.filter((r) => !r.underground && r.p?.length >= 4)
    .map((r) => [r.id, r])).values()];
  const activeMainlineWays = distinctRail.filter((r) => /cirebon.*kroya/i.test(r.n || ''));
  const mainlinePolys = [];
  for (const rl of joinRailWays(activeMainlineWays)) {
    const poly = compilePolyline(rl, 400);
    if (poly) mainlinePolys.push(poly);
  }
  const railPolys = mainlinePolys.length > 0 ? mainlinePolys : [];
  if (railPolys.length === 0) {
    for (const rl of joinRailWays(distinctRail)) {
      const poly = compilePolyline(rl);
      if (poly && poly.totalLen >= 220) railPolys.push(poly);
    }
  }
  const stationDistance = (poly) => Math.min(...poly.pts.map(([x, z]) => Math.hypot(x + 1377, z + 547)));
  railPolys.sort((a, b) => (stationDistance(a) > 120) - (stationDistance(b) > 120) || b.totalLen - a.totalLen);
  const mainRail = railPolys[0] || null;
  const secondRail = railPolys[1] || null;

  // -------------------------------------------------------------------------
  // 3. Deterministic Vehicle Fleet (Trans Banyumas, Angkot, Cars, KAI Train)
  // -------------------------------------------------------------------------
  const busItems = [];
  const angkotItems = [];
  const carItems = [];

  if (activeRoads.length > 0) {
    const totalRoadVehicles = Math.min(96, Math.max(36, activeRoads.length * 2));
    const carPalette = ['#ebeae2', '#353c44', '#b84239', '#386c9c', '#8b9299', '#d2a644', '#4e7e67'];
    for (let i = 0; i < totalRoadVehicles; i++) {
      const poly = activeRoads[i % activeRoads.length];
      const rec = {
        poly,
        dist0: rng() * poly.totalLen,
        dir: rng() > 0.5 ? 1 : -1,
        laneOff: 1.75,
      };
      if (i % 8 === 0) {
        busItems.push({ ...rec, speedMps: 8.0 + rng() * 3.5 });
      } else if (i % 4 === 0) {
        angkotItems.push({ ...rec, speedMps: 9.5 + rng() * 4.0 });
      } else {
        carItems.push({
          ...rec,
          speedMps: 11.0 + rng() * 5.5,
          color: carPalette[i % carPalette.length],
        });
      }
    }
    // Guarantee lively Trans Banyumas + Angkot + Cars on Purwokerto Timur priority corridors
    // (Jl. Prof. Dr. Soeharso, Jl. Dr. Soeparno, Jl. Jend. Sudirman timur, Jl. Kombas, Jl. Ovis)
    for (let pIdx = 0; pIdx < Math.min(priorityRoads.length, 10); pIdx++) {
      const poly = priorityRoads[pIdx];
      busItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? 1 : -1,
        laneOff: 1.65,
        speedMps: 8.2 + rng() * 2.8,
      });
      angkotItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? -1 : 1,
        laneOff: 1.65,
        speedMps: 9.6 + rng() * 3.2,
      });
      for (let c = 0; c < 2; c++) {
        carItems.push({
          poly,
          dist0: rng() * poly.totalLen,
          dir: c === 0 ? 1 : -1,
          laneOff: 1.65,
          speedMps: 11.2 + rng() * 4.8,
          color: carPalette[(pIdx * 3 + c) % carPalette.length],
        });
      }
    }
    // Guarantee lively Trans Banyumas + Angkot + Cars on Purwokerto Barat priority corridors
    // (Jl. Sudirman Barat, Jl. Yos Sudarso, Jl. Pemuda, Jl. Kober, Jl. Stasiun, Jl. Patimura)
    for (let pIdx = 0; pIdx < Math.min(pwbPriorityRoads.length, 10); pIdx++) {
      const poly = pwbPriorityRoads[pIdx];
      busItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? 1 : -1,
        laneOff: 1.65,
        speedMps: 8.4 + rng() * 2.6,
      });
      angkotItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        dir: pIdx % 2 === 0 ? -1 : 1,
        laneOff: 1.65,
        speedMps: 9.8 + rng() * 3.0,
      });
      for (let c = 0; c < 2; c++) {
        carItems.push({
          poly,
          dist0: rng() * poly.totalLen,
          dir: c === 0 ? 1 : -1,
          laneOff: 1.65,
          speedMps: 11.4 + rng() * 4.6,
          color: carPalette[(pIdx * 5 + c + 1) % carPalette.length],
        });
      }
    }
    const koberSpan = arterialRoads.find((road) => road.id === KOBER_BRIDGE_ID);
    const [south, north] = KOBER_APPROACH_IDS.map((id) => arterialRoads.find((road) => road.id === id));
    if (south && koberSpan && north) {
      const poly = compilePolyline([...compilePolyline(south).pts.slice(1).reverse().flat(), ...koberSpan.p, ...north.p.slice(2, 8)]);
      if (poly) {
        poly.heightOffset = koberRoadOffset(KOBER_BRIDGE_ID, sampler);
        poly.stationExitRoad = { ...south, p: poly.pts.flat() };
        for (const dir of [-1, 1]) {
          carItems.push({ poly, dir, dist0: poly.totalLen * (dir === 1 ? 0.4 : 0.7),
            laneOff: 1.65, speedMps: 8.2, color: dir === 1 ? '#ebeae2' : '#386c9c' });
        }
      }
    }
    // Guarantee two-way left-hand-drive flow on Jalan RA. Wiriatmaja / Jalan Bank (w188867662)
    if (briRoad?.p?.length >= 4) {
      const briVehPoly = compilePolyline(briRoad, 20);
      if (briVehPoly) {
        angkotItems.push({ poly: briVehPoly, dist0: briVehPoly.totalLen * 0.25, dir: 1, laneOff: Math.abs(briRoadLaneOffset(1)), speedMps: 9.2 });
        angkotItems.push({ poly: briVehPoly, dist0: briVehPoly.totalLen * 0.72, dir: -1, laneOff: Math.abs(briRoadLaneOffset(-1)), speedMps: 9.0 });
        for (let c = 0; c < 4; c++) {
          const dir = c % 2 === 0 ? 1 : -1;
          carItems.push({
            poly: briVehPoly,
            dist0: briVehPoly.totalLen * ((c * 0.24 + 0.1) % 1),
            dir,
            laneOff: Math.abs(briRoadLaneOffset(dir)),
            speedMps: 10.6 + c * 0.8,
            color: carPalette[(c * 2) % carPalette.length],
          });
        }
      }
    }
    // Opposite arms meet at the surveyed Dukuhwaluh junction.
    for (const [a, b] of [['w277183434', 'w191344810'], ['w190006397', 'w178418527']]) {
      const incoming = umpRoads.find(r => r.id === a);
      const outgoing = umpRoads.find(r => r.id === b);
      if (!incoming || !outgoing) continue;
      const poly = compilePolyline([...incoming.p, ...outgoing.p.slice(2)]);
      if (!poly) continue;
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          carItems.push({ poly, dir, dist0: (i + 0.5) * poly.totalLen / 5,
            laneOff: 1.7, speedMps: 8, color: carPalette[i] });
        }
      }
    }
    // Continuous one-way vehicles smoothly descending through Underpass Jenderal Soedirman
    for (let uIdx = 0; uIdx < underpassLoops.length; uIdx++) {
      const poly = underpassLoops[uIdx];
      busItems.push({
        poly,
        dist0: poly.totalLen * (0.34 + uIdx * 0.25),
        dir: 1,
        laneOff: 0,
        speedMps: 8.6,
      });
      angkotItems.push({
        poly,
        dist0: poly.totalLen * (0.62 + uIdx * 0.18),
        dir: 1,
        laneOff: 0,
        speedMps: 9.8,
      });
      for (let c = 0; c < 3; c++) {
        carItems.push({
          poly,
          dist0: poly.totalLen * ((c * 0.31 + uIdx * 0.14) % 1),
          dir: 1,
          laneOff: 0,
          speedMps: 11.5 + c * 1.4,
          color: carPalette[(uIdx * 3 + c + 2) % carPalette.length],
        });
      }
    }
  }

  const dummy = new THREE.Object3D();

  connectStationFleet([busItems, angkotItems, carItems], stationRoads, sampler);

  const busInst = busItems.length
    ? new THREE.InstancedMesh(
        buildTransBanyumasBusGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.54, metalness: 0.08 }),
        busItems.length
      )
    : null;
  if (busInst) {
    busInst.name = 'vehicles-trans-banyumas';
    busInst.castShadow = true;
    group.add(busInst);
  }

  const angkotInst = angkotItems.length
    ? new THREE.InstancedMesh(
        buildAngkotGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.56, metalness: 0.08 }),
        angkotItems.length
      )
    : null;
  if (angkotInst) {
    angkotInst.name = 'vehicles-angkot-purwokerto';
    angkotInst.castShadow = true;
    group.add(angkotInst);
  }

  const carInst = carItems.length
    ? new THREE.InstancedMesh(
        buildCarGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.52, metalness: 0.08 }),
        carItems.length
      )
    : null;
  if (carInst) {
    carInst.name = 'vehicles-cars';
    carInst.castShadow = true;
    const tmpCol = new THREE.Color();
    for (let i = 0; i < carItems.length; i++) {
      tmpCol.set(carItems[i].color);
      carInst.setColorAt(i, tmpCol);
    }
    if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
    group.add(carInst);
  }

  // Active 5-car KAI passenger train(s) along the double-track Cirebon-Kroya corridor
  // (up to 2 opposing trains = 10 coaches in 1 InstancedMesh; NEVER on disused rails!)
  const trainCarCount = 5;
  const activeTrainRoutes = [mainRail, secondRail].filter(Boolean);
  const totalTrainCars = activeTrainRoutes.length * trainCarCount;
  const trainInst = totalTrainCars > 0
    ? new THREE.InstancedMesh(
        buildKaiTrainCarGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.50, metalness: 0.10 }),
        totalTrainCars
      )
    : null;
  if (trainInst) {
    trainInst.name = 'vehicles-kai-train';
    trainInst.castShadow = true;
    const tCol = new THREE.Color();
    for (let tIdx = 0; tIdx < activeTrainRoutes.length; tIdx++) {
      for (let i = 0; i < trainCarCount; i++) {
        // Classic KAI orange-red locomotive leading 4 crisp silver-white coaches
        tCol.set(i === 0 ? '#d85a2b' : '#edf1f5');
        trainInst.setColorAt(tIdx * trainCarCount + i, tCol);
      }
    }
    if (trainInst.instanceColor) trainInst.instanceColor.needsUpdate = true;
    group.add(trainInst);
  }

  // -------------------------------------------------------------------------
  // 4. Living Animated Pedestrians (2 Draw Calls: figures + contact shadows)
  //    STRICT RULE: 100% of street pedestrians walk INSIDE raised sidewalks
  //    (|offset| in [roadWidth(r)/2 + 0.45, roadSurfaceWidth(r)/2 - 0.35]),
  //    and plaza/park pedestrians stay strictly inside verified car-free zones.
  // -------------------------------------------------------------------------
  const PED_COLORS = [
    '#f2f2ee', '#2b5486', '#c87d2e', '#2e7d52', '#c74b44',
    '#4e8cc2', '#e8d7b4', '#7a2e42', '#d4a63c', '#3c4552',
  ];
  const allRoadById = new Map();
  for (const r of [...(arterialRoads || []), ...(umpRoads || [])]) {
    if (r?.id && r.p?.length >= 4 && !allRoadById.has(r.id)) allRoadById.set(r.id, r);
  }
  const pedItems = [];
  // 4a. Street-sidewalk pedestrians locked strictly inside raised sidewalk strips
  for (const spec of SIDEWALK_PEDESTRIAN_ROAD_SPECS) {
    const road = allRoadById.get(spec.id);
    if (!road) continue;
    let poly = compilePolyline(road, 15);
    if (!poly) continue;
    if (Number.isFinite(spec.maxDist) && spec.maxDist < poly.totalLen) {
      const clipped = [];
      for (let k = 0; k < poly.pts.length; k++) {
        if (poly.cum[k] <= spec.maxDist) clipped.push(poly.pts[k]);
        else {
          const prev = poly.pts[k - 1];
          const cur = poly.pts[k];
          const seg = poly.cum[k] - poly.cum[k - 1] || 1;
          const f = (spec.maxDist - poly.cum[k - 1]) / seg;
          clipped.push([prev[0] + (cur[0] - prev[0]) * f, prev[1] + (cur[1] - prev[1]) * f]);
          break;
        }
      }
      poly = compilePolyline(clipped, 15);
      if (!poly) continue;
    }
    for (let i = 0; i < spec.count; i++) {
      const jitter = (rng() - 0.5) * 1.8; // clamped to [-1, 1] inside sidewalkLateralOffset
      const lat = sidewalkLateralOffset(road, spec.side, jitter);
      pedItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        speedMps: spec.speedMin + rng() * spec.speedSpan,
        dir: rng() > 0.5 ? 1 : -1,
        lateralOff: lat,
        phase: rng() * Math.PI * 2,
        yLift: 0.24,
        scale: 0.94 + rng() * 0.16,
        color: PED_COLORS[Math.floor(rng() * PED_COLORS.length)],
        roadId: road.id,
        heightOffset: koberRoadOffset(road.id, sampler),
        kind: 'sidewalk',
      });
    }
  }
  // 4b. Verified pedestrian-only civic plaza / park walkways
  for (const rt of PLAZA_PEDESTRIAN_ROUTES) {
    const poly = compilePolyline(rt.pts, 15);
    if (!poly) continue;
    const spread = rt.spread ?? 1.2;
    const speedMin = rt.speedMin ?? 1.05;
    const speedSpan = rt.speedSpan ?? 0.40;
    for (let i = 0; i < rt.count; i++) {
      pedItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        speedMps: speedMin + rng() * speedSpan,
        dir: rng() > 0.5 ? 1 : -1,
        lateralOff: (rng() - 0.5) * spread,
        phase: rng() * Math.PI * 2,
        yLift: rt.yLift,
        scale: 0.94 + rng() * 0.16,
        color: PED_COLORS[Math.floor(rng() * PED_COLORS.length)],
        roadId: null,
        kind: 'plaza',
      });
    }
  }
  // 4c. Bridge pedestrian sidewalks (strictly outside carriageway using sidewalkLateralOffset)
  for (const bridge of bridges) {
    if (!bridge.c) continue;
    const main = ['trunk', 'primary', 'secondary', 'tertiary'].includes(bridge.c);
    const poly = compilePolyline(bridge, 2);
    if (!poly) continue;
    const count = main ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? -1 : 1;
      pedItems.push({
        poly,
        dist0: rng() * poly.totalLen,
        speedMps: 1.05 + rng() * 0.35,
        dir: rng() > 0.5 ? 1 : -1,
        lateralOff: sidewalkLateralOffset(bridge, side, 0),
        phase: rng() * Math.PI * 2,
        yLift: main ? 0.25 : 0.32,
        scale: 0.94 + rng() * 0.16,
        color: PED_COLORS[Math.floor(rng() * PED_COLORS.length)],
        roadId: bridge.id || null,
        kind: 'bridge',
      });
    }
  }

  const pedInst = pedItems.length
    ? new THREE.InstancedMesh(
        buildPedestrianGeo(),
        new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.72 }),
        pedItems.length
      )
    : null;
  const pedShadowGeo = new THREE.CircleGeometry(0.46, 8);
  pedShadowGeo.rotateX(-Math.PI / 2);
  const pedShadowInst = pedItems.length
    ? new THREE.InstancedMesh(
        pedShadowGeo,
        new THREE.MeshBasicMaterial({
          color: '#141918',
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: 0,
          polygonOffsetUnits: -9,
        }),
        pedItems.length
      )
    : null;

  if (pedInst && pedShadowInst) {
    pedInst.name = 'pedestrians-figures';
    pedInst.castShadow = false;
    pedInst.receiveShadow = true;
    pedShadowInst.name = 'pedestrians-shadows';
    const pCol = new THREE.Color();
    for (let i = 0; i < pedItems.length; i++) {
      pCol.set(pedItems[i].color);
      pedInst.setColorAt(i, pCol);
    }
    if (pedInst.instanceColor) pedInst.instanceColor.needsUpdate = true;
    group.add(pedShadowInst);
    group.add(pedInst);
  }

  const VEHICLE_YLIFT = UNDERPASS_LEVELS.vehicleLift;

  const stopLines = [...SIGNAL_STOP_LINES];
  function addStop([x, z, tx, tz, , , len], dir, firstAxis) {
    const setback = len / 2 + 2.1;
    stopLines.push({ x: x - dir * tx * setback, z: z - dir * tz * setback,
      tx: dir * tx, tz: dir * tz, firstAxis });
  }
  for (const [index, dir, axis] of [[2, 1, true], [3, -1, false], [5, 1, true], [6, 1, false],
    [7, -1, true], [8, -1, false], [9, 1, false], [10, 1, true]]) {
    addStop(pwtTimurCrosswalks[index], dir, axis);
  }
  stopLines.push({ x: -528, z: 89, tx: -0.92, tz: -0.39, firstAxis: true });
  addStop(pwtBaratCrosswalks[2], 1, false);
  addStop(pwtBaratCrosswalks[7], -1, true);
  addStop(pwtBaratCrosswalks[8], 1, true);
  for (const { p } of umpRoads) {
    const start = p[0] === 3910 && p[1] === -1194.5;
    if (!start && !(p.at(-2) === 3910 && p.at(-1) === -1194.5)) continue;
    const [x, z] = start ? p.slice(2, 4) : p.slice(-4, -2);
    const angle = Math.atan2(x - 3910, z + 1194.5);
    const tx = -Math.sin(angle), tz = -Math.cos(angle);
    stopLines.push({ x: 3910 - tx * 11.5, z: -1194.5 - tz * 11.5, tx, tz, firstAxis: Math.abs(tx) > Math.abs(tz) });
  }
  const advanceQueues = createSignalQueues([[busItems, 5.8], [angkotItems, 2.5], [carItems, 2.2]], stopLines);

  function placeRoadFleet(inst, items, elapsedSec) {
    if (!inst) return;
    for (let i = 0; i < items.length; i++) {
      const v = items[i];
      const dist = v.distance ?? (v.dist0 + elapsedSec * v.speedMps * v.dir);
      const p = samplePolylineDist(v.poly, dist);
      // Left-hand traffic offset (Indonesia drives on the left!)
      const side = v.dir > 0 ? v.laneOff : -v.laneOff;
      let lx = p.x + Math.cos(p.ang) * side;
      let lz = p.z - Math.sin(p.ang) * side;
      // Defensive clearance so zero vehicles ever clip Tugu Gada Rujak Polo fountain basin
      const tdx = lx - TUGU_CENTER[0];
      const tdz = lz - TUGU_CENTER[1];
      const tDist = Math.hypot(tdx, tdz);
      if (tDist > 1e-4 && tDist < 16.8) {
        lx = TUGU_CENTER[0] + (tdx / tDist) * 16.8;
        lz = TUGU_CENTER[1] + (tdz / tDist) * 16.8;
      }
      const depth = getUnderpassTrenchDepth(lx, lz);
      const y = sampler.getTerrainHeight(lx, lz) - depth + VEHICLE_YLIFT
        + (v.poly.heightOffset?.(p.x, p.z) ?? 0);
      dummy.position.set(lx, y, lz);
      dummy.rotation.set(0, p.ang + (v.dir < 0 ? Math.PI : 0), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  function updatePedestrians(elapsedSec) {
    if (!pedInst || !pedShadowInst) return;
    for (let i = 0; i < pedItems.length; i++) {
      const ped = pedItems[i];
      const dist = ped.dist0 + elapsedSec * ped.speedMps * ped.dir;
      const p = samplePolylineDist(ped.poly, dist);
      const px = p.x + Math.cos(p.ang) * ped.lateralOff;
      const pz = p.z - Math.sin(p.ang) * ped.lateralOff;
      const baseY = sampler.getTerrainHeight(px, pz) + ped.yLift
        + (ped.heightOffset?.(p.x, p.z) ?? 0);
      const bounce = Math.abs(Math.sin(elapsedSec * 7.2 + ped.phase)) * 0.12;
      const sway = Math.sin(elapsedSec * 7.2 + ped.phase) * 0.08;

      dummy.position.set(px, baseY + bounce, pz);
      dummy.rotation.set(0, p.ang + (ped.dir < 0 ? Math.PI : 0), sway);
      dummy.scale.set(ped.scale, ped.scale, ped.scale);
      dummy.updateMatrix();
      pedInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px, baseY + 0.03, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(ped.scale, 1, ped.scale);
      dummy.updateMatrix();
      pedShadowInst.setMatrixAt(i, dummy.matrix);
    }
    pedInst.instanceMatrix.needsUpdate = true;
    pedShadowInst.instanceMatrix.needsUpdate = true;
  }

  function updateVehicles(elapsedSec = 0) {
    const t = Number.isFinite(elapsedSec) ? elapsedSec : 0;
    advanceQueues(t);
    for (const { firstAxis, phase, mat } of signalBanks) {
      mat.emissiveIntensity = signalPhase(t, firstAxis) === phase ? 2 : 0.02;
    }
    placeRoadFleet(busInst, busItems, t);
    placeRoadFleet(angkotInst, angkotItems, t);
    placeRoadFleet(carInst, carItems, t);
    updatePedestrians(t);

    if (trainInst && activeTrainRoutes.length > 0) {
      const carPitch = 18.6;
      for (let tIdx = 0; tIdx < activeTrainRoutes.length; tIdx++) {
        const poly = activeTrainRoutes[tIdx];
        const dir = tIdx === 0 ? 1 : -1;
        // Start Train 0 near Stasiun Purwokerto platforms (~48% along Cirebon-Kroya)
        // and Train 1 approaching Underpass Jenderal Soedirman (~62% along twin track).
        const startFrac = tIdx === 0 ? 0.48 : 0.62;
        const headDist = poly.totalLen * startFrac + t * 14.0 * dir;
        for (let i = 0; i < trainCarCount; i++) {
          const p = samplePolylineDist(poly, headDist - i * carPitch * dir);
          const y = sampler.getTerrainHeight(p.x, p.z) + VEHICLE_YLIFT + 0.06;
          dummy.position.set(p.x, y, p.z);
          dummy.rotation.set(0, p.ang + (dir < 0 ? Math.PI : 0), 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          trainInst.setMatrixAt(tIdx * trainCarCount + i, dummy.matrix);
        }
      }
      trainInst.instanceMatrix.needsUpdate = true;
    }
  }

  // Deterministic frame-0 placement immediately
  updateVehicles(0);

  const vehicleCount = busItems.length + angkotItems.length + carItems.length + totalTrainCars;
  const pedestrianCount = pedItems.length;
  return {
    group,
    updateVehicles,
    setDuskGlow,
    vehicleCount,
    pedestrianCount,
    lampCount: lampPlacements.length,
    signalCount: signalPlacements.length,
    signCount,
    pedestrianItems: pedItems.map((p) => ({
      roadId: p.roadId,
      kind: p.kind,
      lateralOff: p.lateralOff,
      dist0: p.dist0,
      speedMps: p.speedMps,
      dir: p.dir,
    })),
    getSignalCycleState,
  };
}
