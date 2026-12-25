import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DEFAULT_VISUAL_MODE, HARDWARE_PROFILE, PALETTE } from '../config.js';

/**
 * Core WebGL2 renderer, telephoto diorama camera, lighting rigs for Mode Ilustrasi
 * (default, lightweight for ASUS Vivobook Go 14) and Mode Realism, plus AGENTS.md
 * Rule 8 inspection hooks (`window.__setArchDebugMode`, `window.__inspectTarget`).
 */
export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'default',
    preserveDrawingBuffer: true, // needed for reliable deterministic screenshots
  });

  const dpr = Math.min(window.devicePixelRatio || 1, HARDWARE_PROFILE.maxPixelRatio);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = false; // enabled only in realism mode for iGPU speed

  const scene = new THREE.Scene();
  const initialPal = PALETTE[DEFAULT_VISUAL_MODE];
  scene.background = new THREE.Color(initialPal.skyBg);
  scene.fog = new THREE.Fog(initialPal.fogColor, 46000, 108000);

  // Low-FOV telephoto camera: miniature architectural diorama look with dramatic mountain backdrop
  const camera = new THREE.PerspectiveCamera(
    28,
    window.innerWidth / Math.max(1, window.innerHeight),
    50,
    120000
  );
  camera.position.set(1600, 14500, 26500);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minPolarAngle = 0.16;
  controls.minDistance = 1200;
  controls.maxDistance = 58000;
  controls.target.set(600, 350, -3200);
  controls.update();

  // Lighting rig
  const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0x8e9a85, 1.35);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.45);
  sunLight.position.set(-14000, 19000, 12000);
  sunLight.castShadow = false;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 2000;
  sunLight.shadow.camera.far = 65000;
  const sBound = 16000;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xc2dcf0, 0.55);
  rimLight.position.set(14000, 9000, -18000);
  scene.add(rimLight);

  let currentMode = DEFAULT_VISUAL_MODE;
  let debugMode = 'normal';
  let tween = null;

  function setVisualMode(mode) {
    currentMode = mode === 'realism' ? 'realism' : 'ilustrasi';
    const pal = PALETTE[currentMode];
    scene.background = new THREE.Color(pal.skyBg);
    scene.fog.color.set(pal.fogColor);

    if (currentMode === 'ilustrasi') {
      scene.fog.near = 46000;
      scene.fog.far = 108000;
      hemiLight.intensity = 1.42;
      sunLight.intensity = 1.32;
      sunLight.color.setHex(0xfff7ea);
      rimLight.intensity = 0.62;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = false;
      sunLight.castShadow = false;
    } else {
      scene.fog.near = 36000;
      scene.fog.far = 92000;
      hemiLight.intensity = 0.92;
      sunLight.intensity = 2.05;
      sunLight.color.setHex(0xffebd1);
      rimLight.intensity = 0.42;
      renderer.toneMappingExposure = 0.98;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sunLight.castShadow = true;
    }
  }

  function flyTo(pos, target, durationMs = 0) {
    if (durationMs <= 0) {
      tween = null;
      camera.position.set(pos[0], pos[1], pos[2]);
      controls.target.set(target[0], target[1], target[2]);
      controls.update();
      return;
    }
    tween = {
      start: performance.now(),
      duration: durationMs,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      fromTgt: controls.target.clone(),
      toTgt: new THREE.Vector3(target[0], target[1], target[2]),
    };
  }

  function update(now) {
    if (tween) {
      const t = Math.min(1, (now - tween.start) / tween.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      camera.position.lerpVectors(tween.fromPos, tween.toPos, ease);
      controls.target.lerpVectors(tween.fromTgt, tween.toTgt, ease);
      if (t >= 1) tween = null;
    }
    controls.update();
  }

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  // Inspection hooks (AGENTS.md Rule 8)
  function installInspectionHooks(getSampler) {
    window.__setArchDebugMode = (mode = 'normal') => {
      debugMode = mode;
      if (mode === 'wireframe') {
        scene.traverse((obj) => {
          if (obj.isMesh && obj.material && !Array.isArray(obj.material)) {
            obj.material.wireframe = true;
          }
        });
      } else {
        scene.traverse((obj) => {
          if (obj.isMesh && obj.material && !Array.isArray(obj.material)) {
            obj.material.wireframe = false;
          }
        });
      }
      render();
      return { ok: true, mode: debugMode };
    };

    window.__inspectTarget = (x, z, radius = 1200, view = 'obliqueSE') => {
      const sampler = getSampler();
      const y = sampler ? sampler.getTerrainHeight(x, z) : 0;
      const dist = Math.max(600, radius * 2.8);
      const elev = view === 'plan' ? dist * 2.2 : dist * 0.72;
      const offsets = {
        plan: [0, elev, 80],
        obliqueNE: [dist * 0.7, elev, -dist * 0.7],
        obliqueNW: [-dist * 0.7, elev, -dist * 0.7],
        obliqueSE: [dist * 0.55, elev, dist * 0.85],
        obliqueSW: [-dist * 0.55, elev, dist * 0.85],
        grazingN: [0, 260, -dist],
        grazingS: [0, 260, dist],
        grazingE: [dist, 260, 0],
        grazingW: [-dist, 260, 0],
      };
      const off = offsets[view] || offsets.obliqueSE;
      flyTo([x + off[0], y + off[1], z + off[2]], [x, y, z], 0);
      render();
      return { x, y, z, radius, view };
    };
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    sunLight,
    getVisualMode: () => currentMode,
    setVisualMode,
    flyTo,
    update,
    render,
    resize,
    installInspectionHooks,
  };
}
