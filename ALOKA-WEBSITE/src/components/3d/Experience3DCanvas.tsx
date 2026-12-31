"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { WebGLFallback } from "./WebGLFallback";

export type ResonatorCoreState =
  | "idle"
  | "initializing"
  | "listening"
  | "processing"
  | "error";

interface Experience3DCanvasProps {
  coreState?: ResonatorCoreState;
  isTyping?: boolean;
  isVoiceActive?: boolean;
  audioLevelRef?: React.MutableRefObject<number>;
  className?: string;
}

const LAYER_COUNT = 4;
const SLAB_SIZE = 1.52;
const SLAB_THICKNESS = 0.058;
const LAYER_SPACING = 0.275;
const START_Y = -0.36;
const BASE_Y = -0.82;

function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
    grad.addColorStop(0.18, "rgba(236, 239, 244, 0.78)");
    grad.addColorStop(0.44, "rgba(174, 180, 188, 0.28)");
    grad.addColorStop(0.75, "rgba(110, 114, 120, 0.05)");
    grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// ------------------------------------------------------------
// 1. MATTE BLACK & DARK GRAPHITE METALLIC PROCESSOR LAYER SHADER
// ------------------------------------------------------------
const SLAB_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vLocalPos;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SLAB_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uLayerIndex;
  uniform float uFocus;
  uniform float uListening;
  uniform float uAudio;
  uniform float uError;
  uniform float uPhaseOffset;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vLocalPos;

  void main() {
    float halfH = ${(SLAB_THICKNESS * 0.5).toFixed(4)};
    float halfW = ${(SLAB_SIZE * 0.5).toFixed(4)};
    bool isHorizontalFace = abs(vLocalPos.y) >= halfH - 0.002;

    // Strict monochrome black metallic & dark graphite palette (with subtle red alert tint only on uError)
    vec3 matteBlack   = mix(vec3(0.032, 0.034, 0.038), vec3(0.14, 0.05, 0.06), uError);
    vec3 darkGraphite = mix(vec3(0.102, 0.106, 0.118), vec3(0.26, 0.10, 0.11), uError);
    vec3 metalSilver  = mix(vec3(0.682, 0.706, 0.737), vec3(0.92, 0.45, 0.45), uError);
    vec3 pureWhite    = mix(vec3(0.968, 0.975, 0.985), vec3(1.0, 0.85, 0.85), uError);

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormalView), viewDir)), 0.0, 1.0), 1.9);

    if (isHorizontalFace) {
      vec2 p = vLocalPos.xz / halfW; // -1..1
      float edgeDist = max(abs(p.x), abs(p.y));
      float radialDist = length(p);

      // Gentle perimeter metallic light shimmer
      float angle = atan(p.y, p.x);
      float sweep = 0.5 + 0.5 * sin(angle * 2.0 - uTime * 0.95 + uPhaseOffset);

      // Crisp metallic silver outer bevel & subtle stepped processor groove
      float outerBevel = smoothstep(0.86, 0.995, edgeDist);
      float sharpEdge = smoothstep(0.96, 0.998, edgeDist);
      float innerGroove = smoothstep(0.018, 0.0, abs(edgeDist - 0.74)) * 0.36;
      float innerSocket = smoothstep(0.016, 0.0, abs(edgeDist - 0.52)) * 0.22;

      // Brushed graphite studio specular reflection across slab deck
      float specDiag = exp(-pow((p.x * 0.72 - p.y * 0.68) - 0.16, 2.0) * 5.8) * 0.55;
      float overheadSheen = smoothstep(-0.2, 1.0, (p.x + p.y) * 0.35 + 0.4) * 0.16;

      // Restrained soft white center reflection between layers (brightest on top core, subtle below)
      float isTop = step(2.5, uLayerIndex);
      float centerGlow = exp(-radialDist * radialDist * mix(10.5, 5.2, isTop))
        * (mix(0.28, 0.60, isTop) + uFocus * 0.35 + uAudio * 0.30);

      vec3 col = mix(matteBlack, darkGraphite, specDiag + overheadSheen + fresnel * 0.35);
      col += metalSilver * (outerBevel * (0.42 + 0.28 * sweep + uFocus * 0.28) + innerGroove + innerSocket);
      col += pureWhite * (sharpEdge * (0.52 + 0.26 * sweep + uFocus * 0.30));
      col += mix(metalSilver, pureWhite, 0.72) * centerGlow;

      // Solid black metallic finish with subtle peripheral edge translucency
      float alpha = clamp(0.88 + outerBevel * 0.10 + sharpEdge * 0.02, 0.84, 0.98);
      gl_FragColor = vec4(col, alpha);
    } else {
      // Side wall: deep matte black core with polished silver top & bottom bevel lips
      float yNorm = clamp((vLocalPos.y + halfH) / (2.0 * halfH), 0.0, 1.0);
      float lipTop = smoothstep(0.74, 0.98, yNorm);
      float lipBottom = smoothstep(0.26, 0.02, yNorm);
      float midWall = 1.0 - max(lipTop, lipBottom);

      vec3 keyDir = normalize(vec3(0.45, 0.35, 0.82));
      float sideLight = 0.38 + 0.62 * clamp(dot(normalize(vNormalView), keyDir), 0.0, 1.0);

      float wallAngle = atan(vLocalPos.z, vLocalPos.x);
      float wallSweep = 0.5 + 0.5 * sin(wallAngle * 2.0 - uTime * 0.95 + uPhaseOffset);

      vec3 wallCore = mix(matteBlack, darkGraphite, sideLight * 0.78);
      vec3 col = wallCore * midWall;
      col += mix(metalSilver, pureWhite, 0.68) * (lipTop * (0.78 + 0.32 * wallSweep + uFocus * 0.35));
      col += metalSilver * (lipBottom * (0.56 + 0.24 * wallSweep + uFocus * 0.24));

      gl_FragColor = vec4(col, 0.96);
    }
  }
`;

// ------------------------------------------------------------
// 2. SUBTLE WHITE VERTICAL AXIS LIGHTING BETWEEN LAYERS
// ------------------------------------------------------------
const SHAFT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SHAFT_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uPulseY;
  uniform float uProcessing;
  uniform float uListening;
  uniform float uAudio;
  uniform float uError;

  varying vec2 vUv;

  void main() {
    float x = (vUv.x - 0.5) * 2.0; // -1..1
    float ax = abs(x);

    float axis = exp(-ax * ax * 54.0);
    float midGlow = exp(-ax * ax * 11.0) * 0.26;
    float wideHaze = exp(-ax * ax * 2.8) * 0.09;

    // Fine vertical silver-white micro filaments
    float threadA = pow(0.5 + 0.5 * sin(vUv.x * 58.0 + 0.7), 12.0);
    float threadB = pow(0.5 + 0.5 * sin(vUv.x * 92.0 - 1.3), 14.0);
    float threads = (threadA * 0.12 + threadB * 0.09) * exp(-ax * ax * 4.8);

    float vFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.72, vUv.y);

    float travelY = mix(0.45 + 0.18 * sin(uTime * 0.65), uPulseY, uProcessing);
    float packet = exp(-pow((vUv.y - travelY) * 4.2, 2.0)) * (0.22 + uProcessing * 0.75 + uListening * 0.35);

    vec3 silver = mix(vec3(0.72, 0.75, 0.79), vec3(0.92, 0.45, 0.45), uError);
    vec3 pureWhite = mix(vec3(0.97, 0.98, 0.99), vec3(1.0, 0.85, 0.85), uError);

    vec3 col = mix(silver, pureWhite, axis * 0.78 + packet * 0.28);
    float energy = 0.34 + uListening * (0.30 + uAudio * 0.35) + uProcessing * 0.28 + packet * 0.32;
    float alpha = (axis * 0.50 + midGlow + wideHaze + threads) * vFade * energy;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.68));
  }
`;

// ------------------------------------------------------------
// 3. MONOCHROME CIRCULAR BASE FOUNDATION (BLACK GRAPHITE & SILVER)
// ------------------------------------------------------------
const FOUNDATION_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FOUNDATION_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uListening;
  uniform float uProcessing;
  uniform float uAudio;
  uniform float uError;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0; // -1..1
    float r = length(p);
    if (r > 1.0) discard;

    // Dark graphite base deck + restrained soft white center reflection
    float basePlate = smoothstep(0.76, 0.72, r) * 0.42;
    float centerBloom = exp(-r * r * 18.0) * (0.58 + uListening * 0.28 + uAudio * 0.28);
    float pool = exp(-r * r * 4.2) * (0.18 + uListening * 0.14 + uProcessing * 0.10);

    // Three clean silver-white concentric rings matching dark hardware aesthetic
    float ring1 = exp(-pow((r - 0.38) * 58.0, 2.0)) * 0.58;
    float ring2 = exp(-pow((r - 0.55) * 54.0, 2.0)) * 0.44;
    float ring3 = exp(-pow((r - 0.74) * 52.0, 2.0)) * 0.32;

    float halo1 = exp(-pow((r - 0.38) * 16.0, 2.0)) * 0.10;
    float halo2 = exp(-pow((r - 0.55) * 14.0, 2.0)) * 0.07;

    float ripple = 0.90 + 0.10 * sin(r * 11.0 - uTime * 1.2);
    float edgeMask = smoothstep(1.0, 0.78, r);

    vec3 darkGraphite = vec3(0.08, 0.085, 0.095);
    vec3 metalSilver = mix(vec3(0.682, 0.706, 0.737), vec3(0.95, 0.42, 0.42), uError);
    vec3 pureWhite = mix(vec3(0.96, 0.97, 0.99), vec3(1.0, 0.85, 0.85), uError);

    vec3 col = darkGraphite * basePlate;
    col += metalSilver * (pool + (ring2 + ring3 + halo1 + halo2) * ripple);
    col += mix(metalSilver, pureWhite, 0.72) * (ring1 * ripple + centerBloom);

    float intensity = 0.84 + uListening * (0.24 + uAudio * 0.22) + uProcessing * 0.14;
    float alpha = (basePlate + centerBloom + pool + (ring1 + ring2 + ring3 + halo1 + halo2) * ripple) * edgeMask * intensity;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

export function Experience3DCanvas({
  coreState = "idle",
  isTyping = false,
  isVoiceActive = false,
  audioLevelRef,
  className = "",
}: Experience3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasWebGL, setHasWebGL] = useState<boolean | null>(null);
  const stateRef = useRef({ coreState, isTyping, isVoiceActive });

  useEffect(() => {
    stateRef.current = { coreState, isTyping, isVoiceActive };
  }, [coreState, isTyping, isVoiceActive]);

  useEffect(() => {
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
      if (!gl) {
        setHasWebGL(false);
        return;
      }
      setHasWebGL(true);
    } catch {
      setHasWebGL(false);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);

    const fitCameraDistance = (w: number, h: number) => {
      const aspect = Math.max(0.55, w / Math.max(1, h));
      const vHalfTan = Math.tan(THREE.MathUtils.degToRad(16));
      const distForHeight = 1.44 / vHalfTan;
      const distForWidth = 1.38 / (vHalfTan * aspect);
      const dist = Math.max(5.05, distForHeight, distForWidth);
      camera.position.set(0, dist * 0.235, dist);
      camera.lookAt(0, -0.06, 0);
    };
    fitCameraDistance(width, height);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setHasWebGL(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, 0.04, 0);
    scene.add(rootGroup);

    const stackGroup = new THREE.Group();
    stackGroup.rotation.y = Math.PI / 4;
    rootGroup.add(stackGroup);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const glowTex = createRadialGlowTexture();

    // --------------------------------------------------------
    // 1. FOUR THICK HOLOGRAPHIC METALLIC GLASS PLATFORMS
    // --------------------------------------------------------
    const slabGeo = new THREE.BoxGeometry(SLAB_SIZE, SLAB_THICKNESS, SLAB_SIZE);
    const edgeGeo = new THREE.EdgesGeometry(slabGeo);
    geometries.push(slabGeo, edgeGeo);

    interface LayerEntry {
      group: THREE.Group;
      baseY: number;
      slabMat: THREE.ShaderMaterial;
      edgeMat: THREE.LineBasicMaterial;
      coreNode: THREE.Sprite;
    }

    const layers: LayerEntry[] = [];

    for (let i = 0; i < LAYER_COUNT; i++) {
      const layerGroup = new THREE.Group();
      const baseY = START_Y + i * LAYER_SPACING;
      layerGroup.position.y = baseY;
      layerGroup.renderOrder = i + 2;
      stackGroup.add(layerGroup);

      const slabMat = new THREE.ShaderMaterial({
        vertexShader: SLAB_VERT,
        fragmentShader: SLAB_FRAG,
        transparent: true,
        depthWrite: true,
        side: THREE.FrontSide,
        blending: THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uLayerIndex: { value: i },
          uFocus: { value: 0.35 },
          uListening: { value: 0 },
          uAudio: { value: 0 },
          uError: { value: 0 },
          uPhaseOffset: { value: i * 1.3 },
        },
      });
      materials.push(slabMat);

      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      slabMesh.renderOrder = i + 2;
      layerGroup.add(slabMesh);

      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xe5e7eb,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      materials.push(edgeMat);

      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      edgeLines.scale.set(1.002, 1.01, 1.002);
      edgeLines.renderOrder = i + 3;
      layerGroup.add(edgeLines);

      const nodeMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xf4f6f9,
        transparent: true,
        opacity: i === LAYER_COUNT - 1 ? 0.56 : 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      materials.push(nodeMat);

      const coreNode = new THREE.Sprite(nodeMat);
      coreNode.position.y = SLAB_THICKNESS * 0.52;
      coreNode.scale.set(i === LAYER_COUNT - 1 ? 0.64 : 0.44, i === LAYER_COUNT - 1 ? 0.32 : 0.22, 1);
      coreNode.renderOrder = i + 4;
      layerGroup.add(coreNode);

      layers.push({ group: layerGroup, baseY, slabMat, edgeMat, coreNode });
    }

    // --------------------------------------------------------
    // 2. VOLUMETRIC VERTICAL AXIS & LIGHT FILAMENTS
    // --------------------------------------------------------
    const shaftGeo = new THREE.PlaneGeometry(1.36, 2.05);
    geometries.push(shaftGeo);

    const shaftMat = new THREE.ShaderMaterial({
      vertexShader: SHAFT_VERT,
      fragmentShader: SHAFT_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulseY: { value: 0.5 },
        uProcessing: { value: 0 },
        uListening: { value: 0 },
        uAudio: { value: 0 },
        uError: { value: 0 },
      },
    });
    materials.push(shaftMat);

    const shaftA = new THREE.Mesh(shaftGeo, shaftMat);
    shaftA.position.y = 0.08;
    shaftA.renderOrder = 1;
    rootGroup.add(shaftA);

    const shaftB = new THREE.Mesh(shaftGeo, shaftMat);
    shaftB.position.y = 0.08;
    shaftB.rotation.y = Math.PI / 2;
    shaftB.renderOrder = 1;
    rootGroup.add(shaftB);

    // Central core focal monochrome white halo
    const centralHaloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf5f7fa,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(centralHaloMat);

    const centralHalo = new THREE.Sprite(centralHaloMat);
    centralHalo.position.set(0, 0.05, 0);
    centralHalo.scale.set(0.86, 0.86, 1);
    centralHalo.renderOrder = 8;
    rootGroup.add(centralHalo);

    // --------------------------------------------------------
    // 3. ILLUMINATED CONCENTRIC CIRCULAR FOUNDATION
    // --------------------------------------------------------
    const foundationGeo = new THREE.PlaneGeometry(2.95, 2.95);
    foundationGeo.rotateX(-Math.PI / 2);
    geometries.push(foundationGeo);

    const foundationMat = new THREE.ShaderMaterial({
      vertexShader: FOUNDATION_VERT,
      fragmentShader: FOUNDATION_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uListening: { value: 0 },
        uProcessing: { value: 0 },
        uAudio: { value: 0 },
        uError: { value: 0 },
      },
    });
    materials.push(foundationMat);

    const foundationMesh = new THREE.Mesh(foundationGeo, foundationMat);
    foundationMesh.position.y = BASE_Y;
    foundationMesh.renderOrder = 0;
    rootGroup.add(foundationMesh);

    const baseEmitterMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(baseEmitterMat);

    const baseEmitter = new THREE.Sprite(baseEmitterMat);
    baseEmitter.position.set(0, BASE_Y + 0.03, 0);
    baseEmitter.scale.set(0.68, 0.34, 1);
    baseEmitter.renderOrder = 7;
    rootGroup.add(baseEmitter);

    // --------------------------------------------------------
    // 4. INTERACTION & VISIBILITY-GATED LOOP
    // --------------------------------------------------------
    let targetMouseX = 0;
    let targetMouseY = 0;
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReduced = motionQuery.matches;

    const onMouseMove = (e: MouseEvent) => {
      if (prefersReduced) return;
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      targetMouseX = THREE.MathUtils.clamp(nx * 0.22, -0.12, 0.12);
      targetMouseY = THREE.MathUtils.clamp(ny * 0.14, -0.09, 0.09);
    };
    const onMouseLeave = () => {
      targetMouseX = 0;
      targetMouseY = 0;
    };
    container.addEventListener("mousemove", onMouseMove, { passive: true });
    container.addEventListener("mouseleave", onMouseLeave, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      fitCameraDistance(w, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let animationFrameId: number | null = null;
    let isVisible = true;
    let lastNow = performance.now();
    let elapsedTime = 0;
    let smoothListening = 0;
    let smoothProcessing = 0;
    let smoothError = 0;
    let smoothAudio = 0;

    const stopAnim = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const startAnim = () => {
      if (animationFrameId !== null || !isVisible || document.hidden || prefersReduced) return;
      lastNow = performance.now();
      animationFrameId = requestAnimationFrame(animate);
    };

    const updateFrame = (dt: number) => {
      const { coreState: curState, isTyping: typing, isVoiceActive: voiceFlag } = stateRef.current;
      const isListening = voiceFlag || curState === "listening" || curState === "initializing";
      const isProcessing = typing || curState === "processing";
      const isError = curState === "error";
      const liveAudio = audioLevelRef ? THREE.MathUtils.clamp(audioLevelRef.current, 0, 1) : 0;

      const lerpRate = Math.min(1, dt * 4.5);
      smoothListening += ((isListening ? 1 : 0) - smoothListening) * lerpRate;
      smoothProcessing += ((isProcessing ? 1 : 0) - smoothProcessing) * lerpRate;
      smoothError += ((isError ? 1 : 0) - smoothError) * lerpRate;
      smoothAudio += ((isListening ? liveAudio : 0) - smoothAudio) * Math.min(1, dt * 10);

      const pulsePhase = (elapsedTime * 0.78) % 1.0;
      const pulseY = 0.16 + pulsePhase * 0.72;

      shaftMat.uniforms.uTime.value = elapsedTime;
      shaftMat.uniforms.uPulseY.value = pulseY;
      shaftMat.uniforms.uProcessing.value = smoothProcessing;
      shaftMat.uniforms.uListening.value = smoothListening;
      shaftMat.uniforms.uAudio.value = smoothAudio;
      shaftMat.uniforms.uError.value = smoothError;

      foundationMat.uniforms.uTime.value = elapsedTime;
      foundationMat.uniforms.uListening.value = smoothListening;
      foundationMat.uniforms.uProcessing.value = smoothProcessing;
      foundationMat.uniforms.uAudio.value = smoothAudio;
      foundationMat.uniforms.uError.value = smoothError;

      layers.forEach((layer, idx) => {
        const floatAmp = 0.014 + smoothListening * 0.007;
        const floatY = Math.sin(elapsedTime * 1.1 + idx * 0.85) * floatAmp;
        layer.group.position.y = layer.baseY + floatY + smoothAudio * idx * 0.012;

        // Restrained micro yaw oscillation for optical depth without rotation distortion
        layer.group.rotation.y = Math.sin(elapsedTime * 0.42 + idx * 0.65) * 0.028;

        const layerNormY = (idx + 0.5) / LAYER_COUNT;
        const distFromPulse = Math.abs(pulsePhase - layerNormY);
        const pulseBoost = smoothProcessing * Math.max(0, 1 - distFromPulse * 3.3);

        const focus = Math.min(
          1.35,
          0.32 + smoothListening * (0.45 + smoothAudio * 0.48) + pulseBoost * 0.78
        );

        layer.slabMat.uniforms.uTime.value = elapsedTime;
        layer.slabMat.uniforms.uFocus.value = focus;
        layer.slabMat.uniforms.uListening.value = smoothListening;
        layer.slabMat.uniforms.uAudio.value = smoothAudio;
        layer.slabMat.uniforms.uError.value = smoothError;

        layer.edgeMat.opacity = THREE.MathUtils.clamp(
          0.56 + smoothListening * 0.22 + pulseBoost * 0.30 + smoothAudio * 0.18,
          0.42,
          0.95
        );
        layer.edgeMat.color.setHex(
          smoothError > 0.5 ? 0xfca5a5 : smoothListening > 0.3 || pulseBoost > 0.25 ? 0xffffff : 0xe5e7eb
        );

        const nodeMat = layer.coreNode.material as THREE.SpriteMaterial;
        const isTop = idx === LAYER_COUNT - 1;
        nodeMat.opacity = THREE.MathUtils.clamp(
          (isTop ? 0.52 : 0.30) + smoothListening * 0.24 + pulseBoost * 0.35 + smoothAudio * 0.25,
          0.22,
          0.92
        );
        const scaleMult = (isTop ? 0.58 : 0.40) + smoothListening * 0.14 + pulseBoost * 0.16 + smoothAudio * 0.20;
        layer.coreNode.scale.set(scaleMult * 1.35, scaleMult * 0.65, 1);
      });

      const breath = 0.5 + 0.5 * Math.sin(elapsedTime * 1.45);
      centralHaloMat.opacity = THREE.MathUtils.clamp(
        0.44 + breath * 0.10 + smoothListening * (0.24 + smoothAudio * 0.22) + smoothProcessing * 0.18,
        0.35,
        0.88
      );
      const haloScale = 0.72 + breath * 0.06 + smoothListening * 0.15 + smoothAudio * 0.22;
      centralHalo.scale.set(haloScale, haloScale, 1);
      centralHaloMat.color.setHex(smoothError > 0.5 ? 0xfecaca : smoothListening > 0.3 ? 0xffffff : 0xf4f6f8);

      baseEmitterMat.opacity = THREE.MathUtils.clamp(
        0.64 + smoothListening * 0.18 + smoothAudio * 0.14,
        0.48,
        0.92
      );

      rootGroup.rotation.x += (targetMouseY - rootGroup.rotation.x) * 0.06;
      rootGroup.rotation.y += (targetMouseX - rootGroup.rotation.y) * 0.06;
    };

    const animate = (now: number) => {
      animationFrameId = null;
      if (!isVisible || document.hidden || prefersReduced) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsedTime += dt;

      updateFrame(dt);
      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      if (prefersReduced) {
        stopAnim();
        updateFrame(0.016);
        renderer.render(scene, camera);
      } else if (isVisible && !document.hidden) {
        startAnim();
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    let intersection: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersection = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isVisible = visible;
          if (visible && !document.hidden && !prefersReduced) {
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

    updateFrame(0.016);
    renderer.render(scene, camera);
    startAnim();

    return () => {
      stopAnim();
      intersection?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      container.removeEventListener("mousemove", onMouseMove);
      container.removeEventListener("mouseleave", onMouseLeave);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      glowTex.dispose();
      renderer.dispose();
      scene.clear();
    };
  }, [audioLevelRef]);

  if (hasWebGL === false) {
    return <WebGLFallback className={className} />;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[210px] overflow-hidden pointer-events-auto ${className}`}
      aria-label="Holographic Layered Intelligence Core"
    />
  );
}
