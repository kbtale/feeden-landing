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

function createBabyYodaHeadGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, 128, 96, -Math.PI / 2, Math.PI * 2);
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const nx = posAttr.getX(i);
    const ny = posAttr.getY(i);
    const nz = posAttr.getZ(i);
    const absX = Math.abs(nx);
    const signX = nx < 0 ? -1 : 1;

    let x = nx * 0.96;
    let y = ny * 0.7;
    let z = nz * 0.84;

    const plumpCheeks = gauss3(absX - 0.5, ny + 0.18, nz - 0.64, 0.34, 0.28, 0.4);
    x += signX * plumpCheeks * 0.14;
    z += plumpCheeks * 0.095;
    y -= plumpCheeks * 0.032;

    const softChin = gauss3(nx, ny + 0.52, nz - 0.66, 0.34, 0.2, 0.34);
    z += softChin * 0.06;
    y -= softChin * 0.02;

    const babyForehead = gauss3(nx, ny - 0.36, nz - 0.72, 0.44, 0.22, 0.34);
    z += babyForehead * 0.04;

    const browArch =
      gauss3(nx - 0.34, ny - 0.2, nz - 0.84, 0.21, 0.08, 0.24) +
      gauss3(nx + 0.34, ny - 0.2, nz - 0.84, 0.21, 0.08, 0.24);
    z += browArch * 0.072;

    const eyeSocket =
      gauss3(nx - 0.35, ny - 0.015, nz - 0.88, 0.23, 0.165, 0.28) +
      gauss3(nx + 0.35, ny - 0.015, nz - 0.88, 0.23, 0.165, 0.28);
    z -= eyeSocket * 0.135;

    const buttonNose = gauss3(nx, ny + 0.1, nz - 0.95, 0.084, 0.064, 0.2);
    z += buttonNose * 0.125;

    const mouthCreaseY = -0.35 + 0.018 * Math.min(1, (nx / 0.24) * (nx / 0.24));
    const mouthCrease = gauss3(nx, ny - mouthCreaseY, nz - 0.88, 0.19, 0.02, 0.18);
    z -= mouthCrease * 0.024;

    posAttr.setXYZ(i, x, y, z);
  }

  geometry.computeVertexNormals();
  return geometry;
}

function createBabyYodaSkinTexture(): THREE.CanvasTexture | null {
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

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#97C68C");
  grad.addColorStop(0.5, "#8BBD80");
  grad.addColorStop(1, "#74A46B");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  for (const dir of [-1, 1]) {
    const ex = cx + dir * 56;
    const ey = height * 0.51;
    const orbit = ctx.createRadialGradient(ex, ey, 8, ex, ey, 46);
    orbit.addColorStop(0, "rgba(62, 94, 56, 0.36)");
    orbit.addColorStop(1, "rgba(62, 94, 56, 0)");
    ctx.fillStyle = orbit;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 46, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    const cheekX = cx + dir * 88;
    const cheekY = height * 0.6;
    const peach = ctx.createRadialGradient(cheekX, cheekY, 4, cheekX, cheekY, 54);
    peach.addColorStop(0, "rgba(218, 166, 144, 0.25)");
    peach.addColorStop(1, "rgba(218, 166, 144, 0)");
    ctx.fillStyle = peach;
    ctx.beginPath();
    ctx.arc(cheekX, cheekY, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(66, 98, 58, 0.48)";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 28, height * 0.65);
  ctx.quadraticCurveTo(cx, height * 0.638, cx + 28, height * 0.65);
  ctx.stroke();

  const noseTip = ctx.createRadialGradient(cx, height * 0.56, 2, cx, height * 0.56, 18);
  noseTip.addColorStop(0, "rgba(186, 218, 172, 0.32)");
  noseTip.addColorStop(1, "rgba(186, 218, 172, 0)");
  ctx.fillStyle = noseTip;
  ctx.beginPath();
  ctx.arc(cx, height * 0.56, 18, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createBabyYodaEyeTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const width = 256;
  const height = 128;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.fillStyle = "#EDEAE2";
  ctx.fillRect(0, 0, width, height);

  const cx = 128;
  const cy = 64;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 46);
  grad.addColorStop(0, "#030405");
  grad.addColorStop(0.75, "#0B0A0A");
  grad.addColorStop(0.94, "#1C1410");
  grad.addColorStop(1, "#050506");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
  ctx.beginPath();
  ctx.ellipse(cx + 14, cy - 13, 10, 8, -0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.arc(cx - 14, cy + 12, 4.2, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createOrganicBabyYodaEarGeometry(): THREE.BufferGeometry {
  const segU = 38;
  const segV = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    const length = 1.48;
    const x = u * length;
    const spineY = Math.sin(u * Math.PI * 0.8) * 0.14 + u * 0.16;
    const spineZ = -Math.sin(u * Math.PI) * 0.08 - u * 0.07;

    const halfHeight =
      (0.34 * (1 - smoothstep(0.14, 1.0, u)) + 0.05) * (1 - Math.pow(u, 3.2) * 0.92);
    const thickness = 0.11 * (1 - u * 0.72);

    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const isFront = cosT > 0;
      const cupConcave = isFront
        ? Math.sin(u * Math.PI * 0.92) * (1 - sinT * sinT) * 0.075
        : 0;
      const rimRidge = isFront ? Math.pow(Math.abs(sinT), 2.4) * 0.042 : 0;

      const py = spineY + sinT * halfHeight;
      const pz = spineZ + cosT * thickness - cupConcave + rimRidge;

      positions.push(x, py, pz);
      uvs.push(u, v);
    }
  }

  const stride = segV + 1;
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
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

function createBabyYodaEarTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") {
    return null;
  }
  const width = 512;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.fillStyle = "#8BBD80";
  ctx.fillRect(0, 0, width, height);

  const paintPeachBowl = (cy: number) => {
    const grad = ctx.createRadialGradient(width * 0.34, cy, 10, width * 0.38, cy, width * 0.44);
    grad.addColorStop(0, "#BE8472");
    grad.addColorStop(0.5, "#CFA08E");
    grad.addColorStop(0.85, "rgba(139, 189, 128, 0.6)");
    grad.addColorStop(1, "rgba(139, 189, 128, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(width * 0.38, cy, width * 0.42, height * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  paintPeachBowl(0);
  paintPeachBowl(height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createLinenRobeTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === "undefined") {
    return { map: null, bumpMap: null };
  }
  const width = 512;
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
  grad.addColorStop(0, "#C7B08E");
  grad.addColorStop(0.6, "#BCA280");
  grad.addColorStop(1, "#A38968");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, width, height);

  for (let y = 0; y < height; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "rgba(255,248,236,0.06)" : "rgba(72,56,36,0.06)";
    ctx.fillRect(0, y, width, 1);
    bctx.fillStyle = y % 6 === 0 ? "#9C9C9C" : "#666666";
    bctx.fillRect(0, y, width, 1);
  }
  for (let x = 0; x < width; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? "rgba(255,248,236,0.05)" : "rgba(72,56,36,0.05)";
    ctx.fillRect(x, 0, 1, height);
    bctx.fillStyle = x % 6 === 0 ? "#969696" : "#6A6A6A";
    bctx.fillRect(x, 0, 1, height);
  }

  ctx.fillStyle = "rgba(86, 68, 44, 0.28)";
  ctx.fillRect(width * 0.515, 0, 10, height);
  ctx.fillStyle = "rgba(240, 224, 198, 0.24)";
  ctx.fillRect(width * 0.535, 0, 5, height);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createSherpaFleeceTextures(): {
  map: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === "undefined") {
    return { map: null, bumpMap: null };
  }
  const width = 512;
  const height = 256;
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

  ctx.fillStyle = "#DDD0B6";
  ctx.fillRect(0, 0, width, height);
  bctx.fillStyle = "#787878";
  bctx.fillRect(0, 0, width, height);

  let seed = 8817;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1600; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = 2 + rand() * 5.5;
    const bright = rand() > 0.45;
    ctx.fillStyle = bright ? "rgba(246, 238, 222, 0.48)" : "rgba(162, 140, 112, 0.34)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = bright ? "rgba(235, 235, 235, 0.58)" : "rgba(45, 45, 45, 0.52)";
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1);
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createFdnPinTexture(): THREE.CanvasTexture | null {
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
  ctx.fillStyle = "#0C1116";
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = "#8BFF2A";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = "#8BFF2A";
  ctx.font = "800 66px 'Bricolage Grotesque', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FDN", 128, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createBabyYodaRobeGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(0.68, 1.04, 1.42, 64, 28, false);
  const posAttr = geometry.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const angle = Math.atan2(x, z);
    const t = (y + 0.71) / 1.42;
    const pleat =
      (Math.sin(angle * 7 + y * 2.2) * 0.032 + Math.cos(angle * 13) * 0.015) * (1 - t * 0.65);
    const bulge = Math.sin(t * Math.PI) * 0.095;
    posAttr.setXYZ(i, x * (1 + pleat + bulge), y, z * (0.86 + pleat + bulge));
  }

  geometry.computeVertexNormals();
  return geometry;
}

function createCuteHand(skinMat: THREE.Material, clawMat: THREE.Material, side: number): THREE.Group {
  const hand = new THREE.Group();

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), skinMat);
  palm.scale.set(0.88, 1.05, 0.82);
  hand.add(palm);

  const fingerOffsets = [
    { x: side * 0.04, y: -0.11, z: 0.04, rz: side * 0.25 },
    { x: 0, y: -0.135, z: 0.0, rz: 0 },
    { x: side * -0.04, y: -0.11, z: -0.04, rz: side * -0.25 },
  ];

  for (const f of fingerOffsets) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.08, 6, 10), skinMat);
    finger.position.set(f.x, f.y, f.z);
    finger.rotation.z = f.rz;
    hand.add(finger);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 8), clawMat);
    tip.position.set(f.x + Math.sin(f.rz) * 0.045, f.y - 0.055, f.z);
    hand.add(tip);
  }

  return hand;
}

export interface BabyYodaCharacterRig {
  group: THREE.Group;
  textures: THREE.Texture[];
}

export function buildBabyYodaCharacter(): BabyYodaCharacterRig {
  const group = new THREE.Group();
  const textures: THREE.Texture[] = [];

  const headAnchor = new THREE.Group();
  headAnchor.position.set(0, 0.42, 0);
  group.add(headAnchor);

  const skinTexture = createBabyYodaSkinTexture();
  if (skinTexture) {
    textures.push(skinTexture);
  }
  const babySkinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: skinTexture ?? undefined,
    roughness: 0.56,
    metalness: 0.0,
    envMapIntensity: 0.36,
    sheen: 0.3,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#CBEAC0"),
  });
  const solidGreenMat = new THREE.MeshPhysicalMaterial({
    color: 0x8bbd80,
    roughness: 0.56,
    envMapIntensity: 0.36,
    sheen: 0.28,
    sheenColor: new THREE.Color("#CBEAC0"),
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0xd8c39e,
    roughness: 0.5,
  });

  const headMesh = new THREE.Mesh(createBabyYodaHeadGeometry(), babySkinMat);
  headAnchor.add(headMesh);

  const eyeTexture = createBabyYodaEyeTexture();
  if (eyeTexture) {
    textures.push(eyeTexture);
  }
  const glossyEyeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: eyeTexture ?? undefined,
    roughness: 0.025,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.9,
  });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.198, 32, 32, -Math.PI / 2, Math.PI * 2),
      glossyEyeMat,
    );
    eye.scale.set(1.16, 1.02, 0.82);
    eye.position.set(side * 0.33, 0.02, 0.695);
    eye.rotation.y = side * -0.1;
    headAnchor.add(eye);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 26, 18, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.28),
      solidGreenMat,
    );
    upperLid.scale.set(1.17, 1.02, 0.85);
    upperLid.position.set(side * 0.33, 0.044, 0.692);
    upperLid.rotation.x = 0.04;
    upperLid.rotation.y = side * -0.1;
    upperLid.rotation.z = side * -0.12;
    headAnchor.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.207,
        24,
        16,
        -Math.PI / 2,
        Math.PI * 2,
        Math.PI * 0.78,
        Math.PI * 0.22,
      ),
      solidGreenMat,
    );
    lowerLid.scale.set(1.17, 1.02, 0.85);
    lowerLid.position.set(side * 0.33, 0.012, 0.694);
    lowerLid.rotation.x = -0.12;
    lowerLid.rotation.y = side * -0.1;
    headAnchor.add(lowerLid);
  }

  const earTexture = createBabyYodaEarTexture();
  if (earTexture) {
    textures.push(earTexture);
  }
  const earMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: earTexture ?? undefined,
    roughness: 0.58,
    envMapIntensity: 0.36,
    sheen: 0.26,
    sheenColor: new THREE.Color("#E5B6A2"),
    side: THREE.DoubleSide,
  });
  const earGeo = createOrganicBabyYodaEarGeometry();

  const rightEar = new THREE.Mesh(earGeo, earMaterial);
  rightEar.position.set(0.72, 0.01, -0.04);
  rightEar.rotation.set(0.05, -0.16, 0.06);
  headAnchor.add(rightEar);

  const leftEar = new THREE.Mesh(earGeo, earMaterial);
  leftEar.scale.x = -1;
  leftEar.position.set(-0.72, 0.01, -0.04);
  leftEar.rotation.set(0.05, 0.16, -0.06);
  headAnchor.add(leftEar);

  const { map: robeMap, bumpMap: robeBumpMap } = createLinenRobeTextures();
  if (robeMap) {
    textures.push(robeMap);
  }
  if (robeBumpMap) {
    textures.push(robeBumpMap);
  }
  const robeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: robeMap ?? undefined,
    bumpMap: robeBumpMap ?? undefined,
    bumpScale: 0.024,
    roughness: 0.9,
    envMapIntensity: 0.36,
    sheen: 0.45,
    sheenRoughness: 0.88,
    sheenColor: new THREE.Color("#E5D2B5"),
  });

  const robeBody = new THREE.Mesh(createBabyYodaRobeGeometry(), robeMat);
  robeBody.position.set(0, -1.04, -0.04);
  group.add(robeBody);

  const { map: sherpaMap, bumpMap: sherpaBumpMap } = createSherpaFleeceTextures();
  if (sherpaMap) {
    textures.push(sherpaMap);
  }
  if (sherpaBumpMap) {
    textures.push(sherpaBumpMap);
  }
  const sherpaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: sherpaMap ?? undefined,
    bumpMap: sherpaBumpMap ?? undefined,
    bumpScale: 0.054,
    roughness: 0.95,
    envMapIntensity: 0.4,
    sheen: 0.62,
    sheenRoughness: 0.9,
    sheenColor: new THREE.Color("#F5EAD6"),
  });

  const collarMain = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.21, 24, 56), sherpaMat);
  collarMain.rotation.x = Math.PI * 0.48;
  collarMain.scale.set(1.06, 0.96, 1.16);
  collarMain.position.set(0, -0.26, -0.02);
  group.add(collarMain);

  const collarFold = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.145, 18, 44), sherpaMat);
  collarFold.rotation.x = Math.PI * 0.52;
  collarFold.position.set(0.06, -0.4, 0.11);
  group.add(collarFold);

  for (const side of [-1, 1]) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.68, -0.56, 0.02);
    armGroup.rotation.z = side * 0.52;
    armGroup.rotation.x = 0.1;

    const shoulderDome = new THREE.Mesh(new THREE.SphereGeometry(0.265, 22, 18), robeMat);
    shoulderDome.scale.set(1.05, 0.95, 0.95);
    armGroup.add(shoulderDome);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.285, 0.56, 26), robeMat);
    sleeve.position.set(0, -0.28, 0);
    armGroup.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.088, 16, 32), sherpaMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.54, 0);
    armGroup.add(cuff);

    const hand = createCuteHand(solidGreenMat, clawMat, side);
    hand.position.set(0, -0.66, 0.02);
    armGroup.add(hand);

    group.add(armGroup);
  }

  const pinTexture = createFdnPinTexture();
  if (pinTexture) {
    textures.push(pinTexture);
  }
  const pinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: pinTexture ?? undefined,
    roughness: 0.3,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const pinBackMat = new THREE.MeshStandardMaterial({
    color: 0x0c1116,
    roughness: 0.4,
    metalness: 0.5,
  });
  const pinBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.036), [
    pinBackMat,
    pinBackMat,
    pinBackMat,
    pinBackMat,
    pinMat,
    pinBackMat,
  ]);
  pinBody.position.set(-0.28, -0.78, 0.72);
  pinBody.rotation.set(-0.18, -0.32, 0.04);
  group.add(pinBody);

  return { group, textures };
}
