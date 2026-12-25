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

  // Crisp architectural lighting rig (high key-to-fill contrast + procedural sky PMREM IBL)
  const pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
  let currentEnvRT = null;
  let lastEnvKey = '';

  function bakeSkyPMREM(zenithHex, horizonHex, groundHex) {
    const envScene = new THREE.Scene();
    const sGeo = new THREE.SphereGeometry(20, 16, 12);
    const pos = sGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cZen = new THREE.Color(zenithHex);
    const cHor = new THREE.Color(horizonHex);
    const cGnd = new THREE.Color(groundHex);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const ny = pos.getY(i) / 20;
      if (ny >= 0) {
        const t = Math.min(1, ny / 0.65);
        tmp.copy(cHor).lerp(cZen, t);
      } else {
        const t = Math.min(1, -ny / 0.35);
        tmp.copy(cHor).lerp(cGnd, t);
      }
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    sGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const sMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(sGeo, sMat));
    const nextRT = pmremGen.fromScene(envScene, 0.04);
    if (currentEnvRT) currentEnvRT.dispose();
    currentEnvRT = nextRT;
    scene.environment = currentEnvRT.texture;
    sGeo.dispose();
    sMat.dispose();
  }

  const hemiLight = new THREE.HemisphereLight(0x96cdfa, 0x7d6d56, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff3d9, 5.6);
  sunLight.position.set(1250, 580, 520);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 60;
  sunLight.shadow.camera.far = 4800;
  let currentSB = 520;
  sunLight.shadow.camera.left = -currentSB;
  sunLight.shadow.camera.right = currentSB;
  sunLight.shadow.camera.top = currentSB;
  sunLight.shadow.camera.bottom = -currentSB;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.14;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x8fbdf0, 0.48);
  rimLight.position.set(-1400, 950, -1600);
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
      scene.fog.near = 1800;
      scene.fog.far = 22000;
    } else if (currentWeather === 'berawan') {
      scene.fog.near = isMacro ? 34000 : 4800;
      scene.fog.far = isMacro ? 96000 : 46000;
    } else {
      // Crystal clear sunlit Mode Cerah; keep Gunung Slamet crisp in northern sky
      scene.fog.near = isMacro ? 52000 : 6500;
      scene.fog.far = isMacro ? 125000 : 62000;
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

    const nextSB = clamp(camDist * 0.62, 260, 1100);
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

    sunDir.set(Math.cos(az), Math.max(0.28, elev * 0.90), 0.36).normalize();

    const weatherDim =
      currentWeather === 'hujan' ? 0.32 : currentWeather === 'berawan' ? 0.65 : 1.0;
    const isIlus = currentMode === 'ilustrasi';
    const isNight = nightAmt > 0.5;

    // Crisp sunlit sky & fog color (JakSim Mode Cerah parity)
    const daySky =
      currentWeather === 'hujan'
        ? 0x738a9e
        : currentWeather === 'berawan'
          ? 0xaac2d6
          : isIlus
            ? 0xb8daf5
            : 0xa8d0f0;
    const duskSky = 0xe8a87c;
    const nightSky = 0x162230;
    const skyCol = new THREE.Color(daySky);
    const isMorning = currentHour < 9.0;
    const isLate = currentHour > 15.8;
    const isGolden = isMorning || isLate;
    if (nightAmt > 0.01) {
      skyCol.lerp(new THREE.Color(nightSky), nightAmt * 0.92);
    } else if (isLate && currentWeather === 'cerah') {
      skyCol.lerp(new THREE.Color(duskSky), 0.16);
    }

    scene.background = skyCol;
    scene.fog.color.copy(skyCol);

    // Bake lightweight procedural sky PMREM cubemap on state change (< 1 ms)
    const envKey = `${currentWeather}:${isNight ? 'n' : 'd'}:${currentMode}`;
    if (envKey !== lastEnvKey) {
      lastEnvKey = envKey;
      if (isNight) {
        bakeSkyPMREM(0x16243d, 0x2c3c55, 0x242622);
      } else if (currentWeather === 'hujan') {
        bakeSkyPMREM(0x556c80, 0x8ea2b2, 0x5c5b52);
      } else if (currentWeather === 'berawan') {
        bakeSkyPMREM(0x76a2cc, 0xc3d6e8, 0x7a7462);
      } else {
        bakeSkyPMREM(0x4d93e6, 0xd6eafc, 0x8a7e68);
      }
    }
    scene.environmentIntensity = isNight
      ? 0.14
      : currentWeather === 'hujan'
        ? 0.24
        : currentWeather === 'berawan'
          ? 0.36
          : isIlus
            ? 0.46
            : 0.52;

    const sunCol = isNight
      ? new THREE.Color(0x9fb8e8)
      : isLate
        ? new THREE.Color(0xffe0ad)
        : isMorning
          ? new THREE.Color(0xfff3d9)
          : new THREE.Color(0xfffaf0);
    sunLight.color.copy(sunCol);
    sunLight.intensity = (isIlus ? 5.6 : 6.4) * weatherDim * (1 - nightAmt * 0.78);
    hemiLight.color.setHex(isIlus && currentWeather === 'cerah' ? 0xb6d6f3 : 0x96cdfa);
    hemiLight.groundColor.setHex(0x7d6d56);
    hemiLight.intensity = (isIlus ? 0.61 : 0.62) * (0.72 + weatherDim * 0.28) * (1 - nightAmt * 0.62);
    // Cool cerulean fill positioned opposite sun to lift shaded facades cleanly
    rimLight.color.setHex(0x8fbdf0);
    rimLight.position.set(-sunDir.x * 1600, 950, -sunDir.z * 1600);
    rimLight.intensity = (isIlus ? 0.28 : 0.22) * (1 - nightAmt * 0.5);
    renderer.toneMappingExposure = isNight
      ? 0.92
      : currentWeather === 'hujan'
        ? 0.94
        : currentWeather === 'berawan'
          ? 1.02
          : isIlus
            ? 1.18
            : 1.08;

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
    getSunDirection: () => sunDir,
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
