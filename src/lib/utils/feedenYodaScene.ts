import * as THREE from "three";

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
    hairScale: 1 - smoothstep(0.48, 0.74, progress),
    micScale: 1 - smoothstep(0.05, 0.44, progress),
    earScale: smoothstep(0.42, 0.94, progress),
    ringScale: smoothstep(0.56, 0.96, progress),
    eyeGlow: smoothstep(0.32, 0.8, progress),
    cloakLift: smoothstep(0.32, 0.86, progress),
  };
}

function gauss3(
  dx: number,
  dy: number,
  dz: number,
  sx: number,
  sy: number,
  sz: number,
): number {
  const ex = dx / sx;
  const ey = dy / sy;
  const ez = dz / sz;
  return Math.exp(-(ex * ex + ey * ey + ez * ez));
}

function softMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function sculptFeedenHeadPoint(nx: number, ny: number, nz: number): [number, number, number] {
  const absX = Math.abs(nx);
  const signX = nx < 0 ? -1 : 1;
  const frontMask = smoothstep(-0.15, 0.45, nz);
  const backMask = smoothstep(0.1, -0.55, nz);

  let y = ny * 0.98;
  let x = nx * 0.8;
  let z = nz * (0.9 + backMask * 0.08);

  const sidePlaneLimit =
    0.74 -
    smoothstep(0.08, -0.52, ny) * 0.11 -
    smoothstep(-0.48, -0.94, ny) * 0.24;
  const sideRegion = smoothstep(0.32, 0.78, absX) * (1 - smoothstep(0.62, 0.94, ny));
  const clampedAbsX = softMin(Math.abs(x), sidePlaneLimit, 0.11);
  x = signX * (Math.abs(x) * (1 - sideRegion) + clampedAbsX * sideRegion);

  const foreheadFlatten =
    smoothstep(0.28, 0.72, ny) * smoothstep(0.35, 0.85, nz) * (1 - smoothstep(0.45, 0.85, absX));
  z -= foreheadFlatten * 0.05;

  const browRidgeY = 0.25 + 0.04 * Math.min(1, absX * 2.0);
  const browShelf = gauss3(nx, ny - browRidgeY, nz - 0.86, 0.45, 0.085, 0.26);
  z += browShelf * 0.082;

  const glabellaDip = gauss3(nx, ny - 0.22, nz - 0.92, 0.065, 0.065, 0.16);
  z -= glabellaDip * 0.025;

  const eyeSocket =
    gauss3(nx - 0.28, ny - 0.11, nz - 0.87, 0.17, 0.11, 0.25) +
    gauss3(nx + 0.28, ny - 0.11, nz - 0.87, 0.17, 0.11, 0.25);
  z -= eyeSocket * 0.095;

  const zygomatic = gauss3(absX - 0.56, ny + 0.02, nz - 0.62, 0.25, 0.17, 0.34);
  x += signX * zygomatic * 0.042;
  z += zygomatic * 0.036;

  const buccalSubtle = gauss3(absX - 0.48, ny + 0.25, nz - 0.52, 0.24, 0.2, 0.34);
  x -= signX * buccalSubtle * 0.018;
  z -= buccalSubtle * 0.014;

  const gonialCorner = gauss3(absX - 0.56, ny + 0.43, nz + 0.02, 0.22, 0.18, 0.3);
  x += signX * gonialCorner * 0.042;

  const jawBody = gauss3(absX - 0.33, ny + 0.6, nz - 0.46, 0.24, 0.15, 0.32) * frontMask;
  x += signX * jawBody * 0.028;
  z += jawBody * 0.042;

  const chinCenter = gauss3(nx, ny + 0.72, nz - 0.58, 0.24, 0.16, 0.3);
  const chinCorners = gauss3(absX - 0.16, ny + 0.71, nz - 0.55, 0.15, 0.14, 0.26);
  z += chinCenter * 0.11 + chinCorners * 0.038;
  x += signX * chinCorners * 0.022;
  y -= chinCenter * 0.035;

  const submentalCutoff = -0.58 - frontMask * 0.24 + absX * 0.28;
  const underJaw = smoothstep(submentalCutoff + 0.08, submentalCutoff - 0.22, y);
  y += underJaw * 0.15;
  z -= underJaw * 0.14 * frontMask;
  x *= 1 - underJaw * 0.22;

  const noseBridge = gauss3(nx, ny - 0.01, nz - 0.96, 0.072, 0.2, 0.24);
  const noseTip = gauss3(nx, ny + 0.13, nz - 0.96, 0.078, 0.076, 0.22);
  const noseWings =
    gauss3(nx - 0.095, ny + 0.155, nz - 0.92, 0.056, 0.045, 0.16) +
    gauss3(nx + 0.095, ny + 0.155, nz - 0.92, 0.056, 0.045, 0.16);
  z += noseBridge * 0.095 + noseTip * 0.16 + noseWings * 0.048;
  y -= noseTip * 0.014;

  const philtrumDip = gauss3(nx, ny + 0.255, nz - 0.9, 0.04, 0.055, 0.14);
  const upperLip = gauss3(nx, ny + 0.34, nz - 0.89, 0.175, 0.044, 0.18);
  const mouthLineY = -0.385 - 0.008 * Math.min(1, (nx / 0.21) * (nx / 0.21));
  const mouthCrease = gauss3(nx, ny - mouthLineY, nz - 0.89, 0.19, 0.022, 0.16);
  const lowerLip = gauss3(nx, ny + 0.425, nz - 0.87, 0.155, 0.048, 0.18);
  const mentolabial = gauss3(nx, ny + 0.545, nz - 0.83, 0.16, 0.052, 0.18);
  z +=
    -philtrumDip * 0.016 +
    upperLip * 0.055 -
    mouthCrease * 0.036 +
    lowerLip * 0.062 -
    mentolabial * 0.042;

  return [x, y, z];
}

function sculptYodaHeadPoint(nx: number, ny: number, nz: number): [number, number, number] {
  let x = nx * 1.06;
  let y = ny * 0.88;
  let z = nz * 0.96;

  const browTargetY = 0.22 + 0.08 * Math.min(1, Math.abs(nx) * 1.9);
  const fierceBrow = gauss3(nx, ny - browTargetY, nz - 0.86, 0.52, 0.12, 0.28);
  z += fierceBrow * 0.115;

  const cheekFlare = gauss3(Math.abs(nx) - 0.62, ny + 0.14, nz - 0.5, 0.34, 0.26, 0.38);
  x += Math.sign(nx) * cheekFlare * 0.085;

  const chinTaper = gauss3(nx, ny + 0.68, nz - 0.52, 0.32, 0.24, 0.36);
  z += chinTaper * 0.045;

  return [x, y, z];
}

function createMorphedHeadGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 128, 96, -Math.PI / 2, Math.PI * 2);
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  const count = posAttr.count;
  const yodaPositions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    const [fx, fy, fz] = sculptFeedenHeadPoint(nx, ny, nz);
    posAttr.setXYZ(i, fx, fy, fz);

    const [yx, yy, yz] = sculptYodaHeadPoint(nx, ny, nz);
    yodaPositions[i * 3] = yx;
    yodaPositions[i * 3 + 1] = yy;
    yodaPositions[i * 3 + 2] = yz;
  }

  geometry.morphAttributes.position = [new THREE.BufferAttribute(yodaPositions, 3)];
  geometry.computeVertexNormals();
  return geometry;
}

function createBowlFringeHairGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(
    1,
    112,
    72,
    -Math.PI / 2,
    Math.PI * 2,
    0,
    Math.PI * 0.78,
  );
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    const az = Math.atan2(nx, nz);
    const frontWeight = smoothstep(0.14, 0.68, nz);
    const backWeight = smoothstep(-0.08, -0.62, nz);
    const sideWeight = 1 - Math.max(frontWeight, backWeight);

    const choppyFringe =
      Math.sin(az * 14 + 0.35) * 0.028 +
      Math.cos(az * 27 - 0.6) * 0.018 +
      Math.sin(az * 43) * 0.008;
    const partNotch = gauss3(nx - 0.24, ny - 0.32, nz - 0.85, 0.11, 0.16, 0.3) * 0.055;
    const frontEdgeY = 0.295 - nx * 0.055 + choppyFringe + partNotch;
    const sideEdgeY = 0.175 + Math.sin(az * 18) * 0.012;
    const backEdgeY = -0.34;
    const edgeY =
      frontWeight * frontEdgeY + sideWeight * sideEdgeY + backWeight * backEdgeY;

    const crownBoost = 1.075 + smoothstep(0.15, 0.95, ny) * 0.085;
    const sideFull = 0.855 + sideWeight * smoothstep(0.15, 0.78, ny) * 0.055;
    const frontFull = 0.945 + frontWeight * smoothstep(0.18, 0.72, ny) * 0.07;
    const backFull = 1.035 + backWeight * smoothstep(-0.3, 0.62, ny) * 0.05;

    let y = ny * 1.12 + 0.04;
    if (y < edgeY) {
      y = edgeY;
    }

    const nearEdge = smoothstep(0.22, 0, y - edgeY);
    const strandGroove =
      (Math.sin(az * 34 + ny * 3.2) * 0.013 + Math.cos(az * 58) * 0.007) *
      (1 - smoothstep(0.72, 0.98, ny));

    const rx = (sideWeight * sideFull + (1 - sideWeight) * 0.84) * (1 - nearEdge * 0.038);
    const rz =
      (frontWeight * frontFull + backWeight * backFull + sideWeight * 0.95) *
      (1 - nearEdge * 0.025);

    const x = nx * rx * (1 + strandGroove);
    const z = nz * rz * (1 + strandGroove) + frontWeight * nearEdge * 0.042;

    if (ny > 0.7) {
      y = ny * crownBoost + 0.05;
    }

    posAttr.setXYZ(i, x, y, z);
  }

  geometry.computeVertexNormals();
  return geometry;
}

function createHairTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === "undefined") {
    return { map: null, bumpMap: null };
  }
  const width = 1024;
  const height = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cctx = colorCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bctx = bumpCanvas.getContext("2d");

  if (!cctx || !bctx) {
    return { map: null, bumpMap: null };
  }

  cctx.fillStyle = "#0F1217";
  cctx.fillRect(0, 0, width, height);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, width, height);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 640; i++) {
    const x = rand() * width;
    const strandW = 1 + rand() * 3.2;
    const shade = Math.round(11 + rand() * 24);
    const blueTint = Math.round(shade + 4 + rand() * 6);
    cctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${blueTint})`;
    cctx.fillRect(x, 0, strandW, height);

    const bumpVal = Math.round(70 + rand() * 145);
    bctx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
    bctx.fillRect(x, 0, strandW, height);
  }

  const crownSheen = cctx.createLinearGradient(0, height * 0.16, 0, height * 0.36);
  crownSheen.addColorStop(0, "rgba(255,255,255,0)");
  crownSheen.addColorStop(0.5, "rgba(180,200,224,0.09)");
  crownSheen.addColorStop(1, "rgba(255,255,255,0)");
  cctx.fillStyle = crownSheen;
  cctx.fillRect(0, height * 0.16, width, height * 0.2);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createSculptedBrowGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.155, -0.022);
  shape.quadraticCurveTo(-0.02, 0.032, 0.155, -0.008);
  shape.quadraticCurveTo(0.02, -0.026, -0.155, -0.048);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
  geometry.center();
  return geometry;
}

function createSculptedTorsoGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(
    1,
    88,
    56,
    -Math.PI / 2,
    Math.PI * 2,
    Math.PI * 0.13,
    Math.PI * 0.79,
  );
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    const neckTaper = smoothstep(0.54, 0.93, ny);
    const traps = gauss3(Math.abs(nx) - 0.34, ny - 0.62, nz + 0.1, 0.28, 0.24, 0.36);
    const deltoid = gauss3(Math.abs(nx) - 0.9, ny - 0.26, nz, 0.3, 0.32, 0.48);
    const pecs =
      gauss3(Math.abs(nx) - 0.34, ny - 0.08, nz - 0.78, 0.34, 0.28, 0.36);
    const sternum = gauss3(nx, ny - 0.05, nz - 0.85, 0.1, 0.34, 0.24);
    const waistTaper = smoothstep(0.05, -0.68, ny) * 0.18;
    const clothFold = Math.sin(nx * 14 + ny * 9) * 0.012 * smoothstep(0.45, -0.45, ny);

    const rx = (1.42 - waistTaper) * (1 - neckTaper * 0.72) + deltoid * 0.14;
    const ry = 0.88;
    const rz = 0.62 * (1 - neckTaper * 0.42) + pecs * 0.12 - sternum * 0.032 + clothFold;

    const x = nx * rx;
    let y = ny * ry - 1.18 + traps * 0.09;
    const z = nz * rz - 0.08;

    if (ny < -0.58) {
      y = -1.68;
    }

    posAttr.setXYZ(i, x, y, z);
  }

  geometry.computeVertexNormals();
  return geometry;
}

function createFeedenFaceTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, "#BC886C");
  baseGrad.addColorStop(0.44, "#CC977B");
  baseGrad.addColorStop(0.75, "#C1896D");
  baseGrad.addColorStop(1, "#9B664E");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  const napeFade = ctx.createLinearGradient(0, height * 0.26, 0, height * 0.66);
  napeFade.addColorStop(0, "rgba(16, 18, 22, 0.66)");
  napeFade.addColorStop(0.6, "rgba(24, 24, 26, 0.28)");
  napeFade.addColorStop(1, "rgba(24, 24, 26, 0)");
  ctx.fillStyle = napeFade;
  ctx.fillRect(0, height * 0.26, width * 0.29, height * 0.4);
  ctx.fillRect(width * 0.71, height * 0.26, width * 0.29, height * 0.4);

  const cx = width * 0.5;
  const foreheadShadow = ctx.createLinearGradient(0, height * 0.23, 0, height * 0.4);
  foreheadShadow.addColorStop(0, "rgba(34, 20, 14, 0.48)");
  foreheadShadow.addColorStop(1, "rgba(34, 20, 14, 0)");
  ctx.fillStyle = foreheadShadow;
  ctx.fillRect(cx - 170, height * 0.23, 340, height * 0.17);

  for (const dir of [-1, 1]) {
    const ex = cx + dir * 48;
    const ey = height * 0.46;
    const socket = ctx.createRadialGradient(ex, ey, 5, ex, ey, 36);
    socket.addColorStop(0, "rgba(68, 36, 26, 0.28)");
    socket.addColorStop(1, "rgba(68, 36, 26, 0)");
    ctx.fillStyle = socket;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    const cheekHighX = cx + dir * 72;
    const cheekHighY = height * 0.525;
    const cheekLight = ctx.createRadialGradient(cheekHighX, cheekHighY, 2, cheekHighX, cheekHighY, 34);
    cheekLight.addColorStop(0, "rgba(232, 188, 165, 0.14)");
    cheekLight.addColorStop(1, "rgba(232, 188, 165, 0)");
    ctx.fillStyle = cheekLight;
    ctx.beginPath();
    ctx.ellipse(cheekHighX, cheekHighY, 34, 16, dir * -0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  const jawContour = ctx.createLinearGradient(0, height * 0.76, 0, height * 0.92);
  jawContour.addColorStop(0, "rgba(76, 44, 34, 0)");
  jawContour.addColorStop(0.65, "rgba(64, 36, 28, 0.24)");
  jawContour.addColorStop(1, "rgba(52, 28, 22, 0.36)");
  ctx.fillStyle = jawContour;
  ctx.fillRect(cx - 210, height * 0.76, 420, height * 0.16);

  const noseShadow = ctx.createRadialGradient(cx, height * 0.562, 3, cx, height * 0.562, 24);
  noseShadow.addColorStop(0, "rgba(92, 52, 40, 0.34)");
  noseShadow.addColorStop(1, "rgba(92, 52, 40, 0)");
  ctx.fillStyle = noseShadow;
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.562, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(72, 40, 30, 0.38)";
  ctx.beginPath();
  ctx.ellipse(cx - 8.5, height * 0.562, 4.2, 2.2, 0.14, 0, Math.PI * 2);
  ctx.ellipse(cx + 8.5, height * 0.562, 4.2, 2.2, -0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(150, 92, 80, 0.52)";
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.631, 31, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(82, 44, 36, 0.8)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 30, height * 0.633);
  ctx.quadraticCurveTo(cx, height * 0.629, cx + 30, height * 0.633);
  ctx.stroke();

  const lowerLipHighlight = ctx.createRadialGradient(cx, height * 0.641, 1, cx, height * 0.641, 16);
  lowerLipHighlight.addColorStop(0, "rgba(226, 178, 160, 0.28)");
  lowerLipHighlight.addColorStop(1, "rgba(226, 178, 160, 0)");
  ctx.fillStyle = lowerLipHighlight;
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.641, 16, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createEyeTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.fillStyle = "#F0EAE4";
  ctx.fillRect(0, 0, 256, 128);

  const cx = 128;
  const cy = 64;

  const irisGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
  irisGrad.addColorStop(0, "#190F09");
  irisGrad.addColorStop(0.56, "#3D2316");
  irisGrad.addColorStop(0.9, "#1A100A");
  irisGrad.addColorStop(1, "#100906");
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#050404";
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx + 7.5, cy - 7.5, 4.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.beginPath();
  ctx.arc(cx - 5.5, cy + 5.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createNavyTeeTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === "undefined") {
    return { map: null, bumpMap: null };
  }
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bctx = bumpCanvas.getContext("2d");

  if (!ctx || !bctx) {
    return { map: null, bumpMap: null };
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#172C50");
  grad.addColorStop(0.5, "#132443");
  grad.addColorStop(1, "#0D1A32");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
  bctx.fillStyle = "rgba(210, 210, 210, 0.18)";
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
    bctx.fillRect(0, y, width, 1);
  }
  bctx.fillStyle = "rgba(60, 60, 60, 0.16)";
  for (let x = 0; x < width; x += 4) {
    bctx.fillRect(x, 0, 1, height);
  }

  ctx.fillStyle = "#0E1B32";
  ctx.fillRect(0, 0, width, 38);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(width, 38);
  ctx.stroke();

  const cx = width * 0.5;
  const boxW = 248;
  const boxH = 110;
  const boxX = cx - boxW / 2;
  const boxY = 176;

  ctx.fillStyle = "#0F1D37";
  ctx.fillRect(boxX - 4, boxY - 4, boxW + 8, boxH + 8);

  const barCount = 62;
  const barStep = boxW / barCount;
  for (let i = 0; i < barCount; i++) {
    const x = boxX + i * barStep;
    const isLight = i % 2 === 0;
    ctx.fillStyle = isLight ? "#D2DCE8" : "#1E3255";
    ctx.fillRect(x, boxY, Math.max(1.4, barStep * 0.56), 49);
    ctx.fillRect(x + barStep * 0.14, boxY + 56, Math.max(1.4, barStep * 0.56), 52);

    bctx.fillStyle = isLight ? "#A6A6A6" : "#707070";
    bctx.fillRect(x, boxY, Math.max(1.4, barStep * 0.56), 49);
    bctx.fillRect(x + barStep * 0.14, boxY + 56, Math.max(1.4, barStep * 0.56), 52);
  }

  ctx.fillStyle = "#142646";
  ctx.fillRect(boxX, boxY + 49, boxW, 7);

  ctx.fillStyle = "#CAD6E4";
  ctx.fillRect(boxX + boxW - 28, boxY + boxH + 9, 26, 5);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createMicMeshTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const width = 256;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.fillStyle = "#0B131E";
  ctx.fillRect(0, 0, width, height);

  const cols = 22;
  const rows = 22;
  const stepX = width / cols;
  const stepY = height / rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const offset = row % 2 === 0 ? 0 : stepX * 0.5;
      const x = (col * stepX + offset) % width;
      const y = row * stepY + stepY * 0.5;
      const t = row / rows;
      ctx.fillStyle = t < 0.45 ? "#63F5FF" : "#22B8F2";
      ctx.beginPath();
      ctx.arc(x, y, 2.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createYodaEarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.22);
  shape.quadraticCurveTo(0.6, 0.32, 1.28, 0.38);
  shape.quadraticCurveTo(0.76, -0.14, 0, -0.24);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  geometry.center();
  geometry.translate(0.6, 0, 0);
  return geometry;
}

function createInnerEarGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0.08, 0.1);
  shape.quadraticCurveTo(0.56, 0.18, 1.08, 0.24);
  shape.quadraticCurveTo(0.64, -0.06, 0.08, -0.11);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createMascotEyeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.28, 0.14);
  shape.quadraticCurveTo(-0.02, 0.05, 0.25, -0.07);
  shape.quadraticCurveTo(0.02, -0.19, -0.22, -0.06);
  shape.quadraticCurveTo(-0.31, 0.03, -0.28, 0.14);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
}

function createFdnBadgeTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = "#090E15";
  ctx.fillRect(14, 16, 228, 96);
  ctx.strokeStyle = "#8BFF2A";
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 18, 224, 92);
  ctx.fillStyle = "#8BFF2A";
  ctx.font = "700 62px 'Space Grotesk', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FDN", 128, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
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
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, -0.02, 7.45);

  const ambientLight = new THREE.AmbientLight(0xeef4f8, 0.92);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff2e4, 2.25);
  keyLight.position.set(3.2, 3.8, 4.9);
  scene.add(keyLight);

  const coolHairRim = new THREE.DirectionalLight(0xa8ccf8, 1.85);
  coolHairRim.position.set(-3.4, 4.2, -3.2);
  scene.add(coolHairRim);

  const jawSculptFill = new THREE.DirectionalLight(0xd9e8ff, 0.55);
  jawSculptFill.position.set(-3.0, -0.6, 2.8);
  scene.add(jawSculptFill);

  const limeRimLight = new THREE.PointLight(0x8bff2a, 1.4, 18);
  limeRimLight.position.set(-2.9, 1.8, -2.2);
  scene.add(limeRimLight);

  const emeraldFill = new THREE.PointLight(0x0d9f67, 1.4, 16);
  emeraldFill.position.set(3.2, -1.5, 2.4);
  scene.add(emeraldFill);

  const yodaFrontFill = new THREE.PointLight(0x4ade80, 0, 14);
  yodaFrontFill.position.set(0, 1.4, 3.8);
  scene.add(yodaFrontFill);

  const root = new THREE.Group();
  scene.add(root);

  const headAnchor = new THREE.Group();
  headAnchor.position.set(0, 0.44, 0);
  root.add(headAnchor);

  const neutralWhite = new THREE.Color("#FFFFFF");
  const yodaHeadTint = new THREE.Color("#1A3022");
  const skinSolidColor = new THREE.Color("#C79175");
  const yodaObsidianColor = new THREE.Color("#0D1913");
  const yodaLimeColor = new THREE.Color("#8BFF2A");
  const workingColor = new THREE.Color();

  const faceTexture = createFeedenFaceTexture();
  const headGeometry = createMorphedHeadGeometry();
  const headMaterial = new THREE.MeshStandardMaterial({
    color: neutralWhite.clone(),
    map: faceTexture ?? undefined,
    roughness: 0.56,
    metalness: 0.04,
  });

  const headMesh = new THREE.Mesh(headGeometry, headMaterial);
  headMesh.morphTargetInfluences = [0];
  headAnchor.add(headMesh);

  const hairGroup = new THREE.Group();
  const { map: hairMap, bumpMap: hairBumpMap } = createHairTextures();
  const hairMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hairMap ?? undefined,
    bumpMap: hairBumpMap ?? undefined,
    bumpScale: 0.028,
    roughness: 0.52,
    metalness: 0.08,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });

  const bowlHairMesh = new THREE.Mesh(createBowlFringeHairGeometry(), hairMaterial);
  bowlHairMesh.position.set(0, 0.01, -0.01);
  hairGroup.add(bowlHairMesh);
  headAnchor.add(hairGroup);

  const humanEarsGroup = new THREE.Group();
  const skinSolidMat = new THREE.MeshStandardMaterial({
    color: skinSolidColor.clone(),
    roughness: 0.6,
    metalness: 0.03,
  });
  const earInnerShadowMat = new THREE.MeshStandardMaterial({
    color: 0x98644d,
    roughness: 0.72,
  });

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.725, -0.02, -0.05);
    earPivot.rotation.y = side * -0.28;
    earPivot.rotation.z = side * -0.08;

    const earShell = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), skinSolidMat);
    earShell.scale.set(0.32, 1.04, 0.68);
    earPivot.add(earShell);

    const earHelix = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.028, 12, 24, Math.PI * 1.35),
      skinSolidMat,
    );
    earHelix.rotation.y = Math.PI / 2;
    earHelix.rotation.x = -0.35;
    earHelix.position.set(side * 0.022, 0.015, -0.015);
    earPivot.add(earHelix);

    const earBowl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), earInnerShadowMat);
    earBowl.scale.set(0.24, 0.76, 0.48);
    earBowl.position.set(side * 0.025, -0.01, 0.01);
    earPivot.add(earBowl);

    humanEarsGroup.add(earPivot);
  }
  headAnchor.add(humanEarsGroup);

  const streamerFaceGroup = new THREE.Group();
  const eyeTexture = createEyeTexture();
  const eyeBallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: eyeTexture ?? undefined,
    roughness: 0.1,
    metalness: 0.08,
  });
  const eyelidMat = new THREE.MeshStandardMaterial({
    color: 0xb67f64,
    roughness: 0.6,
  });
  const lashRimMat = new THREE.MeshStandardMaterial({
    color: 0x161414,
    roughness: 0.75,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x111318,
    roughness: 0.68,
  });
  const browGeo = createSculptedBrowGeometry();

  for (const side of [-1, 1]) {
    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(0.104, 24, 24, -Math.PI / 2, Math.PI * 2),
      eyeBallMat,
    );
    eyeball.position.set(side * 0.255, 0.105, 0.778);
    eyeball.rotation.y = -0.04;
    streamerFaceGroup.add(eyeball);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 22, 16, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.41),
      eyelidMat,
    );
    upperLid.position.set(side * 0.255, 0.116, 0.778);
    upperLid.rotation.x = 0.2;
    upperLid.rotation.z = side * 0.11;
    streamerFaceGroup.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.112,
        20,
        14,
        -Math.PI / 2,
        Math.PI * 2,
        Math.PI * 0.68,
        Math.PI * 0.32,
      ),
      eyelidMat,
    );
    lowerLid.position.set(side * 0.255, 0.1, 0.779);
    lowerLid.rotation.x = -0.16;
    streamerFaceGroup.add(lowerLid);

    const lashRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.006, 8, 22, Math.PI * 0.66),
      lashRimMat,
    );
    lashRim.position.set(side * 0.255, 0.098, 0.858);
    lashRim.rotation.z = Math.PI * 0.17 + side * 0.08;
    lashRim.rotation.y = side * -0.2;
    streamerFaceGroup.add(lashRim);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.scale.x = side;
    brow.position.set(side * 0.26, 0.226, 0.858);
    brow.rotation.y = side * -0.24;
    brow.rotation.z = side * 0.055;
    streamerFaceGroup.add(brow);
  }
  headAnchor.add(streamerFaceGroup);

  const mascotEyesGroup = new THREE.Group();
  const mascotEyeMat = new THREE.MeshStandardMaterial({
    color: yodaLimeColor,
    emissive: 0x6bff12,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  const mascotEyeGeo = createMascotEyeGeometry();
  const leftMascotEye = new THREE.Mesh(mascotEyeGeo, mascotEyeMat);
  leftMascotEye.position.set(-0.34, 0.16, 0.94);
  leftMascotEye.rotation.y = -0.22;
  mascotEyesGroup.add(leftMascotEye);

  const rightMascotEye = new THREE.Mesh(mascotEyeGeo, mascotEyeMat);
  rightMascotEye.scale.x = -1;
  rightMascotEye.position.set(0.34, 0.16, 0.94);
  rightMascotEye.rotation.y = 0.22;
  mascotEyesGroup.add(rightMascotEye);
  headAnchor.add(mascotEyesGroup);

  const yodaEarsGroup = new THREE.Group();
  const outerEarMat = new THREE.MeshStandardMaterial({
    color: 0x0a1312,
    emissive: 0x164208,
    emissiveIntensity: 0.4,
    roughness: 0.42,
    metalness: 0.15,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: 0x8bff2a,
    emissive: 0x56f000,
    emissiveIntensity: 1.15,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const earGeo = createYodaEarGeometry();
  const innerEarGeo = createInnerEarGeometry();

  const rightEarPivot = new THREE.Group();
  rightEarPivot.position.set(0.86, 0.08, -0.02);
  const rightEarMesh = new THREE.Mesh(earGeo, outerEarMat);
  const rightInnerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
  rightInnerEar.position.set(0.02, 0, 0.105);
  rightEarPivot.add(rightEarMesh, rightInnerEar);

  const leftEarPivot = new THREE.Group();
  leftEarPivot.position.set(-0.86, 0.08, -0.02);
  leftEarPivot.scale.x = -1;
  const leftEarMesh = new THREE.Mesh(earGeo, outerEarMat);
  const leftInnerEar = new THREE.Mesh(innerEarGeo, innerEarMat);
  leftInnerEar.position.set(0.02, 0, 0.105);
  leftEarPivot.add(leftEarMesh, leftInnerEar);

  yodaEarsGroup.add(leftEarPivot, rightEarPivot);
  headAnchor.add(yodaEarsGroup);

  const neckGroup = new THREE.Group();
  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.62, 32), skinSolidMat);
  neckCore.position.set(0, -0.49, -0.09);
  neckCore.rotation.x = 0.09;
  neckGroup.add(neckCore);

  for (const side of [-1, 1]) {
    const scm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.34, 6, 12), skinSolidMat);
    scm.position.set(side * 0.18, -0.52, 0.06);
    scm.rotation.z = side * 0.32;
    scm.rotation.x = 0.2;
    neckGroup.add(scm);
  }
  root.add(neckGroup);

  const torsoGeo = createSculptedTorsoGeometry();
  const { map: shirtMap, bumpMap: shirtBumpMap } = createNavyTeeTextures();
  const torsoMaterial = new THREE.MeshStandardMaterial({
    color: neutralWhite.clone(),
    map: shirtMap ?? undefined,
    bumpMap: shirtBumpMap ?? undefined,
    bumpScale: 0.014,
    roughness: 0.8,
    metalness: 0.03,
  });
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMaterial);
  root.add(torsoMesh);

  const sleeveGroup = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x132443,
    bumpMap: shirtBumpMap ?? undefined,
    bumpScale: 0.012,
    roughness: 0.82,
    metalness: 0.03,
  });
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.52, 24), sleeveMat);
    sleeve.position.set(side * 1.24, -1.24, -0.08);
    sleeve.rotation.z = side * 0.24;
    sleeveGroup.add(sleeve);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.32, 22), skinSolidMat);
    upperArm.position.set(side * 1.32, -1.56, -0.08);
    upperArm.rotation.z = side * 0.14;
    sleeveGroup.add(upperArm);
  }
  root.add(sleeveGroup);

  const cloakShellMaterial = new THREE.MeshStandardMaterial({
    color: 0x0d141c,
    roughness: 0.62,
    metalness: 0.12,
    transparent: true,
    opacity: 0,
  });
  const cloakShellMesh = new THREE.Mesh(torsoGeo, cloakShellMaterial);
  cloakShellMesh.scale.setScalar(1.012);
  root.add(cloakShellMesh);

  const crewNeckMat = new THREE.MeshStandardMaterial({
    color: 0x0f1c34,
    roughness: 0.82,
  });
  const crewNeckRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.056, 16, 40), crewNeckMat);
  crewNeckRim.rotation.x = Math.PI * 0.48;
  crewNeckRim.position.set(0, -0.66, -0.05);
  root.add(crewNeckRim);

  const cloakCollarMat = new THREE.MeshStandardMaterial({
    color: 0x101822,
    roughness: 0.62,
    metalness: 0.14,
  });
  const cloakCollar = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.16, 18, 36), cloakCollarMat);
  cloakCollar.rotation.x = Math.PI * 0.45;
  cloakCollar.position.set(0, -0.78, 0.02);
  root.add(cloakCollar);

  const badgeTexture = createFdnBadgeTexture();
  const badgeMaterial = new THREE.MeshBasicMaterial({
    map: badgeTexture ?? undefined,
    color: badgeTexture ? 0xffffff : 0x8bff2a,
    transparent: true,
    opacity: 0,
  });
  const badgeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), badgeMaterial);
  badgeMesh.position.set(0, -1.12, 0.78);
  badgeMesh.rotation.x = -0.14;
  root.add(badgeMesh);

  const micGroup = new THREE.Group();
  micGroup.position.set(-1.12, -1.18, 0.94);
  micGroup.rotation.set(0.08, 0.25, -0.14);

  const micCapMat = new THREE.MeshStandardMaterial({
    color: 0x131820,
    roughness: 0.36,
    metalness: 0.45,
  });
  const micChromeMat = new THREE.MeshStandardMaterial({
    color: 0x5c6b7a,
    roughness: 0.24,
    metalness: 0.82,
  });
  const micTexture = createMicMeshTexture();
  const micBodyMat = new THREE.MeshStandardMaterial({
    color: 0x9cf5ff,
    map: micTexture ?? undefined,
    emissive: 0x1cc8eb,
    emissiveMap: micTexture ?? undefined,
    emissiveIntensity: 0.95,
    roughness: 0.34,
    metalness: 0.28,
  });

  const micCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.15, 32), micCapMat);
  micCap.position.set(0, 0.36, 0);
  micGroup.add(micCap);

  const micBevelRing = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.012, 12, 32), micChromeMat);
  micBevelRing.rotation.x = Math.PI / 2;
  micBevelRing.position.set(0, 0.285, 0);
  micGroup.add(micBevelRing);

  const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.62, 32), micBodyMat);
  micBody.position.set(0, -0.02, 0);
  micGroup.add(micBody);

  for (let r = 0; r < 4; r++) {
    const angle = (r * Math.PI) / 2 + Math.PI / 4;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 8), micCapMat);
    rib.position.set(Math.cos(angle) * 0.236, -0.02, Math.sin(angle) * 0.236);
    micGroup.add(rib);
  }

  const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.2, 0.12, 32), micCapMat);
  micBase.position.set(0, -0.37, 0);
  micGroup.add(micBase);

  const shockRing = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 12, 32), micCapMat);
  shockRing.rotation.x = Math.PI / 2;
  shockRing.position.set(0, -0.32, 0);
  micGroup.add(shockRing);

  const boomArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.56, 12), micCapMat);
  boomArm.position.set(-0.26, -0.58, -0.08);
  boomArm.rotation.z = -0.68;
  micGroup.add(boomArm);
  root.add(micGroup);

  const haloMaterial = new THREE.MeshStandardMaterial({
    color: 0x8bff2a,
    emissive: 0x56f000,
    emissiveIntensity: 1.1,
    roughness: 0.22,
    metalness: 0.18,
  });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.06, 20, 72), haloMaterial);
  haloRing.position.set(0, 0.16, -0.82);
  root.add(haloRing);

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

    const introRaw = prefersReducedMotion ? 1 : clamp01(timeSec / 1.05);
    const introEase = 1 - Math.pow(1 - introRaw, 3);
    const introYaw = (1 - introEase) * -0.78;
    const introLift = (1 - introEase) * -0.32;
    const introScale = 0.86 + introEase * 0.14;

    const idleYaw = prefersReducedMotion ? 0 : Math.sin(timeSec * 0.65) * 0.08 * introEase;
    const idleFloat = prefersReducedMotion ? 0 : Math.sin(timeSec * 1.35) * 0.04 * introEase;
    const streamerTurnOffset = (1 - state.headMorph) * -0.14;

    root.rotation.y = state.rotationY + streamerTurnOffset + introYaw + idleYaw + pointerX * 0.28;
    root.rotation.x = pointerY * 0.16 + Math.sin(state.progress * Math.PI) * 0.06;
    root.position.y = idleFloat + introLift;
    root.scale.setScalar(introScale);

    if (headMesh.morphTargetInfluences) {
      headMesh.morphTargetInfluences[0] = state.headMorph;
    }

    workingColor.copy(neutralWhite).lerp(yodaHeadTint, state.eyeGlow);
    headMaterial.color.copy(workingColor);
    headMaterial.emissive.setHex(0x163c14);
    headMaterial.emissiveIntensity = state.eyeGlow * 0.65;
    headMaterial.roughness = 0.56 - state.eyeGlow * 0.16;

    workingColor.copy(skinSolidColor).lerp(yodaObsidianColor, state.eyeGlow);
    skinSolidMat.color.copy(workingColor);

    const cloakFade = smoothstep(0.32, 0.72, progress);
    cloakShellMaterial.opacity = cloakFade;
    cloakShellMesh.visible = cloakFade > 0.02;
    torsoMesh.visible = cloakFade < 0.98;

    const sleeveScale = Math.max(0.001, 1 - smoothstep(0.25, 0.65, progress));
    sleeveGroup.visible = sleeveScale > 0.02;
    sleeveGroup.scale.setScalar(sleeveScale);

    const hairVisible = state.hairScale > 0.02;
    hairGroup.visible = hairVisible;
    hairGroup.scale.setScalar(0.985 + state.hairScale * 0.015);
    hairMaterial.opacity = state.hairScale;
    hairMaterial.depthWrite = state.hairScale > 0.5;

    const humanEarS = Math.max(0.001, 1 - smoothstep(0.24, 0.56, progress));
    humanEarsGroup.visible = humanEarS > 0.02;
    humanEarsGroup.scale.setScalar(humanEarS);

    const faceScale = Math.max(0.001, 1 - smoothstep(0.22, 0.56, progress));
    streamerFaceGroup.visible = faceScale > 0.02;
    streamerFaceGroup.scale.setScalar(faceScale);

    const mEyeScale = Math.max(0.001, state.eyeGlow);
    mascotEyesGroup.visible = state.eyeGlow > 0.02;
    mascotEyesGroup.scale.setScalar(mEyeScale);
    mascotEyeMat.emissiveIntensity = 0.65 + state.eyeGlow * 1.3;

    const earS = Math.max(0.001, state.earScale);
    yodaEarsGroup.visible = state.earScale > 0.02;
    leftEarPivot.scale.set(-earS, earS, earS);
    rightEarPivot.scale.set(earS, earS, earS);
    leftEarPivot.rotation.z = -0.28 + state.earScale * 0.32;
    rightEarPivot.rotation.z = 0.28 - state.earScale * 0.32;

    const mScale = Math.max(0.001, state.micScale);
    micGroup.visible = state.micScale > 0.02;
    micGroup.scale.setScalar(mScale);
    micGroup.position.y = -1.18 - (1 - state.micScale) * 0.75;

    const rScale = Math.max(0.001, state.ringScale);
    haloRing.visible = state.ringScale > 0.02;
    haloRing.scale.setScalar(rScale);

    const collarScale = Math.max(0.001, state.cloakLift);
    cloakCollar.visible = state.cloakLift > 0.03;
    cloakCollar.scale.setScalar(collarScale);
    cloakCollar.position.y = -0.88 + state.cloakLift * 0.24;

    crewNeckRim.visible = state.cloakLift < 0.5;
    badgeMaterial.opacity = state.ringScale;
    badgeMesh.visible = state.ringScale > 0.05;

    const introLightBoost = 0.6 + introEase * 0.4;
    keyLight.intensity = 2.25 * introLightBoost;
    limeRimLight.intensity = (1.4 + (1 - introEase) * 2.8) + state.eyeGlow * 5.2;
    coolHairRim.intensity = 1.85 - state.eyeGlow * 0.9;
    yodaFrontFill.intensity = state.eyeGlow * 2.4;
  }

  resize();
  const resizeObserver =
    typeof ResizeObserver === "function" ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(canvas);

  const startMs = typeof performance !== "undefined" ? performance.now() : 0;

  function renderFrame(now: number) {
    if (disposed) {
      return;
    }
    const damping = prefersReducedMotion ? 1 : 0.12;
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
      faceTexture?.dispose();
      eyeTexture?.dispose();
      hairMap?.dispose();
      hairBumpMap?.dispose();
      shirtMap?.dispose();
      shirtBumpMap?.dispose();
      micTexture?.dispose();
      badgeTexture?.dispose();
      renderer.dispose();
    },
  };
}
