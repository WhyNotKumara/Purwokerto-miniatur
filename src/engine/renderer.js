import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DEFAULT_VISUAL_MODE, HARDWARE_PROFILE } from '../config.js';

/**
 * WebGL2 diorama renderer supporting:
 *   - Telephoto Perspective (default) and true Isometric Orthographic toggle
 *   - AgX tone mapping with crisp morning architectural key/fill lighting
 *   - Follow-target texel-quantized PCFSoftShadowMap (2048x2048, zero crawl)
 *   - Weather states: 'cerah', 'berawan', 'hujan'
 *   - Mode Ilustrasi (default) and Mode Realism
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
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c6ddee');
  scene.fog = new THREE.Fog('#cfe1ee', 4200, 52000);

  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const perspCam = new THREE.PerspectiveCamera(28, aspect, 20, 140000);
  const orthoSize = 620;
  const orthoCam = new THREE.OrthographicCamera(
    -orthoSize * aspect,
    orthoSize * aspect,
    orthoSize,
    -orthoSize,
    20,
    140000
  );
  let activeCam = perspCam;
  let projMode = 'persp';

  let controls = new OrbitControls(activeCam, canvas);
  const configureControls = () => {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 120;
    controls.maxDistance = 65000;
  };
  configureControls();

  // Crisp architectural lighting rig (high key-to-fill contrast)
  const hemiLight = new THREE.HemisphereLight(0xb6d4f2, 0x384535, 0.52);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d6, 2.75);
  sunLight.position.set(1250, 580, 520);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 60;
  sunLight.shadow.camera.far = 4800;
  let currentSB = 680;
  sunLight.shadow.camera.left = -currentSB;
  sunLight.shadow.camera.right = currentSB;
  sunLight.shadow.camera.top = currentSB;
  sunLight.shadow.camera.bottom = -currentSB;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.18;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x9ec4e8, 0.22);
  rimLight.position.set(-1400, 1000, -1600);
  scene.add(rimLight);

  let currentMode = DEFAULT_VISUAL_MODE;
  let currentHour = 7.75; // 07:45 PAGI
  let currentWeather = 'cerah';
  let requestedShadows = true;
  let activeShadows = true;
  let lastCamDist = -1;
  let lastSnapX = Number.NaN;
  let lastSnapY = Number.NaN;
  let lastSnapZ = Number.NaN;
  let lastIsMacro = null;
  let sunDir = new THREE.Vector3(0.85, 0.42, 0.31).normalize();
  let tween = null;

  const MACRO_DIST_THRESHOLD = 16000;
  const SHADOW_MAP_SIZE = 2048;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function applyFogForDistance(camDist) {
    const isMacro = camDist > MACRO_DIST_THRESHOLD;
    if (currentWeather === 'hujan') {
      scene.fog.near = 1400;
      scene.fog.far = 18000;
    } else if (currentWeather === 'berawan') {
      scene.fog.near = isMacro ? 28000 : 3200;
      scene.fog.far = isMacro ? 82000 : 38000;
    } else {
      // Keep Gunung Slamet visible in northern horizon haze
      scene.fog.near = isMacro ? 48000 : 4200;
      scene.fog.far = isMacro ? 115000 : 52000;
    }
    lastIsMacro = isMacro;
  }

  function updateShadowRig(force = false) {
    const camDist = activeCam.position.distanceTo(controls.target);
    const isMacro = camDist > MACRO_DIST_THRESHOLD;
    const shouldCast = requestedShadows && !isMacro;

    if (shouldCast !== activeShadows) {
      activeShadows = shouldCast;
      sunLight.castShadow = shouldCast;
      renderer.shadowMap.enabled = shouldCast;
      renderer.shadowMap.autoUpdate = shouldCast;
    }

    if (isMacro !== lastIsMacro || force) {
      applyFogForDistance(camDist);
    }

    const nextSB = clamp(camDist * 0.78, 380, 1400);
    const sbChanged = Math.abs(nextSB - currentSB) > 2;
    if (sbChanged || force) {
      currentSB = nextSB;
      sunLight.shadow.camera.left = -currentSB;
      sunLight.shadow.camera.right = currentSB;
      sunLight.shadow.camera.top = currentSB;
      sunLight.shadow.camera.bottom = -currentSB;
      sunLight.shadow.camera.near = 60;
      const sunDist = Math.max(1600, currentSB * 1.45);
      sunLight.shadow.camera.far = sunDist + currentSB * 2.4;
      sunLight.shadow.camera.updateProjectionMatrix();
    }

    // Quantize sun target to exact shadow-map texel grid to prevent shadow crawl
    const texelSize = (2 * currentSB) / SHADOW_MAP_SIZE;
    const sx = Math.round(controls.target.x / texelSize) * texelSize;
    const sy = Math.round(controls.target.y / texelSize) * texelSize;
    const sz = Math.round(controls.target.z / texelSize) * texelSize;

    const targetMoved =
      sx !== lastSnapX || sy !== lastSnapY || sz !== lastSnapZ || sbChanged || force;

    if (targetMoved) {
      const sunDist = Math.max(1600, currentSB * 1.45);
      sunLight.target.position.set(sx, sy, sz);
      sunLight.position.set(
        sx + sunDir.x * sunDist,
        sy + sunDir.y * sunDist,
        sz + sunDir.z * sunDist
      );
      sunLight.target.updateMatrixWorld();
      lastSnapX = sx;
      lastSnapY = sy;
      lastSnapZ = sz;
    }

    lastCamDist = camDist;
  }

  function updateLighting() {
    // Sun arc from East (+X, 06:00) through South-High (12:00) to West (-X, 18:00)
    const dayT = clamp((currentHour - 6) / 12, -0.2, 1.2);
    const az = dayT * Math.PI;
    const elev = Math.sin(clamp(dayT, 0.05, 0.95) * Math.PI);
    const nightAmt =
      currentHour < 6.0 || currentHour > 18.2
        ? 1
        : currentHour < 6.8
          ? (6.8 - currentHour) / 0.8
          : currentHour > 17.4
            ? (currentHour - 17.4) / 0.8
            : 0;

    sunDir.set(Math.cos(az), Math.max(0.24, elev * 0.92), 0.38).normalize();

    const weatherDim =
      currentWeather === 'hujan' ? 0.44 : currentWeather === 'berawan' ? 0.72 : 1.0;
    const isIlus = currentMode === 'ilustrasi';

    // Sky & fog color
    const daySky =
      currentWeather === 'hujan'
        ? 0x6f8496
        : currentWeather === 'berawan'
          ? 0xa5b9c9
          : isIlus
            ? 0xc6ddee
            : 0xb4cfe6;
    const duskSky = 0xd99b7a;
    const nightSky = 0x162230;
    const skyCol = new THREE.Color(daySky);
    const isGolden = currentHour < 8.3 || currentHour > 16.5;
    if (nightAmt > 0.01) {
      skyCol.lerp(new THREE.Color(nightSky), nightAmt * 0.92);
    } else if (isGolden && currentWeather === 'cerah') {
      skyCol.lerp(new THREE.Color(duskSky), 0.12);
    }

    scene.background = skyCol;
    scene.fog.color.copy(skyCol);

    const sunCol =
      nightAmt > 0.5
        ? new THREE.Color(0x9fb8e8)
        : isGolden
          ? new THREE.Color(0xfff2d6)
          : new THREE.Color(0xfff8eb);
    sunLight.color.copy(sunCol);
    sunLight.intensity = (isIlus ? 2.75 : 2.95) * weatherDim * (1 - nightAmt * 0.75);
    hemiLight.color.setHex(0xb6d4f2);
    hemiLight.groundColor.setHex(0x384535);
    hemiLight.intensity = (isIlus ? 0.52 : 0.46) * (0.72 + weatherDim * 0.28) * (1 - nightAmt * 0.62);
    rimLight.color.setHex(0x9ec4e8);
    rimLight.intensity = (isIlus ? 0.22 : 0.18) * (1 - nightAmt * 0.5);
    renderer.toneMappingExposure =
      nightAmt > 0.5 ? 0.86 : currentWeather === 'hujan' ? 0.92 : isIlus ? 1.0 : 0.96;

    updateShadowRig(true);
    return nightAmt;
  }

  function setVisualMode(mode) {
    currentMode = mode === 'realism' ? 'realism' : 'ilustrasi';
    return updateLighting();
  }

  function setTimeHour(h) {
    currentHour = clamp(h, 5.0, 21.5);
    return updateLighting();
  }

  function setWeather(w) {
    currentWeather = w === 'berawan' || w === 'hujan' ? w : 'cerah';
    return updateLighting();
  }

  function setShadowsEnabled(enabled) {
    requestedShadows = Boolean(enabled);
    updateShadowRig(true);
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
      const halfH = Math.max(140, dist * Math.tan((28 * Math.PI) / 360));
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
    updateShadowRig(true);
    return projMode;
  }

  function flyTo(pos, target, durationMs = 0) {
    if (durationMs <= 0) {
      tween = null;
      activeCam.position.set(pos[0], pos[1], pos[2]);
      controls.target.set(target[0], target[1], target[2]);
      if (projMode === 'ortho') {
        const dist = activeCam.position.distanceTo(controls.target);
        const halfH = Math.max(140, dist * Math.tan((28 * Math.PI) / 360));
        const asp = window.innerWidth / Math.max(1, window.innerHeight);
        orthoCam.left = -halfH * asp;
        orthoCam.right = halfH * asp;
        orthoCam.top = halfH;
        orthoCam.bottom = -halfH;
        orthoCam.updateProjectionMatrix();
      }
      controls.update();
      updateShadowRig(true);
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
    const camDist = activeCam.position.distanceTo(controls.target);
    if (
      Math.abs(camDist - lastCamDist) > 1.5 ||
      Math.abs(controls.target.x - lastSnapX) > 0.5 ||
      Math.abs(controls.target.y - lastSnapY) > 0.5 ||
      Math.abs(controls.target.z - lastSnapZ) > 0.5
    ) {
      updateShadowRig(false);
    }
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
      const dist = Math.max(240, radius * 2.2);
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
