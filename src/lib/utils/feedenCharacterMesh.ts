import * as THREE from "three";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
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

function sculptPixarFeedenHead(nx: number, ny: number, nz: number): [number, number, number] {
  const absX = Math.abs(nx);
  const signX = nx < 0 ? -1 : 1;
  const frontMask = smoothstep(-0.15, 0.45, nz);
  const backMask = smoothstep(0.1, -0.55, nz);

  let y = ny * 0.99;
  let x = nx * 0.785;
  let z = nz * (0.89 + backMask * 0.05);

  const sideLimit =
    0.725 -
    smoothstep(0.06, -0.54, ny) * 0.165 -
    smoothstep(-0.44, -0.94, ny) * 0.32;
  const sideRegion = smoothstep(0.32, 0.82, absX) * (1 - smoothstep(0.62, 0.94, ny));
  const clampedX = softMin(Math.abs(x), sideLimit, 0.2);
  x = signX * (Math.abs(x) * (1 - sideRegion) + clampedX * sideRegion);

  const foreheadFlatten =
    smoothstep(0.28, 0.72, ny) * smoothstep(0.35, 0.85, nz) * (1 - smoothstep(0.45, 0.85, absX));
  z -= foreheadFlatten * 0.04;

  const browRidgeY = 0.24 + 0.015 * Math.min(1, absX * 1.8);
  const browShelf = gauss3(nx, ny - browRidgeY, nz - 0.86, 0.44, 0.075, 0.24);
  z += browShelf * 0.052;

  const eyeSocket =
    gauss3(nx - 0.265, ny - 0.095, nz - 0.87, 0.175, 0.115, 0.24) +
    gauss3(nx + 0.265, ny - 0.095, nz - 0.87, 0.175, 0.115, 0.24);
  z -= eyeSocket * 0.092;

  const cheekbone = gauss3(absX - 0.5, ny + 0.02, nz - 0.64, 0.26, 0.19, 0.34);
  x += signX * cheekbone * 0.032;
  z += cheekbone * 0.036;

  const chinCenter = gauss3(nx, ny + 0.75, nz - 0.58, 0.23, 0.17, 0.29);
  z += chinCenter * 0.1;
  y -= chinCenter * 0.042;

  const jawGate = smoothstep(-0.08, 0.42, nz);
  const submentalCutoff = -0.64 - frontMask * 0.2 + absX * 0.22;
  const underJaw = smoothstep(submentalCutoff + 0.12, submentalCutoff - 0.26, y) * jawGate;
  y += underJaw * 0.12;
  z -= underJaw * 0.12;
  x *= 1 - underJaw * 0.2;

  const backLowerBlend = smoothstep(0.05, -0.58, nz) * smoothstep(-0.14, -0.92, ny);
  z += backLowerBlend * 0.34;
  x *= 1 - backLowerBlend * 0.36;
  y += backLowerBlend * 0.04;

  const noseBridge = gauss3(nx, ny - 0.01, nz - 0.96, 0.068, 0.185, 0.24);
  const noseTip = gauss3(nx, ny + 0.135, nz - 0.96, 0.078, 0.072, 0.22);
  const noseWings =
    gauss3(nx - 0.092, ny + 0.155, nz - 0.92, 0.054, 0.042, 0.16) +
    gauss3(nx + 0.092, ny + 0.155, nz - 0.92, 0.054, 0.042, 0.16);
  z += noseBridge * 0.088 + noseTip * 0.148 + noseWings * 0.044;
  y -= noseTip * 0.01;

  const philtrum = gauss3(nx, ny + 0.245, nz - 0.9, 0.036, 0.048, 0.14);
  const smirkLift = smoothstep(-0.04, 0.26, nx) * 0.044;
  const upperLip = gauss3(nx, ny + 0.335 - smirkLift * 0.45, nz - 0.89, 0.19, 0.04, 0.18);
  const mouthLineY = -0.382 + smirkLift + 0.015 * Math.min(1, (nx / 0.22) * (nx / 0.22));
  const mouthCrease = gauss3(nx, ny - mouthLineY, nz - 0.89, 0.21, 0.02, 0.16);
  const lowerLip = gauss3(nx, ny + 0.42 - smirkLift * 0.4, nz - 0.87, 0.165, 0.046, 0.18);
  const dimple = gauss3(nx - 0.26, ny + 0.34, nz - 0.84, 0.056, 0.056, 0.15);
  const chinDip = gauss3(nx, ny + 0.545, nz - 0.83, 0.16, 0.05, 0.18);
  z +=
    -philtrum * 0.015 +
    upperLip * 0.054 -
    mouthCrease * 0.036 +
    lowerLip * 0.062 -
    dimple * 0.028 -
    chinDip * 0.04;

  return [x, y, z];
}

function createPixarHeadGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 128, 96, -Math.PI / 2, Math.PI * 2);
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const [fx, fy, fz] = sculptPixarFeedenHead(
      posAttr.getX(i),
      posAttr.getY(i),
      posAttr.getZ(i),
    );
    posAttr.setXYZ(i, fx, fy, fz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createTaperedHairStrandGeometry(
  curve: THREE.CatmullRomCurve3,
  baseWidth: number,
  baseThick: number,
  segments = 20,
  radialSegments = 10,
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t);
    const tangent = frames.tangents[i];
    const outward = pt.clone().normalize();
    const side = new THREE.Vector3().crossVectors(tangent, outward).normalize();
    if (side.lengthSq() < 0.001) {
      side.set(1, 0, 0);
    }
    const normal = new THREE.Vector3().crossVectors(side, tangent).normalize();

    const widthProfile = Math.sin(Math.pow(t, 0.58) * Math.PI * 0.86 + 0.25);
    const tipPinch = 1 - smoothstep(0.62, 1.0, t) * 0.96;
    const w = baseWidth * widthProfile * tipPinch;
    const th = baseThick * (0.72 + 0.28 * widthProfile) * tipPinch;

    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const ridge = sa > 0 ? 1.12 : 0.7;
      const vx = pt.x + side.x * ca * w + normal.x * sa * th * ridge;
      const vy = pt.y + side.y * ca * w + normal.y * sa * th * ridge;
      const vz = pt.z + side.z * ca * w + normal.z * sa * th * ridge;
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegments, t);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedVinylHair(hairMaterial: THREE.Material): THREE.Group {
  const group = new THREE.Group();

  const innerCapGeo = new THREE.SphereGeometry(
    1,
    72,
    48,
    -Math.PI / 2,
    Math.PI * 2,
    0,
    Math.PI * 0.56,
  );
  const posAttr = innerCapGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);
    const frontW = smoothstep(0.12, 0.65, nz);
    const backW = smoothstep(-0.1, -0.6, nz);
    const sideW = 1 - Math.max(frontW, backW);
    const minY = frontW * 0.56 + sideW * 0.36 + backW * 0.05;
    const rawY = ny * 1.04 + 0.04;
    const y = Math.max(rawY, minY);
    const rimTuck = 1 - smoothstep(minY + 0.16, minY, rawY) * 0.06;
    const x = nx * (0.805 + backW * 0.02 + sideW * 0.01) * rimTuck;
    const z = nz * (0.89 + backW * 0.045 + frontW * 0.01) * rimTuck;
    posAttr.setXYZ(i, x, y, z);
  }
  innerCapGeo.computeVertexNormals();
  group.add(new THREE.Mesh(innerCapGeo, hairMaterial));

  const crownCount = 30;
  for (let i = 0; i < crownCount; i++) {
    const az = (i / crownCount) * Math.PI * 2 - Math.PI;
    const sinA = Math.sin(az);
    const cosA = Math.cos(az);
    const frontMask = smoothstep(0.08, 0.75, cosA);
    const backMask = smoothstep(-0.1, -0.68, cosA);
    const sideMask = 1 - Math.max(frontMask, backMask);

    const hash = Math.sin(i * 17.131) * 43758.5453;
    const frac = hash - Math.floor(hash);

    const rx = 0.84 + sideMask * 0.032;
    const rz = 0.93 + backMask * 0.05 + frontMask * 0.04;

    const tipY =
      frontMask * (0.31 + (frac - 0.5) * 0.09) +
      sideMask * (0.2 + (frac - 0.5) * 0.06) +
      backMask * (-0.16 + (frac - 0.5) * 0.07);

    const sweepOffset = frontMask * (sinA > 0 ? 0.05 : -0.03) + (frac - 0.5) * 0.035;
    const tipAz = az + sweepOffset;
    const tSin = Math.sin(tipAz);
    const tCos = Math.cos(tipAz);

    const p0 = new THREE.Vector3(sinA * 0.05, 1.08, cosA * 0.05 - 0.04);
    const p1 = new THREE.Vector3(sinA * rx * 0.64, 1.0, cosA * rz * 0.64 - 0.02);
    const p2 = new THREE.Vector3(
      sinA * rx * 0.99,
      0.66 + (frac - 0.5) * 0.04,
      cosA * rz * 0.99 + frontMask * 0.035,
    );
    const p3 = new THREE.Vector3(
      tSin * rx * (0.96 + frontMask * 0.05),
      (0.64 + tipY) * 0.5,
      tCos * rz * (0.96 + frontMask * 0.06),
    );
    const p4 = new THREE.Vector3(
      tSin * rx * (0.85 + frontMask * 0.1),
      tipY,
      tCos * rz * (0.84 + frontMask * 0.12),
    );

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
    const strandW = frontMask > 0.35 ? 0.14 + frac * 0.032 : 0.145 + frac * 0.03;
    const strandThick = frontMask > 0.35 ? 0.065 + frac * 0.016 : 0.052 + frac * 0.012;
    const geo = createTaperedHairStrandGeometry(curve, strandW, strandThick, 18, 8);
    group.add(new THREE.Mesh(geo, hairMaterial));
  }

  const fringeSpecs: Array<{
    az: number;
    tipY: number;
    sweep: number;
    w: number;
    thick: number;
  }> = [
    { az: -1.16, tipY: 0.28, sweep: -0.05, w: 0.145, thick: 0.065 },
    { az: -0.94, tipY: 0.35, sweep: -0.03, w: 0.155, thick: 0.07 },
    { az: -0.74, tipY: 0.29, sweep: -0.02, w: 0.16, thick: 0.072 },
    { az: -0.52, tipY: 0.36, sweep: 0.01, w: 0.165, thick: 0.074 },
    { az: -0.32, tipY: 0.29, sweep: 0.03, w: 0.168, thick: 0.076 },
    { az: -0.12, tipY: 0.27, sweep: 0.05, w: 0.172, thick: 0.078 },
    { az: 0.1, tipY: 0.32, sweep: 0.04, w: 0.168, thick: 0.076 },
    { az: 0.3, tipY: 0.28, sweep: 0.02, w: 0.165, thick: 0.074 },
    { az: 0.5, tipY: 0.34, sweep: 0.03, w: 0.16, thick: 0.072 },
    { az: 0.72, tipY: 0.3, sweep: 0.04, w: 0.158, thick: 0.07 },
    { az: 0.94, tipY: 0.35, sweep: 0.05, w: 0.152, thick: 0.068 },
    { az: 1.16, tipY: 0.28, sweep: 0.06, w: 0.145, thick: 0.065 },
  ];

  for (const spec of fringeSpecs) {
    const sinA = Math.sin(spec.az);
    const cosA = Math.cos(spec.az);
    const tipAz = spec.az + spec.sweep;
    const tSin = Math.sin(tipAz);
    const tCos = Math.cos(tipAz);

    const p0 = new THREE.Vector3(sinA * 0.24, 1.04, cosA * 0.28 + 0.04);
    const p1 = new THREE.Vector3(sinA * 0.66, 0.92, cosA * 0.74 + 0.06);
    const p2 = new THREE.Vector3(sinA * 0.85, 0.65, cosA * 0.95 + 0.05);
    const p3 = new THREE.Vector3(tSin * 0.84, (0.62 + spec.tipY) * 0.5, tCos * 0.96 + 0.04);
    const p4 = new THREE.Vector3(tSin * 0.77, spec.tipY, tCos * 0.91 + 0.03);

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
    const geo = createTaperedHairStrandGeometry(curve, spec.w, spec.thick, 16, 8);
    group.add(new THREE.Mesh(geo, hairMaterial));
  }

  return group;
}

function createSculptedBrowGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.185, -0.02);
  shape.quadraticCurveTo(-0.02, 0.044, 0.185, -0.012);
  shape.quadraticCurveTo(0.02, -0.022, -0.185, -0.05);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
  geometry.center();
  return geometry;
}

function createPixarFaceTexture(): THREE.CanvasTexture | null {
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
  baseGrad.addColorStop(0, "#AA724B");
  baseGrad.addColorStop(0.42, "#C68B5F");
  baseGrad.addColorStop(0.75, "#BB7F55");
  baseGrad.addColorStop(1, "#97603C");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  for (let px = 0; px < width; px += 2) {
    const u = px / width;
    const distFromFront = Math.abs(u - 0.5);
    if (distFromFront < 0.175) {
      continue;
    }

    const templeFeather = smoothstep(0.175, 0.205, distFromFront);
    const earDist = Math.abs(distFromFront - 0.258);
    const earArch = Math.exp(-Math.pow(earDist / 0.036, 2));
    const sideburnDist = Math.abs(distFromFront - 0.222);
    const sideburnDip = Math.exp(-Math.pow(sideburnDist / 0.018, 2));
    const backMask = smoothstep(0.275, 0.37, distFromFront);

    const solidEndY = height * (0.43 + backMask * 0.1 - earArch * 0.04 + sideburnDip * 0.055);
    const fadeEndY = height * (0.57 + backMask * 0.145 - earArch * 0.085 + sideburnDip * 0.075);

    const colGrad = ctx.createLinearGradient(0, height * 0.2, 0, fadeEndY);
    colGrad.addColorStop(0, `rgba(16, 18, 23, ${(0.96 * templeFeather).toFixed(3)})`);
    const solidStop = clamp01((solidEndY - height * 0.2) / (fadeEndY - height * 0.2));
    colGrad.addColorStop(
      Math.max(0.15, Math.min(0.72, solidStop)),
      `rgba(20, 22, 27, ${(0.9 * templeFeather).toFixed(3)})`,
    );
    colGrad.addColorStop(
      Math.max(0.45, Math.min(0.88, solidStop + 0.2)),
      `rgba(34, 30, 30, ${(0.44 * templeFeather).toFixed(3)})`,
    );
    colGrad.addColorStop(1, "rgba(48, 38, 32, 0)");

    ctx.fillStyle = colGrad;
    ctx.fillRect(px, height * 0.2, 2, fadeEndY - height * 0.2);
  }

  let buzzSeed = 4219;
  const buzzRand = () => {
    buzzSeed = (buzzSeed * 16807) % 2147483647;
    return (buzzSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 4200; i++) {
    const u = buzzRand();
    const distFromFront = Math.abs(u - 0.5);
    if (distFromFront < 0.182) {
      continue;
    }
    const templeFeather = smoothstep(0.182, 0.212, distFromFront);
    const earDist = Math.abs(distFromFront - 0.258);
    const earArch = Math.exp(-Math.pow(earDist / 0.036, 2));
    const sideburnDist = Math.abs(distFromFront - 0.222);
    const sideburnDip = Math.exp(-Math.pow(sideburnDist / 0.018, 2));
    const backMask = smoothstep(0.275, 0.37, distFromFront);

    const topY = height * (0.4 + backMask * 0.08 - earArch * 0.04);
    const botY = height * (0.57 + backMask * 0.145 - earArch * 0.085 + sideburnDip * 0.075);
    const t = buzzRand();
    const py = topY + t * (botY - topY);
    const alpha = (1 - t) * 0.32 * templeFeather;
    if (alpha < 0.03) {
      continue;
    }
    ctx.fillStyle = `rgba(14, 15, 19, ${alpha.toFixed(3)})`;
    ctx.fillRect(u * width, py, 1.5, 1.5);
  }

  const cx = width * 0.5;
  const fringeShadow = ctx.createLinearGradient(0, height * 0.25, 0, height * 0.42);
  fringeShadow.addColorStop(0, "rgba(38, 22, 12, 0.38)");
  fringeShadow.addColorStop(1, "rgba(38, 22, 12, 0)");
  ctx.fillStyle = fringeShadow;
  ctx.fillRect(cx - 180, height * 0.25, 360, height * 0.17);

  for (const dir of [-1, 1]) {
    const ex = cx + dir * 48;
    const ey = height * 0.465;
    const socket = ctx.createRadialGradient(ex, ey, 6, ex, ey, 36);
    socket.addColorStop(0, "rgba(102, 56, 34, 0.24)");
    socket.addColorStop(1, "rgba(102, 56, 34, 0)");
    ctx.fillStyle = socket;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    const cheekX = cx + dir * 72;
    const cheekY = height * 0.545;
    const blush = ctx.createRadialGradient(cheekX, cheekY, 4, cheekX, cheekY, 44);
    blush.addColorStop(0, "rgba(204, 114, 82, 0.18)");
    blush.addColorStop(1, "rgba(204, 114, 82, 0)");
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cheekX, cheekY, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  const noseShadow = ctx.createRadialGradient(cx, height * 0.562, 3, cx, height * 0.562, 19);
  noseShadow.addColorStop(0, "rgba(116, 66, 42, 0.22)");
  noseShadow.addColorStop(1, "rgba(116, 66, 42, 0)");
  ctx.fillStyle = noseShadow;
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.562, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(86, 46, 28, 0.3)";
  ctx.beginPath();
  ctx.ellipse(cx - 8, height * 0.563, 3.6, 1.9, 0.15, 0, Math.PI * 2);
  ctx.ellipse(cx + 8, height * 0.563, 3.6, 1.9, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(174, 102, 82, 0.56)";
  ctx.beginPath();
  ctx.ellipse(cx + 2, height * 0.628, 36, 8.2, -0.06, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(92, 48, 34, 0.8)";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 32, height * 0.631);
  ctx.quadraticCurveTo(cx + 6, height * 0.635, cx + 38, height * 0.616);
  ctx.stroke();

  const lowerLipGlow = ctx.createRadialGradient(cx + 2, height * 0.64, 1, cx + 2, height * 0.64, 17);
  lowerLipGlow.addColorStop(0, "rgba(244, 200, 172, 0.3)");
  lowerLipGlow.addColorStop(1, "rgba(244, 200, 172, 0)");
  ctx.fillStyle = lowerLipGlow;
  ctx.beginPath();
  ctx.ellipse(cx + 2, height * 0.64, 17, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createPixarEyeTexture(): THREE.CanvasTexture | null {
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

  ctx.fillStyle = "#F6F3EE";
  ctx.fillRect(0, 0, 256, 128);

  const cx = 128;
  const cy = 64;

  const irisGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 35);
  irisGrad.addColorStop(0, "#120A07");
  irisGrad.addColorStop(0.56, "#381F12");
  irisGrad.addColorStop(0.88, "#1A0E09");
  irisGrad.addColorStop(1, "#0B0605");
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#050303";
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx + 10.5, cy - 9.5, 6.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.62)";
  ctx.beginPath();
  ctx.arc(cx - 8, cy + 7.5, 3, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createTailoredBustGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(
    1,
    88,
    56,
    -Math.PI / 2,
    Math.PI * 2,
    Math.PI * 0.21,
    Math.PI * 0.72,
  );
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);

    const neckTaper = smoothstep(0.48, 0.86, ny);
    const frontNeckDip = smoothstep(0.45, 0.85, ny) * smoothstep(0.2, 0.9, nz) * 0.1;
    const traps = gauss3(Math.abs(nx) - 0.34, ny - 0.56, nz + 0.08, 0.28, 0.22, 0.36);
    const deltoid = gauss3(Math.abs(nx) - 0.86, ny - 0.22, nz, 0.3, 0.32, 0.46);
    const chest = gauss3(Math.abs(nx) - 0.32, ny - 0.06, nz - 0.78, 0.34, 0.26, 0.34);
    const waistTaper = smoothstep(0.05, -0.66, ny) * 0.2;

    const rx = (1.36 - waistTaper) * (1 - neckTaper * 0.64) + deltoid * 0.12;
    const ry = 0.88;
    const rz = 0.6 * (1 - neckTaper * 0.36) + chest * 0.1;

    const x = nx * rx;
    let y = ny * ry - 1.18 + traps * 0.07 - frontNeckDip;
    const z = nz * rz - 0.07;

    if (ny < -0.58) {
      y = -1.68;
    }
    posAttr.setXYZ(i, x, y, z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createNavyShirtTextures(): {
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
  grad.addColorStop(0, "#1A2C4E");
  grad.addColorStop(0.5, "#152544");
  grad.addColorStop(1, "#0E1A33");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, width, height);

  bctx.fillStyle = "rgba(205, 205, 205, 0.12)";
  for (let y = 0; y < height; y += 4) {
    bctx.fillRect(0, y, width, 1);
  }

  const cx = width * 0.5;
  const boxW = 198;
  const boxH = 112;
  const boxX = cx - boxW / 2;
  const boxY = 162;

  const barCount = 52;
  const barStep = boxW / barCount;
  for (let i = 0; i < barCount; i++) {
    const x = boxX + i * barStep;
    const isLight = i % 2 === 0;
    ctx.fillStyle = isLight ? "#E6EEF7" : "#152544";
    ctx.fillRect(x, boxY, Math.max(1.5, barStep * 0.56), boxH);

    bctx.fillStyle = isLight ? "#A4A4A4" : "#787878";
    bctx.fillRect(x, boxY, Math.max(1.5, barStep * 0.56), boxH);
  }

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

  ctx.fillStyle = "#0A121C";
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
      ctx.fillStyle = t < 0.45 ? "#6AF6FF" : "#22B8F2";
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

export interface FeedenCharacterRig {
  group: THREE.Group;
  micGroup: THREE.Group;
  textures: THREE.Texture[];
}

export function buildFeedenCharacter(): FeedenCharacterRig {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const headAnchor = new THREE.Group();
  headAnchor.position.set(0, 0.44, 0);
  group.add(headAnchor);

  const faceTexture = createPixarFaceTexture();
  if (faceTexture) {
    textures.push(faceTexture);
  }

  const skinMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: faceTexture ?? undefined,
    roughness: 0.54,
    metalness: 0.0,
    envMapIntensity: 0.42,
    sheen: 0.2,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color("#E8B48A"),
    clearcoat: 0.03,
    clearcoatRoughness: 0.72,
  });

  const skinSolidMat = new THREE.MeshPhysicalMaterial({
    color: 0xbf8359,
    roughness: 0.54,
    metalness: 0.0,
    envMapIntensity: 0.42,
    sheen: 0.18,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color("#E8B48A"),
  });

  const neckShadowMat = new THREE.MeshPhysicalMaterial({
    color: 0xa66d48,
    roughness: 0.58,
    metalness: 0.0,
    envMapIntensity: 0.36,
  });

  const headMesh = new THREE.Mesh(createPixarHeadGeometry(), skinMaterial);
  headAnchor.add(headMesh);

  const hairMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x101217,
    roughness: 0.62,
    metalness: 0.0,
    envMapIntensity: 0.24,
    clearcoat: 0.05,
    clearcoatRoughness: 0.65,
    side: THREE.DoubleSide,
  });
  const hairGroup = createSculptedVinylHair(hairMaterial);
  headAnchor.add(hairGroup);

  const earInnerMat = new THREE.MeshPhysicalMaterial({
    color: 0xa26b48,
    roughness: 0.62,
  });
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.71, -0.02, -0.05);
    earPivot.rotation.y = side * -0.28;
    earPivot.rotation.z = side * -0.08;

    const earShell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 22, 18), skinSolidMat);
    earShell.scale.set(0.32, 1.04, 0.68);
    earPivot.add(earShell);

    const earHelix = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.027, 12, 24, Math.PI * 1.35),
      skinSolidMat,
    );
    earHelix.rotation.y = Math.PI / 2;
    earHelix.rotation.x = -0.35;
    earHelix.position.set(side * 0.022, 0.015, -0.015);
    earPivot.add(earHelix);

    const earBowl = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 14), earInnerMat);
    earBowl.scale.set(0.24, 0.76, 0.48);
    earBowl.position.set(side * 0.025, -0.01, 0.01);
    earPivot.add(earBowl);

    headAnchor.add(earPivot);
  }

  const eyeTexture = createPixarEyeTexture();
  if (eyeTexture) {
    textures.push(eyeTexture);
  }
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: eyeTexture ?? undefined,
    roughness: 0.04,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.45,
  });
  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: 0xb27750,
    roughness: 0.56,
    envMapIntensity: 0.4,
  });
  const lashEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x16100e,
    roughness: 0.7,
  });
  const browMat = new THREE.MeshPhysicalMaterial({
    color: 0x101217,
    roughness: 0.6,
    envMapIntensity: 0.25,
  });
  const browGeo = createSculptedBrowGeometry();

  for (const side of [-1, 1]) {
    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(0.114, 28, 28, -Math.PI / 2, Math.PI * 2),
      eyeMat,
    );
    eyeball.scale.set(1.16, 0.96, 0.86);
    eyeball.position.set(side * 0.255, 0.1, 0.772);
    eyeball.rotation.y = side * -0.04;
    headAnchor.add(eyeball);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 24, 18, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.37),
      eyelidMat,
    );
    upperLid.scale.set(1.18, 0.97, 0.89);
    upperLid.position.set(side * 0.255, 0.118, 0.772);
    upperLid.rotation.x = 0.13;
    upperLid.rotation.z = side * 0.03;
    headAnchor.add(upperLid);

    const upperLashBand = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.123,
        24,
        12,
        -Math.PI / 2,
        Math.PI * 2,
        Math.PI * 0.34,
        Math.PI * 0.045,
      ),
      lashEdgeMat,
    );
    upperLashBand.scale.set(1.18, 0.97, 0.895);
    upperLashBand.position.set(side * 0.255, 0.116, 0.773);
    upperLashBand.rotation.x = 0.13;
    upperLashBand.rotation.z = side * 0.03;
    headAnchor.add(upperLashBand);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.122,
        20,
        14,
        -Math.PI / 2,
        Math.PI * 2,
        Math.PI * 0.74,
        Math.PI * 0.26,
      ),
      eyelidMat,
    );
    lowerLid.scale.set(1.16, 0.96, 0.88);
    lowerLid.position.set(side * 0.255, 0.095, 0.773);
    lowerLid.rotation.x = -0.13;
    headAnchor.add(lowerLid);

    const brow = new THREE.Mesh(browGeo, browMat);
    brow.scale.set(side * 1.08, 1.18, 1);
    brow.position.set(side * 0.265, 0.236, 0.854);
    brow.rotation.y = side * -0.24;
    brow.rotation.z = side * -0.03;
    headAnchor.add(brow);
  }

  const neckCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.39, 0.64, 36), skinSolidMat);
  neckCore.position.set(0, -0.46, -0.12);
  neckCore.rotation.x = 0.08;
  group.add(neckCore);

  const neckShadowRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.325, 0.335, 0.14, 28),
    neckShadowMat,
  );
  neckShadowRing.position.set(0, -0.25, -0.1);
  group.add(neckShadowRing);

  const { map: shirtMap, bumpMap: shirtBumpMap } = createNavyShirtTextures();
  if (shirtMap) {
    textures.push(shirtMap);
  }
  if (shirtBumpMap) {
    textures.push(shirtBumpMap);
  }

  const shirtMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: shirtMap ?? undefined,
    bumpMap: shirtBumpMap ?? undefined,
    bumpScale: 0.01,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.36,
    sheenRoughness: 0.84,
    sheenColor: new THREE.Color("#45618F"),
  });
  const torsoMesh = new THREE.Mesh(createTailoredBustGeometry(), shirtMat);
  group.add(torsoMesh);

  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: 0x152544,
    bumpMap: shirtBumpMap ?? undefined,
    bumpScale: 0.01,
    roughness: 0.72,
    sheen: 0.34,
    sheenColor: new THREE.Color("#45618F"),
  });

  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 1.07, -1.07, -0.07);
    armGroup.rotation.z = side * 0.22;

    const shoulderBall = new THREE.Mesh(new THREE.SphereGeometry(0.295, 24, 20), sleeveMat);
    shoulderBall.scale.set(1.04, 0.9, 0.96);
    armGroup.add(shoulderBall);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.265, 0.44, 28), sleeveMat);
    sleeve.position.set(0, -0.22, 0);
    armGroup.add(sleeve);

    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.023, 12, 28), sleeveMat);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.set(0, -0.44, 0);
    armGroup.add(sleeveCuff);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.21, 0.26, 24), skinSolidMat);
    upperArm.position.set(0, -0.55, 0);
    armGroup.add(upperArm);

    group.add(armGroup);
  }

  const crewNeckMat = new THREE.MeshPhysicalMaterial({
    color: 0x162747,
    roughness: 0.72,
    sheen: 0.34,
    sheenColor: new THREE.Color("#45618F"),
  });
  const crewNeckRim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.044, 18, 44), crewNeckMat);
  crewNeckRim.rotation.x = Math.PI * 0.47;
  crewNeckRim.position.set(0, -0.61, -0.05);
  group.add(crewNeckRim);

  const micGroup = new THREE.Group();
  micGroup.position.set(-1.12, -1.16, 0.94);
  micGroup.rotation.set(0.08, 0.25, -0.14);

  const micCapMat = new THREE.MeshPhysicalMaterial({
    color: 0x131820,
    roughness: 0.32,
    metalness: 0.52,
    clearcoat: 0.3,
  });
  const micChromeMat = new THREE.MeshPhysicalMaterial({
    color: 0x728496,
    roughness: 0.2,
    metalness: 0.9,
  });
  const micTexture = createMicMeshTexture();
  if (micTexture) {
    textures.push(micTexture);
  }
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

  const micBevel = new THREE.Mesh(new THREE.TorusGeometry(0.246, 0.012, 12, 32), micChromeMat);
  micBevel.rotation.x = Math.PI / 2;
  micBevel.position.set(0, 0.285, 0);
  micGroup.add(micBevel);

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

  group.add(micGroup);

  return { group, micGroup, textures };
}
