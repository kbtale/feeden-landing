import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildBabyYodaCharacter } from "./babyYodaCharacterMesh";
import { buildFeedenCharacter } from "./feedenCharacterMesh";

export interface MorphParameters {
  progress: number;
  rotationY: number;
  headMorph: number;
  hairScale: number;
  micScale: number;
  earScale: number;
  ringScale: number;
  eyeGlow: number;
  cloakLift: number;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function computeMorphParameters(rawProgress: number): MorphParameters {
  const progress = clamp01(rawProgress);
  const eased = smoothstep(0, 1, progress);
  return {
    progress,
    rotationY: eased * Math.PI * 2,
    headMorph: smoothstep(0.26, 0.88, progress),
    hairScale: 1 - smoothstep(0.42, 0.58, progress),
    micScale: 1 - smoothstep(0.05, 0.44, progress),
    earScale: smoothstep(0.42, 0.92, progress),
    ringScale: smoothstep(0.56, 0.96, progress),
    eyeGlow: smoothstep(0.42, 0.62, progress),
    cloakLift: smoothstep(0.42, 0.68, progress),
  };
}

export interface FeedenYodaController {
  setTargetProgress: (progress: number) => void;
  setPointer: (x: number, y: number) => void;
  dispose: () => void;
}

export function mountFeedenYodaScene(
  canvas: HTMLCanvasElement,
  initialProgress = 0,
  onReady?: () => void,
): FeedenYodaController | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.34;
  roomEnv.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, -0.02, 7.65);

  const keyLight = new THREE.DirectionalLight(0xfff3e4, 1.9);
  keyLight.position.set(3.0, 4.0, 5.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd9e8ff, 0.68);
  fillLight.position.set(-3.4, 1.4, 3.6);
  scene.add(fillLight);

  const coolBackRim = new THREE.DirectionalLight(0xc2dcff, 1.3);
  coolBackRim.position.set(-2.8, 3.8, -4.2);
  scene.add(coolBackRim);

  const limeRimLight = new THREE.PointLight(0x8bff2a, 1.1, 18);
  limeRimLight.position.set(3.2, 1.8, -2.6);
  scene.add(limeRimLight);

  const root = new THREE.Group();
  scene.add(root);

  const feedenRig = buildFeedenCharacter();
  const babyYodaRig = buildBabyYodaCharacter();
  root.add(feedenRig.group);
  root.add(babyYodaRig.group);

  let targetProgress = clamp01(initialProgress);
  let currentProgress = targetProgress;
  let pointerX = 0;
  let pointerY = 0;
  let frameId = 0;
  let disposed = false;
  let readyNotified = false;

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    if (disposed) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || 480));
    const height = Math.max(1, Math.round(rect.height || 480));
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function applyMorph(progress: number, timeSec: number) {
    const state = computeMorphParameters(progress);

    const introRaw = prefersReducedMotion ? 1 : clamp01(timeSec / 1.0);
    const introEase = 1 - Math.pow(1 - introRaw, 3);
    const introYaw = (1 - introEase) * -0.72;
    const introLift = (1 - introEase) * -0.28;
    const introScale = 0.88 + introEase * 0.12;

    const idleYaw = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.65) * 0.08 * introEase;
    const idleFloat = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.35) * 0.04 * introEase;
    const streamerTurnOffset = (1 - state.headMorph) * -0.1;

    root.rotation.y = state.rotationY + streamerTurnOffset + introYaw + idleYaw + pointerX * 0.28;
    root.rotation.x = pointerY * 0.15 + Math.sin(state.progress * Math.PI) * 0.05;
    root.position.y = idleFloat + introLift;
    root.scale.setScalar(introScale);

    const feedenVisibility = 1 - smoothstep(0.45, 0.52, progress);
    const yodaVisibility = smoothstep(0.48, 0.55, progress);

    feedenRig.group.visible = feedenVisibility > 0.01;
    const fScale = 0.82 + feedenVisibility * 0.18;
    feedenRig.group.scale.setScalar(fScale);

    const mScale = Math.max(0.001, state.micScale);
    feedenRig.micGroup.visible = state.micScale > 0.02;
    feedenRig.micGroup.scale.setScalar(mScale);
    feedenRig.micGroup.position.y = -1.16 - (1 - state.micScale) * 0.72;

    babyYodaRig.group.visible = yodaVisibility > 0.01;
    const yScale = 0.84 + yodaVisibility * 0.14;
    babyYodaRig.group.scale.setScalar(yScale);

    const swapPulse = Math.exp(-Math.pow((progress - 0.5) / 0.12, 2));
    keyLight.intensity = 1.85 * (0.65 + introEase * 0.35);
    limeRimLight.intensity = 1.1 + swapPulse * 4.8 + state.eyeGlow * 1.6;
  }

  resize();
  const resizeObserver =
    typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(canvas);

  const startMs = typeof performance !== "undefined" ? performance.now() : 0;
  let lastFrameMs = startMs;

  function renderFrame(now: number) {
    if (disposed) {
      return;
    }
    const dt = Math.min(0.12, Math.max(0.001, (now - lastFrameMs) * 0.001));
    lastFrameMs = now;
    const damping = prefersReducedMotion ? 1 : 1 - Math.exp(-7.5 * dt);
    currentProgress += (targetProgress - currentProgress) * damping;
    if (Math.abs(targetProgress - currentProgress) < 0.0008) {
      currentProgress = targetProgress;
    }

    applyMorph(currentProgress, Math.max(0, (now - startMs) * 0.001));
    renderer.render(scene, camera);
    if (!readyNotified) {
      readyNotified = true;
      onReady?.();
    }
    frameId = requestAnimationFrame(renderFrame);
  }

  frameId = requestAnimationFrame(renderFrame);

  return {
    setTargetProgress(next: number) {
      targetProgress = clamp01(next);
    },
    setPointer(x: number, y: number) {
      pointerX = Math.min(1, Math.max(-1, x));
      pointerY = Math.min(1, Math.max(-1, y));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver?.disconnect();
      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (!disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!disposedMats.has(mat)) {
              disposedMats.add(mat);
              mat.dispose();
            }
          }
        }
      });
      for (const tex of [...feedenRig.textures, ...babyYodaRig.textures]) {
        tex.dispose();
      }
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
