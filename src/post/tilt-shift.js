/**
 * Optical tilt-shift macro blur band controller (GPU-composited backdrop-filter).
 * Preserves sharp center focus around Alun-alun Purwokerto with soft top/bottom blur,
 * costing zero extra WebGL render passes on integrated graphics.
 */
export function createTiltShiftController(topEl, bottomEl, rainEl) {
  let active = true;
  let presetAllows = true;

  function apply() {
    const show = active && presetAllows;
    if (topEl) topEl.classList.toggle('active', show);
    if (bottomEl) bottomEl.classList.toggle('active', show);
  }

  function setEnabled(enabled) {
    active = enabled;
    apply();
  }

  function setPreset(presetId) {
    presetAllows = presetId !== 'overview';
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
    isActive: () => active && presetAllows,
  };
}
