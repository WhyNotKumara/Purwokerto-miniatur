import { APP_VERSION, DISTRICT_STYLE } from '../config.js';

/**
 * Compact, collapsible Indonesian HUD panel for PurwokertoSim v0.1.
 * Shows active visual mode (default: Mode Ilustrasi), camera presets,
 * progressive 6-region toggle panel, Gunung Slamet north beacon readout,
 * compass indicator, and required ODbL / Copernicus / JakSim MIT attributions.
 */
export function createHud(rootEl, labelLayerEl, options) {
  const {
    worldIndex,
    initialMode,
    onModeChange,
    onPresetSelect,
    onToggleDistrict,
    onToggleLabels,
    onToggleBoundaries,
  } = options;

  let labelsVisible = true;
  let boundariesVisible = true;
  let collapsed = false;

  const panel = document.createElement('div');
  panel.className = 'hud-card hud-panel';

  const statusEls = new Map();

  panel.innerHTML = `
    <div class="hud-header">
      <div class="hud-brand">
        <div class="hud-title">PurwokertoSim <span style="color:#2d6a4f">v${APP_VERSION.slice(0, 3)}</span></div>
        <div class="hud-subtitle">6 Wilayah + Gunung Slamet (Utara)</div>
      </div>
      <button class="hud-toggle-btn" id="btn-collapse">Ringkas</button>
    </div>
    <div class="hud-body">
      <div class="hud-section">
        <div class="hud-section-title">Mode Visual</div>
        <div class="mode-switch">
          <button class="mode-btn ${initialMode === 'ilustrasi' ? 'active' : ''}" data-mode="ilustrasi">Ilustrasi</button>
          <button class="mode-btn ${initialMode === 'realism' ? 'active' : ''}" data-mode="realism">Realism</button>
        </div>
        <div class="hud-badge-row">
          <span>Default ringan (iGPU)</span>
          <span id="active-mode-badge" style="font-weight:700;color:#2d6a4f">Ilustrasi</span>
        </div>
      </div>

      <div class="hud-section">
        <div class="hud-section-title">Kamera Preset</div>
        <div class="preset-grid">
          <button class="preset-btn" data-preset="overview">Ikhtisar 6 Wilayah + Slamet</button>
          <button class="preset-btn" data-preset="pusat">Pusat Purwokerto (4 Kec.)</button>
          <button class="preset-btn" data-preset="dukuhwaluh">Dukuhwaluh &amp; UMP</button>
          <button class="preset-btn" data-preset="baturraden">Baturraden &amp; Lereng</button>
          <button class="preset-btn" data-preset="slamet">Siluet Gunung Slamet</button>
        </div>
      </div>

      <div class="hud-section">
        <div class="hud-section-title">Lapisan 6 Wilayah</div>
        <div class="district-list" id="district-list"></div>
      </div>

      <div class="hud-section">
        <div class="hud-badge-row" style="margin-top:0">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" id="chk-labels" checked />
            <span>Label wilayah</span>
          </label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
            <input type="checkbox" id="chk-boundaries" checked />
            <span>Batas</span>
          </label>
        </div>
      </div>
    </div>
  `;

  rootEl.appendChild(panel);

  const listEl = panel.querySelector('#district-list');
  for (const d of worldIndex.districts) {
    const st = DISTRICT_STYLE[d.slug] || { border: '#444', short: d.name };
    const row = document.createElement('div');
    row.className = 'district-row';
    row.innerHTML = `
      <label>
        <input type="checkbox" checked data-district="${d.slug}" />
        <span class="swatch" style="background:${st.border}"></span>
        <span>${d.name}</span>
      </label>
      <span class="district-meta" data-status="${d.slug}">…</span>
    `;
    const chk = row.querySelector('input');
    chk.addEventListener('change', () => onToggleDistrict(d.slug, chk.checked));
    listEl.appendChild(row);
    statusEls.set(d.slug, row.querySelector('[data-status]'));
  }

  // Slamet readout row
  const sm = worldIndex.slametSummit;
  const smRow = document.createElement('div');
  smRow.className = 'district-row';
  smRow.style.marginTop = '4px';
  smRow.style.paddingTop = '4px';
  smRow.style.borderTop = '1px dashed rgba(52,61,66,0.14)';
  smRow.innerHTML = `
    <span style="display:flex;align-items:center;gap:6px;font-weight:700">
      <span class="swatch" style="background:#83786e"></span>
      <span>Gunung Slamet (Utara)</span>
    </span>
    <span class="district-meta">${Math.round(sm?.elevationM || sm?.demElevationM || 3428)} mdpl</span>
  `;
  listEl.appendChild(smRow);

  // Mode buttons
  const modeBtns = panel.querySelectorAll('.mode-btn');
  const badgeEl = panel.querySelector('#active-mode-badge');
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.mode;
      modeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      badgeEl.textContent = m === 'ilustrasi' ? 'Ilustrasi' : 'Realism';
      onModeChange(m);
    });
  });

  // Preset buttons
  panel.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => onPresetSelect(btn.dataset.preset));
  });

  // Collapse toggle
  const collapseBtn = panel.querySelector('#btn-collapse');
  collapseBtn.addEventListener('click', () => {
    collapsed = !collapsed;
    panel.classList.toggle('collapsed', collapsed);
    collapseBtn.textContent = collapsed ? 'Panel' : 'Ringkas';
  });

  // Label & boundary toggles
  panel.querySelector('#chk-labels').addEventListener('change', (e) => {
    labelsVisible = e.target.checked;
    labelLayerEl.style.display = labelsVisible ? 'block' : 'none';
    onToggleLabels(labelsVisible);
  });
  panel.querySelector('#chk-boundaries').addEventListener('change', (e) => {
    boundariesVisible = e.target.checked;
    onToggleBoundaries(boundariesVisible);
  });

  // Compass badge (top-right)
  const compass = document.createElement('div');
  compass.className = 'hud-card compass-card';
  compass.innerHTML = `<div class="compass-arrow">U</div><div>Utara<div style="font-size:10px;font-weight:500;color:#55626a">Gunung Slamet</div></div>`;
  rootEl.appendChild(compass);

  // Stats pill (bottom-left)
  const stats = document.createElement('div');
  stats.className = 'hud-card stats-pill';
  stats.textContent = 'Memuat wilayah...';
  rootEl.appendChild(stats);

  // Attribution bar (bottom-right)
  const attr = document.createElement('div');
  attr.className = 'hud-card attribution-bar';
  attr.textContent = '© OpenStreetMap contributors (ODbL) · Copernicus DEM (EU) · Batas HDX/BPS (CC BY-IGO) · Ref. JakSim (MIT)';
  rootEl.appendChild(attr);

  // Projected 3D labels
  const labelItems = [];
  for (const d of worldIndex.districts) {
    const st = DISTRICT_STYLE[d.slug] || { border: '#444' };
    const el = document.createElement('div');
    el.className = 'map-label';
    el.style.borderColor = st.border;
    const eleStr = `${Math.round(d.elevation.meanM)}m`;
    el.innerHTML = `${d.name}<span class="sub">${eleStr}</span>`;
    labelLayerEl.appendChild(el);
    labelItems.push({ el, x: d.centroid[0], z: d.centroid[1], yLift: 360 });
  }

  if (sm) {
    const el = document.createElement('div');
    el.className = 'map-label slamet';
    el.innerHTML = `▲ Gunung Slamet<span class="sub">${Math.round(sm.elevationM)} mdpl · Utara</span>`;
    labelLayerEl.appendChild(el);
    labelItems.push({ el, x: sm.x, z: sm.z, yLift: 640 });
  }

  function updateLabels(camera, sampler, THREE) {
    if (!labelsVisible) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const v = new THREE.Vector3();
    for (const item of labelItems) {
      const y = sampler.getTerrainHeight(item.x, item.z) + item.yLift;
      v.set(item.x, y, item.z).project(camera);
      const visible = v.z > -1 && v.z < 1 && v.x > -1.05 && v.x < 1.05 && v.y > -1.05 && v.y < 1.05;
      if (!visible) {
        item.el.style.display = 'none';
      } else {
        item.el.style.display = 'block';
        item.el.style.left = `${(v.x * 0.5 + 0.5) * w}px`;
        item.el.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
      }
    }
  }

  function setDistrictStatus(slug, text) {
    const el = statusEls.get(slug);
    if (el) el.textContent = text;
  }

  function setStatsText(text) {
    stats.textContent = text;
  }

  function setModeUi(mode) {
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    badgeEl.textContent = mode === 'ilustrasi' ? 'Ilustrasi' : 'Realism';
  }

  return {
    updateLabels,
    setDistrictStatus,
    setStatsText,
    setModeUi,
    isBoundariesVisible: () => boundariesVisible,
  };
}
