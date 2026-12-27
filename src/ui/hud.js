import { APP_VERSION, DISTRICT_STYLE, isDistrictActive } from '../config.js';

/**
 * Refined floating diorama HUD for PurwokertoSim v0.1:
 *   - Top-left: Floating PURWOKERTOSIM emblem pill + crisp breadcrumb & coordinates
 *   - Top-right: Floating minimalist scale bar (SKALA) & circular North compass (U · Slamet)
 *   - Bottom-left: Compact dark-glass control dock (clock + time slider + LIVE + collapse,
 *                  Weather Cerah/Berawan/Hujan, Ortho/Persp & Ilustrasi/Realism toggles,
 *                  compact camera presets, collapsible active-region layer drawer)
 *   - Bottom-right: Unobtrusive floating ODbL / Copernicus / HDX / MIT attributions
 *   - Crisp collision-rejected 3D HTML landmark pills with HUD exclusion zones
 */

function formatClock(hourFloat) {
  const h = Math.floor(hourFloat);
  const m = Math.round((hourFloat - h) * 60) % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const phase =
    hourFloat < 6
      ? 'SUBUH'
      : hourFloat < 10.5
        ? 'PAGI'
        : hourFloat < 15
          ? 'SIANG'
          : hourFloat < 18
            ? 'SORE'
            : 'MALAM';
  return { hhmm: `${hh}:${mm}`, phase };
}

const PRESET_META = Object.freeze({
  alun: {
    label: 'Purwokerto Timur › Alun-alun Purwokerto',
    coord: '-7.42449°, 109.23011°',
    scale: '100 m',
  },
  rita: {
    label: 'Jl. Jend. Soedirman › Rita SuperMall Purwokerto',
    coord: '-7.42549°, 109.23041°',
    scale: '100 m',
  },
  teratai: {
    label: 'Jl. Bung Karno › Menara Pandang Teratai (114 m)',
    coord: '-7.43145°, 109.23261°',
    scale: '100 m',
  },
  stasiun: {
    label: 'Purwokerto Barat › Stasiun Purwokerto & Skybridge',
    coord: '-7.41913°, 109.22199°',
    scale: '100 m',
  },
  tugu: {
    label: 'Purwokerto Barat › Tugu Gada Rujak Polo & Kali Banjaran',
    coord: '-7.42392°, 109.22332°',
    scale: '100 m',
  },
  underpass: {
    label: 'Purwokerto Barat › Underpass Jenderal Soedirman',
    coord: '-7.42581°, 109.22238°',
    scale: '100 m',
  },
  gor: {
    label: 'Purwokerto Timur › GOR Satria Purwokerto',
    coord: '-7.41598°, 109.25075°',
    scale: '100 m',
  },
  dukuhwaluh: {
    label: 'Dukuhwaluh › Kampus I UMP & Tower 10 Lantai',
    coord: '-7.41402°, 109.27278°',
    scale: '100 m',
  },
  unsoed: {
    label: 'Purwokerto Utara › Unsoed Grendeng',
    coord: '-7.40477°, 109.24554°',
    scale: '100 m',
  },
  'alun-slamet': {
    label: 'Alun-alun Purwokerto › Latar Utara Gunung Slamet',
    coord: '-7.42449° → -7.24147°',
    scale: '200 m',
  },
  overview: {
    label: 'Ikhtisar 5 Wilayah + Gunung Slamet (Utara)',
    coord: '-7.42°, 109.23°',
    scale: '2 km',
  },
});

const CLOSE_LABEL_MAX_DIST = 1750;
const LABEL_MARGIN_X = 7;
const LABEL_MARGIN_Y = 6;

export function createHud(rootEl, labelLayerEl, options) {
  const {
    worldIndex,
    initialMode = 'ilustrasi',
    initialHour = 9.75,
    initialProjection = 'ortho',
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

  const activeDistricts = (worldIndex.districts || []).filter((d) => isDistrictActive(d.slug));
  const activeCount = activeDistricts.length;
  const baturradenActive = isDistrictActive('baturraden');

  let labelsVisible = true;
  let boundariesVisible = true;
  let livePlaying = false;
  let dockCollapsed = false;
  let projMode = initialProjection === 'persp' ? 'persp' : 'ortho';
  let curMode = initialMode === 'realism' ? 'realism' : 'ilustrasi';
  const statusEls = new Map();

  // Top-left floating emblem pill + transparent breadcrumb & coordinates
  const brand = document.createElement('div');
  brand.className = 'hud-brand-bar';
  brand.innerHTML = `
    <div class="brand-badge" aria-label="PurwokertoSim">
      <svg class="brand-emblem" viewBox="0 0 20 16" aria-hidden="true">
        <path d="M1.5 14L7.1 5.4L10.3 9.6L13.1 2.2L18.5 14H1.5Z" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>
        <path d="M11.6 6.2L13.1 2.2L14.6 6.2Z" fill="#c4f552"/>
      </svg>
      <span class="brand-word">PURWOKERTO <em>SIM</em></span>
    </div>
    <div class="brand-meta">
      <div class="brand-title">Purwokerto · Diorama 3D v${APP_VERSION.slice(0, 3)}</div>
      <div class="brand-row">
        <span class="brand-kicker">KAWASAN</span>
        <span class="brand-sub" id="hud-zone-label">${PRESET_META.alun.label}</span>
      </div>
      <div class="brand-row">
        <span class="brand-kicker">PUSAT</span>
        <span class="brand-coord" id="hud-coord-label">${PRESET_META.alun.coord}</span>
      </div>
    </div>
  `;
  rootEl.appendChild(brand);

  // Top-right floating minimalist scale bar + circular north compass (U · Slamet)
  const topRight = document.createElement('div');
  topRight.className = 'hud-topright';
  topRight.innerHTML = `
    <div class="scale-box">
      <span class="scale-kicker">SKALA</span>
      <div class="scale-line"></div>
      <span class="scale-value" id="hud-scale-label">${PRESET_META.alun.scale}</span>
    </div>
    <div class="compass-wrap" title="Utara ke Gunung Slamet">
      <div class="compass-dial" aria-hidden="true">
        <svg class="compass-needle" viewBox="0 0 24 24">
          <polygon points="12,3 14.8,12 12,10.2 9.2,12" fill="#c4f552"/>
          <polygon points="12,21 14.8,12 12,13.8 9.2,12" fill="rgba(255,255,255,0.45)"/>
          <circle cx="12" cy="12" r="1.4" fill="#f4f7f5"/>
        </svg>
      </div>
      <span class="compass-caption"><em>U</em> · Slamet</span>
    </div>
  `;
  rootEl.appendChild(topRight);

  // Bottom-left sleek dark-glass control dock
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
      <button class="pill-btn live-btn" id="btn-live" title="Putar waktu otomatis">LIVE</button>
      <button class="pill-btn collapse-btn" id="btn-dock-collapse" title="Lipat / buka daftar preset" aria-expanded="true" aria-label="Lipat preset">▾</button>
    </div>
    <div class="seg-3">
      <button class="pill-btn active" data-weather="cerah">☀ Cerah</button>
      <button class="pill-btn" data-weather="berawan">☁ Berawan</button>
      <button class="pill-btn" data-weather="hujan">☂ Hujan</button>
    </div>
    <div class="seg-2">
      <button class="pill-btn${projMode === 'ortho' ? ' active' : ''}" id="btn-proj" aria-pressed="${projMode === 'ortho'}">${projMode === 'ortho' ? '⬡ Ortho' : '⬡ Persp'}</button>
      <button class="pill-btn${curMode === 'ilustrasi' ? ' mode-ilus' : ' active'}" id="btn-mode" aria-pressed="${curMode === 'ilustrasi'}">${curMode === 'ilustrasi' ? '✦ Ilustrasi' : '✦ Realism'}</button>
    </div>
    <div class="dock-collapsible" id="hud-dock-presets">
      <div class="preset-strip">
        <button class="pill-btn active" data-preset="alun">Alun-alun</button>
        <button class="pill-btn" data-preset="rita">Rita Mall</button>
        <button class="pill-btn" data-preset="teratai">Teratai</button>
        <button class="pill-btn" data-preset="stasiun">Stasiun</button>
        <button class="pill-btn" data-preset="tugu">Tugu</button>
        <button class="pill-btn" data-preset="gor">GOR</button>
        <button class="pill-btn" data-preset="dukuhwaluh">UMP</button>
        <button class="pill-btn" data-preset="unsoed">Unsoed</button>
        ${baturradenActive ? '<button class="pill-btn" data-preset="baturraden">Baturraden</button>' : ''}
        <button class="pill-btn" data-preset="alun-slamet">+ Slamet</button>
        <button class="pill-btn" data-preset="overview">${activeCount} Wilayah</button>
        <button class="pill-btn" id="btn-drawer" title="Daftar lapisan ${activeCount} wilayah">☰ Layer</button>
      </div>
    </div>
  `;
  rootEl.appendChild(dock);

  // Collapsible active-region layer drawer
  const drawer = document.createElement('div');
  drawer.className = 'hud-glass drawer-panel';
  drawer.innerHTML = `<div class="drawer-title">Lapisan ${activeCount} Wilayah</div><div id="district-list"></div>`;
  const listEl = drawer.querySelector('#district-list');
  for (const d of activeDistricts) {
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
  extraRow.className = 'district-row drawer-footer';
  extraRow.innerHTML = `
    <label><input type="checkbox" id="chk-labels" checked /><span>Label</span></label>
    <label><input type="checkbox" id="chk-boundaries" checked /><span>Batas</span></label>
  `;
  drawer.appendChild(extraRow);
  rootEl.appendChild(drawer);

  // Bottom-right subtle floating attribution
  const attr = document.createElement('div');
  attr.className = 'hud-bottomright';
  attr.textContent =
    '© OpenStreetMap & Overture Maps Foundation (ODbL) · Copernicus DEM GLO-30 · HDX/BPS (CC BY-IGO) · Ref. JakSim (MIT)';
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

  const collapseBtn = dock.querySelector('#btn-dock-collapse');
  const presetWrap = dock.querySelector('#hud-dock-presets');
  collapseBtn.addEventListener('click', () => {
    dockCollapsed = !dockCollapsed;
    presetWrap.classList.toggle('collapsed', dockCollapsed);
    collapseBtn.textContent = dockCollapsed ? '▴' : '▾';
    collapseBtn.setAttribute('aria-expanded', String(!dockCollapsed));
  });

  const weatherBtns = dock.querySelectorAll('[data-weather]');
  weatherBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      weatherBtns.forEach((b) => b.classList.toggle('active', b === btn));
      onWeatherChange(btn.dataset.weather);
    });
  });

  const projBtn = dock.querySelector('#btn-proj');
  const syncProjUi = () => {
    projBtn.textContent = projMode === 'ortho' ? '⬡ Ortho' : '⬡ Persp';
    projBtn.classList.toggle('active', projMode === 'ortho');
    projBtn.setAttribute('aria-pressed', String(projMode === 'ortho'));
  };
  projBtn.addEventListener('click', () => {
    projMode = projMode === 'ortho' ? 'persp' : 'ortho';
    syncProjUi();
    onProjectionChange(projMode);
  });

  const modeBtn = dock.querySelector('#btn-mode');
  const syncModeUi = () => {
    modeBtn.textContent = curMode === 'ilustrasi' ? '✦ Ilustrasi' : '✦ Realism';
    modeBtn.classList.toggle('mode-ilus', curMode === 'ilustrasi');
    modeBtn.classList.toggle('active', curMode !== 'ilustrasi');
    modeBtn.setAttribute('aria-pressed', String(curMode === 'ilustrasi'));
  };
  modeBtn.addEventListener('click', () => {
    curMode = curMode === 'ilustrasi' ? 'realism' : 'ilustrasi';
    syncModeUi();
    onModeChange(curMode);
  });

  const presetBtns = dock.querySelectorAll('[data-preset]');
  const zoneLabelEl = brand.querySelector('#hud-zone-label');
  const coordLabelEl = brand.querySelector('#hud-coord-label');
  const scaleLabelEl = topRight.querySelector('#hud-scale-label');
  let activePreset = 'alun';

  function setPresetUi(id) {
    activePreset = PRESET_META[id] ? id : 'alun';
    const meta = PRESET_META[activePreset];
    zoneLabelEl.textContent =
      activePreset === 'overview'
        ? `Ikhtisar ${activeCount} Wilayah + Gunung Slamet (Utara)`
        : meta.label;
    coordLabelEl.textContent = meta.coord;
    scaleLabelEl.textContent = meta.scale;
    presetBtns.forEach((b) => b.classList.toggle('active', b.dataset.preset === activePreset));
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.preset;
      setPresetUi(id);
      onPresetSelect(id);
    });
  });

  const drawerBtn = dock.querySelector('#btn-drawer');
  drawerBtn.addEventListener('click', () => {
    const isOpen = drawer.classList.toggle('open');
    drawerBtn.classList.toggle('lime', isOpen);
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

  // Projected 3D HTML landmark pills with priority & 2D screen-space AABB collision rejection
  const labelItems = [];
  const addLabel = (
    text,
    sub,
    x,
    z,
    yLift,
    scope,
    { isSlamet = false, basePriority = 80, primaryFor = null } = {}
  ) => {
    const el = document.createElement('div');
    el.className = isSlamet ? 'map-label slamet' : 'map-label';
    el.innerHTML = `${text}${sub ? `<span class="sub">${sub}</span>` : ''}`;
    el.style.display = 'none';
    labelLayerEl.appendChild(el);
    const estWidth = Math.ceil(
      (text.length + (sub ? sub.length + 1 : 0)) * (isSlamet ? 6.4 : 5.9) + (isSlamet ? 22 : 18)
    );
    const estHeight = isSlamet ? 22 : 20;
    labelItems.push({
      el,
      x,
      z,
      yLift,
      scope,
      isSlamet,
      basePriority,
      primaryFor,
      estWidth,
      estHeight,
      order: labelItems.length,
    });
  };

  // Tier A & verified landmarks
  addLabel('Alun-alun Purwokerto', '', -478.1, 43, 28, 'pilot', {
    basePriority: 84,
    primaryFor: 'alun',
  });
  addLabel('Pendopo Si Panji', '', -474, -129, 28, 'pilot', { basePriority: 80 });
  addLabel('Makam Ragasemangsang', '', -350.8, -14.4, 4.5, 'pilot', { basePriority: 83, primaryFor: 'alun' });
  addLabel('Masjid Agung Baitussalam', '', -574, 48, 46, 'pilot', { basePriority: 82 });
  addLabel('Rita SuperMall', '', -465, 185, 36, 'pilot', {
    basePriority: 82,
    primaryFor: 'rita',
  });
  addLabel('Menara Teratai', '114 m', -202.4, 812.7, 124, 'pilot', {
    basePriority: 82,
    primaryFor: 'teratai',
  });
  addLabel('Stasiun Purwokerto', 'Skybridge', -1361, -560, 30, 'pilot', {
    basePriority: 82,
    primaryFor: 'stasiun',
  });
  addLabel('Tugu Gada Rujak Polo', '', -1214.5, -22.3, 22, 'pilot', {
    basePriority: 82,
    primaryFor: 'tugu',
  });
  addLabel('Jembatan Kali Banjaran', '', -1123.0, -25.4, 16, 'pilot', {
    basePriority: 78,
  });
  addLabel('Underpass Jend. Soedirman', '', -1318.3, 186.3, 18, 'pilot', {
    basePriority: 81,
    primaryFor: 'underpass',
  });
  addLabel('GOR Satria', '', 1792.3, -898.2, 30, 'pilot', {
    basePriority: 80,
    primaryFor: 'gor',
  });
  addLabel('UMP Tower', 'A.R. Fachruddin', 4232, -1115, 58, 'pilot', {
    basePriority: 82,
    primaryFor: 'dukuhwaluh',
  });
  addLabel('Gerbang Utama UMP', '', 4127.8, -1357.6, 13, 'pilot', { basePriority: 77 });
  addLabel('Kantor Pusat UMP', '', 4119, -1297, 19, 'pilot', { basePriority: 75 });
  addLabel('Gedung Serbaguna', '', 4209.4, -1284.8, 17, 'pilot', { basePriority: 75 });
  addLabel('Gedung Prof. Baedhowi', '', 4230.8, -1161.7, 18, 'pilot', { basePriority: 76 });
  addLabel('Auditorium Ukhuwah Islamiyah', '', 4421, -1145, 18, 'pilot', { basePriority: 77 });
  addLabel('Rektorat Unsoed', '', 1244.2, -2117.6, 22, 'pilot', {
    basePriority: 82,
    primaryFor: 'unsoed',
  });
  addLabel('Gerbang Unsoed', '', 1208.3, -2149.9, 14, 'pilot', { basePriority: 81, primaryFor: 'unsoed' });
  addLabel('Graha Widyatama', '', 1280, -2537.1, 25, 'pilot', { basePriority: 78 });
  addLabel('Stadion Gelora Soesilo Soedarman', '', 1857, -1760, 7, 'pilot', { basePriority: 76 });
  addLabel('Masjid K.H. Ahmad Dahlan', '', 4228.5, -1253.0, 28, 'pilot', { basePriority: 78 });
  if (baturradenActive) {
    addLabel('Lokawisata Baturraden', '664 mdpl', -735.4, -12361.7, 58, 'pilot', {
      basePriority: 82,
      primaryFor: 'baturraden',
    });
    addLabel('Kebun Raya Baturraden', '796 mdpl', -362.4, -13108.5, 52, 'pilot', {
      basePriority: 80,
    });
  }

  // Active region labels in macro overview
  for (const d of activeDistricts) {
    addLabel(d.name, `${Math.round(d.elevation.meanM)}m`, d.centroid[0], d.centroid[1], 340, 'macro', {
      basePriority: 70,
    });
  }

  // Gunung Slamet summit anchor (highest priority, visible in both close & macro views)
  const sm = worldIndex.slametSummit;
  if (sm) {
    addLabel('▲ Gunung Slamet', `${Math.round(sm.elevationM)} mdpl · Utara`, sm.x, sm.z, 620, 'both', {
      isSlamet: true,
      basePriority: 100,
    });
  }

  function updateLabels(camera, sampler, THREE, targetPos = null) {
    if (!labelsVisible) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = new THREE.Vector3();
    const isMacro = activePreset === 'overview';
    const tgtX = targetPos ? targetPos.x : camera.position.x;
    const tgtZ = targetPos ? targetPos.z : camera.position.z;
    const dockClearH = dockCollapsed ? 124 : 188;
    const hudRects = [
      { left: 0, right: 410, top: 0, bottom: 68 },
      { left: w - 176, right: w, top: 0, bottom: 72 },
      { left: 0, right: 344, top: h - dockClearH, bottom: h },
      { left: w - 455, right: w, top: h - 24, bottom: h },
    ];
    if (drawer.classList.contains('open')) {
      hudRects.push({ left: 0, right: 252, top: 68, bottom: 320 });
    }

    const candidates = [];
    for (const item of labelItems) {
      const showScope =
        item.scope === 'both' || (isMacro ? item.scope === 'macro' : item.scope === 'pilot');
      if (!showScope) {
        item.el.style.display = 'none';
        continue;
      }
      if (!isMacro && !item.isSlamet) {
        const horizDist = Math.hypot(item.x - tgtX, item.z - tgtZ);
        if (horizDist > CLOSE_LABEL_MAX_DIST) {
          item.el.style.display = 'none';
          continue;
        }
      }
      const y = sampler.getTerrainHeight(item.x, item.z) + item.yLift;
      v.set(item.x, y, item.z).project(camera);
      const inView =
        v.z > -1 && v.z < 1 && v.x > -0.95 && v.x < 0.95 && v.y > -0.92 && v.y < 0.92;
      if (!inView) {
        item.el.style.display = 'none';
        continue;
      }
      const px = Math.round((v.x * 0.5 + 0.5) * w);
      const py = Math.round((-v.y * 0.5 + 0.5) * h);
      const priority = item.isSlamet
        ? 100
        : item.primaryFor === activePreset || (activePreset === 'alun-slamet' && item.primaryFor === 'alun')
          ? 95
          : item.basePriority;
      const camDistSq =
        (item.x - camera.position.x) * (item.x - camera.position.x) +
        (item.z - camera.position.z) * (item.z - camera.position.z);

      candidates.push({ item, px, py, priority, camDistSq });
    }

    // Higher priority first, then closer to camera, then deterministic insertion order
    candidates.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (a.camDistSq !== b.camDistSq) return a.camDistSq - b.camDistSq;
      return a.item.order - b.item.order;
    });

    // Screen-space AABB collision pass against HUD bounds & placed labels
    const placed = [];
    for (const c of candidates) {
      const halfW = c.item.estWidth * 0.5;
      const halfH = c.item.estHeight * 0.5;
      const left = c.px - halfW;
      const right = c.px + halfW;
      const shifts = isMacro && c.item.scope === 'macro' ? [0, -24, 24, -48, 48] : [0];
      const offset = shifts.find((shift) => {
        const top = c.py + shift - halfH;
        const bottom = c.py + shift + halfH;
        if (top <= 10 || bottom >= h - 10) return false;
        const hitsHud = hudRects.some(
          (r) => left < r.right + 4 && right > r.left - 4 && top < r.bottom + 4 && bottom > r.top - 4
        );
        if (hitsHud) return false;
        return !placed.some(
          (p) =>
            left < p.right + LABEL_MARGIN_X &&
            right > p.left - LABEL_MARGIN_X &&
            top < p.bottom + LABEL_MARGIN_Y &&
            bottom > p.top - LABEL_MARGIN_Y
        );
      });

      if (offset === undefined) {
        c.item.el.style.display = 'none';
      } else {
        const py = Math.round(c.py + offset);
        placed.push({ left, right, top: py - halfH, bottom: py + halfH });
        c.item.el.style.display = 'inline-flex';
        c.item.el.style.left = `${c.px}px`;
        c.item.el.style.top = `${py}px`;
      }
    }
  }

  return {
    updateLabels,
    setClockUi,
    setPresetUi,
    setDistrictStatus: (slug, text) => {
      const el = statusEls.get(slug);
      if (el) el.textContent = text;
    },
    setModeUi: (mode) => {
      curMode = mode === 'realism' ? 'realism' : 'ilustrasi';
      syncModeUi();
    },
    setWeatherUi: (w) => {
      weatherBtns.forEach((b) => b.classList.toggle('active', b.dataset.weather === w));
    },
    setProjectionUi: (p) => {
      projMode = p === 'persp' ? 'persp' : 'ortho';
      syncProjUi();
    },
    isBoundariesVisible: () => boundariesVisible,
  };
}
