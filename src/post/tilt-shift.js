/**
 * Optical tilt-shift macro blur band controller (GPU-composited backdrop-filter).
 * Preserves sharp center focus around Alun-alun Purwokerto with soft top/bottom blur,
 * costing zero extra WebGL render passes on integrated graphics.
 */
export function createTiltShiftController(topEl, bottomEl, rainEl) {
  let active = true;

  function setEnabled(enabled) {
    active = enabled;
    if (topEl) topEl.classList.toggle('active', active);
    if (bottomEl) bottomEl.classList.toggle('active', active);
  }

  function setMode(mode) {
    setEnabled(mode === 'ilustrasi' || mode === 'realism');
  }

  function setWeather(weather) {
    if (rainEl) rainEl.classList.toggle('active', weather === 'hujan');
  }

  return {
    setEnabled,
    setMode,
    setWeather,
    isActive: () => active,
  };
}
