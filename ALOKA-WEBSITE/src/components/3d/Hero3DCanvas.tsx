"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createHeroParticleA, type ParticleHeroTier } from "./heroParticleABuilder";

interface CornerStreamSpec {
  family: 0 | 1 | 2 | 3; // 0: Top-Left, 1: Bottom-Left, 2: Top-Right, 3: Bottom-Right
  fanY: number;
  fanZ: number;
  depthLayer: number;
}

// 4 distinct curved corner streams originating outside each corner and converging gently toward the A
const STREAM_SPECS: CornerStreamSpec[] = [
  // Top-Left diagonal stream
  { family: 0, fanY: 0.0, fanZ: 0.18, depthLayer: 0.92 },
  { family: 0, fanY: 0.16, fanZ: -0.22, depthLayer: 0.45 },
  // Bottom-Left diagonal stream
  { family: 1, fanY: 0.0, fanZ: -0.18, depthLayer: 0.94 },
  { family: 1, fanY: -0.16, fanZ: 0.22, depthLayer: 0.45 },
  // Top-Right curved inward stream
  { family: 2, fanY: 0.0, fanZ: -0.14, depthLayer: 0.88 },
  { family: 2, fanY: 0.14, fanZ: 0.18, depthLayer: 0.42 },
  // Bottom-Right curved inward stream
  { family: 3, fanY: 0.0, fanZ: 0.14, depthLayer: 0.88 },
  { family: 3, fanY: -0.14, fanZ: -0.18, depthLayer: 0.42 },
];

const LUT_SAMPLES = 128;
const CORNER_PARTICLES_MAX = 1920;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianRand(rand: () => number): number {
  const u1 = Math.max(1e-6, rand());
  const u2 = rand();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(Math.PI * 2.0 * u2);
}

const CORNER_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aFlowS;
  attribute float aIsSpark;

  uniform float uPixelRatio;
  uniform float uWorldHalfW;
  uniform float uWorldHalfH;
  uniform float uIsSplit;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vIsSpark;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Streams enter visibly from outside all four corners (aFlowS = 0) and settle gracefully near A (aFlowS = 1)
    float enterFade = smoothstep(0.0, 0.04, aFlowS);
    float settleFade = mix(1.0, 0.28, smoothstep(0.65, 1.0, aFlowS));

    // Keep left headline, description, and CTA buttons clean while letting 4 corner entry streams read clearly
    float nx = position.x / max(1.0, uWorldHalfW);
    float ny = position.y / max(1.0, uWorldHalfH);
    float inTextX = 1.0 - smoothstep(-0.92, 0.02, nx);
    float inTextY = smoothstep(-0.62, -0.32, ny) * (1.0 - smoothstep(0.30, 0.58, ny));
    float textBoxMask = inTextX * inTextY;
    float readGuard = uIsSplit > 0.5
      ? mix(1.0, 0.14, textBoxMask)
      : mix(1.0, 0.16, smoothstep(-0.08, 0.52, ny));

    vColor = aColor;
    vAlpha = aAlpha * enterFade * settleFade * readGuard;
    vIsSpark = aIsSpark;

    gl_PointSize = aSize * uPixelRatio * (7.3 / max(1.5, -mvPos.z));
  }
`;

const CORNER_PARTICLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vIsSpark;

  void main() {
    vec2 p = gl_PointCoord - vec2(0.5);
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float core = exp(-r * r * mix(7.4, 11.0, vIsSpark));
    float halo = exp(-r * r * 2.6) * 0.24;

    vec3 col = mix(vColor, vec3(1.0), (1.0 - r) * 0.22);
    float alpha = (core + halo) * vAlpha;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
  }
`;

/**
 * Builds an inward trajectory starting cleanly OUTSIDE the specified viewport corner
 * and curving smoothly inward toward the right-side Particle A assembly.
 */
function buildCornerInwardCurve(
  spec: CornerStreamSpec,
  worldHalfW: number,
  worldHalfH: number,
  targetX: number,
  targetY: number,
  isSplit: boolean
): THREE.CatmullRomCurve3 {
  const w = worldHalfW;
  const h = worldHalfH;
  const fy = spec.fanY * h * (isSplit ? 1.0 : 0.75);
  const fz = spec.fanZ;

  let startPt: THREE.Vector3;
  let c1: THREE.Vector3;
  let c2: THREE.Vector3;
  let endPt: THREE.Vector3;

  if (spec.family === 0) {
    // 1. Top-Left -> sweeping diagonally across upper center toward A
    startPt = new THREE.Vector3(-1.18 * w, 1.15 * h + fy * 0.4, fz);
    c1 = new THREE.Vector3(THREE.MathUtils.lerp(-1.18 * w, targetX, 0.36), 0.86 * h + fy * 0.7, -fz * 0.3);
    c2 = new THREE.Vector3(THREE.MathUtils.lerp(-1.18 * w, targetX, 0.72), targetY + 0.38 * h + fy * 0.3, fz * 0.2);
    endPt = new THREE.Vector3(targetX - 0.05 * w, targetY + 0.06 * h, 0);
  } else if (spec.family === 1) {
    // 2. Bottom-Left -> sweeping up-right beneath description toward A/stand
    startPt = new THREE.Vector3(-1.18 * w, -1.14 * h + fy * 0.4, -fz);
    c1 = new THREE.Vector3(THREE.MathUtils.lerp(-1.18 * w, targetX, 0.36), -0.82 * h + fy * 0.7, fz * 0.3);
    c2 = new THREE.Vector3(THREE.MathUtils.lerp(-1.18 * w, targetX, 0.72), targetY - 0.24 * h + fy * 0.3, -fz * 0.2);
    endPt = new THREE.Vector3(targetX - 0.05 * w, targetY - 0.14 * h, 0);
  } else if (spec.family === 2) {
    // 3. Top-Right -> curving gracefully downward & inward toward upper/right A
    startPt = new THREE.Vector3(1.18 * w, 1.14 * h + fy * 0.4, -fz);
    c1 = new THREE.Vector3(THREE.MathUtils.lerp(1.18 * w, targetX, 0.36), 0.76 * h + fy * 0.6, fz * 0.3);
    c2 = new THREE.Vector3(THREE.MathUtils.lerp(1.18 * w, targetX, 0.72), targetY + 0.32 * h + fy * 0.25, -fz * 0.2);
    endPt = new THREE.Vector3(targetX + 0.06 * w, targetY + 0.06 * h, 0);
  } else {
    // 4. Bottom-Right -> curving smoothly inward toward right foot / stand
    startPt = new THREE.Vector3(1.18 * w, -1.14 * h + fy * 0.4, fz);
    c1 = new THREE.Vector3(THREE.MathUtils.lerp(1.18 * w, targetX, 0.36), -0.78 * h + fy * 0.6, -fz * 0.3);
    c2 = new THREE.Vector3(THREE.MathUtils.lerp(1.18 * w, targetX, 0.72), targetY - 0.24 * h + fy * 0.25, fz * 0.2);
    endPt = new THREE.Vector3(targetX + 0.06 * w, targetY - 0.14 * h, 0);
  }

  return new THREE.CatmullRomCurve3([startPt, c1, c2, endPt], false, "centripetal");
}

/**
 * Full-width Hero 3D Scene:
 * - Foreground Right: Large monochrome Particle A + 3 rotating particle orbital paths + black/graphite/silver stand
 * - Background: Four distinct individually rendered white & silver particle streams entering from all 4 corners
 */
export function Hero3DCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!window.WebGLRenderingContext || document.documentElement.dataset.particleFallback === "true") {
      setHasWebGL(false);
      return;
    }

    const onFallback = () => setHasWebGL(false);
    window.addEventListener("aloka:webgl-fallback", onFallback);

    const container = hostRef.current;
    if (!container) {
      return () => window.removeEventListener("aloka:webgl-fallback", onFallback);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setHasWebGL(false);
      return () => window.removeEventListener("aloka:webgl-fallback", onFallback);
    }

    const FOV = 36;
    const CAM_Z = 8.0;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(FOV, width / height, 0.1, 50);
    camera.position.set(0, 0, CAM_Z);
    camera.lookAt(0, 0, 0);

    const initialTier: ParticleHeroTier = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";
    const pixelRatio = Math.min(window.devicePixelRatio || 1, initialTier === "mobile" ? 1.25 : 1.5);
    renderer.setSize(width, height);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.pointerEvents = "none";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const streamsGroup = new THREE.Group();
    streamsGroup.position.z = -0.75;
    scene.add(streamsGroup);

    const particleARig = createHeroParticleA(initialTier);
    scene.add(particleARig.group);

    const curveLUTs: Float32Array[] = Array.from(
      { length: STREAM_SPECS.length },
      () => new Float32Array((LUT_SAMPLES + 1) * 3)
    );

    const rand = mulberry32(20261231);
    const colWhite = new THREE.Color("#FFFFFF");
    const colSilver = new THREE.Color("#AEB4BC");
    const colCyan = new THREE.Color("#70E2FF");
    const colElectric = new THREE.Color("#52A8FF");
    const colViolet = new THREE.Color("#BC8CFF");
    const tmpCol = new THREE.Color();

    const pPositions = new Float32Array(CORNER_PARTICLES_MAX * 3);
    const pColors = new Float32Array(CORNER_PARTICLES_MAX * 3);
    const pSizes = new Float32Array(CORNER_PARTICLES_MAX);
    const pAlphas = new Float32Array(CORNER_PARTICLES_MAX);
    const pFlowS = new Float32Array(CORNER_PARTICLES_MAX);
    const pIsSpark = new Float32Array(CORNER_PARTICLES_MAX);

    const pCurveIdx = new Uint8Array(CORNER_PARTICLES_MAX);
    const pPhase0 = new Float32Array(CORNER_PARTICLES_MAX);
    const pSpeed = new Float32Array(CORNER_PARTICLES_MAX);
    const pLatOffX = new Float32Array(CORNER_PARTICLES_MAX);
    const pLatOffY = new Float32Array(CORNER_PARTICLES_MAX);
    const pLatOffZ = new Float32Array(CORNER_PARTICLES_MAX);

    for (let i = 0; i < CORNER_PARTICLES_MAX; i++) {
      const isHighlight = i % 15 === 0;
      const curveId = i % STREAM_SPECS.length;
      const spec = STREAM_SPECS[curveId];

      pCurveIdx[i] = curveId;
      pPhase0[i] = rand();
      pSpeed[i] = (isHighlight ? 0.022 : 0.030) * (0.72 + rand() * 0.56);

      // Focused stream spread so all 4 diagonal corner entries read crisply
      const spreadScale = isHighlight ? 0.09 : 0.17;
      pLatOffX[i] = gaussianRand(rand) * spreadScale;
      pLatOffY[i] = gaussianRand(rand) * spreadScale;
      pLatOffZ[i] = gaussianRand(rand) * spreadScale * 0.72;

      pSizes[i] = isHighlight ? 5.8 + rand() * 2.4 : 2.2 + rand() * 2.8;
      pAlphas[i] = (isHighlight ? 0.92 : 0.56 + rand() * 0.40) * (0.68 + spec.depthLayer * 0.32);
      pIsSpark[i] = isHighlight ? 1.0 : 0.0;

      const roll = rand();
      if (roll < 0.40) tmpCol.copy(colWhite);
      else if (roll < 0.56) tmpCol.copy(colSilver);
      else if (roll < 0.76) tmpCol.copy(colCyan);
      else if (roll < 0.87) tmpCol.copy(colElectric);
      else tmpCol.copy(colViolet);

      const c3 = i * 3;
      pColors[c3] = tmpCol.r;
      pColors[c3 + 1] = tmpCol.g;
      pColors[c3 + 2] = tmpCol.b;
    }

    const posAttr = new THREE.BufferAttribute(pPositions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const flowSAttr = new THREE.BufferAttribute(pFlowS, 1);
    flowSAttr.setUsage(THREE.DynamicDrawUsage);

    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute("position", posAttr);
    streamGeo.setAttribute("aColor", new THREE.BufferAttribute(pColors, 3));
    streamGeo.setAttribute("aSize", new THREE.BufferAttribute(pSizes, 1));
    streamGeo.setAttribute("aAlpha", new THREE.BufferAttribute(pAlphas, 1));
    streamGeo.setAttribute("aFlowS", flowSAttr);
    streamGeo.setAttribute("aIsSpark", new THREE.BufferAttribute(pIsSpark, 1));

    const streamUniforms = {
      uPixelRatio: { value: pixelRatio },
      uWorldHalfW: { value: 1 },
      uWorldHalfH: { value: 1 },
      uIsSplit: { value: 1 },
    };

    const streamMat = new THREE.ShaderMaterial({
      uniforms: streamUniforms,
      vertexShader: CORNER_PARTICLE_VERT,
      fragmentShader: CORNER_PARTICLE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const streamPoints = new THREE.Points(streamGeo, streamMat);
    streamPoints.frustumCulled = false;
    streamsGroup.add(streamPoints);

    let minHalfDimCached = 2.0;
    let activeCornerCount = CORNER_PARTICLES_MAX;

    const updateCornerParticles = (t: number) => {
      for (let i = 0; i < activeCornerCount; i++) {
        let s = pPhase0[i] + t * pSpeed[i];
        s = s - Math.floor(s);
        pFlowS[i] = s;

        const lut = curveLUTs[pCurveIdx[i]];
        const fIdx = s * LUT_SAMPLES;
        const i0 = Math.min(LUT_SAMPLES - 1, Math.floor(fIdx));
        const frac = fIdx - i0;
        const o0 = i0 * 3;
        const o1 = (i0 + 1) * 3;

        const px = lut[o0] + (lut[o1] - lut[o0]) * frac;
        const py = lut[o0 + 1] + (lut[o1 + 1] - lut[o0 + 1]) * frac;
        const pz = lut[o0 + 2] + (lut[o1 + 2] - lut[o0 + 2]) * frac;

        // Wider fan near corners (s -> 0), tapering naturally inward as stream approaches the A (s -> 1)
        const cornerFan = (1.0 - s * 0.55) * minHalfDimCached * 0.44;

        const p3 = i * 3;
        pPositions[p3] = px + pLatOffX[i] * cornerFan;
        pPositions[p3 + 1] = py + pLatOffY[i] * cornerFan;
        pPositions[p3 + 2] = pz + pLatOffZ[i] * cornerFan;
      }
      posAttr.needsUpdate = true;
      flowSAttr.needsUpdate = true;
    };

    let lastW = 0;
    let lastH = 0;
    let currentScrollProgress = 0;
    let targetScrollProgress = 0;

    const readScrollProgress = () => {
      const heroEl = document.getElementById("hero");
      if (!heroEl) return 0;
      const rect = heroEl.getBoundingClientRect();
      const travel = Math.max(1, rect.height * 0.65);
      return THREE.MathUtils.clamp(-rect.top / travel, 0, 1);
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReduced = motionQuery.matches;

    const rebuildScene = (force = false) => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      if (!force && Math.abs(w - lastW) <= 2 && Math.abs(h - lastH) <= 24) {
        return;
      }
      lastW = w;
      lastH = h;
      const tier: ParticleHeroTier = w < 640 ? "mobile" : w < 1024 ? "tablet" : "desktop";
      const isMobile = tier === "mobile";
      const nextPr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

      activeCornerCount = tier === "mobile" ? 720 : tier === "tablet" ? 1250 : CORNER_PARTICLES_MAX;
      streamGeo.setDrawRange(0, activeCornerCount);

      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextPr);
      renderer.setSize(w, h);
      particleARig.setQuality(tier);

      const worldHalfH = CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      const worldHalfW = worldHalfH * (w / h);
      const isSplit = w >= 1024;
      const minHalfDim = Math.min(worldHalfW, worldHalfH);
      minHalfDimCached = minHalfDim;

      streamUniforms.uPixelRatio.value = nextPr;
      streamUniforms.uWorldHalfW.value = worldHalfW;
      streamUniforms.uWorldHalfH.value = worldHalfH;
      streamUniforms.uIsSplit.value = isSplit ? 1.0 : 0.0;

      let objX = isSplit ? worldHalfW * 0.44 : 0.0;
      let objY = isSplit ? 0.0 : isMobile ? -worldHalfH * 0.34 : -worldHalfH * 0.30;
      let objScale = isSplit ? 1.48 : isMobile ? 0.78 : 1.05;

      const anchorEl = document.querySelector("[data-hero-a-anchor]") as HTMLElement | null;
      if (anchorEl) {
        const cRect = container.getBoundingClientRect();
        const aRect = anchorEl.getBoundingClientRect();
        if (aRect.width > 20 && aRect.height > 20 && cRect.width > 0 && cRect.height > 0) {
          const ndcX = (((aRect.left + aRect.width * 0.5) - cRect.left) / cRect.width) * 2 - 1;
          const ndcY = -((((aRect.top + aRect.height * 0.5) - cRect.top) / cRect.height) * 2 - 1);
          objX = ndcX * worldHalfW;
          objY = ndcY * worldHalfH;
          const anchorWorldW = (aRect.width / cRect.width) * (worldHalfW * 2);
          const anchorWorldH = (aRect.height / cRect.height) * (worldHalfH * 2);
          objScale = THREE.MathUtils.clamp(
            Math.min(anchorWorldW / 3.05, anchorWorldH / 2.55) * 0.96,
            0.58,
            1.76
          );
        }
      }

      particleARig.group.position.set(objX, objY - 0.01, 0);
      particleARig.group.scale.setScalar(objScale);

      const depthPerspective = (CAM_Z + 0.75) / CAM_Z;
      const targetX = objX * depthPerspective;
      const targetY = (objY + 0.14 * objScale) * depthPerspective;
      const streamHalfW = worldHalfW * depthPerspective;
      const streamHalfH = worldHalfH * depthPerspective;

      const tmpPt = new THREE.Vector3();
      for (let i = 0; i < STREAM_SPECS.length; i++) {
        const spec = STREAM_SPECS[i];
        const curve = buildCornerInwardCurve(spec, streamHalfW, streamHalfH, targetX, targetY, isSplit);
        const lut = curveLUTs[i];
        for (let k = 0; k <= LUT_SAMPLES; k++) {
          curve.getPointAt(k / LUT_SAMPLES, tmpPt);
          const k3 = k * 3;
          lut[k3] = tmpPt.x;
          lut[k3 + 1] = tmpPt.y;
          lut[k3 + 2] = tmpPt.z;
        }
      }

      currentScrollProgress = readScrollProgress();
      targetScrollProgress = currentScrollProgress;

      updateCornerParticles(1.8);
      particleARig.update(1.8, 0, 0, currentScrollProgress, 0, prefersReduced);
      renderer.render(scene, camera);
    };

    rebuildScene(true);

    let timeAcc = 1.8;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let curMouseX = 0;
    let curMouseY = 0;
    let pulseEnvelope = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetMouseX = THREE.MathUtils.clamp((e.clientX / vw - 0.5) * 2, -1, 1);
      targetMouseY = THREE.MathUtils.clamp(-(e.clientY / vh - 0.5) * 2, -1, 1);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onSpherePulse = () => {
      if (prefersReduced) return;
      pulseEnvelope = 1.0;
    };
    window.addEventListener("aloka:hero-sphere-pulse", onSpherePulse);

    const resizeObserver = new ResizeObserver(() => rebuildScene());
    resizeObserver.observe(container);
    const anchorObserve = document.querySelector("[data-hero-a-anchor]");
    if (anchorObserve) resizeObserver.observe(anchorObserve);
    const onResize = () => rebuildScene();
    window.addEventListener("resize", onResize, { passive: true });

    let isVisible = true;
    let rafId = 0;
    const clock = new THREE.Clock();

    const applyFrame = (t: number) => {
      updateCornerParticles(t);
      streamsGroup.rotation.y = curMouseX * 0.022;
      streamsGroup.rotation.x = -curMouseY * 0.014;
      particleARig.update(t, curMouseX, curMouseY, currentScrollProgress, pulseEnvelope, prefersReduced);
      renderer.render(scene, camera);
    };

    const onScroll = () => {
      targetScrollProgress = readScrollProgress();
      if (prefersReduced && isVisible) {
        currentScrollProgress = targetScrollProgress;
        applyFrame(timeAcc);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      timeAcc += dt;
      curMouseX += (targetMouseX - curMouseX) * 0.06;
      curMouseY += (targetMouseY - curMouseY) * 0.06;
      currentScrollProgress += (targetScrollProgress - currentScrollProgress) * 0.14;
      if (Math.abs(targetScrollProgress - currentScrollProgress) < 0.0005) {
        currentScrollProgress = targetScrollProgress;
      }
      if (pulseEnvelope > 0) {
        pulseEnvelope = Math.max(0, pulseEnvelope - dt * 0.78);
      }
      applyFrame(timeAcc);
    };

    const startAnim = () => {
      if (!rafId && isVisible && !document.hidden && !prefersReduced) {
        clock.start();
        clock.getDelta();
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const stopAnim = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
        clock.stop();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      if (prefersReduced) {
        stopAnim();
        curMouseX = 0;
        curMouseY = 0;
        pulseEnvelope = 0;
        currentScrollProgress = readScrollProgress();
        applyFrame(1.8);
      } else {
        startAnim();
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    let intersection: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      intersection = new IntersectionObserver(
        (entries) => {
          const vis = entries.some((entry) => entry.isIntersecting);
          isVisible = vis;
          if (vis && !document.hidden && !prefersReduced) {
            startAnim();
          } else {
            stopAnim();
          }
        },
        { threshold: 0.01 }
      );
      intersection.observe(container);
    }

    const onVisibility = () => {
      if (document.hidden) stopAnim();
      else if (isVisible && !prefersReduced) startAnim();
    };
    document.addEventListener("visibilitychange", onVisibility);

    applyFrame(1.8);
    startAnim();

    return () => {
      window.removeEventListener("aloka:webgl-fallback", onFallback);
      window.removeEventListener("aloka:hero-sphere-pulse", onSpherePulse);
      window.removeEventListener("scroll", onScroll);
      stopAnim();
      intersection?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      streamGeo.dispose();
      streamMat.dispose();
      particleARig.dispose();
      renderer.dispose();
      scene.clear();
    };
  }, []);

  if (!hasWebGL) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    />
  );
}
