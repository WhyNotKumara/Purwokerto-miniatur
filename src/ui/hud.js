import { APP_VERSION, DISTRICT_STYLE } from '../config.js';

/**
 * JakSim-style sleek dark-glass HUD for PurwokertoSim v0.1:
 *   - Top-left: PURWOKERTOSIM badge, active zone breadcrumb, target lat/lon
 *   - Top-right: Scale bar & North compass (U -> Gunung Slamet)
 *   - Bottom-left: Clock + time slider + LIVE play, Weather (Cerah/Berawan/Hujan),
 *                  Ortho/Persp toggle, Ilustrasi/Realism toggle, Camera presets,
 *                  and collapsible 6-region layer drawer toggle
 *   - Bottom-right: ODbL / Copernicus / HDX / JakSim MIT attributions
 */

function formatClock(hourFloat) {
  const h = Math.floor(hourFloat);
  const m = Math.round((hourFloat - h) * 60) % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const phase = hourFloat < 6 ? 'SUBUH' : hourFloat < 10.5 ? 'PAGI' : hourFloat < 15 ? 'SIANG' : hourFloat < 18 ? 'SORE' : 'MALAM';
  return { hhmm: `${hh}:${mm}`, phase };
}

export function createHud(rootEl, labelLayerEl, options) {
  const {
    worldIndex,
    initialMode,
    initialHour,
    onModeChange,
    onProjectionChange,
    onTimeChange,
    onLiveToggle,
    onWeatherChange,
    onPresetSelect,
    onToggleDistrict,
    onToggleLabels,
    onToggleBoundaries,
  } = options;

  let labelsVisible = true;
  let boundariesVisible = true;
  let livePlaying = false;
  let projMode = 'persp';
  const statusEls = new Map();

  // Top-left brand bar
  const brand = document.createElement('div');
  brand.className = 'hud-glass hud-brand-bar';
  brand.innerHTML = `
    <div class="brand-badge">PURWOKERTO<span>SIM</span></div>
    <div class="brand-meta">
      <div class="brand-title">Purwokerto · Diorama 3D v${APP_VERSION.slice(0, 3)}</div>
      <div class="brand-sub" id="hud-zone-label">Kawasan Purwokerto Timur › Alun-alun Purwokerto</div>
      <div class="brand-coord" id="hud-coord-label">PUSAT -7.42449°, 109.23011°</div>
    </div>
  `;
  rootEl.appendChild(brand);

  // Top-right scale + compass
  const topRight = document.createElement('div');
  topRight.className = 'hud-glass hud-topright';
  topRight.innerHTML = `
    <div class="scale-box">
      <div class="scale-line"></div>
      <span id="hud-scale-label">100 m</span>
    </div>
    <div class="compass-dial" title="Utara ke Gunung Slamet">U<small>Slamet</small></div>
  `;
  rootEl.appendChild(topRight);

  // Bottom-left compact dock
  const clk0 = formatClock(initialHour);
  const dock = document.createElement('div');
  dock.className = 'hud-glass hud-dock';
  dock.innerHTML = `
    <div class="dock-row">
      <div class="clock-display">
        <span class="clock-time" id="hud-clock">${clk0.hhmm}</span>
        <span class="clock-phase" id="hud-phase">${clk0.phase}</span>
      </div>
      <input type="range" min="5" max="21" step="0.25" value="${initialHour}" class="time-slider" id="hud-time-slider" aria-label="Waktu hari" />
      <button class="pill-btn" id="btn-live" title="Putar waktu otomatis">LIVE</button>
    </div>
    <div class="seg-3">
      <button class="pill-btn active" data-weather="cerah">☀ Cerah</button>
      <button class="pill-btn" data-weather="berawan">☁ Berawan</button>
      <button class="pill-btn" data-weather="hujan">☂ Hujan</button>
    </div>
    <div class="seg-2">
      <button class="pill-btn" id="btn-proj">⬡ Persp</button>
      <button class="pill-btn lime" id="btn-mode">${initialMode === 'ilustrasi' ? '✦ Ilustrasi' : '✦ Realism'}</button>
    </div>
    <div class="preset-strip">
      <button class="pill-btn active" data-preset="alun">Alun-alun</button>
      <button class="pill-btn" data-preset="alun-slamet">+ Slamet</button>
      <button class="pill-btn" data-preset="teratai">Teratai</button>
      <button class="pill-btn" data-preset="stasiun">Stasiun</button>
      <button class="pill-btn" data-preset="gor">GOR</button>
      <button class="pill-btn" data-preset="overview">6 Wilayah</button>
      <button class="pill-btn" id="btn-drawer" title="Daftar lapisan 6 wilayah">☰ Layer</button>
    </div>
  `;
  rootEl.appendChild(dock);

  // Collapsible 6-region drawer
  const drawer = document.createElement('div');
  drawer.className = 'hud-glass drawer-panel';
  drawer.innerHTML = `<div class="drawer-title">Lapisan 6 Wilayah</div><div id="district-list"></div>`;
  const listEl = drawer.querySelector('#district-list');
  for (const d of worldIndex.districts) {
    const st = DISTRICT_STYLE[d.slug] || { border: '#444' };
    const row = document.createElement('div');
    row.className = 'district-row';
    row.innerHTML = `
      <label><input type="checkbox" checked data-district="${d.slug}" /><span class="swatch" style="background:${st.border}"></span><span>${d.name}</span></label>
      <span class="district-meta" data-status="${d.slug}">…</span>
    `;
    const chk = row.querySelector('input');
    chk.addEventListener('change', () => onToggleDistrict(d.slug, chk.checked));
    listEl.appendChild(row);
    statusEls.set(d.slug, row.querySelector('[data-status]'));
  }
  const extraRow = document.createElement('div');
  extraRow.className = 'district-row';
  extraRow.style.marginTop = '6px';
  extraRow.style.paddingTop = '6px';
  extraRow.style.borderTop = '1px solid rgba(255,255,255,0.12)';
  extraRow.innerHTML = `
    <label><input type="checkbox" id="chk-labels" checked /><span>Label</span></label>
    <label><input type="checkbox" id="chk-boundaries" checked /><span>Batas</span></label>
  `;
  drawer.appendChild(extraRow);
  rootEl.appendChild(drawer);

  // Bottom-right attributions
  const attr = document.createElement('div');
  attr.className = 'hud-glass hud-bottomright';
  attr.textContent = '© OpenStreetMap (ODbL) · Copernicus DEM GLO-30 · HDX/BPS (CC BY-IGO) · Ref. JakSim (MIT)';
  rootEl.appendChild(attr);

  // Bindings
  const slider = dock.querySelector('#hud-time-slider');
  const clockEl = dock.querySelector('#hud-clock');
  const phaseEl = dock.querySelector('#hud-phase');
  const setClockUi = (h) => {
    const c = formatClock(h);
    clockEl.textContent = c.hhmm;
    phaseEl.textContent = c.phase;
    slider.value = String(h);
  };
  slider.addEventListener('input', () => {
    const h = parseFloat(slider.value);
    setClockUi(h);
    onTimeChange(h);
  });

  const liveBtn = dock.querySelector('#btn-live');
  liveBtn.addEventListener('click', () => {
    livePlaying = !livePlaying;
    liveBtn.classList.toggle('lime', livePlaying);
    onLiveToggle(livePlaying);
  });

  const weatherBtns = dock.querySelectorAll('[data-weather]');
  weatherBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      weatherBtns.forEach((b) => b.classList.toggle('active', b === btn));
      onWeatherChange(btn.dataset.weather);
    });
  });

  const projBtn = dock.querySelector('#btn-proj');
  projBtn.addEventListener('click', () => {
    projMode = projMode === 'persp' ? 'ortho' : 'persp';
    projBtn.textContent = projMode === 'ortho' ? '⬡ Ortho' : '⬡ Persp';
    projBtn.classList.toggle('active', projMode === 'ortho');
    onProjectionChange(projMode);
  });

  const modeBtn = dock.querySelector('#btn-mode');
  let curMode = initialMode;
  modeBtn.addEventListener('click', () => {
    curMode = curMode === 'ilustrasi' ? 'realism' : 'ilustrasi';
    modeBtn.textContent = curMode === 'ilustrasi' ? '✦ Ilustrasi' : '✦ Realism';
    onModeChange(curMode);
  });

  const presetBtns = dock.querySelectorAll('[data-preset]');
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      presetBtns.forEach((b) => b.classList.toggle('active', b === btn));
      onPresetSelect(btn.dataset.preset);
    });
  });

  dock.querySelector('#btn-drawer').addEventListener('click', () => {
    drawer.classList.toggle('open');
  });

  drawer.querySelector('#chk-labels').addEventListener('change', (e) => {
    labelsVisible = e.target.checked;
    labelLayerEl.style.display = labelsVisible ? 'block' : 'none';
    onToggleLabels(labelsVisible);
  });
  drawer.querySelector('#chk-boundaries').addEventListener('change', (e) => {
    boundariesVisible = e.target.checked;
    onToggleBoundaries(boundariesVisible);
  });

  // Projected 3D Labels (compact Tier A + Gunung Slamet + region names in overview)
  const labelItems = [];
  const addLabel = (text, sub, x, z, yLift, scope, isSlamet = false) => {
    const el = document.createElement('div');
    el.className = isSlamet ? 'map-label slamet' : 'map-label';
    el.innerHTML = `${text}${sub ? `<span class="sub">${sub}</span>` : ''}`;
    labelLayerEl.appendChild(el);
    labelItems.push({ el, x, z, yLift, scope });
  };

  addLabel('Alun-alun Purwokerto', '', -478, 43, 28, 'pilot');
  addLabel('Pendopo Si Panji', '', -474, -129, 26, 'pilot');
  addLabel('Masjid Agung Baitussalam', '', -574, 48, 46, 'pilot');
  addLabel('Rita SuperMall', '', -459, 181, 56, 'pilot');
  addLabel('Menara Teratai', '114 m', -202.4, 812.7, 126, 'pilot');
  addLabel('Stasiun Purwokerto', 'Skybridge', -1361, -560, 28, 'pilot');
  addLabel('GOR Satria', '', 1792.3, -898.2, 30, 'pilot');

  for (const d of worldIndex.districts) {
    addLabel(d.name, `${Math.round(d.elevation.meanM)}m`, d.centroid[0], d.centroid[1], 340, 'macro');
  }
  const sm = worldIndex.slametSummit;
  if (sm) {
    addLabel('▲ Gunung Slamet', `${Math.round(sm.elevationM)} mdpl · Utara`, sm.x, sm.z, 620, 'both', true);
  }

  let activePreset = 'alun';
  const zoneLabelEl = brand.querySelector('#hud-zone-label');
  const coordLabelEl = brand.querySelector('#hud-coord-label');
  const scaleLabelEl = topRight.querySelector('#hud-scale-label');

  const PRESET_META = {
    alun: { label: 'Kawasan Purwokerto Timur › Alun-alun Purwokerto', coord: '-7.42449°, 109.23011°', scale: '100 m' },
    'alun-slamet': { label: 'Alun-alun Purwokerto › Latar Utara Gunung Slamet', coord: '-7.42449° → -7.24147°', scale: '100 m' },
    teratai: { label: 'Jl. Bung Karno › Menara Pandang Teratai (114 m)', coord: '-7.43145°, 109.23261°', scale: '100 m' },
    stasiun: { label: 'Purwokerto Barat › Stasiun Purwokerto & Skybridge', coord: '-7.41913°, 109.22199°', scale: '100 m' },
    gor: { label: 'Purwokerto Timur › GOR Satria Purwokerto', coord: '-7.41598°, 109.25075°', scale: '100 m' },
    overview: { label: 'Ikhtisar 6 Wilayah + Gunung Slamet (Utara)', coord: '-7.42°, 109.23°', scale: '2 km' },
  };

  function setPresetUi(id) {
    activePreset = id;
    const meta = PRESET_META[id] || PRESET_META.alun;
    zoneLabelEl.textContent = meta.label;
    coordLabelEl.textContent = `PUSAT ${meta.coord}`;
    scaleLabelEl.textContent = meta.scale;
    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === id));
  }

  function updateLabels(camera, sampler, THREE) {
    if (!labelsVisible) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = new THREE.Vector3();
    const isMacro = activePreset === 'overview';
    for (const item of labelItems) {
      const showScope = item.scope === 'both' || (isMacro ? item.scope === 'macro' : item.scope === 'pilot');
      if (!showScope) {
        item.el.style.display = 'none';
        continue;
      }
      const y = sampler.getTerrainHeight(item.x, item.z) + item.yLift;
      v.set(item.x, y, item.z).project(camera);
      const visible = v.z > -1 && v.z < 1 && v.x > -0.96 && v.x < 0.96 && v.y > -0.94 && v.y < 0.94;
      if (!visible) {
        item.el.style.display = 'none';
      } else {
        item.el.style.display = 'block';
        item.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
        item.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
      }
    }
  }

  return {
    updateLabels,
    setClockUi,
    setPresetUi,
    setDistrictStatus: (slug, text) => { const el = statusEls.get(slug); if (el) el.textContent = text; },
    setModeUi: (mode) => { curMode = mode; modeBtn.textContent = mode === 'ilustrasi' ? '✦ Ilustrasi' : '✦ Realism'; },
    setWeatherUi: (w) => { weatherBtns.forEach((b) => b.classList.toggle('active', b.dataset.weather === w)); },
    setProjectionUi: (p) => { projMode = p; projBtn.textContent = p === 'ortho' ? '⬡ Ortho' : '⬡ Persp'; projBtn.classList.toggle('active', p === 'ortho'); },
    isBoundariesVisible: () => boundariesVisible,
  };
}
