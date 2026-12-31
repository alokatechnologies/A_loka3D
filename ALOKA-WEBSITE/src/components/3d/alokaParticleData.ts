import * as THREE from "three";

export type ParticleQualityTier = "desktop" | "tablet" | "mobile";

export interface ConstellationLineBuffers {
  positions: Float32Array;
  directions: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
  colors: Float32Array;
  progressT: Float32Array;
  edgeSeeds: Float32Array;
  vertexCount: number;
}

export interface ParticleBuffers {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
  phases: Float32Array;
  speeds: Float32Array;
  types: Float32Array;
  directions: Float32Array;
  seeds: Float32Array;
  constellationMask: Float32Array;
  constellationLines: ConstellationLineBuffers;
  count: number;
}

/**
 * Deterministic pseudo-random generator for stable particle distribution.
 */
export function createSeededRandom(seed = 4219) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function gaussianPair(rand: () => number): [number, number] {
  const u1 = Math.max(1e-6, rand());
  const u2 = rand();
  const r = Math.sqrt(-2.0 * Math.log(u1));
  const theta = 2.0 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

function cubicBezierPoint(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  p3: THREE.Vector3,
  t: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  out.set(0, 0, 0);
  out.addScaledVector(p0, uuu);
  out.addScaledVector(p1, 3 * uu * t);
  out.addScaledVector(p2, 3 * u * tt);
  out.addScaledVector(p3, ttt);
  return out;
}

export function buildAlokaParticleData(
  tierOrCompact: ParticleQualityTier | boolean
): ParticleBuffers {
  const tier: ParticleQualityTier =
    typeof tierOrCompact === "boolean"
      ? tierOrCompact
        ? "mobile"
        : "desktop"
      : tierOrCompact;
  const isMobile = tier === "mobile";
  const isTablet = tier === "tablet";
  const rand = createSeededRandom(2026);

  // Dominant bright white & metallic silver, subtle icy-blue & champagne-gold highlights
  const colWhite = new THREE.Color("#ffffff");
  const colSilver = new THREE.Color("#dde5f0");
  const colIceBlue = new THREE.Color("#93c5fd");
  const colDeepIce = new THREE.Color("#60a5fa");
  const colChampagne = new THREE.Color("#f3d5a5");
  const colWarmGold = new THREE.Color("#e8c184");

  const coreCount = isMobile ? 3200 : isTablet ? 4400 : 5600;
  const orbitCount = isMobile ? 500 : isTablet ? 700 : 900;
  const bloomCount = isMobile ? 90 : isTablet ? 120 : 150;
  const constellationNodeCount = isMobile ? 0 : isTablet ? 24 : 42;
  const dustCount = (isMobile ? 650 : isTablet ? 860 : 1058) + constellationNodeCount;
  const floorCount = isMobile ? 350 : isTablet ? 440 : 550;
  const totalCount = coreCount + orbitCount + bloomCount + dustCount + floorCount;

  const positions = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);
  const alphas = new Float32Array(totalCount);
  const phases = new Float32Array(totalCount);
  const speeds = new Float32Array(totalCount);
  const types = new Float32Array(totalCount);
  const directions = new Float32Array(totalCount * 3);
  const seeds = new Float32Array(totalCount);
  const constellationMask = new Float32Array(totalCount);

  // Monumental ALOKA "A" 3D Control Geometry
  const apex = new THREE.Vector3(0.05, 1.38, 0.0);
  const leftFoot = new THREE.Vector3(-1.08, -0.94, 0.06);
  const leftTailTip = new THREE.Vector3(-1.30, -1.00, 0.12);
  const rightFoot = new THREE.Vector3(1.10, -0.92, -0.04);
  const rightTailTip = new THREE.Vector3(1.48, -0.99, 0.04);

  // Primary sweeping crossbar ribbon
  const arc1P0 = new THREE.Vector3(-1.16, -0.84, 0.16);
  const arc1P1 = new THREE.Vector3(-0.46, -0.04, 0.30);
  const arc1P2 = new THREE.Vector3(0.36, 0.34, 0.28);
  const arc1P3 = new THREE.Vector3(1.44, 0.06, -0.08);

  // Secondary lower orbital arc
  const arc2P0 = new THREE.Vector3(-0.54, -0.20, 0.12);
  const arc2P1 = new THREE.Vector3(0.08, -0.02, 0.22);
  const arc2P2 = new THREE.Vector3(0.64, -0.34, 0.14);
  const arc2P3 = new THREE.Vector3(1.22, -0.94, 0.04);

  const tmp = new THREE.Vector3();
  const cTmp = new THREE.Color();
  let idx = 0;

  const pushParticle = (
    p: THREE.Vector3,
    col: THREE.Color,
    size: number,
    alpha: number,
    type: number,
    dirX: number,
    dirY: number,
    dirZ: number,
    speed: number,
    seedVal: number,
    cMask = 0.0
  ): number => {
    const curIdx = idx;
    const i3 = curIdx * 3;
    positions[i3] = p.x;
    positions[i3 + 1] = p.y;
    positions[i3 + 2] = p.z;

    colors[i3] = col.r;
    colors[i3 + 1] = col.g;
    colors[i3 + 2] = col.b;

    sizes[curIdx] = size;
    alphas[curIdx] = alpha;
    phases[curIdx] = rand() * Math.PI * 2.0;
    speeds[curIdx] = speed;
    types[curIdx] = type;
    seeds[curIdx] = seedVal;
    constellationMask[curIdx] = cMask;

    directions[i3] = dirX;
    directions[i3 + 1] = dirY;
    directions[i3 + 2] = dirZ;
    idx++;
    return curIdx;
  };

  // 1. Structural ALOKA A Core + Layered Dimensional Silhouette
  for (let i = 0; i < coreCount; i++) {
    const rChoice = rand();
    const [gx, gy] = gaussianPair(rand);
    const [gz] = gaussianPair(rand);

    if (rChoice < 0.31) {
      const t = Math.pow(rand(), 0.90);
      if (t < 0.11) {
        tmp.lerpVectors(leftTailTip, leftFoot, t / 0.11);
      } else {
        tmp.lerpVectors(leftFoot, apex, (t - 0.11) / 0.89);
      }

      const isSpine = rand() < 0.48;
      const baseSpread = THREE.MathUtils.lerp(0.068, 0.019, t);
      const spread = isSpine ? baseSpread * 0.32 : baseSpread * (1.15 + rand() * 1.4);

      tmp.x += gx * spread;
      tmp.y += gy * spread * 0.72;
      tmp.z += gz * spread * 1.5;

      if (t < 0.24) {
        cTmp.copy(colIceBlue).lerp(colWhite, 0.42 + rand() * 0.48);
      } else if (t > 0.56) {
        cTmp.copy(colChampagne).lerp(colWhite, isSpine ? 0.68 : 0.45 + rand() * 0.4);
      } else {
        cTmp.copy(colSilver).lerp(colWhite, isSpine ? 0.76 : 0.42 + rand() * 0.5);
      }

      const isSparkle = !isSpine && rand() < 0.075;
      const pSize = isSparkle
        ? 7.8 + rand() * 4.5
        : isSpine
        ? 2.1 + rand() * 2.1
        : 1.8 + rand() * 3.2;
      const pAlpha = isSpine ? 0.90 + rand() * 0.10 : 0.34 + rand() * 0.46;
      pushParticle(
        tmp,
        cTmp,
        pSize,
        pAlpha,
        isSparkle ? 2.0 : 0.0,
        (rand() - 0.5) * 0.020,
        0.012 + rand() * 0.018,
        (rand() - 0.5) * 0.024,
        0.42 + rand() * 0.48,
        0.18 + rand() * 0.82
      );
    } else if (rChoice < 0.63) {
      const t = rand();
      if (t < 0.84) {
        tmp.lerpVectors(apex, rightFoot, t / 0.84);
      } else {
        tmp.lerpVectors(rightFoot, rightTailTip, (t - 0.84) / 0.16);
      }

      const isSpine = rand() < 0.46;
      const baseSpread = THREE.MathUtils.lerp(0.022, 0.088, t);
      const spread = isSpine ? baseSpread * 0.34 : baseSpread * (1.15 + rand() * 1.35);

      tmp.x += gx * spread;
      tmp.y += gy * spread * 0.70;
      tmp.z += gz * spread * 1.5;

      if (t < 0.44) {
        cTmp.copy(colIceBlue).lerp(colWhite, isSpine ? 0.70 : 0.42 + rand() * 0.45);
      } else if (t > 0.68) {
        cTmp.copy(colChampagne).lerp(colWarmGold, rand() * 0.32).lerp(colWhite, isSpine ? 0.60 : 0.32);
      } else {
        cTmp.copy(colSilver).lerp(colIceBlue, rand() * 0.28).lerp(colWhite, isSpine ? 0.72 : 0.40);
      }

      const isSparkle = !isSpine && rand() < 0.075;
      const pSize = isSparkle
        ? 8.0 + rand() * 4.5
        : isSpine
        ? 2.2 + rand() * 2.1
        : 1.9 + rand() * 3.3;
      const pAlpha = isSpine ? 0.88 + rand() * 0.12 : 0.32 + rand() * 0.45;
      pushParticle(
        tmp,
        cTmp,
        pSize,
        pAlpha,
        isSparkle ? 2.0 : 0.0,
        (rand() - 0.5) * 0.020,
        0.012 + rand() * 0.018,
        (rand() - 0.5) * 0.024,
        0.42 + rand() * 0.48,
        0.15 + rand() * 0.85
      );
    } else if (rChoice < 0.88) {
      const t = Math.pow(rand(), 0.96);
      cubicBezierPoint(arc1P0, arc1P1, arc1P2, arc1P3, t, tmp);

      const envelope = Math.sin(t * Math.PI);
      const isSpine = rand() < 0.52 && t < 0.88;
      const baseSpread = THREE.MathUtils.lerp(0.044, 0.018, envelope);
      const spread = isSpine ? baseSpread * 0.32 : baseSpread * (t > 0.78 ? 2.6 : 1.65);

      tmp.x += gx * spread;
      tmp.y += gy * spread * 0.72;
      tmp.z += gz * spread * 1.25;

      if (t < 0.18) {
        cTmp.copy(colChampagne).lerp(colIceBlue, 0.32 + rand() * 0.38);
      } else if (t < 0.74) {
        cTmp.copy(colWhite).lerp(colChampagne, isSpine ? 0.32 : 0.52 + rand() * 0.35);
      } else {
        cTmp.copy(colIceBlue).lerp(colSilver, 0.40 + rand() * 0.40);
      }

      const isSparkle = !isSpine && rand() < 0.08;
      const pSize = isSparkle
        ? 7.4 + rand() * 4.2
        : isSpine
        ? 2.1 + rand() * 2.0
        : 1.9 + rand() * 2.8;
      const pAlpha = isSpine ? 0.92 + rand() * 0.08 : 0.28 + rand() * 0.40;
      pushParticle(
        tmp,
        cTmp,
        pSize,
        pAlpha,
        isSparkle ? 2.0 : 1.0,
        0.026,
        0.013,
        0.016,
        0.52 + rand() * 0.55,
        0.10 + rand() * 0.85
      );
    } else {
      const t = rand();
      cubicBezierPoint(arc2P0, arc2P1, arc2P2, arc2P3, t, tmp);

      const isSpine = rand() < 0.46;
      const spread = isSpine ? 0.013 : 0.048;

      tmp.x += gx * spread;
      tmp.y += gy * spread * 0.72;
      tmp.z += gz * spread * 1.15;

      cTmp.copy(colSilver).lerp(colChampagne, 0.35 + rand() * 0.4).lerp(colWhite, isSpine ? 0.58 : 0.25);

      const pSize = isSpine ? 1.9 + rand() * 1.8 : 1.8 + rand() * 2.4;
      const pAlpha = isSpine ? 0.78 + rand() * 0.20 : 0.26 + rand() * 0.32;
      pushParticle(
        tmp,
        cTmp,
        pSize,
        pAlpha,
        1.0,
        0.022,
        -0.010,
        0.016,
        0.48 + rand() * 0.48,
        0.12 + rand() * 0.80
      );
    }
  }

  // 2. Curved 3D Elliptical Orbital Particle Trail wrapping around the A
  const orbitEuler = new THREE.Euler(0.38, 0.16, 0.30);
  const orbitCenter = new THREE.Vector3(0.06, -0.08, 0.04);
  for (let i = 0; i < orbitCount; i++) {
    const angle = rand() * Math.PI * 2.0;
    const [gx, gy] = gaussianPair(rand);
    const isRibbonCore = rand() < 0.58;
    const scatter = isRibbonCore ? 0.018 : 0.075;

    const rx = 1.46;
    const rz = 0.74;
    tmp.set(
      Math.cos(angle) * rx + gx * scatter,
      gy * scatter * 0.55,
      Math.sin(angle) * rz + gx * scatter * 0.6
    );
    tmp.applyEuler(orbitEuler).add(orbitCenter);

    const isFront = tmp.z > 0.02;
    if (isFront) {
      cTmp.copy(colWhite).lerp(colChampagne, 0.38 + rand() * 0.35);
    } else {
      cTmp.copy(colSilver).lerp(colIceBlue, 0.38 + rand() * 0.35);
    }

    const tangentX = -Math.sin(angle) * 0.035;
    const tangentZ = Math.cos(angle) * 0.035;
    const isSparkle = isFront && rand() < 0.09;
    const pSize = isSparkle ? 6.8 + rand() * 3.8 : isFront ? 1.8 + rand() * 2.4 : 1.4 + rand() * 1.8;
    const pAlpha = isFront
      ? (isRibbonCore ? 0.74 + rand() * 0.22 : 0.26 + rand() * 0.30)
      : (isRibbonCore ? 0.30 + rand() * 0.22 : 0.14 + rand() * 0.18);

    pushParticle(
      tmp,
      cTmp,
      pSize,
      pAlpha,
      isSparkle ? 2.0 : 1.0,
      tangentX,
      0.010,
      tangentZ,
      0.45 + rand() * 0.45,
      rand() * 0.45
    );
  }

  // 3. Controlled Soft Optical Bloom Sprites
  for (let i = 0; i < bloomCount; i++) {
    const pick = rand();
    const [gx, gy] = gaussianPair(rand);
    if (pick < 0.34) {
      const t = rand();
      tmp.lerpVectors(leftFoot, apex, t);
      cTmp.copy(t > 0.5 ? colChampagne : colIceBlue).lerp(colWhite, 0.42);
    } else if (pick < 0.68) {
      const t = rand();
      tmp.lerpVectors(apex, rightFoot, t);
      cTmp.copy(t < 0.45 ? colIceBlue : colChampagne).lerp(colWhite, 0.42);
    } else {
      const t = rand() * 0.85;
      cubicBezierPoint(arc1P0, arc1P1, arc1P2, arc1P3, t, tmp);
      cTmp.copy(t < 0.7 ? colChampagne : colIceBlue).lerp(colWhite, 0.45);
    }
    tmp.x += gx * 0.035;
    tmp.y += gy * 0.035;
    pushParticle(
      tmp,
      cTmp,
      18.0 + rand() * 16.0,
      0.028 + rand() * 0.030,
      3.0,
      0.01,
      0.01,
      0.01,
      0.32 + rand() * 0.25,
      0.1 + rand() * 0.9
    );
  }

  // 4. Curated Living Constellation Anchor Nodes + Spatial Depth Dust & Distant Sparkles
  const anchorNodeIndices: number[] = [];
  const remainingDustCount = dustCount - constellationNodeCount;

  // Perimeter anchor nodes placed organically around Hero A without obscuring core typography
  for (let n = 0; n < constellationNodeCount; n++) {
    const angle = (n / constellationNodeCount) * Math.PI * 2.0 + (rand() - 0.5) * 0.28;
    const radial = 1.08 + rand() * 1.02;
    const zBand = (rand() - 0.5) * 0.68;
    const cx = Math.cos(angle) * radial * 1.20;
    const cy = Math.sin(angle) * radial * 0.80 + 0.14;
    tmp.set(
      THREE.MathUtils.clamp(cx, -2.02, 2.02),
      THREE.MathUtils.clamp(cy, -0.84, 1.52),
      zBand
    );

    const isIceAccent = rand() < 0.34;
    cTmp.copy(isIceAccent ? colIceBlue : colSilver).lerp(colWhite, 0.42 + rand() * 0.45);

    const nodeIdx = pushParticle(
      tmp,
      cTmp,
      6.0 + rand() * 3.8,
      0.66 + rand() * 0.30,
      2.0,
      (rand() - 0.5) * 0.036,
      (rand() - 0.5) * 0.032,
      (rand() - 0.5) * 0.030,
      0.28 + rand() * 0.28,
      0.02 + rand() * 0.14,
      1.0
    );
    anchorNodeIndices.push(nodeIdx);
  }

  for (let i = 0; i < remainingDustCount; i++) {
    const [gx, gy] = gaussianPair(rand);
    const [gz] = gaussianPair(rand);

    const anchorRoll = rand();
    if (anchorRoll < 0.52) {
      const h = rand();
      const side = rand() < 0.5 ? -1 : 1;
      tmp.set(
        side * (1.0 - h) * 0.96 + gx * 0.44,
        THREE.MathUtils.lerp(-0.92, 1.38, h) + gy * 0.36,
        gz * 0.62
      );
    } else if (anchorRoll < 0.82) {
      tmp.set(0.52 + Math.abs(gx) * 0.56, 0.22 + gy * 0.50, gz * 0.55);
    } else {
      tmp.set(gx * 1.12, 0.12 + gy * 0.88, gz * 0.75);
    }

    const tintRoll = rand();
    if (tintRoll < 0.58) {
      cTmp.copy(colSilver).lerp(colWhite, rand() * 0.55);
    } else if (tintRoll < 0.84) {
      cTmp.copy(colIceBlue).lerp(colDeepIce, rand() * 0.28);
    } else {
      cTmp.copy(colChampagne).lerp(colWarmGold, rand() * 0.36);
    }

    const isStar = rand() < 0.14;
    const pSize = isStar ? 5.2 + rand() * 3.8 : 1.5 + rand() * 2.2;
    const pAlpha = isStar ? 0.45 + rand() * 0.38 : 0.16 + rand() * 0.26;

    pushParticle(
      tmp,
      cTmp,
      pSize,
      pAlpha,
      isStar ? 2.0 : 1.0,
      (rand() - 0.5) * 0.045,
      0.018 + rand() * 0.028,
      (rand() - 0.5) * 0.045,
      0.26 + rand() * 0.35,
      rand(),
      isStar ? 0.65 : 0.35
    );
  }

  // 5. Ground-Level Horizon Mist & Specular Reflection (peels off early as stream begins)
  for (let i = 0; i < floorCount; i++) {
    const [gx, gy] = gaussianPair(rand);
    const [gz] = gaussianPair(rand);
    const isHaze = rand() < 0.48;

    if (isHaze) {
      const focusLeft = rand() < 0.42;
      const centerX = focusLeft ? -0.88 : 0.92;
      tmp.set(centerX + gx * 0.58, -0.98 - Math.abs(gy) * 0.04, gz * 0.30);
      cTmp.copy(focusLeft ? colIceBlue : colChampagne).lerp(colWhite, 0.62);
      pushParticle(
        tmp,
        cTmp,
        14.0 + rand() * 18.0,
        0.068 + rand() * 0.068,
        3.0,
        (rand() - 0.5) * 0.025,
        0.003,
        (rand() - 0.5) * 0.015,
        0.20 + rand() * 0.20,
        rand() * 0.35
      );
    } else {
      const mirrorRight = rand() < 0.54;
      const depth = Math.pow(rand(), 0.72);
      const baseX = mirrorRight
        ? THREE.MathUtils.lerp(0.82, 1.22, rand())
        : THREE.MathUtils.lerp(-1.12, -0.76, rand());
      tmp.set(baseX + gx * 0.11, -1.01 - depth * 0.50, gz * 0.16);
      cTmp.copy(mirrorRight ? colChampagne : colIceBlue).lerp(colWhite, 0.55);
      const fade = (1.0 - depth) * 0.40;
      pushParticle(
        tmp,
        cTmp,
        4.2 + rand() * 5.6,
        Math.max(0.025, fade),
        3.0,
        (rand() - 0.5) * 0.014,
        0.004,
        (rand() - 0.5) * 0.014,
        0.24 + rand() * 0.24,
        rand() * 0.35
      );
    }
  }

  // Build delicate nearest-neighbor constellation edges linking anchor stars (<= 3 per node)
  const edgePairs: [number, number][] = [];
  if (anchorNodeIndices.length > 1) {
    const maxTotalEdges = isTablet ? 34 : 74;
    const degree = new Int32Array(anchorNodeIndices.length);

    for (let i = 0; i < anchorNodeIndices.length && edgePairs.length < maxTotalEdges; i++) {
      const idxA = anchorNodeIndices[i] * 3;
      const ax = positions[idxA];
      const ay = positions[idxA + 1];
      const az = positions[idxA + 2];

      const candidates: { j: number; dist: number }[] = [];
      for (let j = i + 1; j < anchorNodeIndices.length; j++) {
        if (degree[j] >= 3) continue;
        const idxB = anchorNodeIndices[j] * 3;
        const dx = positions[idxB] - ax;
        const dy = positions[idxB + 1] - ay;
        const dz = positions[idxB + 2] - az;
        const d = Math.hypot(dx, dy, dz * 0.7);
        if (d > 0.28 && d < 0.88) {
          candidates.push({ j, dist: d });
        }
      }
      candidates.sort((a, b) => a.dist - b.dist);
      for (let k = 0; k < candidates.length && degree[i] < 3 && edgePairs.length < maxTotalEdges; k++) {
        const j = candidates[k].j;
        if (degree[j] >= 3) continue;
        edgePairs.push([anchorNodeIndices[i], anchorNodeIndices[j]]);
        degree[i]++;
        degree[j]++;
      }
    }
  }

  const lineVertexCount = edgePairs.length * 2;
  const linePositions = new Float32Array(lineVertexCount * 3);
  const lineDirections = new Float32Array(lineVertexCount * 3);
  const linePhases = new Float32Array(lineVertexCount);
  const lineSpeeds = new Float32Array(lineVertexCount);
  const lineColors = new Float32Array(lineVertexCount * 3);
  const lineProgressT = new Float32Array(lineVertexCount);
  const lineEdgeSeeds = new Float32Array(lineVertexCount);

  edgePairs.forEach(([aIdx, bIdx], edgeOrder) => {
    const edgeSeed = (edgeOrder + rand() * 0.5) / Math.max(1, edgePairs.length);
    const edgeIceMix = rand() < 0.30 ? 0.45 : 0.10;
    const edgeCol = colSilver.clone().lerp(colIceBlue, edgeIceMix).lerp(colWhite, 0.28);

    const verts: [number, number][] = [
      [aIdx, 0.0],
      [bIdx, 1.0],
    ];
    verts.forEach(([srcIdx, progressVal], localVert) => {
      const dst = edgeOrder * 2 + localVert;
      const dst3 = dst * 3;
      const src3 = srcIdx * 3;

      linePositions[dst3] = positions[src3];
      linePositions[dst3 + 1] = positions[src3 + 1];
      linePositions[dst3 + 2] = positions[src3 + 2];

      lineDirections[dst3] = directions[src3];
      lineDirections[dst3 + 1] = directions[src3 + 1];
      lineDirections[dst3 + 2] = directions[src3 + 2];

      linePhases[dst] = phases[srcIdx];
      lineSpeeds[dst] = speeds[srcIdx];

      lineColors[dst3] = edgeCol.r;
      lineColors[dst3 + 1] = edgeCol.g;
      lineColors[dst3 + 2] = edgeCol.b;

      lineProgressT[dst] = progressVal;
      lineEdgeSeeds[dst] = edgeSeed;
    });
  });

  return {
    positions,
    colors,
    sizes,
    alphas,
    phases,
    speeds,
    types,
    directions,
    seeds,
    constellationMask,
    constellationLines: {
      positions: linePositions,
      directions: lineDirections,
      phases: linePhases,
      speeds: lineSpeeds,
      colors: lineColors,
      progressT: lineProgressT,
      edgeSeeds: lineEdgeSeeds,
      vertexCount: lineVertexCount,
    },
    count: idx,
  };
}
