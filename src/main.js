import * as THREE from 'three';
import {
  ACTIVE_DISTRICT_SLUGS,
  DEFAULT_VISUAL_MODE,
  ELEVATION_SCALE,
  HARDWARE_PROFILE,
  isDistrictActive,
} from './config.js';
import { createTerrainSampler } from './core/terrain-sampler.js';
import { createEngine } from './engine/renderer.js';
import { createTiltShiftController } from './post/tilt-shift.js';
import { createHud } from './ui/hud.js';
import { createProceduralTextures } from './world/building-kit.js';
import { buildBaseSpineGroup, buildDistrictLayer } from './world/district-builder.js';
import { isUpgradedBriRoad, umpApproaches } from './core/road-profile.js';
import { buildAlunAlunLandmarks, buildPurwokertoTimurLandmarks } from './world/landmarks/alun-alun-landmarks.js';
import { buildPurwokertoBaratLandmarks } from './world/landmarks/purwokerto-barat-landmarks.js';
import { buildOuterLandmarks } from './world/landmarks/outer-landmarks.js';
import { buildPilotStreetscape } from './world/pilot-streetscape.js';
import { buildMiniatureClouds } from './world/clouds-miniature.js';
import { buildTerrainGroup } from './world/terrain-engine.js';
import { buildRiverBridges, buildRiverChannels } from './world/river-channels.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INITIAL_HOUR = 9.75; // 09:45 PAGI crisp short daytime architectural shadows
const PRESET_TAN_HALF_FOV = Math.tan((28 * Math.PI) / 360);

// Stream active v0.1 districts in detailing order (Purwokerto Timur first, Dukuhwaluh last)
const STREAM_ORDER = ACTIVE_DISTRICT_SLUGS;

function makeObliquePreset(target, azimuthDeg, elevDeg, halfH, shadows = true) {
  const dist = Math.max(380, halfH / PRESET_TAN_HALF_FOV);
  const elevRad = (elevDeg * Math.PI) / 180;
  const azRad = (azimuthDeg * Math.PI) / 180;
  const dy = dist * Math.sin(elevRad);
  const horiz = dist * Math.cos(elevRad);
  return {
    pos: [
      target[0] + horiz * Math.sin(azRad),
      target[1] + dy,
      target[2] + horiz * Math.cos(azRad),
    ],
    target,
    halfH,
    shadows,
  };
}

function computeActiveBounds(districts, marginM = 250) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const d of districts) {
    for (const ring of d.boundary || []) {
      for (let i = 0; i < ring.length; i += 2) {
        const x = ring[i];
        const z = ring[i + 1];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    }
  }
  return [minX - marginM, minZ - marginM, maxX + marginM, maxZ + marginM];
}

function clipPolylineToBounds(ptsFlat, bounds) {
  const [minX, minZ, maxX, maxZ] = bounds;
  const inBox = (x, z) => x >= minX && x <= maxX && z >= minZ && z <= maxZ;
  const chunks = [];
  let cur = [];
  const n = Math.floor(ptsFlat.length / 2);
  for (let i = 0; i < n; i++) {
    const x = ptsFlat[i * 2];
    const z = ptsFlat[i * 2 + 1];
    if (inBox(x, z)) {
      cur.push(x, z);
    } else if (cur.length >= 4) {
      chunks.push(cur);
      cur = [];
    } else {
      cur = [];
    }
  }
  if (cur.length >= 4) chunks.push(cur);
  return chunks;
}

function filterActiveWorldIndex(worldIndex) {
  const activeDistricts = (worldIndex.districts || []).filter((d) => isDistrictActive(d.slug));
  const hasDisabled = activeDistricts.length < (worldIndex.districts || []).length;
  if (!hasDisabled) return worldIndex;

  const activeBounds = computeActiveBounds(activeDistricts, 250);
  const [minX, minZ, maxX, maxZ] = activeBounds;
  const spine = worldIndex.spine || {};

  const roads = (spine.roads || []).filter((r) => !r.district || isDistrictActive(r.district));
  const bridges = (spine.bridges || []).filter((b) => !b.district || isDistrictActive(b.district));
  const rails = (spine.rails || []).filter((rl) => !rl.district || isDistrictActive(rl.district));
  const riverAreas = (spine.riverAreas || []).filter((area) => {
    if (!area.r || area.r.length < 6) return false;
    for (let i = 0; i < area.r.length; i += 2) {
      const x = area.r[i];
      const z = area.r[i + 1];
      if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) return true;
    }
    return false;
  });

  const waterways = [];
  for (const wt of spine.waterways || []) {
    if (!wt.p || wt.p.length < 4) continue;
    const clipped = clipPolylineToBounds(wt.p, activeBounds);
    for (const seg of clipped) {
      waterways.push({ ...wt, p: seg });
    }
  }

  return {
    ...worldIndex,
    _activeBounds: activeBounds,
    districts: activeDistricts,
    spine: {
      ...spine,
      roads,
      bridges,
      rails,
      waterways,
      riverAreas,
    },
  };
}

const URBAN_CORE_SLUGS = new Set([
  'purwokerto-timur',
  'purwokerto-barat',
  'purwokerto-utara',
  'purwokerto-selatan',
]);

// Purwokerto Timur & Purwokerto Barat tertiary corridors carrying lively civic/station/commercial traffic
const PWT_TIMUR_PRIORITY_TERTIARY_RE = /soeharso|suharso|soeparno|d(?:r|okt(?:o|e)r)\.?\s*angka/i;
const PWT_BARAT_PRIORITY_TERTIARY_RE = /pemuda|kober|stasiun|patimura|yos\s*sudarso/i;

function computePresetCamera(presetId, sampler) {
  const alunY = sampler.getTerrainHeight(-510, 15);
  const ritaY = sampler.getTerrainHeight(-465, 185);
  const terY = sampler.getTerrainHeight(-202.4, 812.7);
  const staY = sampler.getTerrainHeight(-1368, -535);
  const tuguY = sampler.getTerrainHeight(-1214.5, -22.3);
  const upY = sampler.getTerrainHeight(-1318.3, 186.3);
  const gorY = sampler.getTerrainHeight(1792.3, -898.2);
  const umpY = sampler.getTerrainHeight(4232, -1115);
  const unsoedY = sampler.getTerrainHeight(1244, -2118);

  switch (presetId) {
    case 'alun':
      // 48 deg oblique ortho maquette framing Alun-alun Purwokerto + Masjid Agung + Pendopo Si Panji
      return makeObliquePreset([-510, alunY + 10, 15], 40, 48, 195, true);
    case 'rita':
      // 47 deg NE oblique framing Rita SuperMall north entrance, signage, tower & open rear road
      return makeObliquePreset([-465, ritaY + 14, 185], 148, 47, 115, true);
    case 'dukuhwaluh':
      // 47 deg ESE oblique framing Kampus I UMP, Tower 10 Lantai & Masjid K.H. Ahmad Dahlan
      return makeObliquePreset([4232, umpY + 18, -1123], 62, 47, 140, true);
    case 'unsoed':
      // 46 deg WSW oblique framing Rektorat Unsoed & koridor Jl. HR Bunyamin
      return makeObliquePreset([1226, unsoedY + 6, -2157], -62, 46, 135, true);
    case 'alun-slamet':
      // Looking north over Alun-alun & Pendopo with full Gunung Slamet summit peak framed cleanly in both Ortho & Persp
      return {
        pos: [-220, alunY + 1520, 6200],
        target: [-540, alunY + 1220, -6000],
        halfH: 3044,
        shadows: true,
      };
    case 'teratai':
      // 46 deg SE oblique framing Menara Pandang Teratai (114 m) & Jl. Bung Karno
      return makeObliquePreset([-210, terY + 42, 795], 45, 46, 175, true);
    case 'stasiun':
      // 47 deg SE oblique framing Stasiun Purwokerto, overcapping, solar panels, skybridge & Jl. Pemuda/Kober
      return makeObliquePreset([-1365, staY + 9, -535], 54, 47, 178, true);
    case 'tugu':
      // 46 deg SE oblique framing Tugu Gada Rujak Polo roundabout & Jembatan Kali Banjaran
      return makeObliquePreset([-1192, tuguY + 7, -23], 34, 46, 105, true);
    case 'underpass':
      // 47 deg SE oblique framing Underpass Jenderal Soedirman sunken loop & active railway bridge
      return makeObliquePreset([-1310, upY + 2, 178], 38, 47, 105, true);
    case 'gor':
      // 48 deg SE oblique framing Stadion Gelora Satria + Gerbang Utama Jl. Prof. Dr. Suharso + Sasana Krida Raga
      return makeObliquePreset([1768, gorY + 10, -915], 38, 48, 195, true);
    case 'overview':
    default:
      // Wide oblique 5-region panorama showing all 5 active urban/campus districts + Gunung Slamet north backdrop
      return {
        pos: [3200, 13400, 20000],
        target: [300, 1250, -8800],
        halfH: 7827,
        shadows: false,
      };
  }
}

async function boot() {
  const canvas = document.getElementById('scene-canvas');
  const hudRoot = document.getElementById('hud-root');
  const labelLayer = document.getElementById('label-layer');
  const tiltTop = document.getElementById('tilt-shift-top');
  const tiltBot = document.getElementById('tilt-shift-bottom');
  const rainEl = document.getElementById('rain-overlay');
  const bannerEl = document.getElementById('loading-banner');
  const statusEl = document.getElementById('loading-status');
  const barEl = document.getElementById('loading-bar-fill');

  const setProgress = (pct, msg) => {
    barEl.style.width = `${pct}%`;
    statusEl.textContent = msg;
  };

  const engine = createEngine(canvas);
  const tiltShift = createTiltShiftController(tiltTop, tiltBot, rainEl);
  tiltShift.setMode(DEFAULT_VISUAL_MODE);

  let sampler = null;
  let terrainRig = null;
  let spineRig = null;
  let landmarkRig = null;
  let outerLandmarkRig = null;
  let pwtTimurLandmarkRig = null;
  let pwtBaratLandmarkRig = null;
  let pilotStreetRig = null;
  let cloudRig = null;
  const districtRigs = new Map();
  const districtVisible = new Map();
  let totalBuildings = 0;
  let totalTrees = 0;
  let livePlaying = false;
  let currentPreset = 'alun';
  let lastNightAmt = 0;
  const lastLodTarget = new THREE.Vector3(Number.NaN, Number.NaN, Number.NaN);

  const syncCanvasGrade = () => {
    canvas.classList.toggle(
      'cerah-ilus',
      engine.getVisualMode() === 'ilustrasi' && engine.getWeather() === 'cerah'
    );
  };
  syncCanvasGrade();

  engine.installInspectionHooks(() => sampler);

  setProgress(12, 'Memuat indeks wilayah, DEM Copernicus & tapak landmark...');
  const [worldRes, terrainRes, bespokeRes] = await Promise.all([
    fetch('/data/world-index.json'),
    fetch('/data/terrain-dem.json'),
    fetch('/data/bespoke-shapes.json'),
  ]);
  if (!worldRes.ok || !terrainRes.ok || !bespokeRes.ok) {
    throw new Error('Gagal memuat aset dunia di public/data/');
  }
  const rawWorldIndex = await worldRes.json();
  const worldIndex = filterActiveWorldIndex(rawWorldIndex);
  const terrainData = await terrainRes.json();
  const bespokeShapes = await bespokeRes.json();

  setProgress(24, 'Membangun terrain Copernicus, Gunung Slamet & tekstur prosedural...');
  const maxAniso = engine.getMaxAnisotropy();
  const textures = createProceduralTextures(maxAniso);
  sampler = createTerrainSampler(terrainData, ELEVATION_SCALE);
  const riverRig = buildRiverChannels(worldIndex.spine?.waterways || [], sampler, textures,
    DEFAULT_VISUAL_MODE, worldIndex.spine?.riverAreas || []);
  const bridges = worldIndex.spine?.bridges || [];
  terrainRig = buildTerrainGroup(terrainData, worldIndex, sampler, DEFAULT_VISUAL_MODE, riverRig.cuts, maxAniso);
  engine.scene.add(terrainRig.group);
  engine.scene.add(riverRig.group, buildRiverBridges(bridges, sampler));

  spineRig = buildBaseSpineGroup(worldIndex, sampler, textures, DEFAULT_VISUAL_MODE);
  engine.scene.add(spineRig.group);

  setProgress(34, 'Membangun landmark Tier A (Alun-alun, Rita, Unsoed, UMP)...');
  landmarkRig = buildAlunAlunLandmarks(bespokeShapes, sampler, textures);
  engine.scene.add(landmarkRig.group);

  outerLandmarkRig = buildOuterLandmarks(bespokeShapes, sampler, textures, {
    includeBaturraden: isDistrictActive('baturraden'),
  });
  engine.scene.add(outerLandmarkRig.group);

  // Default hero camera: Alun-alun Purwokerto 48 deg orthographic miniature diorama
  const hero = computePresetCamera('alun', sampler);
  engine.setShadowsEnabled(hero.shadows);
  engine.flyTo(hero.pos, hero.target, 0, hero.halfH);

  cloudRig = buildMiniatureClouds(sampler);
  cloudRig.setWeather(engine.getWeather(), lastNightAmt);
  cloudRig.update(0, engine.getSunDirection(), currentPreset === 'overview', engine.getViewHalfH());
  engine.scene.add(cloudRig.group);

  const updateAllLod = (targetPos) => {
    for (const rig of districtRigs.values()) {
      rig.updateLod(targetPos);
    }
    lastLodTarget.copy(targetPos);
  };

  const applyPresetVisibility = (presetId) => {
    const isMacro = presetId === 'overview';
    tiltShift.setPreset(presetId);
    if (spineRig) {
      spineRig.setBoundariesVisible(isMacro && hud.isBoundariesVisible());
      spineRig.setNetworkVisible(isMacro);
    }
    if (pilotStreetRig) {
      pilotStreetRig.group.visible = !isMacro;
    }
    // Never hide surrounding urban districts in close views (zero empty desert gaps)
    for (const [slug, rig] of districtRigs.entries()) {
      rig.group.visible = districtVisible.get(slug) !== false;
    }
  };

  const applyTimeEffects = (nightAmt) => {
    lastNightAmt = nightAmt;
    for (const rig of districtRigs.values()) rig.setNightGlow(nightAmt);
    if (landmarkRig) landmarkRig.setDuskGlow(nightAmt);
    if (outerLandmarkRig) outerLandmarkRig.setDuskGlow(nightAmt);
    if (pwtTimurLandmarkRig) pwtTimurLandmarkRig.setDuskGlow(nightAmt);
    if (pwtBaratLandmarkRig) pwtBaratLandmarkRig.setDuskGlow(nightAmt);
    if (pilotStreetRig?.setDuskGlow) pilotStreetRig.setDuskGlow(nightAmt);
    if (cloudRig) cloudRig.setWeather(engine.getWeather(), nightAmt);
    syncCanvasGrade();
  };

  const hud = createHud(hudRoot, labelLayer, {
    worldIndex,
    initialMode: DEFAULT_VISUAL_MODE,
    initialHour: INITIAL_HOUR,
    initialProjection: engine.getProjectionMode(),
    onModeChange(mode) {
      const nightAmt = engine.setVisualMode(mode);
      tiltShift.setMode(mode);
      if (terrainRig) terrainRig.applyMode(mode);
      riverRig.applyMode(mode);
      if (spineRig) spineRig.applyMode(mode);
      for (const rig of districtRigs.values()) rig.applyMode(mode);
      applyTimeEffects(nightAmt);
    },
    onProjectionChange(p) {
      engine.setProjection(p);
    },
    onTimeChange(h) {
      applyTimeEffects(engine.setTimeHour(h));
    },
    onLiveToggle(playing) {
      livePlaying = playing;
    },
    onWeatherChange(w) {
      applyTimeEffects(engine.setWeather(w));
      tiltShift.setWeather(w);
    },
    onPresetSelect(presetId) {
      currentPreset = presetId;
      hud.setPresetUi(presetId);
      const p = computePresetCamera(presetId, sampler);
      engine.setShadowsEnabled(p.shadows);
      applyPresetVisibility(presetId);
      updateAllLod(new THREE.Vector3(p.target[0], p.target[1], p.target[2]));
      engine.flyTo(p.pos, p.target, 700, p.halfH);
    },
    onToggleDistrict(slug, visible) {
      districtVisible.set(slug, visible);
      const rig = districtRigs.get(slug);
      if (rig) rig.group.visible = visible;
      if (slug === 'purwokerto-timur' && pwtTimurLandmarkRig) {
        pwtTimurLandmarkRig.group.visible = visible;
      }
      if (slug === 'purwokerto-barat' && pwtBaratLandmarkRig) {
        pwtBaratLandmarkRig.group.visible = visible;
      }
      if (spineRig?.districtBorderGroups?.[slug]) {
        spineRig.districtBorderGroups[slug].visible =
          visible && currentPreset === 'overview' && hud.isBoundariesVisible();
      }
    },
    onToggleLabels() {},
    onToggleBoundaries(visible) {
      if (spineRig) {
        spineRig.setBoundariesVisible(visible && currentPreset === 'overview');
      }
    },
  });

  hud.setProjectionUi(engine.getProjectionMode());
  hud.setPresetUi(currentPreset);
  applyPresetVisibility(currentPreset);

  const startNow = performance.now();
  window.__PURWOKERTOSIM_READY = false;
  window.__PURWOKERTOSIM_API = {
    getMode: () => engine.getVisualMode(),
    setMode: (m) => {
      hud.setModeUi(m);
      const nightAmt = engine.setVisualMode(m);
      tiltShift.setMode(m);
      if (terrainRig) terrainRig.applyMode(m);
      riverRig.applyMode(m);
      if (spineRig) spineRig.applyMode(m);
      for (const rig of districtRigs.values()) rig.applyMode(m);
      applyTimeEffects(nightAmt);
      engine.render();
    },
    setPreset: (id) => {
      currentPreset = id;
      hud.setPresetUi(id);
      const p = computePresetCamera(id, sampler);
      engine.setShadowsEnabled(p.shadows);
      applyPresetVisibility(id);
      engine.flyTo(p.pos, p.target, 0, p.halfH);
      if (cloudRig) {
        cloudRig.update(
          (performance.now() - startNow) * 0.001,
          engine.getSunDirection(),
          currentPreset === 'overview',
          engine.getViewHalfH()
        );
      }
      updateAllLod(engine.getControls().target);
      engine.render();
      hud.updateLabels(engine.getCamera(), sampler, THREE, engine.getControls().target);
    },
    setWeather: (w) => {
      hud.setWeatherUi(w);
      applyTimeEffects(engine.setWeather(w));
      tiltShift.setWeather(w);
      engine.render();
    },
    setTimeHour: (h) => {
      hud.setClockUi(h);
      applyTimeEffects(engine.setTimeHour(h));
      engine.render();
    },
    getProjection: () => engine.getProjectionMode(),
    setProjection: (p) => {
      hud.setProjectionUi(p);
      engine.setProjection(p);
      if (cloudRig) {
        cloudRig.update(
          (performance.now() - startNow) * 0.001,
          engine.getSunDirection(),
          currentPreset === 'overview',
          engine.getViewHalfH()
        );
      }
      engine.render();
    },
    getRendererInfo: () => engine.getRendererInfo(),
    getStats: () => ({
      totalBuildings,
      totalTrees,
      totalVehicles: pilotStreetRig ? pilotStreetRig.vehicleCount : 0,
      totalPedestrians: pilotStreetRig ? pilotStreetRig.pedestrianCount : 0,
      loadedDistricts: [...districtRigs.keys()],
    }),
    getLoadedDistricts: () => [...districtRigs.keys()],
    getWorldInfo: () => ({
      version: worldIndex.version,
      districts: worldIndex.districts.map((d) => ({ slug: d.slug, name: d.name })),
      slametSummit: worldIndex.slametSummit,
    }),
  };

  let lastNow = startNow;
  function animate(now) {
    const dt = (now - lastNow) * 0.001;
    lastNow = now;
    if (livePlaying) {
      let nextH = engine.getTimeHour() + dt * 0.55;
      if (nextH > 21) nextH = 5.5;
      hud.setClockUi(nextH);
      applyTimeEffects(engine.setTimeHour(nextH));
    }
    if (pilotStreetRig && pilotStreetRig.group.visible) {
      pilotStreetRig.updateVehicles((now - startNow) * 0.001);
    }
    if (cloudRig) {
      cloudRig.update(
        (now - startNow) * 0.001,
        engine.getSunDirection(),
        currentPreset === 'overview',
        engine.getViewHalfH()
      );
    }
    engine.update(now);
    const tgt = engine.getControls().target;
    if (
      Number.isNaN(lastLodTarget.x) ||
      tgt.distanceToSquared(lastLodTarget) > 100 * 100
    ) {
      updateAllLod(tgt);
    }
    engine.render();
    hud.updateLabels(engine.getCamera(), sampler, THREE, tgt);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => engine.resize());

  // Build ordered streaming queue (Purwokerto Timur & Barat FIRST)
  const districtBySlug = new Map(worldIndex.districts.map((d) => [d.slug, d]));
  const orderedDistricts = [];
  for (const slug of STREAM_ORDER) {
    const d = districtBySlug.get(slug);
    if (d) {
      orderedDistricts.push(d);
      districtBySlug.delete(slug);
    }
  }
  for (const d of districtBySlug.values()) orderedDistricts.push(d);

  const arterialRoads = [];
  const railLines = [];
  let loadedUrbanCount = 0;

  for (let i = 0; i < orderedDistricts.length; i++) {
    const d = orderedDistricts[i];
    const pct = 38 + Math.round(((i + 1) / orderedDistricts.length) * 58);
    setProgress(pct, `Memuat ${d.name} (${i + 1}/${orderedDistricts.length})...`);

    const res = await fetch(d.file);
    if (!res.ok) continue;
    const rawPayload = await res.json();
    const payload = worldIndex._activeBounds
      ? {
          ...rawPayload,
          waterways: (rawPayload.waterways || []).flatMap((wt) =>
            wt.p && wt.p.length >= 4
              ? clipPolylineToBounds(wt.p, worldIndex._activeBounds).map((seg) => ({ ...wt, p: seg }))
              : []
          ),
        }
      : rawPayload;

    if (d.slug === 'dukuhwaluh') payload.roads = payload.roads.concat(umpApproaches(worldIndex.spine.roads));
    terrainRig.stampDistrictData(payload);
    const rig = buildDistrictLayer(payload, sampler, textures, engine.getVisualMode());
    rig.group.visible = districtVisible.get(d.slug) !== false;
    rig.updateLod(engine.getControls().target);
    engine.scene.add(rig.group);
    districtRigs.set(d.slug, rig);

    if (d.slug === 'purwokerto-timur' && !pwtTimurLandmarkRig) {
      pwtTimurLandmarkRig = buildPurwokertoTimurLandmarks(payload, sampler, textures);
      pwtTimurLandmarkRig.group.visible = districtVisible.get(d.slug) !== false;
      pwtTimurLandmarkRig.setDuskGlow(lastNightAmt);
      engine.scene.add(pwtTimurLandmarkRig.group);
    }
    if (d.slug === 'purwokerto-barat' && !pwtBaratLandmarkRig) {
      pwtBaratLandmarkRig = buildPurwokertoBaratLandmarks(bespokeShapes, payload, sampler, textures);
      pwtBaratLandmarkRig.group.visible = districtVisible.get(d.slug) !== false;
      pwtBaratLandmarkRig.setDuskGlow(lastNightAmt);
      engine.scene.add(pwtBaratLandmarkRig.group);
    }

    totalBuildings += rig.renderedBuildings || 0;
    totalTrees += rig.renderedTrees || 0;
    hud.setDistrictStatus(d.slug, `${(rig.renderedBuildings || 0).toLocaleString('id-ID')} bgn`);

    if (URBAN_CORE_SLUGS.has(d.slug)) {
      if (Array.isArray(payload.roads)) {
        for (const r of payload.roads) {
          if (r.underground) continue;
          const isCoreArterial = r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary';
          const isPwtTimurCorridor =
            d.slug === 'purwokerto-timur' &&
            r.c === 'tertiary' &&
            PWT_TIMUR_PRIORITY_TERTIARY_RE.test(r.n || '');
          const isPwtBaratCorridor =
            d.slug === 'purwokerto-barat' &&
            r.c === 'tertiary' &&
            PWT_BARAT_PRIORITY_TERTIARY_RE.test(r.n || '');
          if (isCoreArterial || isPwtTimurCorridor || isPwtBaratCorridor || isUpgradedBriRoad(r)) {
            arterialRoads.push(r);
          }
        }
      }
      if (Array.isArray(payload.rails)) {
        for (const rl of payload.rails) railLines.push(rl);
      }
      loadedUrbanCount += 1;
      if (loadedUrbanCount === URBAN_CORE_SLUGS.size && !pilotStreetRig) {
        pilotStreetRig = buildPilotStreetscape(arterialRoads, railLines, sampler, bridges, maxAniso);
        pilotStreetRig.group.visible = currentPreset !== 'overview';
        pilotStreetRig.setDuskGlow?.(lastNightAmt);
        engine.scene.add(pilotStreetRig.group);
      }
    }

    await sleep(HARDWARE_PROFILE.progressiveDelayMs);
  }

  // Fallback if fewer than 4 urban districts existed in world-index.json
  if (!pilotStreetRig) {
    pilotStreetRig = buildPilotStreetscape(arterialRoads, railLines, sampler, bridges, maxAniso);
    pilotStreetRig.group.visible = currentPreset !== 'overview';
    pilotStreetRig.setDuskGlow?.(lastNightAmt);
    engine.scene.add(pilotStreetRig.group);
  }

  updateAllLod(engine.getControls().target);
  setProgress(100, 'Siap!');
  await sleep(160);
  bannerEl.classList.add('hidden');
  window.__PURWOKERTOSIM_READY = true;
}

boot().catch((err) => {
  console.error('[PurwokertoSim] Boot failed:', err);
  const statusEl = document.getElementById('loading-status');
  if (statusEl) statusEl.textContent = `Gagal memuat: ${err.message}`;
});
