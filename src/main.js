import * as THREE from 'three';
import { DEFAULT_VISUAL_MODE, ELEVATION_SCALE, HARDWARE_PROFILE } from './config.js';
import { createTerrainSampler } from './core/terrain-sampler.js';
import { createEngine } from './engine/renderer.js';
import { createTiltShiftController } from './post/tilt-shift.js';
import { createHud } from './ui/hud.js';
import { buildPilotBuildingsGroup, createProceduralTextures } from './world/building-kit.js';
import { buildBaseSpineGroup, buildDistrictGroup } from './world/district-builder.js';
import { buildAlunAlunLandmarks } from './world/landmarks/alun-alun-landmarks.js';
import { buildPilotStreetscape } from './world/pilot-streetscape.js';
import { buildTerrainGroup } from './world/terrain-engine.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INITIAL_HOUR = 7.75; // 07:45 PAGI crisp morning architectural shadows

function computePresetCamera(presetId, worldIndex, sampler) {
  const sm = worldIndex.slametSummit;
  const alunY = sampler.getTerrainHeight(-478, 43);
  const terY = sampler.getTerrainHeight(-202.4, 812.7);
  const staY = sampler.getTerrainHeight(-1361, -560);
  const gorY = sampler.getTerrainHeight(1792.3, -898.2);

  switch (presetId) {
    case 'alun':
      // Tight JakSim-style oblique architectural diorama over Alun-alun, Pendopo, Masjid & Rita
      return {
        pos: [120, alunY + 520, 740],
        target: [-490, alunY + 12, 30],
        shadows: true,
      };
    case 'alun-slamet':
      // Looking north over Alun-alun & Pendopo with full Gunung Slamet summit peak framed cleanly!
      return {
        pos: [-360, alunY + 260, 820],
        target: [-620, alunY + 340, -1950],
        shadows: true,
      };
    case 'teratai':
      return {
        pos: [340, terY + 380, 1280],
        target: [-260, terY + 42, 620],
        shadows: true,
      };
    case 'stasiun':
      return {
        pos: [-860, staY + 340, -140],
        target: [-1365, staY + 8, -545],
        shadows: true,
      };
    case 'gor':
      return {
        pos: [2220, gorY + 380, -420],
        target: [1792.3, gorY + 8, -898.2],
        shadows: true,
      };
    case 'overview':
    default:
      return {
        pos: [2400, 11800, 29200],
        target: [-1400, 720, -4800],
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
  let pilotBldgRig = null;
  let pilotStreetRig = null;
  let landmarkRig = null;
  const districtRigs = new Map();
  let livePlaying = false;
  let currentPreset = 'alun';

  engine.installInspectionHooks(() => sampler);

  setProgress(16, 'Memuat indeks wilayah, DEM Copernicus & kawasan Alun-alun...');
  const [worldRes, terrainRes, pilotRes] = await Promise.all([
    fetch('/data/world-index.json'),
    fetch('/data/terrain-dem.json'),
    fetch('/data/pilot-alun-alun.json'),
  ]);
  if (!worldRes.ok || !terrainRes.ok || !pilotRes.ok) {
    throw new Error('Gagal memuat aset dunia di public/data/');
  }
  const worldIndex = await worldRes.json();
  const terrainData = await terrainRes.json();
  const pilotData = await pilotRes.json();

  setProgress(38, 'Membangun terrain Copernicus + Gunung Slamet...');
  sampler = createTerrainSampler(terrainData, ELEVATION_SCALE);
  terrainRig = buildTerrainGroup(terrainData, sampler, DEFAULT_VISUAL_MODE);
  engine.scene.add(terrainRig.group);

  spineRig = buildBaseSpineGroup(worldIndex, sampler, DEFAULT_VISUAL_MODE);
  engine.scene.add(spineRig.group);

  // Pilot high-detail Alun-alun Purwokerto diorama (textures, 9,772 volumetric buildings, trees, marked roads, vehicles, Tier A landmarks)
  setProgress(58, 'Membangun 9.772 bangunan berfasad, pohon & landmark Alun-alun...');
  const textures = createProceduralTextures();
  pilotStreetRig = buildPilotStreetscape(pilotData, sampler, textures);
  engine.scene.add(pilotStreetRig.group);

  pilotBldgRig = buildPilotBuildingsGroup(pilotData, sampler, textures);
  engine.scene.add(pilotBldgRig.group);

  landmarkRig = buildAlunAlunLandmarks(pilotData, sampler, textures);
  engine.scene.add(landmarkRig.group);

  // Default hero camera: Alun-alun Purwokerto oblique miniature diorama
  const hero = computePresetCamera('alun', worldIndex, sampler);
  engine.setShadowsEnabled(hero.shadows);
  engine.flyTo(hero.pos, hero.target, 0);

  // In pilot views, hide coarse macro spine ribbons & district overlays so zero floating bars cover marked pilot streets/rail/Skybridge!
  const applyPresetVisibility = (presetId) => {
    const isMacro = presetId === 'overview';
    if (spineRig) {
      spineRig.setBoundariesVisible(isMacro && hud.isBoundariesVisible());
      spineRig.setNetworkVisible(isMacro);
    }
    if (pilotBldgRig) pilotBldgRig.group.visible = !isMacro;
    if (pilotStreetRig) pilotStreetRig.group.visible = !isMacro;
    for (const [slug, rig] of districtRigs.entries()) {
      const overlapPilot = slug === 'purwokerto-timur' || slug === 'purwokerto-barat' || slug === 'purwokerto-selatan' || slug === 'purwokerto-utara';
      rig.group.visible = isMacro || !overlapPilot;
    }
  };

  const applyTimeEffects = (nightAmt) => {
    if (pilotBldgRig) pilotBldgRig.setNightGlow(nightAmt);
    if (landmarkRig) landmarkRig.setDuskGlow(nightAmt);
  };

  const hud = createHud(hudRoot, labelLayer, {
    worldIndex,
    initialMode: DEFAULT_VISUAL_MODE,
    initialHour: INITIAL_HOUR,
    onModeChange(mode) {
      const nightAmt = engine.setVisualMode(mode);
      tiltShift.setMode(mode);
      if (terrainRig) terrainRig.applyMode(mode);
      if (spineRig) spineRig.applyMode(mode);
      if (pilotBldgRig) pilotBldgRig.applyMode(mode);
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
      const p = computePresetCamera(presetId, worldIndex, sampler);
      engine.setShadowsEnabled(p.shadows);
      applyPresetVisibility(presetId);
      engine.flyTo(p.pos, p.target, 700);
    },
    onToggleDistrict(slug, visible) {
      const rig = districtRigs.get(slug);
      if (rig) rig.group.visible = visible;
      if (spineRig?.districtTintMeshes[slug]) spineRig.districtTintMeshes[slug].visible = visible;
      if (spineRig?.districtBorderGroups[slug]) spineRig.districtBorderGroups[slug].visible = visible;
    },
    onToggleLabels() {},
    onToggleBoundaries(visible) {
      if (spineRig) spineRig.setBoundariesVisible(visible);
    },
  });

  // Hide coarse macro overlays/ribbons in initial pilot view
  if (spineRig) {
    spineRig.setBoundariesVisible(false);
    spineRig.setNetworkVisible(false);
  }

  window.__PURWOKERTOSIM_READY = false;
  window.__PURWOKERTOSIM_API = {
    getMode: () => engine.getVisualMode(),
    setMode: (m) => {
      hud.setModeUi(m);
      const n = engine.setVisualMode(m);
      tiltShift.setMode(m);
      if (pilotBldgRig) pilotBldgRig.applyMode(m);
      applyTimeEffects(n);
    },
    setPreset: (id) => {
      currentPreset = id;
      hud.setPresetUi(id);
      const p = computePresetCamera(id, worldIndex, sampler);
      engine.setShadowsEnabled(p.shadows);
      applyPresetVisibility(id);
      engine.flyTo(p.pos, p.target, 0);
      engine.render();
      hud.updateLabels(engine.getCamera(), sampler, THREE);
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
    setProjection: (p) => {
      hud.setProjectionUi(p);
      engine.setProjection(p);
      engine.render();
    },
    getPilotStats: () => ({
      ...pilotData.counts,
      trees: pilotStreetRig.treeCount,
      vehicles: pilotStreetRig.vehicleCount,
      bespokeCount: pilotData.bespokeIds.length,
    }),
    getLoadedDistricts: () => [...districtRigs.keys()],
    getWorldInfo: () => ({
      version: worldIndex.version,
      districts: worldIndex.districts.map((d) => ({ slug: d.slug, name: d.name })),
      slametSummit: worldIndex.slametSummit,
    }),
  };

  let lastNow = performance.now();
  const startNow = lastNow;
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
    engine.update(now);
    engine.render();
    hud.updateLabels(engine.getCamera(), sampler, THREE);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => engine.resize());

  // Progressively load surrounding 6-region macro layers in background
  for (let i = 0; i < worldIndex.districts.length; i++) {
    const d = worldIndex.districts[i];
    const pct = 64 + Math.round(((i + 1) / worldIndex.districts.length) * 34);
    setProgress(pct, `Memuat konteks ${d.name} (${i + 1}/6)...`);
    const res = await fetch(d.file);
    if (!res.ok) continue;
    const payload = await res.json();
    const rig = buildDistrictGroup(payload, sampler, engine.getVisualMode());
    const overlapPilot = d.slug === 'purwokerto-timur' || d.slug === 'purwokerto-barat' || d.slug === 'purwokerto-selatan' || d.slug === 'purwokerto-utara';
    rig.group.visible = currentPreset === 'overview' || !overlapPilot;
    engine.scene.add(rig.group);
    districtRigs.set(d.slug, rig);
    hud.setDistrictStatus(d.slug, `${rig.renderedBuildings} bgn`);
    await sleep(HARDWARE_PROFILE.progressiveDelayMs);
  }

  setProgress(100, 'Siap!');
  await sleep(180);
  bannerEl.classList.add('hidden');
  window.__PURWOKERTOSIM_READY = true;
}

boot().catch((err) => {
  console.error('[PurwokertoSim] Boot failed:', err);
  const statusEl = document.getElementById('loading-status');
  if (statusEl) statusEl.textContent = `Gagal memuat: ${err.message}`;
});
