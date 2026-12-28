/**
 * Optical tilt-shift macro blur band controller (GPU-composited backdrop-filter).
 * Preserves a crisp HD center focus band with smooth top/bottom miniature blur,
 * disabling both bands in the 5-region overview panorama.
 * Costs zero extra WebGL render passes on integrated graphics.
 */
export function createTiltShiftController(topEl, bottomEl, rainEl) {
  let active = true;
  let overview = false;

  function apply() {
    topEl?.classList.toggle('active', active && !overview);
    bottomEl?.classList.toggle('active', active && !overview);
  }

  function setEnabled(enabled) {
    active = Boolean(enabled);
    apply();
  }

  function setPreset(presetId) {
    overview = presetId === 'overview';
    apply();
  }

  function setMode(mode) {
    setEnabled(mode === 'ilustrasi' || mode === 'realism');
  }

  function setWeather(weather) {
    if (rainEl) rainEl.classList.toggle('active', weather === 'hujan');
  }

  return {
    setEnabled,
    setPreset,
    setMode,
    setWeather,
    isActive: () => active && !overview,
  };
}
