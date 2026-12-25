/**
 * Lightweight diorama tilt-shift overlay controller.
 * Avoids heavy multi-pass GPU bokeh on integrated graphics (Vivobook Go 14 8 GB RAM)
 * while maintaining the clean tabletop maquette framing of Mode Ilustrasi.
 */
export function createTiltShiftController(el) {
  let active = true;

  function setMode(mode) {
    active = mode === 'ilustrasi';
    if (!el) return;
    el.classList.toggle('active', active);
  }

  return {
    setMode,
    isActive: () => active,
  };
}
