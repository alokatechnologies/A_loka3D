import * as THREE from "three";

export type ParticleHeroTier = "desktop" | "tablet" | "mobile";

export interface HeroParticleARig {
  group: THREE.Group;
  aAssemblyGroup: THREE.Group;
  standGroup: THREE.Group;
  update: (
    t: number,
    mouseX: number,
    mouseY: number,
    scrollProgress: number,
    clickPulse: number,
    reducedMotion: boolean
  ) => void;
  setQuality: (tier: ParticleHeroTier) => void;
  dispose: () => void;
}

function createSeededRand(seed = 20261231): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianPair(rand: () => number): [number, number] {
  const u1 = Math.max(1e-6, rand());
  const u2 = rand();
  const r = Math.sqrt(-2.0 * Math.log(u1));
  const theta = Math.PI * 2.0 * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

function evalCubicBezier(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  t: number,
  out: THREE.Vector3
) {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  out.set(0, 0, 0);
  out.addScaledVector(p0, uu * u);
  out.addScaledVector(p1, 3 * uu * t);
  out.addScaledVector(p2, 3 * u * tt);
  out.addScaledVector(p3, tt * t);
}

const PARTICLE_A_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aKind;       // 0 = A-sculpture, 1 = particle orbital rings, 2 = vertical stand<->A connection
  attribute float aOrbitIdx;   // 0..2 ring index
  attribute vec3 aStreamParam; // x = radius, y = angle0 / yPhase, z = radialSpread / dir
  attribute vec3 aDissolveTarget;
  attribute float aScrollDelay;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScrollProgress;
  uniform float uClickPulse;
  uniform float uReducedMotion;
  uniform vec2 uMouse;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vStreak;
  varying float vHighlight;

  // Evaluates pure particle-based 3D tilted elliptical orbital ring around the A
  vec3 evalParticleOrbit(float ringIdx, float rad, float angle, vec2 offsetYZ) {
    float c = cos(angle);
    float s = sin(angle);
    vec3 p = vec3(c * rad, offsetYZ.x, s * rad + offsetYZ.y);

    float tx;
    float tz;
    if (ringIdx < 0.5) {
      // Wide lower-sweeping primary particle orbital
      tx = 0.40;
      tz = -0.34;
    } else if (ringIdx < 1.5) {
      // Counter-tilted upper mid particle orbital
      tx = -0.36;
      tz = 0.28;
    } else {
      // Subtle shallow-depth outer orbital path
      tx = 0.24;
      tz = 0.44;
    }

    float y1 = p.y * cos(tx) - p.z * sin(tx);
    float z1 = p.y * sin(tx) + p.z * cos(tx);
    float x2 = p.x * cos(tz) - y1 * sin(tz);
    float y2 = p.x * sin(tz) + y1 * cos(tz);
    float rx1 = x2;
    return vec3(rx1, y2 + 0.24, z1);
  }

  void main() {
    float motion = 1.0 - uReducedMotion;
    vec3 pos = position;
    float alpha = aAlpha;
    float size = aSize;
    float streak = 0.0;
    float highlight = 0.0;

    if (aKind < 0.5) {
      // Preserved 3D Capital Letter A with multicolor particle shimmer & micro-depth
      float shimmer = sin(uTime * aSpeed + aPhase);
      float drift = cos(uTime * (aSpeed * 0.65) + aPhase * 1.3);

      float detachCycle = pow(max(0.0, sin(uTime * 0.38 + aPhase * 2.1)), 8.0);
      vec3 outward = normalize(position + vec3(0.001, 0.14, 0.001));
      pos += outward * detachCycle * 0.075 * motion;
      pos.x += drift * 0.010 * motion;
      pos.y += shimmer * 0.013 * motion;
      pos.z += sin(uTime * 0.66 + aPhase) * 0.011 * motion;

      float dMouse = length(pos.xy - vec2(uMouse.x * 0.72, uMouse.y * 0.72));
      float cursorBoost = (1.0 - smoothstep(0.0, 0.85, dMouse)) * motion;
      pos.z += cursorBoost * 0.05;
      alpha *= (0.86 + 0.14 * shimmer + cursorBoost * 0.24);
      highlight = max(highlight, max(0.0, shimmer) * 0.45);

      if (uClickPulse > 0.005) {
        float waveR = (1.0 - uClickPulse) * 1.55;
        float distC = length(pos.xy - vec2(0.0, 0.16));
        float ring = exp(-pow((distC - waveR) * 5.2, 2.0)) * uClickPulse;
        pos += outward * ring * 0.12;
        alpha += ring * 0.48;
        size += ring * 2.0;
        highlight = max(highlight, ring);
      }
    } else if (aKind < 1.5) {
      // Pure Particle-Based Orbital Rings rotating smoothly at distinct speeds around A
      float angSpeed = aOrbitIdx < 0.5 ? 0.22 : (aOrbitIdx < 1.5 ? -0.17 : 0.12);
      float ang = aStreamParam.y + uTime * angSpeed * motion;
      vec2 jitter = vec2(aStreamParam.z, sin(aPhase * 3.1) * 0.025);
      pos = evalParticleOrbit(aOrbitIdx, aStreamParam.x, ang, jitter);

      float twinkle = 0.78 + 0.22 * sin(uTime * aSpeed + aPhase);
      alpha *= twinkle * (1.0 + uClickPulse * 0.32);
      // Slight depth-of-field fade for particles on the far side behind A
      alpha *= mix(0.65, 1.05, smoothstep(-1.2, 0.9, pos.z));
    } else {
      // Delicate monochrome vertical connection particles between stand and A
      float dir = aStreamParam.z >= 0.0 ? 1.0 : -1.0;
      float loopY = dir > 0.0
        ? fract(aStreamParam.y + uTime * aSpeed * 0.14 * motion)
        : 1.0 - fract(aStreamParam.y + uTime * aSpeed * 0.11 * motion);
      float yMin = -0.92;
      float yMax = -0.26;
      pos.y = mix(yMin, yMax, loopY);
      pos.x = aStreamParam.x * cos(aPhase + uTime * 0.16 * motion);
      pos.z = aStreamParam.x * sin(aPhase + uTime * 0.16 * motion);
      float vEnv = smoothstep(0.0, 0.15, loopY) * smoothstep(1.0, 0.15, loopY);
      alpha *= vEnv * (0.86 + uClickPulse * 0.45);
      streak = vEnv * 0.65;
    }

    // Smooth downward scroll dissolution & upward reassembly (both A & orbitals respond)
    if (uScrollProgress > 0.001 && aKind < 1.8) {
      float span = 0.58;
      float localP = clamp((uScrollProgress - aScrollDelay * (1.0 - span)) / span, 0.0, 1.0);
      float smoothP = localP * localP * (3.0 - 2.0 * localP);

      float midCurve = sin(smoothP * 3.14159265);
      float swirlAng = smoothP * 1.9 * (mod(aPhase, 2.0) > 1.0 ? 1.0 : -1.0);
      vec3 interpPos = mix(pos, aDissolveTarget, smoothP);

      float cs = cos(swirlAng * midCurve);
      float sn = sin(swirlAng * midCurve);
      float rx = interpPos.x * cs - interpPos.z * sn;
      float rz = interpPos.x * sn + interpPos.z * cs;
      interpPos.x = rx;
      interpPos.z = rz;
      interpPos.y += midCurve * 0.07 * sin(aPhase * 3.0);

      pos = interpPos;
      streak = max(streak, midCurve * 0.78);
      alpha *= mix(1.0, 0.36, smoothstep(0.66, 1.0, smoothP));
      size *= mix(1.0, 0.76, smoothP);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    vColor = mix(aColor, vec3(0.96, 0.97, 0.98), uClickPulse * 0.25 + streak * 0.18);
    vAlpha = clamp(alpha, 0.0, 0.98);
    vStreak = streak;
    vHighlight = highlight;

    gl_PointSize = size * uPixelRatio * (7.3 / max(1.6, -mvPos.z));
  }
`;

const PARTICLE_A_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vStreak;
  varying float vHighlight;

  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    p.x *= mix(1.0, 1.68, vStreak);
    p.y *= mix(1.0, 0.58, vStreak);
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float core = exp(-r * r * 7.8);
    float halo = exp(-r * r * 2.8) * 0.24;
    float alpha = (core + halo) * vAlpha;
    gl_FragColor = vec4(vColor, clamp(alpha, 0.0, 0.96));
  }
`;

const STAND_RING_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Solid matte-black & dark-graphite metallic pedestal with crisp overhead studio sheen
const STAND_METAL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScrollPulse;
  uniform float uClickPulse;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.6);

    // Symmetrical overhead key light + subtle brushed metallic grazing reflection
    vec3 L_top = normalize(vec3(0.0, 0.96, 0.34));
    vec3 H_top = normalize(L_top + V);
    float spec = pow(max(dot(N, H_top), 0.0), 54.0);

    vec3 L_side = normalize(vec3(-0.35, 0.55, 0.75));
    vec3 H_side = normalize(L_side + V);
    float specWall = pow(max(dot(N, H_side), 0.0), 18.0) * 0.24;

    float isSide = 1.0 - smoothstep(0.25, 0.75, abs(N.y));
    float pulse = 1.0 + uScrollPulse * 0.35 + uClickPulse * 0.30;

    vec3 matteBlack = vec3(0.048, 0.052, 0.060);    // Deep matte black #0C0D0F
    vec3 darkGraphite = vec3(0.118, 0.125, 0.141);  // Dark graphite #1E2024
    vec3 metallicSilver = vec3(0.66, 0.69, 0.73);   // Subtle brushed silver #A8B0BA
    vec3 whiteHighlight = vec3(0.94, 0.95, 0.97);   // Soft white #F0F3F7

    // Darker vertical sidewalls vs dark-graphite top decks for strong physical contrast
    vec3 base = mix(darkGraphite, matteBlack, isSide * 0.85);
    vec3 col = mix(base, metallicSilver, clamp((fresnel * 0.38 + specWall) * pulse, 0.0, 0.78));
    col = mix(col, whiteHighlight, clamp(spec * 0.58 * pulse, 0.0, 0.85));

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Restrained thin silver-white bevel borders on concentric pedestal layers
const STAND_BEZEL_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScrollPulse;
  uniform float uClickPulse;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float boost = 0.90 + 0.10 * sin(uTime * 1.0) + uScrollPulse * 0.35 + uClickPulse * 0.40;

    vec3 subtleSilver = vec3(0.64, 0.67, 0.72);
    vec3 softWhite = vec3(0.90, 0.92, 0.95);

    vec3 col = mix(subtleSilver, softWhite, clamp(ndotv * 0.55 + uClickPulse * 0.30, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(0.64 * boost, 0.0, 0.88));
  }
`;

// Subtle, centered soft white central illumination on the top dark-graphite disc (restrained, zero overglow)
const STAND_TOP_EMITTER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScrollPulse;
  uniform float uClickPulse;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float totalPulse = uScrollPulse * 0.45 + uClickPulse * 0.50;
    float breath = 0.94 + 0.06 * sin(uTime * 1.1) + totalPulse * 0.25;

    float centerSpot = exp(-r * r * 22.0) * (0.62 + totalPulse * 0.30);
    float softRadialGlow = exp(-r * r * 5.8) * (0.14 + totalPulse * 0.14);

    vec3 softWhite = vec3(0.88, 0.91, 0.95);
    vec3 whiteHighlight = vec3(0.96, 0.97, 0.99);
    vec3 col = mix(softWhite, whiteHighlight, clamp(centerSpot * 1.2, 0.0, 1.0));
    float alpha = (centerSpot + softRadialGlow) * smoothstep(1.0, 0.45, r) * breath;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.62));
  }
`;

// Clean subtle base shadow & soft surface contact reflection directly under the pedestal (zero extra outer rings)
const STAND_FLOOR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uScrollPulse;
  uniform float uClickPulse;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float breath = 0.95 + 0.05 * sin(uTime * 1.0);
    float perimeterGlow = exp(-pow((r - 0.80) * 18.0, 2.0)) * 0.10;
    float floorReflect = exp(-p.x * p.x * 5.5) * exp(-max(0.0, -p.y) * 2.8) * (1.0 - smoothstep(0.55, 0.95, r)) * 0.12;
    float shock = uClickPulse > 0.01
      ? exp(-pow((r - (0.72 + (1.0 - uClickPulse) * 0.26)) * 20.0, 2.0)) * uClickPulse * 0.35
      : 0.0;

    vec3 col = mix(vec3(0.68, 0.72, 0.77), vec3(0.94, 0.96, 0.98), clamp(shock * 1.5, 0.0, 1.0));
    float alpha = (perimeterGlow + floorReflect + shock) * smoothstep(1.0, 0.78, r) * breath;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
  }
`;

export function createHeroParticleA(initialTier: ParticleHeroTier): HeroParticleARig {
  const group = new THREE.Group();
  const aAssemblyGroup = new THREE.Group();
  const standGroup = new THREE.Group();
  group.add(aAssemblyGroup);
  group.add(standGroup);

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const uTime = { value: 0 };
  const uPixelRatio = { value: Math.min(window.devicePixelRatio || 1, initialTier === "mobile" ? 1.25 : 1.5) };
  const uScrollProgress = { value: 0 };
  const uClickPulse = { value: 0 };
  const uReducedMotion = { value: 0 };
  const uMouse = { value: new THREE.Vector2(0, 0) };
  const uScrollPulse = { value: 0 };

  // Sophisticated Multicolor Particle Palette (Dominant white + icy cyan, soft electric blue, subtle violet, silver)
  const colWhite = new THREE.Color("#FFFFFF");
  const colSilver = new THREE.Color("#AEB4BC");
  const colCyan = new THREE.Color("#70E2FF");
  const colElectricBlue = new THREE.Color("#52A8FF");
  const colViolet = new THREE.Color("#BC8CFF");

  // Desktop 6,850 | Tablet 4,500 | Mobile 2,700
  const A_SCULPT_MAX = 5000;
  const ORBIT_PARTICLES_MAX = 1450; // 3 crisp multicolor particle-composed rotating orbital paths
  const VERTICAL_STREAM_MAX = 400;  // delicate vertical connection between stand & A
  const TOTAL_MAX = A_SCULPT_MAX + ORBIT_PARTICLES_MAX + VERTICAL_STREAM_MAX; // 6850

  const positions = new Float32Array(TOTAL_MAX * 3);
  const colors = new Float32Array(TOTAL_MAX * 3);
  const sizes = new Float32Array(TOTAL_MAX);
  const alphas = new Float32Array(TOTAL_MAX);
  const phases = new Float32Array(TOTAL_MAX);
  const speeds = new Float32Array(TOTAL_MAX);
  const kinds = new Float32Array(TOTAL_MAX);
  const orbitIdxs = new Float32Array(TOTAL_MAX);
  const streamParams = new Float32Array(TOTAL_MAX * 3);
  const dissolveTargets = new Float32Array(TOTAL_MAX * 3);
  const scrollDelays = new Float32Array(TOTAL_MAX);

  const rand = createSeededRand(20261231);

  // EXACT ORIGINAL A SHAPE UNIFORMLY SCALED +18% TALLER (preserving silhouette & proportions)
  const A_SCALE = 1.18;
  const A_Y_OFFSET = 0.06;
  const apex = new THREE.Vector3(0.0, 1.08 * A_SCALE + A_Y_OFFSET, 0.0);
  const leftFoot = new THREE.Vector3(-0.84 * A_SCALE, -0.40 * A_SCALE + A_Y_OFFSET, 0.04 * A_SCALE);
  const leftTailTip = new THREE.Vector3(-0.96 * A_SCALE, -0.44 * A_SCALE + A_Y_OFFSET, 0.08 * A_SCALE);
  const rightFoot = new THREE.Vector3(0.84 * A_SCALE, -0.39 * A_SCALE + A_Y_OFFSET, -0.04 * A_SCALE);
  const rightTailTip = new THREE.Vector3(1.06 * A_SCALE, -0.44 * A_SCALE + A_Y_OFFSET, 0.03 * A_SCALE);

  const l1 = new THREE.Vector3(-0.32 * A_SCALE, 0.44 * A_SCALE + A_Y_OFFSET, 0.02 * A_SCALE);
  const l2 = new THREE.Vector3(-0.62 * A_SCALE, -0.06 * A_SCALE + A_Y_OFFSET, 0.04 * A_SCALE);
  const r1 = new THREE.Vector3(0.34 * A_SCALE, 0.44 * A_SCALE + A_Y_OFFSET, -0.02 * A_SCALE);
  const r2 = new THREE.Vector3(0.62 * A_SCALE, -0.06 * A_SCALE + A_Y_OFFSET, -0.03 * A_SCALE);

  const barStart = new THREE.Vector3(-0.48 * A_SCALE, -0.06 * A_SCALE + A_Y_OFFSET, 0.06 * A_SCALE);
  const barC1 = new THREE.Vector3(-0.14 * A_SCALE, 0.16 * A_SCALE + A_Y_OFFSET, 0.11 * A_SCALE);
  const barC2 = new THREE.Vector3(0.28 * A_SCALE, -0.02 * A_SCALE + A_Y_OFFSET, 0.08 * A_SCALE);
  const barEnd = new THREE.Vector3(0.74 * A_SCALE, -0.30 * A_SCALE + A_Y_OFFSET, 0.04 * A_SCALE);

  const tmpPt = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  const assignMultiColor = (idx: number, whiteBias: number, monochromeOnly = false) => {
    const roll = rand();
    if (monochromeOnly) {
      if (roll < 0.65) tmpCol.copy(colWhite);
      else tmpCol.copy(colSilver);
    } else if (roll < 0.42 + whiteBias * 0.14) {
      tmpCol.copy(colWhite);
    } else if (roll < 0.58) {
      tmpCol.copy(colSilver);
    } else if (roll < 0.77) {
      tmpCol.copy(colCyan);
    } else if (roll < 0.88) {
      tmpCol.copy(colElectricBlue);
    } else {
      tmpCol.copy(colViolet);
    }

    const c3 = idx * 3;
    colors[c3] = tmpCol.r;
    colors[c3 + 1] = tmpCol.g;
    colors[c3 + 2] = tmpCol.b;
  };

  let cursor = 0;

  // 1. Main 3D Particle A (refined density, white/silver highlights, 3D depth)
  for (let i = 0; i < A_SCULPT_MAX; i++) {
    const uPick = rand();
    const isEdgePin = rand() < 0.30;
    const isOuterMist = !isEdgePin && rand() < 0.16;
    const [gx, gy] = gaussianPair(rand);
    const [gz] = gaussianPair(rand);

    let thicknessXY = isEdgePin ? 0.013 : isOuterMist ? 0.090 : 0.046;
    let thicknessZ = isEdgePin ? 0.022 : isOuterMist ? 0.130 : 0.086;

    if (uPick < 0.36) {
      const t = Math.pow(rand(), 0.92);
      if (t < 0.88) evalCubicBezier(apex, l1, l2, leftFoot, t / 0.88, tmpPt);
      else tmpPt.lerpVectors(leftFoot, leftTailTip, (t - 0.88) / 0.12);
      thicknessXY *= 0.45 + 0.55 * Math.sin(t * Math.PI * 0.85);
    } else if (uPick < 0.72) {
      const t = Math.pow(rand(), 0.92);
      if (t < 0.86) evalCubicBezier(apex, r1, r2, rightFoot, t / 0.86, tmpPt);
      else tmpPt.lerpVectors(rightFoot, rightTailTip, (t - 0.86) / 0.14);
      thicknessXY *= 0.48 + 0.58 * Math.sin(t * Math.PI * 0.85);
    } else if (uPick < 0.92) {
      const t = rand();
      evalCubicBezier(barStart, barC1, barC2, barEnd, t, tmpPt);
      thicknessXY *= 0.80;
    } else {
      const t = rand() * 0.32;
      const side = rand() < 0.5 ? l1 : r1;
      const end = rand() < 0.5 ? leftFoot : rightFoot;
      evalCubicBezier(apex, side, side, end, t, tmpPt);
      thicknessXY *= 0.50;
      thicknessZ *= 0.62;
    }

    const px = tmpPt.x + gx * thicknessXY;
    const py = tmpPt.y + gy * thicknessXY;
    const pz = tmpPt.z + gz * thicknessZ;

    const p3 = cursor * 3;
    positions[p3] = px;
    positions[p3 + 1] = py;
    positions[p3 + 2] = pz;

    const targetAng = rand() * Math.PI * 2;
    const targetRad = Math.pow(rand(), 0.68) * 0.72;
    dissolveTargets[p3] = Math.cos(targetAng) * targetRad;
    dissolveTargets[p3 + 1] = -0.94 + (rand() - 0.5) * 0.04;
    dissolveTargets[p3 + 2] = Math.sin(targetAng) * targetRad;

    const normHeight = THREE.MathUtils.clamp((py + 0.45) / 1.55, 0, 1);
    scrollDelays[cursor] = THREE.MathUtils.clamp((1 - normHeight) * 0.72 + rand() * 0.28, 0, 1);

    assignMultiColor(cursor, isEdgePin ? 0.9 : 0.1);
    sizes[cursor] = isEdgePin ? 3.1 + rand() * 2.6 : isOuterMist ? 1.4 + rand() * 1.9 : 1.8 + rand() * 2.3;
    alphas[cursor] = isEdgePin ? 0.86 + rand() * 0.14 : isOuterMist ? 0.26 + rand() * 0.32 : 0.58 + rand() * 0.38;
    phases[cursor] = rand() * Math.PI * 2;
    speeds[cursor] = 0.8 + rand() * 1.4;
    kinds[cursor] = 0.0;
    cursor++;
  }

  // 2. PHASE 4: 3 Rotating Multicolor Particle-Based Orbital Paths Around Taller A
  const ORBIT_RADII = [1.20, 1.34, 1.50];
  for (let i = 0; i < ORBIT_PARTICLES_MAX; i++) {
    const ringIdx = i % 3;
    const [gRad] = gaussianPair(rand);
    // Natural spacing + gentle spread so orbital reads distinctly as glowing particles, not a wire line
    const rad = ORBIT_RADII[ringIdx] + gRad * 0.026;
    const ang0 = rand() * Math.PI * 2;
    const spreadY = (rand() - 0.5) * 0.044;

    const p3 = cursor * 3;
    positions[p3] = Math.cos(ang0) * rad;
    positions[p3 + 1] = 0.24;
    positions[p3 + 2] = Math.sin(ang0) * rad;

    orbitIdxs[cursor] = ringIdx;
    streamParams[p3] = rad;
    streamParams[p3 + 1] = ang0;
    streamParams[p3 + 2] = spreadY;

    const dAng = rand() * Math.PI * 2;
    const dRad = 0.45 + rand() * 0.55;
    dissolveTargets[p3] = Math.cos(dAng) * dRad;
    dissolveTargets[p3 + 1] = -0.98;
    dissolveTargets[p3 + 2] = Math.sin(dAng) * dRad;
    scrollDelays[cursor] = 0.15 + rand() * 0.65;

    const isHighlight = i % 16 === 0;
    assignMultiColor(cursor, isHighlight ? 0.85 : 0.3);
    sizes[cursor] = isHighlight ? 5.4 + rand() * 2.2 : 2.1 + rand() * 2.4;
    alphas[cursor] = isHighlight ? 0.96 : 0.60 + rand() * 0.36;
    phases[cursor] = rand() * Math.PI * 2;
    speeds[cursor] = 0.9 + rand() * 1.4;
    kinds[cursor] = 1.0;
    cursor++;
  }

  // 3. Delicate White/Silver Vertical Particles Connecting Monochrome Stand <-> A
  for (let i = 0; i < VERTICAL_STREAM_MAX; i++) {
    const rad = Math.pow(rand(), 0.78) * 0.58;
    const ang = rand() * Math.PI * 2;
    const yPhase = rand();
    const dir = rand() < 0.72 ? 1.0 : -1.0;

    const p3 = cursor * 3;
    positions[p3] = Math.cos(ang) * rad;
    positions[p3 + 1] = -0.96 + yPhase * 0.64;
    positions[p3 + 2] = Math.sin(ang) * rad;

    streamParams[p3] = rad;
    streamParams[p3 + 1] = yPhase;
    streamParams[p3 + 2] = dir;

    dissolveTargets[p3] = Math.cos(ang) * rad;
    dissolveTargets[p3 + 1] = -0.98;
    dissolveTargets[p3 + 2] = Math.sin(ang) * rad;

    assignMultiColor(cursor, 0.85, true);
    sizes[cursor] = 1.9 + rand() * 2.3;
    alphas[cursor] = 0.50 + rand() * 0.44;
    phases[cursor] = ang;
    speeds[cursor] = 0.8 + rand() * 1.1;
    kinds[cursor] = 2.0;
    cursor++;
  }

  // Shuffle uniformly so mobile/tablet drawRange scales particle density without dropping features
  const perm = new Int32Array(TOTAL_MAX);
  for (let i = 0; i < TOTAL_MAX; i++) perm[i] = i;
  for (let i = TOTAL_MAX - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }

  const shufPos = new Float32Array(TOTAL_MAX * 3);
  const shufCol = new Float32Array(TOTAL_MAX * 3);
  const shufSize = new Float32Array(TOTAL_MAX);
  const shufAlpha = new Float32Array(TOTAL_MAX);
  const shufPhase = new Float32Array(TOTAL_MAX);
  const shufSpeed = new Float32Array(TOTAL_MAX);
  const shufKind = new Float32Array(TOTAL_MAX);
  const shufOrbitIdx = new Float32Array(TOTAL_MAX);
  const shufStream = new Float32Array(TOTAL_MAX * 3);
  const shufDissolve = new Float32Array(TOTAL_MAX * 3);
  const shufDelay = new Float32Array(TOTAL_MAX);

  for (let i = 0; i < TOTAL_MAX; i++) {
    const src = perm[i];
    const i3 = i * 3;
    const s3 = src * 3;
    shufPos[i3] = positions[s3];
    shufPos[i3 + 1] = positions[s3 + 1];
    shufPos[i3 + 2] = positions[s3 + 2];
    shufCol[i3] = colors[s3];
    shufCol[i3 + 1] = colors[s3 + 1];
    shufCol[i3 + 2] = colors[s3 + 2];
    shufStream[i3] = streamParams[s3];
    shufStream[i3 + 1] = streamParams[s3 + 1];
    shufStream[i3 + 2] = streamParams[s3 + 2];
    shufDissolve[i3] = dissolveTargets[s3];
    shufDissolve[i3 + 1] = dissolveTargets[s3 + 1];
    shufDissolve[i3 + 2] = dissolveTargets[s3 + 2];

    shufSize[i] = sizes[src];
    shufAlpha[i] = alphas[src];
    shufPhase[i] = phases[src];
    shufSpeed[i] = speeds[src];
    shufKind[i] = kinds[src];
    shufOrbitIdx[i] = orbitIdxs[src];
    shufDelay[i] = scrollDelays[src];
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute("position", new THREE.BufferAttribute(shufPos, 3));
  particleGeo.setAttribute("aColor", new THREE.BufferAttribute(shufCol, 3));
  particleGeo.setAttribute("aSize", new THREE.BufferAttribute(shufSize, 1));
  particleGeo.setAttribute("aAlpha", new THREE.BufferAttribute(shufAlpha, 1));
  particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(shufPhase, 1));
  particleGeo.setAttribute("aSpeed", new THREE.BufferAttribute(shufSpeed, 1));
  particleGeo.setAttribute("aKind", new THREE.BufferAttribute(shufKind, 1));
  particleGeo.setAttribute("aOrbitIdx", new THREE.BufferAttribute(shufOrbitIdx, 1));
  particleGeo.setAttribute("aStreamParam", new THREE.BufferAttribute(shufStream, 3));
  particleGeo.setAttribute("aDissolveTarget", new THREE.BufferAttribute(shufDissolve, 3));
  particleGeo.setAttribute("aScrollDelay", new THREE.BufferAttribute(shufDelay, 1));
  disposableGeos.push(particleGeo);

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uPixelRatio,
      uScrollProgress,
      uClickPulse,
      uReducedMotion,
      uMouse,
    },
    vertexShader: PARTICLE_A_VERT,
    fragmentShader: PARTICLE_A_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposableMats.push(particleMat);

  const particlePoints = new THREE.Points(particleGeo, particleMat);
  particlePoints.frustumCulled = false;
  aAssemblyGroup.add(particlePoints);

  // ------------------------------------------------------------------
  // HOLOGRAPHIC STAND: Symmetrical, wider, solid black metallic & dark-graphite
  // pedestal aligned on the exact vertical axis of Particle A (counter-tilted
  // counter-tilted -0.05 rad to balance concentric layer visibility across 1365x629 and 1440x900)
  // ------------------------------------------------------------------
  standGroup.position.set(0, -0.96, 0);
  standGroup.rotation.x = -0.05;

  const standMetalMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uScrollPulse, uClickPulse },
    vertexShader: STAND_RING_VERT,
    fragmentShader: STAND_METAL_FRAG,
    transparent: false,
    depthWrite: true,
  });
  disposableMats.push(standMetalMat);

  const standBezelMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uScrollPulse, uClickPulse },
    vertexShader: STAND_RING_VERT,
    fragmentShader: STAND_BEZEL_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  disposableMats.push(standBezelMat);

  // Layer 1 (Wide Bottom Metallic Base — r = 1.14 -> 1.08, even step + solid wall)
  const tier1Geo = new THREE.CylinderGeometry(1.08, 1.14, 0.068, 96);
  disposableGeos.push(tier1Geo);
  const tier1 = new THREE.Mesh(tier1Geo, standMetalMat);
  tier1.position.y = -0.058;
  standGroup.add(tier1);

  const bezel1Geo = new THREE.TorusGeometry(1.08, 0.0065, 10, 104);
  disposableGeos.push(bezel1Geo);
  const bezel1 = new THREE.Mesh(bezel1Geo, standBezelMat);
  bezel1.rotation.x = Math.PI / 2;
  bezel1.position.y = -0.024;
  standGroup.add(bezel1);

  // Layer 2 (Middle Graphite Concentric Step — r = 0.88 -> 0.84, exact -0.24 step)
  const tier2Geo = new THREE.CylinderGeometry(0.84, 0.88, 0.060, 96);
  disposableGeos.push(tier2Geo);
  const tier2 = new THREE.Mesh(tier2Geo, standMetalMat);
  tier2.position.y = 0.006;
  standGroup.add(tier2);

  const bezel2Geo = new THREE.TorusGeometry(0.84, 0.006, 10, 96);
  disposableGeos.push(bezel2Geo);
  const bezel2 = new THREE.Mesh(bezel2Geo, standBezelMat);
  bezel2.rotation.x = Math.PI / 2;
  bezel2.position.y = 0.036;
  standGroup.add(bezel2);

  // Layer 3 (Upper Dark-Graphite Emitter Platter — r = 0.63 -> 0.60, exact -0.24 step)
  const tier3Geo = new THREE.CylinderGeometry(0.60, 0.63, 0.046, 96);
  disposableGeos.push(tier3Geo);
  const tier3 = new THREE.Mesh(tier3Geo, standMetalMat);
  tier3.position.y = 0.058;
  standGroup.add(tier3);

  const bezel3Geo = new THREE.TorusGeometry(0.60, 0.0055, 10, 88);
  disposableGeos.push(bezel3Geo);
  const bezel3 = new THREE.Mesh(bezel3Geo, standBezelMat);
  bezel3.rotation.x = Math.PI / 2;
  bezel3.position.y = 0.081;
  standGroup.add(bezel3);

  // Soft Grounded Base Reflection & Ambient Pool Directly Under Pedestal (no outer rings)
  const floorGeo = new THREE.PlaneGeometry(2.68, 2.68);
  disposableGeos.push(floorGeo);
  const floorMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uScrollPulse, uClickPulse },
    vertexShader: STAND_RING_VERT,
    fragmentShader: STAND_FLOOR_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposableMats.push(floorMat);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = -0.094;
  standGroup.add(floorMesh);

  // Soft Centered White Illumination Pool on Upper Platter
  const topEmitterGeo = new THREE.PlaneGeometry(1.12, 1.12);
  disposableGeos.push(topEmitterGeo);
  const topEmitterMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uScrollPulse, uClickPulse },
    vertexShader: STAND_RING_VERT,
    fragmentShader: STAND_TOP_EMITTER_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposableMats.push(topEmitterMat);
  const topEmitterMesh = new THREE.Mesh(topEmitterGeo, topEmitterMat);
  topEmitterMesh.rotation.x = -Math.PI / 2;
  topEmitterMesh.position.y = 0.083;
  standGroup.add(topEmitterMesh);

  const setQuality = (tier: ParticleHeroTier) => {
    const count = tier === "mobile" ? 2700 : tier === "tablet" ? 4500 : TOTAL_MAX;
    particleGeo.setDrawRange(0, count);
    uPixelRatio.value = Math.min(window.devicePixelRatio || 1, tier === "mobile" ? 1.25 : 1.5);
  };
  setQuality(initialTier);

  const update = (
    t: number,
    mouseX: number,
    mouseY: number,
    scrollProgress: number,
    clickPulse: number,
    reducedMotion: boolean
  ) => {
    uTime.value = t;
    uScrollProgress.value = scrollProgress;
    uClickPulse.value = clickPulse;
    uReducedMotion.value = reducedMotion ? 1.0 : 0.0;
    uMouse.value.set(mouseX, mouseY);

    uScrollPulse.value =
      Math.sin(Math.min(1, scrollProgress * 1.15) * Math.PI) * 0.75 +
      Math.max(0, scrollProgress - 0.5) * 0.30;

    // Gentle levitation of the Particle A & its particle orbitals above the stand
    const floatY = reducedMotion ? 0 : Math.sin(t * 0.92) * 0.040 * (1 - scrollProgress * 0.75);
    aAssemblyGroup.position.y = floatY;

    // Subtle 3D mouse parallax
    aAssemblyGroup.rotation.y = reducedMotion ? 0 : mouseX * 0.16;
    aAssemblyGroup.rotation.x = reducedMotion ? 0 : -mouseY * 0.08;
  };

  const dispose = () => {
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
  };

  return {
    group,
    aAssemblyGroup,
    standGroup,
    update,
    setQuality,
    dispose,
  };
}
