import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { DEFAULT_VISUAL_MODE, HARDWARE_PROFILE } from '../config.js';

/**
 * WebGL2 diorama renderer supporting:
 *   - Isometric Orthographic 45-52 deg (PRIMARY) and Telephoto Perspective (secondary) toggle
 *   - DPR capped at 2 + WebGL2 MSAA 4x HalfFloat EffectComposer -> selective subtle HDR Bloom -> OutputPass (AgX + sRGB)
 *   - Crisp Mode Cerah daytime architectural lighting with strong key-to-fill contrast
 *   - Follow-target texel-quantized PCFSoftShadowMap (2048x2048, zero crawl)
 *   - Weather states: 'cerah', 'berawan', 'hujan'
 *   - Mode Ilustrasi (default) and Mode Realism
 *   - AGENTS.md Rule 8 hooks: window.__setArchDebugMode, window.__inspectTarget
 */

const BLOOM_THRESHOLD = 1.22;
const BLOOM_STRENGTH = 0.18;
const BLOOM_RADIUS = 0.24;
const SHADOW_MAP_SIZE = 2048;
const SHADOW_THROTTLE_INTERVAL_MS = 1000 / 30;
const MOTION_DPR_RESTORE_MS = 140;
const MOTION_POS_REL_EPS = 0.0015;
const MOTION_TGT_REL_EPS = 0.0015;
const MOTION_ZOOM_REL_EPS = 0.0015;
const MOTION_QUAT_ANGLE_EPS = 0.001;
const PERSP_FOV_DEG = 28;
const PERSP_TAN_HALF_FOV = Math.tan((PERSP_FOV_DEG * Math.PI) / 360);
const MACRO_DIST_THRESHOLD = 16000;
const MACRO_HALF_H_THRESHOLD = 3200;

export function shouldUsePostComposer(composer, renderPass, bloomPass) {
  return Boolean(composer && renderPass && bloomPass?.enabled);
}

export function hasPerceptibleCameraMotion({
  posDelta,
  tgtDelta,
  zoomRelDelta,
  quatAngle,
  viewHalfH,
  hasTween,
}) {
  if (hasTween) return true;
  const scale = Math.max(1, viewHalfH || 0);
  return (
    posDelta > scale * MOTION_POS_REL_EPS ||
    tgtDelta > scale * MOTION_TGT_REL_EPS ||
    zoomRelDelta > MOTION_ZOOM_REL_EPS ||
    quatAngle > MOTION_QUAT_ANGLE_EPS
  );
}

export function computeShadowAutoUpdate({
  activeShadows,
  moving,
  daylightIllustration,
  now,
  lastShadowFrame,
  intervalMs = SHADOW_THROTTLE_INTERVAL_MS,
}) {
  if (!activeShadows) return false;
  const throttle = Boolean(moving && daylightIllustration);
  return !throttle || now - lastShadowFrame >= intervalMs;
}

export function resolveDynamicPixelRatio({
  moving,
  targetDpr,
  motionDprActive,
  now,
  lastMotionTime,
  restoreMs = MOTION_DPR_RESTORE_MS,
}) {
  if (moving) {
    return {
      dpr: targetDpr > 1 ? 1 : targetDpr,
      motionDprActive: targetDpr > 1,
      lastMotionTime: now,
    };
  }
  if (motionDprActive && targetDpr > 1 && now - lastMotionTime < restoreMs) {
    return {
      dpr: 1,
      motionDprActive: true,
      lastMotionTime,
    };
  }
  return {
    dpr: targetDpr,
    motionDprActive: false,
    lastMotionTime,
  };
}

function toneMappingLabel(tm) {
  switch (tm) {
    case THREE.AgXToneMapping:
      return 'AgXToneMapping';
    case THREE.ACESFilmicToneMapping:
      return 'ACESFilmicToneMapping';
    case THREE.NeutralToneMapping:
      return 'NeutralToneMapping';
    case THREE.LinearToneMapping:
      return 'LinearToneMapping';
    case THREE.NoToneMapping:
      return 'NoToneMapping';
    default:
      return String(tm);
  }
}

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'default',
    preserveDrawingBuffer: true,
  });

  const maxDprCap = Math.min(HARDWARE_PROFILE.maxPixelRatio || 2, 2);
  const getTargetPixelRatio = () => Math.min(window.devicePixelRatio || 1, maxDprCap);

  let dpr = getTargetPixelRatio();
  const initW = Math.max(1, window.innerWidth);
  const initH = Math.max(1, window.innerHeight);

  renderer.setPixelRatio(dpr);
  renderer.setSize(initW, initH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.32;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a8d3f4');
  scene.fog = new THREE.Fog('#a8d3f4', 6800, 68000);

  const aspect = initW / initH;
  const perspCam = new THREE.PerspectiveCamera(PERSP_FOV_DEG, aspect, 20, 140000);
  const initialOrthoHalfH = 195;
  const orthoCam = new THREE.OrthographicCamera(
    -initialOrthoHalfH * aspect,
    initialOrthoHalfH * aspect,
    initialOrthoHalfH,
    -initialOrthoHalfH,
    20,
    140000
  );
  orthoCam.zoom = 1;
  orthoCam.updateProjectionMatrix();

  // Primary view: Orthographic tilted 45-52 deg architectural maquette
  let projMode = 'ortho';
  let activeCam = orthoCam;

  // WebGL2 MSAA 4x HalfFloat EffectComposer -> RenderPass -> subtle UnrealBloomPass -> OutputPass (AgX + sRGB)
  let composer = null;
  let renderPass = null;
  let bloomPass = null;
  let outputPass = null;
  let activeMsaaSamples = 0;
  let composerW = initW;
  let composerH = initH;
  let composerDpr = dpr;

  function syncComposerSize() {
    if (!composer) return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (composerW === w && composerH === h && composerDpr === dpr) return;
    composerW = w;
    composerH = h;
    composerDpr = dpr;
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
  }

  function disableComposerFallback() {
    if (composer) {
      try {
        composer.dispose();
      } catch {
        // ignore disposal errors during fallback
      }
    }
    if (bloomPass) {
      try {
        bloomPass.dispose();
      } catch {
        // ignore
      }
    }
    if (outputPass) {
      try {
        outputPass.dispose();
      } catch {
        // ignore
      }
    }
    composer = null;
    renderPass = null;
    bloomPass = null;
    outputPass = null;
    activeMsaaSamples = 0;
  }

  function initPostComposer() {
    const isWebGL2 = Boolean(renderer.capabilities.isWebGL2);
    if (!isWebGL2) return;

    const maxSamples = Number(renderer.capabilities.maxSamples || 0);
    const msaaSamples = Math.min(4, Math.max(0, maxSamples));
    const supportsHalfFloatRT = Boolean(
      renderer.extensions.has('EXT_color_buffer_float') ||
        renderer.extensions.has('EXT_color_buffer_half_float')
    );
    const rtType = supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType;

    try {
      // Construct at logical (initW, initH), then sync pixelRatio + size so EffectComposer
      // scales RT1/RT2 and every pass cleanly to (initW * dpr, initH * dpr) without double-scaling.
      const msaaRT = new THREE.WebGLRenderTarget(initW, initH, {
        type: rtType,
        samples: msaaSamples,
      });

      const nextComposer = new EffectComposer(renderer, msaaRT);
      nextComposer.setPixelRatio(dpr);
      nextComposer.setSize(initW, initH);

      const nextRenderPass = new RenderPass(scene, activeCam);
      const nextBloomPass = new UnrealBloomPass(
        new THREE.Vector2(initW * dpr, initH * dpr),
        BLOOM_STRENGTH,
        BLOOM_RADIUS,
        BLOOM_THRESHOLD
      );
      if (nextBloomPass.highPassUniforms?.smoothWidth) {
        nextBloomPass.highPassUniforms.smoothWidth.value = 0.08;
      }
      const nextOutputPass = new OutputPass();

      nextComposer.addPass(nextRenderPass);
      nextComposer.addPass(nextBloomPass);
      nextComposer.addPass(nextOutputPass);

      composer = nextComposer;
      renderPass = nextRenderPass;
      bloomPass = nextBloomPass;
      outputPass = nextOutputPass;
      activeMsaaSamples = msaaSamples;
      composerW = initW;
      composerH = initH;
      composerDpr = dpr;
    } catch (err) {
      console.warn('[PurwokertoSim] WebGL2 MSAA EffectComposer unavailable, falling back to direct render:', err);
      disableComposerFallback();
    }
  }

  initPostComposer();

  let controls = new OrbitControls(activeCam, canvas);
  const configureControls = () => {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.493;
    controls.minPolarAngle = 0.14;
    controls.minDistance = 120;
    controls.maxDistance = 65000;
    controls.minZoom = 0.08;
    controls.maxZoom = 12;
    controls.zoomSpeed = 1.1;
  };
  configureControls();

  // Crisp architectural lighting rig (strong key-to-fill contrast + procedural sky PMREM IBL)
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

  const hemiLight = new THREE.HemisphereLight(0x94c6f5, 0x6b604e, 0.36);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8eb, 3.35);
  sunLight.position.set(920, 1240, 595);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sunLight.shadow.camera.near = 60;
  sunLight.shadow.camera.far = 4800;
  let currentSB = 380;
  sunLight.shadow.camera.left = -currentSB;
  sunLight.shadow.camera.right = currentSB;
  sunLight.shadow.camera.top = currentSB;
  sunLight.shadow.camera.bottom = -currentSB;
  sunLight.shadow.bias = -0.00022;
  sunLight.shadow.normalBias = 0.12;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Cool cerulean fill positioned opposite sun to lift shaded architectural facades cleanly
  const rimLight = new THREE.DirectionalLight(0x86baf2, 0.22);
  rimLight.position.set(-1400, 950, -1600);
  scene.add(rimLight);

  let currentMode = DEFAULT_VISUAL_MODE;
  let currentHour = 9.75; // 09:45 PAGI — crisp short daytime Mode Cerah shadows
  let currentWeather = 'cerah';
  let requestedShadows = true;
  let activeShadows = true;
  let lastShadowFrame = -Infinity;
  let daylightIllustration = false;
  let lastMotionTime = -Infinity;
  let motionDprActive = false;
  const prevCamPos = new THREE.Vector3();
  const prevCamTgt = new THREE.Vector3();
  const prevCamQuat = new THREE.Quaternion();
  let prevCamZoom = activeCam.zoom;
  let lastViewHalfH = -1;

  function syncPrevCameraState() {
    prevCamPos.copy(activeCam.position);
    prevCamTgt.copy(controls.target);
    prevCamQuat.copy(activeCam.quaternion);
    prevCamZoom = activeCam.zoom;
  }

  function applyPixelRatio(nextDpr) {
    if (nextDpr === dpr) return;
    dpr = nextDpr;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (composer && bloomPass?.enabled) {
      syncComposerSize();
    }
  }
  let lastSnapX = Number.NaN;
  let lastSnapY = Number.NaN;
  let lastSnapZ = Number.NaN;
  let lastIsMacro = null;
  const sunDir = new THREE.Vector3(0.56, 0.75, 0.36).normalize();
  let tween = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function applyOrthoFrustum(halfH) {
    const safeHalfH = Math.max(45, halfH);
    const asp = Math.max(1, window.innerWidth) / Math.max(1, window.innerHeight);
    orthoCam.left = -safeHalfH * asp;
    orthoCam.right = safeHalfH * asp;
    orthoCam.top = safeHalfH;
    orthoCam.bottom = -safeHalfH;
    orthoCam.updateProjectionMatrix();
  }

  function getEffectiveViewHalfH() {
    if (projMode === 'ortho') {
      return orthoCam.top / Math.max(0.05, orthoCam.zoom);
    }
    const dist = activeCam.position.distanceTo(controls.target);
    return dist * PERSP_TAN_HALF_FOV;
  }

  function applyFogForDistance(isMacro) {
    if (currentWeather === 'hujan') {
      scene.fog.near = 1800;
      scene.fog.far = 22000;
    } else if (currentWeather === 'berawan') {
      scene.fog.near = isMacro ? 34000 : 5200;
      scene.fog.far = isMacro ? 98000 : 48000;
    } else {
      // Crystal clear sunlit Mode Cerah; thin matching sky fog keeps Gunung Slamet crisp north
      scene.fog.near = isMacro ? 48000 : 6800;
      scene.fog.far = isMacro ? 135000 : 68000;
    }
    lastIsMacro = isMacro;
  }

  function updateShadowRig(force = false) {
    const camDist = activeCam.position.distanceTo(controls.target);
    const viewHalfH = getEffectiveViewHalfH();
    const isMacro = viewHalfH > MACRO_HALF_H_THRESHOLD || camDist > MACRO_DIST_THRESHOLD;
    const shouldCast = requestedShadows && !isMacro;

    if (shouldCast !== activeShadows) {
      activeShadows = shouldCast;
      sunLight.castShadow = shouldCast;
      renderer.shadowMap.enabled = shouldCast;
      renderer.shadowMap.autoUpdate = shouldCast;
    }

    if (force && shouldCast) renderer.shadowMap.needsUpdate = true;
    if (isMacro !== lastIsMacro || force) {
      applyFogForDistance(isMacro);
    }

    // Tight follow-target shadow frustum scaled by visible ortho/persp span (~0.25-0.45 m/texel)
    const nextSB = clamp(viewHalfH * 1.85, 220, 960);
    const sbChanged = Math.abs(nextSB - currentSB) > 2;
    if (sbChanged || force) {
      currentSB = nextSB;
      sunLight.shadow.camera.left = -currentSB;
      sunLight.shadow.camera.right = currentSB;
      sunLight.shadow.camera.top = currentSB;
      sunLight.shadow.camera.bottom = -currentSB;
      sunLight.shadow.camera.near = 60;
      const sunDist = Math.max(1600, currentSB * 1.55);
      sunLight.shadow.camera.far = sunDist + currentSB * 2.4;
      sunLight.shadow.camera.updateProjectionMatrix();
    }

    // Quantize sun target to exact shadow-map texel grid to eliminate shadow edge crawl
    const texelSize = (2 * currentSB) / SHADOW_MAP_SIZE;
    const sx = Math.round(controls.target.x / texelSize) * texelSize;
    const sy = Math.round(controls.target.y / texelSize) * texelSize;
    const sz = Math.round(controls.target.z / texelSize) * texelSize;

    const targetMoved =
      sx !== lastSnapX || sy !== lastSnapY || sz !== lastSnapZ || sbChanged || force;

    if (targetMoved) {
      const sunDist = Math.max(1600, currentSB * 1.55);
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

    lastViewHalfH = viewHalfH;
  }

  function updateLighting() {
    // Sun arc from East (+X, 06:00) through high morning/midday (~48-68 deg) to West (-X, 18:00)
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
      currentWeather === 'hujan' ? 0.34 : currentWeather === 'berawan' ? 0.68 : 1.0;
    const isIlus = currentMode === 'ilustrasi';
    const isNight = nightAmt > 0.5;
    daylightIllustration = isIlus && nightAmt === 0;
    if (bloomPass) bloomPass.enabled = !daylightIllustration;

    // Light blue daytime sky & thin matching fog (Mode Cerah parity)
    const daySky =
      currentWeather === 'hujan'
        ? 0x738a9e
        : currentWeather === 'berawan'
          ? 0xa4bfd6
          : isIlus
            ? 0xa8d3f4
            : 0x9bc9ec;
    const duskSky = 0xe8a87c;
    const nightSky = 0x162230;
    const skyCol = new THREE.Color(daySky);
    const isEarlyMorning = currentHour < 8.5;
    const isLate = currentHour > 15.8;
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
        bakeSkyPMREM(0x749fc9, 0xc0d4e6, 0x726c5c);
      } else {
        bakeSkyPMREM(0x3f88df, 0xcce5fa, 0x7a705d);
      }
    }
    scene.environmentIntensity = isNight
      ? 0.14
      : currentWeather === 'hujan'
        ? 0.22
        : currentWeather === 'berawan'
          ? 0.32
          : isIlus
            ? 0.38
            : 0.42;

    const sunCol = isNight
      ? new THREE.Color(0x9fb8e8)
      : isLate
        ? new THREE.Color(0xffdda8)
        : isEarlyMorning
          ? new THREE.Color(0xfff1d4)
          : new THREE.Color(0xfff8eb);
    sunLight.color.copy(sunCol);
    // Calibrated physical key flux keeps brightest white roofs & clouds < 1.22 pre-exposure bloom threshold
    // while AgX exposure delivers bright sunlit clarity and crisp 4.7:1 key-to-fill architectural shadow contrast.
    sunLight.intensity = (isIlus ? 3.35 : 3.60) * weatherDim * (1 - nightAmt * 0.78);
    hemiLight.color.setHex(isIlus && currentWeather === 'cerah' ? 0x9ecbf5 : 0x8bc0f0);
    hemiLight.groundColor.setHex(0x6b604e);
    hemiLight.intensity = (isIlus ? 0.36 : 0.34) * (0.72 + weatherDim * 0.28) * (1 - nightAmt * 0.62);
    // Cool cerulean fill positioned opposite sun to separate shaded vertical walls cleanly without washing cast shadows
    rimLight.color.setHex(0x86baf2);
    rimLight.position.set(-sunDir.x * 1600, 950, -sunDir.z * 1600);
    rimLight.intensity = (isIlus ? 0.22 : 0.18) * (1 - nightAmt * 0.5);

    renderer.toneMappingExposure = isNight
      ? 0.94
      : currentWeather === 'hujan'
        ? 1.00
        : currentWeather === 'berawan'
          ? 1.10
          : isIlus
            ? 1.32
            : 1.22;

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
    const ray = oldPos.clone().sub(oldTgt);
    const oldDist = Math.max(1, ray.length());
    const rayDir = ray.multiplyScalar(1 / oldDist);

    if (next === 'ortho') {
      const effHalfH = Math.max(45, oldDist * PERSP_TAN_HALF_FOV);
      orthoCam.zoom = 1;
      applyOrthoFrustum(effHalfH);
      orthoCam.position.copy(oldPos);
    } else {
      // Preserve exact apparent zoom when transitioning Ortho -> Persp
      const effHalfH = orthoCam.top / Math.max(0.05, orthoCam.zoom);
      const desiredDist = clamp(
        effHalfH / PERSP_TAN_HALF_FOV,
        controls.minDistance,
        controls.maxDistance
      );
      perspCam.position.copy(oldTgt).addScaledVector(rayDir, desiredDist);
    }

    projMode = next;
    activeCam = next === 'ortho' ? orthoCam : perspCam;
    if (renderPass) renderPass.camera = activeCam;

    controls.dispose();
    controls = new OrbitControls(activeCam, canvas);
    configureControls();
    controls.target.copy(oldTgt);
    controls.update();
    syncPrevCameraState();
    updateShadowRig(true);
    return projMode;
  }

  function flyTo(pos, target, durationMs = 0, targetHalfH = null) {
    const toPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
    const toTgt = new THREE.Vector3(target[0], target[1], target[2]);
    const toDist = Math.max(1, toPos.distanceTo(toTgt));
    const resolvedHalfH = Math.max(
      45,
      Number.isFinite(targetHalfH) ? targetHalfH : toDist * PERSP_TAN_HALF_FOV
    );

    if (durationMs <= 0) {
      tween = null;
      // Flush residual OrbitControls damping deltas before snapping to the preset pose.
      const wasDamping = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = wasDamping;
      activeCam.position.copy(toPos);
      controls.target.copy(toTgt);
      orthoCam.zoom = 1;
      applyOrthoFrustum(resolvedHalfH);
      controls.update();
      syncPrevCameraState();
      lastMotionTime = -Infinity;
      motionDprActive = false;
      applyPixelRatio(getTargetPixelRatio());
      updateShadowRig(true);
      return;
    }

    const fromHalfH = getEffectiveViewHalfH();
    orthoCam.zoom = 1;
    applyOrthoFrustum(fromHalfH);

    tween = {
      start: performance.now(),
      duration: durationMs,
      fromPos: activeCam.position.clone(),
      toPos,
      fromTgt: controls.target.clone(),
      toTgt,
      fromHalfH,
      toHalfH: resolvedHalfH,
    };
  }

  function update(now) {
    const tweenActive = tween !== null;
    if (tween) {
      const t = Math.min(1, (now - tween.start) / tween.duration);
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      activeCam.position.lerpVectors(tween.fromPos, tween.toPos, ease);
      controls.target.lerpVectors(tween.fromTgt, tween.toTgt, ease);
      if (projMode === 'ortho') {
        const curHalfH = tween.fromHalfH + (tween.toHalfH - tween.fromHalfH) * ease;
        orthoCam.zoom = 1;
        applyOrthoFrustum(curHalfH);
      }
      if (t >= 1) tween = null;
    }
    const controlsMoved = controls.update();
    const viewHalfH = getEffectiveViewHalfH();
    const moving = hasPerceptibleCameraMotion({
      posDelta: activeCam.position.distanceTo(prevCamPos),
      tgtDelta: controls.target.distanceTo(prevCamTgt),
      zoomRelDelta: Math.abs(activeCam.zoom - prevCamZoom) / Math.max(1e-4, prevCamZoom),
      quatAngle: activeCam.quaternion.angleTo(prevCamQuat),
      viewHalfH,
      hasTween: tweenActive,
    });
    syncPrevCameraState();

    const targetDpr = getTargetPixelRatio();
    const dprState = resolveDynamicPixelRatio({
      moving,
      targetDpr,
      motionDprActive,
      now,
      lastMotionTime,
      restoreMs: MOTION_DPR_RESTORE_MS,
    });
    motionDprActive = dprState.motionDprActive;
    lastMotionTime = dprState.lastMotionTime;
    if (dprState.dpr !== dpr) {
      applyPixelRatio(dprState.dpr);
    }

    if (
      Math.abs(viewHalfH - lastViewHalfH) > 1.0 ||
      Math.abs(controls.target.x - lastSnapX) > 0.5 ||
      Math.abs(controls.target.y - lastSnapY) > 0.5 ||
      Math.abs(controls.target.z - lastSnapZ) > 0.5
    ) {
      updateShadowRig(false);
    }
    // Reuse the projected shadow map between 30 Hz updates during daytime camera motion.
    renderer.shadowMap.autoUpdate = computeShadowAutoUpdate({
      activeShadows,
      moving: controlsMoved || tweenActive,
      daylightIllustration,
      now,
      lastShadowFrame,
    });
    if (activeShadows && (renderer.shadowMap.autoUpdate || renderer.shadowMap.needsUpdate)) {
      lastShadowFrame = now;
    }
  }

  function render() {
    if (shouldUsePostComposer(composer, renderPass, bloomPass)) {
      renderPass.camera = activeCam;
      syncComposerSize();
      try {
        composer.render();
        return;
      } catch (err) {
        console.warn('[PurwokertoSim] EffectComposer render failed, switching to direct render:', err);
        disableComposerFallback();
      }
    }
    renderer.render(scene, activeCam);
  }

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const asp = w / h;
    const targetDpr = getTargetPixelRatio();
    if (targetDpr <= 1) motionDprActive = false;
    const nextDpr = motionDprActive && targetDpr > 1 ? 1 : targetDpr;
    if (nextDpr !== dpr) {
      dpr = nextDpr;
      renderer.setPixelRatio(dpr);
    }
    perspCam.aspect = asp;
    perspCam.updateProjectionMatrix();
    applyOrthoFrustum(orthoCam.top);
    renderer.setSize(w, h, false);
    if (composer && bloomPass?.enabled) {
      syncComposerSize();
    }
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
    window.__inspectTarget = (x, z, radius = 320, view = 'obliqueSE', zoom = 1) => {
      const sampler = getSampler();
      const y = sampler ? sampler.getTerrainHeight(x, z) : 0;
      const halfH = Math.max(22, radius * 0.85);
      const dist = Math.max(320, halfH / PERSP_TAN_HALF_FOV);
      // 48 deg elevation tilt above horizontal (polar angle 42 deg from zenith) for oblique diorama inspection
      const obliqueElevRad = (48 * Math.PI) / 180;
      const dy = dist * Math.sin(obliqueElevRad);
      const horiz = dist * Math.cos(obliqueElevRad);
      const offsets = {
        plan: [0, dist * 0.998, dist * 0.06],
        obliqueN: [0, dy, -horiz],
        obliqueS: [0, dy, horiz],
        obliqueNE: [horiz * 0.707, dy, -horiz * 0.707],
        obliqueNW: [-horiz * 0.707, dy, -horiz * 0.707],
        obliqueSE: [horiz * 0.64, dy, horiz * 0.77],
        obliqueSW: [-horiz * 0.64, dy, horiz * 0.77],
        grazingN: [0, Math.max(95, dist * 0.22), -dist * 0.97],
        grazingS: [0, Math.max(95, dist * 0.22), dist * 0.97],
        grazingE: [dist * 0.97, Math.max(95, dist * 0.22), 0],
        grazingW: [-dist * 0.97, Math.max(95, dist * 0.22), 0],
      };
      const off = offsets[view] || offsets.obliqueSE;
      flyTo([x + off[0], y + off[1], z + off[2]], [x, y, z], 0, halfH);
      orthoCam.zoom = zoom;
      orthoCam.updateProjectionMatrix();
      render();
      return { x, y, z, radius, halfH, view, projection: projMode };
    };
  }

  function getMaxAnisotropy() {
    return renderer.capabilities.getMaxAnisotropy();
  }

  function getRendererInfo() {
    return {
      pixelRatio: renderer.getPixelRatio(),
      maxAnisotropy: getMaxAnisotropy(),
      msaaSamples: activeMsaaSamples,
      toneMapping: toneMappingLabel(renderer.toneMapping),
      outputColorSpace: renderer.outputColorSpace,
      shadowMapSize: SHADOW_MAP_SIZE,
      shadowMapType: 'PCFSoftShadowMap',
      projection: projMode,
      bloomEnabled: Boolean(composer && bloomPass?.enabled),
      bloomThreshold: BLOOM_THRESHOLD,
      bloomStrength: BLOOM_STRENGTH,
      bloomRadius: BLOOM_RADIUS,
      postProcessing: Boolean(composer),
      calls: renderer.info?.render?.calls ?? 0,
      triangles: renderer.info?.render?.triangles ?? 0,
      geometries: renderer.info?.memory?.geometries ?? 0,
      textures: renderer.info?.memory?.textures ?? 0,
    };
  }

  updateLighting();
  syncPrevCameraState();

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
    getViewHalfH: () => getEffectiveViewHalfH(),
    getMaxAnisotropy,
    getRendererInfo,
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
