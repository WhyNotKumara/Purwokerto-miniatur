import * as THREE from 'three';
import { DEFAULT_VISUAL_MODE, ELEVATION_SCALE, HARDWARE_PROFILE } from './config.js';
import { createTerrainSampler } from './core/terrain-sampler.js';
import { createEngine } from './engine/renderer.js';
import { createTiltShiftController } from './post/tilt-shift.js';
import { createHud } from './ui/hud.js';
import { buildBaseSpineGroup, buildDistrictGroup } from './world/district-builder.js';
import { buildTerrainGroup } from './world/terrain-engine.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function computePresetCamera(presetId, worldIndex, sampler) {
  const bySlug = Object.fromEntries(worldIndex.districts.map((d) => [d.slug, d]));
  const sm = worldIndex.slametSummit;
  const pwt = bySlug['purwokerto-timur'] || worldIndex.districts[0];
  const dkw = bySlug.dukuhwaluh || pwt;
  const btr = bySlug.baturraden || pwt;

  const urbanY = sampler.getTerrainHeight(0, 0);
  const btrY = sampler.getTerrainHeight(btr.centroid[0], btr.centroid[1]);
  const dkwY = sampler.getTerrainHeight(dkw.centroid[0], dkw.centroid[1]);
  const smY = sampler.getTerrainHeight(sm.x, sm.z);

  switch (presetId) {
    case 'pusat':
      return {
        pos: [-2600, urbanY + 6200, 9400],
        target: [-900, urbanY + 80, 100],
      };
    case 'dukuhwaluh':
      return {
        pos: [dkw.centroid[0] + 2400, dkwY + 3400, dkw.centroid[1] + 5200],
        target: [dkw.centroid[0], dkwY + 60, dkw.centroid[1]],
      };
    case 'baturraden':
      return {
        pos: [btr.centroid[0] + 5200, btrY + 5600, btr.centroid[1] + 10800],
        target: [btr.centroid[0], btrY + 650, btr.centroid[1] - 2600],
      };
    case 'slamet':
      return {
        pos: [sm.x + 8800, smY + 2600, sm.z + 18500],
        target: [sm.x, smY * 0.58, sm.z + 1200],
      };
    case 'overview':
    default:
      // Hero view from S-SE looking N-NW: all 6 regions across the diorama plinth
      // with Baturraden climbing continuously into Gunung Slamet peak in the north!
      // Target shifted slightly west (-1600) so the diorama sits cleanly right of the HUD panel.
      return {
        pos: [2400, 11800, 29200],
        target: [-1400, 720, -4800],
      };
  }
}

async function boot() {
  const canvas = document.getElementById('scene-canvas');
  const hudRoot = document.getElementById('hud-root');
  const labelLayer = document.getElementById('label-layer');
  const tiltEl = document.getElementById('tilt-shift-overlay');
  const bannerEl = document.getElementById('loading-banner');
  const statusEl = document.getElementById('loading-status');
  const barEl = document.getElementById('loading-bar-fill');

  const setProgress = (pct, msg) => {
    barEl.style.width = `${pct}%`;
    statusEl.textContent = msg;
  };

  const engine = createEngine(canvas);
  const tiltShift = createTiltShiftController(tiltEl);
  tiltShift.setMode(DEFAULT_VISUAL_MODE);

  let sampler = null;
  let terrainRig = null;
  let spineRig = null;
  const districtRigs = new Map();

  engine.installInspectionHooks(() => sampler);

  setProgress(18, 'Memuat indeks 6 wilayah & elevasi Copernicus...');
  const [worldRes, terrainRes] = await Promise.all([
    fetch('/data/world-index.json'),
    fetch('/data/terrain-dem.json'),
  ]);
  if (!worldRes.ok || !terrainRes.ok) {
    throw new Error('Gagal memuat public/data/world-index.json atau terrain-dem.json');
  }
  const worldIndex = await worldRes.json();
  const terrainData = await terrainRes.json();

  setProgress(40, 'Membangun terrain Copernicus + Gunung Slamet...');
  sampler = createTerrainSampler(terrainData, ELEVATION_SCALE);
  terrainRig = buildTerrainGroup(terrainData, sampler, DEFAULT_VISUAL_MODE);
  engine.scene.add(terrainRig.group);

  spineRig = buildBaseSpineGroup(worldIndex, sampler, DEFAULT_VISUAL_MODE);
  engine.scene.add(spineRig.group);

  // Set default hero overview framing all 6 regions + Gunung Slamet backdrop
  const hero = computePresetCamera('overview', worldIndex, sampler);
  engine.flyTo(hero.pos, hero.target, 0);

  const hud = createHud(hudRoot, labelLayer, {
    worldIndex,
    initialMode: DEFAULT_VISUAL_MODE,
    onModeChange(mode) {
      engine.setVisualMode(mode);
      tiltShift.setMode(mode);
      if (terrainRig) terrainRig.applyMode(mode);
      if (spineRig) spineRig.applyMode(mode);
      for (const rig of districtRigs.values()) rig.applyMode(mode);
    },
    onPresetSelect(presetId) {
      const p = computePresetCamera(presetId, worldIndex, sampler);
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

  // Expose lightweight runtime state for Playwright / debug inspection
  window.__PURWOKERTOSIM_READY = false;
  window.__PURWOKERTOSIM_API = {
    getMode: () => engine.getVisualMode(),
    setMode: (m) => {
      hud.setModeUi(m);
      engine.setVisualMode(m);
      tiltShift.setMode(m);
      if (terrainRig) terrainRig.applyMode(m);
      if (spineRig) spineRig.applyMode(m);
      for (const rig of districtRigs.values()) rig.applyMode(m);
    },
    setPreset: (id) => {
      const p = computePresetCamera(id, worldIndex, sampler);
      engine.flyTo(p.pos, p.target, 0);
      engine.render();
      hud.updateLabels(engine.camera, sampler, THREE);
    },
    getLoadedDistricts: () => [...districtRigs.keys()],
    getWorldInfo: () => ({
      version: worldIndex.version,
      districts: worldIndex.districts.map((d) => ({ slug: d.slug, name: d.name, counts: d.counts })),
      slametSummit: worldIndex.slametSummit,
    }),
  };

  // Start render loop immediately so Frame-1 base map is visible while districts stream in
  let running = true;
  function animate(now) {
    if (!running) return;
    engine.update(now);
    engine.render();
    hud.updateLabels(engine.camera, sampler, THREE);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  window.addEventListener('resize', () => engine.resize());

  // Progressively load each district one by one (Vivobook Go 14 friendly)
  let totalBldgs = 0;
  let totalTrees = 0;
  const distCount = worldIndex.districts.length;
  for (let i = 0; i < distCount; i++) {
    const d = worldIndex.districts[i];
    const pct = 45 + Math.round(((i + 1) / distCount) * 52);
    setProgress(pct, `Memuat ${d.name} (${i + 1}/${distCount})...`);
    hud.setDistrictStatus(d.slug, 'memuat');
    const res = await fetch(d.file);
    if (!res.ok) {
      hud.setDistrictStatus(d.slug, 'gagal');
      continue;
    }
    const payload = await res.json();
    const rig = buildDistrictGroup(payload, sampler, engine.getVisualMode());
    engine.scene.add(rig.group);
    districtRigs.set(d.slug, rig);
    totalBldgs += rig.renderedBuildings;
    totalTrees += rig.renderedTrees;
    hud.setDistrictStatus(d.slug, `${rig.renderedBuildings} bgn`);
    hud.setStatsText(`${districtRigs.size}/6 wilayah · ${totalBldgs.toLocaleString('id-ID')} bangunan OSM · ${totalTrees.toLocaleString('id-ID')} pohon`);
    await sleep(HARDWARE_PROFILE.progressiveDelayMs);
  }

  setProgress(100, 'Siap!');
  await sleep(220);
  bannerEl.classList.add('hidden');
  window.__PURWOKERTOSIM_READY = true;
}

boot().catch((err) => {
  console.error('[PurwokertoSim] Boot failed:', err);
  const statusEl = document.getElementById('loading-status');
  if (statusEl) statusEl.textContent = `Gagal memuat: ${err.message}`;
});
