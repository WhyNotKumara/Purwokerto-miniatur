/**
 * Optical tilt-shift macro blur band controller (GPU-composited backdrop-filter).
 * Preserves a crisp HD center focus band with smooth top/bottom miniature blur,
 * while automatically clearing the top band when framing Gunung Slamet (alun-slamet)
 * and disabling both bands in the 5-region overview panorama.
 * Costs zero extra WebGL render passes on integrated graphics.
 */
export function createTiltShiftController(topEl, bottomEl, rainEl) {
  let active = true;
  let allowTop = true;
  let allowBottom = true;

  function apply() {
    const showTop = active && allowTop;
    const showBottom = active && allowBottom;
    if (topEl) topEl.classList.toggle('active', showTop);
    if (bottomEl) bottomEl.classList.toggle('active', showBottom);
  }

  function setEnabled(enabled) {
    active = Boolean(enabled);
    apply();
  }

  function setPreset(presetId) {
    if (presetId === 'overview') {
      // Keep the entire 5-region board and Gunung Slamet northern silhouette crisp
      allowTop = false;
      allowBottom = false;
    } else if (presetId === 'alun-slamet') {
      // Keep Gunung Slamet peak razor-sharp at top while retaining gentle foreground tilt-shift
      allowTop = false;
      allowBottom = true;
    } else {
      allowTop = true;
      allowBottom = true;
    }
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
    isActive: () => active && (allowTop || allowBottom),
  };
}
