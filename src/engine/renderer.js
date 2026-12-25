import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DEFAULT_VISUAL_MODE, HARDWARE_PROFILE } from '../config.js';

/**
 * WebGL2 diorama renderer supporting:
 *   - Telephoto Perspective (default) and true Isometric Orthographic toggle
 *   - Dynamic Time-of-Day sun angle, color & crisp PCFSoftShadowMap (2048x2048)
 *   - Weather states: 'cerah', 'berawan', 'hujan'
 *   - Mode Ilustrasi (default, soft balanced diorama) and Mode Realism
 *   - AGENTS.md Rule 8 hooks: window.__setArchDebugMode, window.__inspectTarget
 */
export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'default',
    preserveDrawingBuffer: true,
  });

  const dpr = Math.min(window.devicePixelRatio || 1, HARDWARE_PROFILE.maxPixelRatio);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c8dced');
  scene.fog = new THREE.Fog('#cfe1ee', 2600, 42000);

  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const perspCam = new THREE.PerspectiveCamera(28, aspect, 20, 120000);
  const orthoSize = 620;
  const orthoCam = new THREE.OrthographicCamera(-orthoSize * aspect, orthoSize * aspect, orthoSize, -orthoSize, 20, 120000);
  let activeCam = perspCam;
  let projMode = 'persp';

  let controls = new OrbitControls(activeCam, canvas);
  const configureControls = () => {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 260;
    controls.maxDistance = 60000;
  };
  configureControls();

  // Dynamic sky lighting rig
  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7e8a70, 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.2);
  sunLight.position.set(520, 580, 420);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 50;
  sunLight.shadow.camera.far = 3600;
  const sB = 820;
  sunLight.shadow.camera.left = -sB;
  sunLight.shadow.camera.right = sB;
  sunLight.shadow.camera.top = sB;
  sunLight.shadow.camera.bottom = -sB;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.6;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0xb2d2ed, 0.52);
  rimLight.position.set(-1200, 900, -1400);
  scene.add(rimLight);

  let currentMode = DEFAULT_VISUAL_MODE;
  let currentHour = 7.75; // 07:45 PAGI
  let currentWeather = 'cerah';
  let shadowFollowEnabled = true;
  let tween = null;

  function updateLighting() {
    // Sun arc from East (+X, 06:00) through South-High (12:00) to West (-X, 18:00)
    const dayT = Math.max(-0.2, Math.min(1.2, (currentHour - 6) / 12));
    const az = dayT * Math.PI;
    const elev = Math.sin(Math.max(0.05, Math.min(0.95, dayT)) * Math.PI);
    const nightAmt = currentHour < 6.0 || currentHour > 18.2 ? 1 : currentHour < 6.8 ? (6.8 - currentHour) / 0.8 : currentHour > 17.4 ? (currentHour - 17.4) / 0.8 : 0;

    const sunDist = 1150;
    const offX = Math.cos(az) * sunDist;
    const offY = Math.max(240, elev * sunDist * 0.92);
    const offZ = 480;
    const tgt = controls.target;
    sunLight.position.set(tgt.x + offX, tgt.y + offY, tgt.z + offZ);
    sunLight.target.position.copy(tgt);

    const weatherDim = currentWeather === 'hujan' ? 0.42 : currentWeather === 'berawan' ? 0.68 : 1.0;
    const isIlus = currentMode === 'ilustrasi';

    // Sky & fog color
    const daySky = currentWeather === 'hujan' ? 0x6f8496 : currentWeather === 'berawan' ? 0xa5b9c9 : isIlus ? 0xc6ddee : 0xb4cfe6;
    const duskSky = 0xd99b7a;
    const nightSky = 0x162230;
    const skyCol = new THREE.Color(daySky);
    const isGolden = currentHour < 8.3 || currentHour > 16.5;
    if (nightAmt > 0.01) {
      skyCol.lerp(new THREE.Color(nightSky), nightAmt * 0.92);
    } else if (isGolden && currentWeather === 'cerah') {
      skyCol.lerp(new THREE.Color(duskSky), 0.14);
    }

    scene.background = skyCol;
    scene.fog.color.copy(skyCol);
    // Keep Gunung Slamet visibly silhouetted in the north (~20 km away)
    if (currentWeather === 'hujan') {
      scene.fog.near = 1200;
      scene.fog.far = 16000;
    } else if (currentWeather === 'berawan') {
      scene.fog.near = 3000;
      scene.fog.far = 36000;
    } else {
      scene.fog.near = shadowFollowEnabled ? 3800 : 46000;
      scene.fog.far = shadowFollowEnabled ? 46000 : 108000;
    }

    const sunCol = nightAmt > 0.5 ? new THREE.Color(0x9fb8e8) : isGolden ? new THREE.Color(0xffdfa8) : new THREE.Color(0xfff5e4);
    sunLight.color.copy(sunCol);
    sunLight.intensity = (isIlus ? 2.15 : 2.55) * weatherDim * (1 - nightAmt * 0.72);
    hemiLight.intensity = (isIlus ? 1.2 : 0.92) * (0.65 + weatherDim * 0.35) * (1 - nightAmt * 0.65);
    rimLight.intensity = (isIlus ? 0.58 : 0.42) * (1 - nightAmt * 0.55);
    renderer.toneMappingExposure = nightAmt > 0.5 ? 0.85 : currentWeather === 'hujan' ? 0.94 : isIlus ? 1.06 : 1.0;

    return nightAmt;
  }

  function setVisualMode(mode) {
    currentMode = mode === 'realism' ? 'realism' : 'ilustrasi';
    return updateLighting();
  }

  function setTimeHour(h) {
    currentHour = Math.max(5.0, Math.min(21.5, h));
    return updateLighting();
  }

  function setWeather(w) {
    currentWeather = w === 'berawan' || w === 'hujan' ? w : 'cerah';
    return updateLighting();
  }

  function setShadowsEnabled(enabled) {
    shadowFollowEnabled = enabled;
    renderer.shadowMap.enabled = enabled;
    sunLight.castShadow = enabled;
    updateLighting();
  }

  function setProjection(mode) {
    const next = mode === 'ortho' ? 'ortho' : 'persp';
    if (next === projMode) return projMode;
    const oldPos = activeCam.position.clone();
    const oldTgt = controls.target.clone();
    projMode = next;
    activeCam = next === 'ortho' ? orthoCam : perspCam;
    if (next === 'ortho') {
      const dist = oldPos.distanceTo(oldTgt);
      const halfH = Math.max(180, dist * Math.tan((28 * Math.PI) / 360));
      const asp = window.innerWidth / Math.max(1, window.innerHeight);
      orthoCam.left = -halfH * asp;
      orthoCam.right = halfH * asp;
      orthoCam.top = halfH;
      orthoCam.bottom = -halfH;
      orthoCam.updateProjectionMatrix();
    }
    activeCam.position.copy(oldPos);
    controls.dispose();
    controls = new OrbitControls(activeCam, canvas);
    configureControls();
    controls.target.copy(oldTgt);
    controls.update();
    return projMode;
  }

  function flyTo(pos, target, durationMs = 0) {
    if (durationMs <= 0) {
      tween = null;
      activeCam.position.set(pos[0], pos[1], pos[2]);
      controls.target.set(target[0], target[1], target[2]);
      if (projMode === 'ortho') {
        const dist = activeCam.position.distanceTo(controls.target);
        const halfH = Math.max(180, dist * Math.tan((28 * Math.PI) / 360));
        const asp = window.innerWidth / Math.max(1, window.innerHeight);
        orthoCam.left = -halfH * asp;
        orthoCam.right = halfH * asp;
        orthoCam.top = halfH;
        orthoCam.bottom = -halfH;
        orthoCam.updateProjectionMatrix();
      }
      controls.update();
      updateLighting();
      return;
    }
    tween = {
      start: performance.now(),
      duration: durationMs,
      fromPos: activeCam.position.clone(),
      toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      fromTgt: controls.target.clone(),
      toTgt: new THREE.Vector3(target[0], target[1], target[2]),
    };
  }

  function update(now) {
    if (tween) {
      const t = Math.min(1, (now - tween.start) / tween.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      activeCam.position.lerpVectors(tween.fromPos, tween.toPos, ease);
      controls.target.lerpVectors(tween.fromTgt, tween.toTgt, ease);
      if (t >= 1) tween = null;
    }
    controls.update();
  }

  function render() {
    renderer.render(scene, activeCam);
  }

  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const asp = w / h;
    perspCam.aspect = asp;
    perspCam.updateProjectionMatrix();
    const halfH = orthoCam.top;
    orthoCam.left = -halfH * asp;
    orthoCam.right = halfH * asp;
    orthoCam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function installInspectionHooks(getSampler) {
    window.__setArchDebugMode = (mode = 'normal') => {
      scene.traverse((obj) => {
        if (obj.isMesh && obj.material && !Array.isArray(obj.material)) {
          obj.material.wireframe = mode === 'wireframe';
        }
      });
      render();
      return { ok: true, mode };
    };
    window.__inspectTarget = (x, z, radius = 320, view = 'obliqueSE') => {
      const sampler = getSampler();
      const y = sampler ? sampler.getTerrainHeight(x, z) : 0;
      const dist = Math.max(280, radius * 2.4);
      const elev = view === 'plan' ? dist * 2.1 : dist * 0.68;
      const offsets = {
        plan: [0, elev, 40],
        obliqueNE: [dist * 0.72, elev, -dist * 0.72],
        obliqueNW: [-dist * 0.72, elev, -dist * 0.72],
        obliqueSE: [dist * 0.62, elev, dist * 0.78],
        obliqueSW: [-dist * 0.62, elev, dist * 0.78],
        grazingN: [0, 120, -dist],
        grazingS: [0, 120, dist],
        grazingE: [dist, 120, 0],
        grazingW: [-dist, 120, 0],
      };
      const off = offsets[view] || offsets.obliqueSE;
      flyTo([x + off[0], y + off[1], z + off[2]], [x, y, z], 0);
      render();
      return { x, y, z, radius, view };
    };
  }

  updateLighting();

  return {
    renderer,
    scene,
    getCamera: () => activeCam,
    getControls: () => controls,
    getVisualMode: () => currentMode,
    getProjectionMode: () => projMode,
    getTimeHour: () => currentHour,
    getWeather: () => currentWeather,
    setVisualMode,
    setTimeHour,
    setWeather,
    setShadowsEnabled,
    setProjection,
    flyTo,
    update,
    render,
    resize,
    installInspectionHooks,
  };
}
