"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildAlokaParticleData, type ParticleQualityTier } from "./alokaParticleData";

const SPLINE_SAMPLES = 96;
// Temporary Hero visual experiment toggle: hides the Hero-only Particle A signature
// and its polygonal wireframe constellation while preserving the full scroll journey.
const SHOW_HERO_SIGNATURE_PARTICLE_A = false;

const JOURNEY_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aType;
  attribute vec3 aDirection;
  attribute float aSeed;
  attribute float aConstellation;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uScale;
  uniform float uReducedMotion;
  uniform float uHideHeroSignature;
  uniform vec2 uMouse;
  uniform vec2 uCursorLocal;
  uniform float uScrollCalm;

  uniform float uScrollProgress;
  uniform float uStreamCenter;
  uniform float uScrollWorldY;
  uniform vec3 uHeroAnchorWorld;
  uniform float uHeroScaleWorld;
  uniform float uWorldHalfWidth;
  uniform vec3 uSpline[${SPLINE_SAMPLES}];

  varying vec3 vColor;
  varying float vAlpha;
  varying float vType;

  void evalSplineCubic(float u, out vec3 pos, out vec3 tanDir) {
    float clamped = clamp(u, 0.0, 1.0);
    float fIdx = clamped * float(${SPLINE_SAMPLES - 1});
    int i1 = int(floor(fIdx));
    float t = fIdx - float(i1);
    if (i1 >= ${SPLINE_SAMPLES - 1}) {
      i1 = ${SPLINE_SAMPLES - 2};
      t = 1.0;
    }

    int i2 = i1 + 1;
    vec3 p1 = uSpline[i1];
    vec3 p2 = uSpline[i2];
    vec3 p0 = i1 > 0 ? uSpline[i1 - 1] : (2.0 * p1 - p2);
    vec3 p3 = i2 < ${SPLINE_SAMPLES - 1} ? uSpline[i2 + 1] : (2.0 * p2 - p1);

    float t2 = t * t;
    float t3 = t2 * t;

    vec3 a = 2.0 * p1;
    vec3 b = -p0 + p2;
    vec3 c = 2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3;
    vec3 d = -p0 + 3.0 * p1 - 3.0 * p2 + p3;

    pos = 0.5 * (a + b * t + c * t2 + d * t3);
    vec3 deriv = 0.5 * (b + 2.0 * c * t + 3.0 * d * t2);
    float dLen = length(deriv);
    tanDir = dLen > 0.0001 ? deriv / dLen : vec3(0.0, -1.0, 0.0);
  }

  vec3 sampleSpline(float u) {
    vec3 p;
    vec3 t;
    evalSplineCubic(u, p, t);
    return p;
  }

  void main() {
    float motion = 1.0 - uReducedMotion;
    float depthNorm = clamp((position.z + 0.65) / 1.30, 0.0, 1.0);

    // --------------------------------------------------------
    // 1. HERO PARTICLE A STATE (Anchored to Hero Right Column)
    // --------------------------------------------------------
    vec3 localHero = position;
    if (motion > 0.01) {
      if (aType < 0.5) {
        localHero += aDirection * sin(uTime * aSpeed + aPhase) * motion;
      } else if (aType < 1.5) {
        float flow = sin(uTime * aSpeed + aPhase);
        float drift = cos(uTime * (aSpeed * 0.72) + aPhase * 1.3);
        localHero.x += aDirection.x * flow * 1.25 * motion;
        localHero.y += (aDirection.y * drift + 0.012 * sin(uTime * 0.5 + localHero.x * 2.0)) * motion;
        localHero.z += aDirection.z * flow * 1.3 * motion;
      } else if (aType < 2.5) {
        localHero += aDirection * sin(uTime * aSpeed + aPhase) * 0.85 * motion;
      } else {
        localHero.x += aDirection.x * sin(uTime * aSpeed + aPhase) * motion;
      }

      float parallaxStrength = mix(0.015, 0.075, depthNorm);
      localHero.x += uMouse.x * parallaxStrength;
      localHero.y += uMouse.y * (parallaxStrength * 0.65);

      // Subtle cursor attraction ONLY on outer Living Constellation nodes & dust (Hero A core stays undistorted)
      if (aConstellation > 0.01 && uScrollCalm > 0.01) {
        vec2 toCursor = uCursorLocal - localHero.xy;
        float cDist = length(toCursor);
        float pull = smoothstep(1.10, 0.08, cDist) * uScrollCalm * aConstellation * 0.16;
        localHero.xy += toCursor * pull;
      }
    }

    float cursorNodeGlow = 1.0 + smoothstep(0.95, 0.08, length(uCursorLocal - localHero.xy))
      * uScrollCalm * aConstellation * 0.45 * (1.0 - smoothstep(0.004, 0.06, uScrollProgress));

    // Subtle rotation matching original Hero A presentation
    float ambientYaw = -0.08 + (motion > 0.01 ? sin(uTime * 0.32) * 0.055 + uMouse.x * 0.14 : 0.0);
    float ambientPitch = 0.03 + (motion > 0.01 ? cos(uTime * 0.25) * 0.020 + uMouse.y * 0.08 : 0.0);
    float cy = cos(ambientYaw), sy = sin(ambientYaw);
    float cx = cos(ambientPitch), sx = sin(ambientPitch);

    // Rotate Y then X
    vec3 rotHero = vec3(
      localHero.x * cy + localHero.z * sy,
      localHero.y,
      -localHero.x * sy + localHero.z * cy
    );
    rotHero = vec3(
      rotHero.x,
      rotHero.y * cx - rotHero.z * sx,
      rotHero.y * sx + rotHero.z * cx
    );

    // Perimeter attenuation inside Hero A state so ambient dust never clips edges
    float heroEdgeAtten = smoothstep(2.08, 1.44, length(localHero.xy * vec2(1.0, 0.85)));
    vec3 heroDocWorld = uHeroAnchorWorld + rotHero * uHeroScaleWorld;

    // --------------------------------------------------------
    // 2. CONTINUOUS JOURNEY STREAM STATE (Scroll Progress 0->1)
    // --------------------------------------------------------
    // Inverted seed detachment: leading particles peel out seamlessly first toward stream head
    float detachStart = 0.004 + (1.0 - aSeed) * 0.045;
    float detachEnd = 0.065 + (1.0 - aSeed) * 0.085;
    float morph = smoothstep(detachStart, detachEnd, uScrollProgress);

    // Smooth deceleration & Footer convergence (0.76 -> 0.995)
    float footerApproach = smoothstep(0.76, 0.99, uScrollProgress);
    float footerConverge = smoothstep(0.84, 0.995, uScrollProgress);

    // Continuous 1:1 scroll-progress ribbon window with broader visible S-curve span
    float headU = mix(0.06, 1.0, smoothstep(0.0, 0.96, uStreamCenter));
    float baseSpan = mix(0.11, 0.185, smoothstep(0.0, 0.14, uStreamCenter));
    float span = baseSpan * (1.0 - footerConverge * 0.65);
    float tailU = max(0.0, headU - span);

    // Gentle non-teleporting tangent oscillation that settles at Footer destination
    float calmFactor = 1.0 - footerConverge * 0.86;
    float tangentPulse = motion > 0.01 ? sin(uTime * (aSpeed * 0.50) + aPhase) * 0.008 * calmFactor : 0.0;
    float uPos = clamp(mix(tailU, headU, aSeed) + tangentPulse, 0.0, 1.0);

    vec3 spinePt;
    vec3 tangent;
    evalSplineCubic(uPos, spinePt, tangent);
    vec3 upRef = abs(tangent.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    vec3 binormal = normalize(cross(tangent, upRef));
    vec3 normal = normalize(cross(binormal, tangent));

    // Ribbon radial structure: crisp silver-white core stream + soft atmospheric outer stardust
    float isCoreParticle = step(aType, 0.5);
    float isBloomSprite = step(2.5, aType);
    float baseRadius = isCoreParticle > 0.5
      ? mix(0.016, 0.14, fract(aSeed * 13.7))
      : mix(0.10, 0.58, fract(aSeed * 7.3));

    // Feathered ribbon envelope that gracefully tapers into the Footer convergence point
    float bandEnvelope = sin(clamp(aSeed, 0.02, 0.98) * 3.14159);
    float tipTaper = 1.0 - smoothstep(0.68, 1.0, aSeed) * footerApproach * 0.55;
    float radius = baseRadius * mix(0.42, 1.10, bandEnvelope) * tipTaper * mix(1.0, 0.24, footerConverge);
    radius *= clamp(uWorldHalfWidth / 5.5, 0.55, 1.15);

    float swirlAngle = aPhase + aSeed * 16.0 + (motion > 0.01 ? uTime * (0.24 + aSpeed * 0.20) * calmFactor : 0.0);
    vec3 radialOffset = (normal * cos(swirlAngle) + binormal * sin(swirlAngle)) * radius;

    // Subtle mouse parallax in stream mode (damped during convergence)
    vec3 streamMouse = motion > 0.01
      ? vec3(uMouse.x * mix(0.035, 0.13, depthNorm), uMouse.y * mix(0.02, 0.075, depthNorm), 0.0) * calmFactor
      : vec3(0.0);

    vec3 trailDocWorld = spinePt + radialOffset + streamMouse;

    // Converge leading ~74% cleanly into a refined silver-white luminous focal star at Footer,
    // while keeping trailing ~26% flowing down the final curved arrival arc into the destination.
    float orbBlend = smoothstep(0.24, 0.72, aSeed) * footerConverge;
    vec3 footerGoal = sampleSpline(1.0);
    vec3 sphDir = normalize(aDirection + vec3(0.001, 0.002, 0.001));
    float radialDensity = pow(fract(aSeed * 29.7 + aPhase * 0.17), 1.65);
    float flareScale = clamp(uWorldHalfWidth / 5.5, 0.55, 1.15);
    float slowOrbit = motion > 0.01 ? uTime * 0.14 : 0.0;
    float cosO = cos(slowOrbit);
    float sinO = sin(slowOrbit);
    vec3 rotDir = vec3(sphDir.x * cosO - sphDir.z * sinO, sphDir.y, sphDir.x * sinO + sphDir.z * cosO);
    vec3 orbOffset = vec3(
      rotDir.x * (0.018 + radialDensity * mix(0.62, 0.40, isCoreParticle)),
      rotDir.y * (0.014 + radialDensity * mix(0.30, 0.20, isCoreParticle)),
      rotDir.z * (0.012 + radialDensity * 0.14)
    ) * flareScale;

    vec3 streamDocWorld = mix(trailDocWorld, footerGoal + orbOffset + streamMouse * 0.25, orbBlend);

    // --------------------------------------------------------
    // 3. UNIFIED BLEND & VIEWPORT SCROLL TRANSFORM
    // --------------------------------------------------------
    vec3 docWorld = mix(heroDocWorld, streamDocWorld, morph);
    vec3 viewWorld = docWorld;
    viewWorld.y += uScrollWorldY;

    vec4 mvPosition = modelViewMatrix * vec4(viewWorld, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Overhead volumetric light influence in Hero + gentle visibility along stream
    float heroTopLight = smoothstep(-0.9, 1.4, localHero.y) * 0.20 + 0.88;
    float streamLight = 0.92 + 0.18 * bandEnvelope + 0.14 * orbBlend;
    float lightMul = mix(heroTopLight, streamLight, morph);

    // Depth sizing & shimmer
    float depthAlpha = mix(0.72, 1.12, depthNorm);
    float depthSize = mix(0.84, 1.14, depthNorm);
    float shimmer = 1.0;
    if (motion > 0.01 && aType < 2.5) {
      float amp = aType > 1.5 ? 0.20 : 0.10;
      shimmer = (1.0 - amp) + amp * (0.5 + 0.5 * sin(uTime * (aSpeed * 1.4) + aPhase));
    }

    // Restrained additive alpha in Footer flare so converging stars remain luminous & feathered, never a solid block
    float streamAlphaScale = isBloomSprite > 0.5
      ? mix(1.0, 0.65 + footerConverge * 0.18, morph)
      : mix(1.0, (0.85 + bandEnvelope * 0.20) * (1.0 - orbBlend * 0.44), morph);

    // Suppress ground-reflection floor particles once Hero detaches into stream unless blooming near footer
    if (localHero.y < -0.95 && isBloomSprite > 0.5) {
      streamAlphaScale *= mix(1.0, 0.40 + footerConverge * 0.45, morph);
    }

    float edgeAtten = mix(heroEdgeAtten, 1.0, morph);
    float streamSizeScale = mix(1.0, 0.94 + isBloomSprite * footerConverge * 0.22, morph);

    float dist = max(-mvPosition.z, 2.0);
    float ptSize = aSize * depthSize * streamSizeScale * uPixelRatio * uScale * (9.5 / dist);
    gl_PointSize = clamp(ptSize, 1.0, 34.0);

    // When Hero signature is temporarily disabled, suppress Hero A particles cleanly and
    // reveal the global stream smoothly as scrolling exits the Hero toward About.
    float heroSignatureGate = mix(1.0, smoothstep(0.008, 0.068, uScrollProgress), uHideHeroSignature);

    vColor = aColor * lightMul;
    vAlpha = aAlpha * 1.12 * cursorNodeGlow * depthAlpha * shimmer * edgeAtten * streamAlphaScale * heroSignatureGate;
    vType = aType;
  }
`;

const JOURNEY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vType;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float edgeFade = smoothstep(0.5, 0.16, d);
    float alpha = 0.0;
    vec3 finalColor = vColor;

    if (vType > 2.5) {
      float mist = exp(-d * d * 7.4) * smoothstep(0.5, 0.05, d);
      alpha = mist * vAlpha;
    } else if (vType > 1.5) {
      float core = exp(-d * d * 44.0);
      float halo = exp(-d * d * 9.2) * 0.34;
      float crossX = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 8.8);
      float crossY = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 8.8);
      float star = (core + halo + (crossX + crossY) * 0.52) * edgeFade;
      finalColor = mix(vColor, vec3(1.0), core * 0.80);
      alpha = star * vAlpha;
    } else {
      float core = exp(-d * d * 38.0);
      float halo = exp(-d * d * 8.8) * 0.42;
      float glow = (core + halo) * edgeFade;
      finalColor = mix(vColor, vec3(1.0), core * 0.65);
      alpha = glow * vAlpha;
    }

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(finalColor * alpha, alpha);
  }
`;

const CONSTELLATION_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aDirection;
  attribute float aProgressT;
  attribute float aEdgeSeed;

  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec2 uMouse;
  uniform vec2 uCursorLocal;
  uniform float uScrollCalm;
  uniform float uScrollWorldY;
  uniform vec3 uHeroAnchorWorld;
  uniform float uHeroScaleWorld;

  varying vec3 vColor;
  varying float vProgressT;
  varying float vEdgeSeed;
  varying float vCursorProx;
  varying float vEdgeAtten;

  void main() {
    float motion = 1.0 - uReducedMotion;
    float depthNorm = clamp((position.z + 0.65) / 1.30, 0.0, 1.0);

    vec3 localHero = position;
    float cProx = 0.0;
    if (motion > 0.01) {
      localHero += aDirection * sin(uTime * aSpeed + aPhase) * 0.85 * motion;

      float parallaxStrength = mix(0.015, 0.075, depthNorm);
      localHero.x += uMouse.x * parallaxStrength;
      localHero.y += uMouse.y * (parallaxStrength * 0.65);

      if (uScrollCalm > 0.01) {
        vec2 toCursor = uCursorLocal - localHero.xy;
        float cDist = length(toCursor);
        cProx = smoothstep(1.10, 0.08, cDist) * uScrollCalm;
        localHero.xy += toCursor * cProx * 0.16;
      }
    }

    float ambientYaw = -0.08 + (motion > 0.01 ? sin(uTime * 0.32) * 0.055 + uMouse.x * 0.14 : 0.0);
    float ambientPitch = 0.03 + (motion > 0.01 ? cos(uTime * 0.25) * 0.020 + uMouse.y * 0.08 : 0.0);
    float cy = cos(ambientYaw), sy = sin(ambientYaw);
    float cx = cos(ambientPitch), sx = sin(ambientPitch);

    vec3 rotHero = vec3(
      localHero.x * cy + localHero.z * sy,
      localHero.y,
      -localHero.x * sy + localHero.z * cy
    );
    rotHero = vec3(
      rotHero.x,
      rotHero.y * cx - rotHero.z * sx,
      rotHero.y * sx + rotHero.z * cx
    );

    vEdgeAtten = smoothstep(2.22, 1.52, length(localHero.xy * vec2(0.95, 0.85)));
    vec3 heroDocWorld = uHeroAnchorWorld + rotHero * uHeroScaleWorld;
    heroDocWorld.y += uScrollWorldY;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(heroDocWorld, 1.0);
    vColor = aColor;
    vProgressT = aProgressT;
    vEdgeSeed = aEdgeSeed;
    vCursorProx = cProx;
  }
`;

const CONSTELLATION_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uScrollProgress;
  uniform float uReducedMotion;

  varying vec3 vColor;
  varying float vProgressT;
  varying float vEdgeSeed;
  varying float vCursorProx;
  varying float vEdgeAtten;

  void main() {
    float scrollFade = 1.0 - smoothstep(0.004, 0.058, uScrollProgress);
    if (scrollFade < 0.005) discard;

    float motion = 1.0 - uReducedMotion;
    float breath = motion > 0.01
      ? 0.24 + 0.76 * smoothstep(-0.35, 0.65, sin(uTime * 0.42 + vEdgeSeed * 18.84))
      : 0.62;

    float pulseEligible = step(0.54, fract(vEdgeSeed * 11.7));
    float pulsePos = fract(uTime * (0.20 + vEdgeSeed * 0.12) + vEdgeSeed * 7.3);
    float pulseDist = abs(vProgressT - pulsePos);
    float pulse = motion > 0.01 ? exp(-pulseDist * pulseDist * 58.0) * pulseEligible : 0.0;

    float alpha = (0.14 + breath * 0.24 + vCursorProx * 0.30 + pulse * 0.42) * vEdgeAtten * scrollFade;
    if (alpha < 0.004) discard;

    vec3 finalCol = mix(vColor, vec3(0.92, 0.97, 1.0), pulse * 0.82 + vCursorProx * 0.45);
    gl_FragColor = vec4(finalCol * alpha, alpha);
  }
`;

export function ParticleJourneyCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        premultipliedAlpha: true,
      });
    } catch {
      setWebglReady(false);
      document.documentElement.dataset.particleFallback = "true";
      window.dispatchEvent(new CustomEvent("aloka:webgl-fallback"));
      return;
    }

    delete document.documentElement.dataset.particleFallback;

    const vw = window.innerWidth || 1440;
    const vh = window.innerHeight || 900;
    const isCompact = vw < 768;
    const tier: ParticleQualityTier = isCompact ? "mobile" : vw < 1024 ? "tablet" : "desktop";
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.25);

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(vw, vh);
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.pointerEvents = "none";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const FOV = 45;
    const CAM_Z = 10;
    const camera = new THREE.PerspectiveCamera(FOV, vw / vh, 0.1, 100);
    camera.position.set(0, 0, CAM_Z);
    camera.lookAt(0, 0, 0);

    const scene = new THREE.Scene();

    const pData = buildAlokaParticleData(tier);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(pData.positions, 3));
    geometry.setAttribute("aColor", new THREE.BufferAttribute(pData.colors, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(pData.sizes, 1));
    geometry.setAttribute("aAlpha", new THREE.BufferAttribute(pData.alphas, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(pData.phases, 1));
    geometry.setAttribute("aSpeed", new THREE.BufferAttribute(pData.speeds, 1));
    geometry.setAttribute("aType", new THREE.BufferAttribute(pData.types, 1));
    geometry.setAttribute("aDirection", new THREE.BufferAttribute(pData.directions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(pData.seeds, 1));
    geometry.setAttribute("aConstellation", new THREE.BufferAttribute(pData.constellationMask, 1));

    const splineArray: THREE.Vector3[] = Array.from(
      { length: SPLINE_SAMPLES },
      () => new THREE.Vector3()
    );

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReduced = motionQuery.matches;

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uScale: { value: 1.0 },
      uReducedMotion: { value: prefersReduced ? 1.0 : 0.0 },
      uHideHeroSignature: { value: SHOW_HERO_SIGNATURE_PARTICLE_A ? 0.0 : 1.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uCursorLocal: { value: new THREE.Vector2(0, 0) },
      uScrollCalm: { value: isCompact || prefersReduced ? 0.0 : 1.0 },
      uScrollProgress: { value: 0 },
      uStreamCenter: { value: 0 },
      uScrollWorldY: { value: 0 },
      uHeroAnchorWorld: { value: new THREE.Vector3(2.2, 0, 0) },
      uHeroScaleWorld: { value: 1.1 },
      uWorldHalfWidth: { value: 6.5 },
      uSpline: { value: splineArray },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: JOURNEY_VERTEX_SHADER,
      fragmentShader: JOURNEY_FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geometry, material);
    // Keep bounds unbounded from frustum culling since vertex shader offsets particles along document scroll
    points.frustumCulled = false;
    points.renderOrder = 1;
    scene.add(points);

    // Living Constellation LineSegments (reuses the same render loop, coordinates & Hero GPU uniforms)
    let constellationGeo: THREE.BufferGeometry | null = null;
    let constellationMat: THREE.ShaderMaterial | null = null;
    let constellationLines: THREE.LineSegments | null = null;
    if (pData.constellationLines.vertexCount > 0) {
      constellationGeo = new THREE.BufferGeometry();
      constellationGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(pData.constellationLines.positions, 3)
      );
      constellationGeo.setAttribute(
        "aDirection",
        new THREE.BufferAttribute(pData.constellationLines.directions, 3)
      );
      constellationGeo.setAttribute(
        "aPhase",
        new THREE.BufferAttribute(pData.constellationLines.phases, 1)
      );
      constellationGeo.setAttribute(
        "aSpeed",
        new THREE.BufferAttribute(pData.constellationLines.speeds, 1)
      );
      constellationGeo.setAttribute(
        "aColor",
        new THREE.BufferAttribute(pData.constellationLines.colors, 3)
      );
      constellationGeo.setAttribute(
        "aProgressT",
        new THREE.BufferAttribute(pData.constellationLines.progressT, 1)
      );
      constellationGeo.setAttribute(
        "aEdgeSeed",
        new THREE.BufferAttribute(pData.constellationLines.edgeSeeds, 1)
      );

      constellationMat = new THREE.ShaderMaterial({
        vertexShader: CONSTELLATION_VERTEX_SHADER,
        fragmentShader: CONSTELLATION_FRAGMENT_SHADER,
        uniforms,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      constellationLines = new THREE.LineSegments(constellationGeo, constellationMat);
      constellationLines.frustumCulled = false;
      constellationLines.renderOrder = 0;
      scene.add(constellationLines);
    }

    let worldHalfHeight = CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    let worldHalfWidth = worldHalfHeight * (vw / vh);
    let worldPerPx = (2 * worldHalfHeight) / vh;
    let viewportW = vw;
    let viewportH = vh;
    let isMobileViewport = isCompact;
    let heroWorldX = 2.2;
    let heroWorldY = 0;
    let heroWorldScale = 1.1;
    let journeyStartDocY = vh * 0.52;
    let journeyEndDocY = document.documentElement.scrollHeight - 70;
    let maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

    const measureDocumentJourney = () => {
      const curW = window.innerWidth || 1440;
      const curH = window.innerHeight || 900;
      viewportW = curW;
      viewportH = curH;
      isMobileViewport = curW < 768;
      const scrollY = window.scrollY || 0;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      renderer.setPixelRatio(dpr);
      renderer.setSize(curW, curH);

      camera.aspect = curW / curH;
      camera.updateProjectionMatrix();

      worldHalfHeight = CAM_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      worldHalfWidth = worldHalfHeight * (curW / curH);
      worldPerPx = (2 * worldHalfHeight) / curH;
      maxScroll = Math.max(1, document.documentElement.scrollHeight - curH);

      uniforms.uPixelRatio.value = dpr;
      uniforms.uWorldHalfWidth.value = worldHalfWidth;

      const toWorldY = (docY: number) => worldHalfHeight - docY * worldPerPx;
      const getDocMidY = (id: string, fallbackRatio: number) => {
        const el = document.getElementById(id);
        if (!el) return document.documentElement.scrollHeight * fallbackRatio;
        const rect = el.getBoundingClientRect();
        return rect.top + scrollY + rect.height * 0.5;
      };

      // 1. Measure Hero Particle A Anchor
      const heroAnchor = document.querySelector("[data-hero-a-anchor]") as HTMLElement | null;
      let heroAnchorX = curW >= 1024 ? worldHalfWidth * 0.42 : 0;
      let heroAnchorDocY = curH * 0.52;
      let heroBoxH = curH * 0.52;

      if (heroAnchor) {
        const rect = heroAnchor.getBoundingClientRect();
        const centerX = rect.left + rect.width * 0.5;
        const centerY = rect.top + scrollY + rect.height * 0.5;
        heroAnchorX = ((centerX / curW) * 2 - 1) * worldHalfWidth;
        heroAnchorDocY = centerY;
        heroBoxH = rect.height || heroBoxH;
      }

      heroWorldX = heroAnchorX;
      heroWorldY = toWorldY(heroAnchorDocY);
      uniforms.uHeroAnchorWorld.value.set(heroWorldX, heroWorldY, 0);

      // Match original Hero A scale inside its designated box
      const anchorWorldH = heroBoxH * worldPerPx;
      const heroScale = Math.max(0.75, (anchorWorldH / 2.95) * (curW < 520 ? 0.86 : 0.96));
      heroWorldScale = heroScale;
      uniforms.uHeroScaleWorld.value = heroScale;
      uniforms.uScale.value = Math.max(0.72, Math.min(1.20, heroBoxH / 450));

      // 2. Measure All Actual Page Sections & Build Continuous Catmull-Rom Journey
      const aboutY = getDocMidY("about", 0.16);
      const productsY = getDocMidY("products", 0.30);
      const capY = getDocMidY("capabilities", 0.46);
      const expY = getDocMidY("experience", 0.60);
      const howY = getDocMidY("how-it-works", 0.72);
      const techY = getDocMidY("technology", 0.82);
      const faqY = getDocMidY("faq", 0.90);
      const ctaY = getDocMidY("contact", 0.95);

      const footerEl = document.querySelector("footer");
      const footerRect = footerEl ? footerEl.getBoundingClientRect() : null;
      const footerDocY = footerRect
        ? footerRect.top + scrollY - 24
        : document.documentElement.scrollHeight - 108;

      journeyStartDocY = heroAnchorDocY;
      journeyEndDocY = Math.max(heroAnchorDocY + curH, footerDocY);

      const edgeReach = curW < 768 ? 0.78 : curW < 1024 ? 0.80 : 0.82;
      const midSweep = (yFrom: number, yTo: number, ratio = 0.5) => yFrom + (yTo - yFrom) * ratio;

      // Enforce monotonically descending world-Y with balanced section S-curves on all viewports
      let minDocY = heroAnchorDocY;
      const monoY = (targetDocY: number, minStep = 75) => {
        const y = Math.max(minDocY + minStep, targetDocY);
        minDocY = y;
        return toWorldY(y);
      };

      const waypoints = [
        // 1. Hero Particle A origin -> graceful leftward arc into About
        new THREE.Vector3(heroAnchorX, toWorldY(heroAnchorDocY), 0.12),
        new THREE.Vector3(heroAnchorX * 0.15, monoY(heroAnchorDocY + curH * 0.30, 80), 0.24),
        // 2. About section: reach far-left -> smooth bend back across right
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.96, monoY(aboutY - 30, 110), 0.26),
        new THREE.Vector3(worldHalfWidth * edgeReach * 0.84, monoY(midSweep(aboutY, productsY, 0.45), 140), -0.08),
        // 3. Products section: left crest entering Carousel -> far-right edge arc
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.88, monoY(productsY - 90, 140), 0.14),
        new THREE.Vector3(worldHalfWidth * edgeReach * 1.0, monoY(productsY + 110, 140), 0.22),
        // 4. Core Technology (Capabilities): serpentine S-curve across viewport edges
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.98, monoY(capY - 40, 150), -0.10),
        new THREE.Vector3(worldHalfWidth * edgeReach * 0.90, monoY(midSweep(capY, expY, 0.48), 150), 0.18),
        // 5. Experience section: left-sweeping arc -> gentle right transition
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.86, monoY(expY - 10, 150), 0.14),
        new THREE.Vector3(worldHalfWidth * edgeReach * 0.82, monoY(midSweep(expY, howY, 0.52), 150), -0.06),
        // 6. How It Works -> Technology -> FAQ: continuous smooth alternating waves
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.94, monoY(howY, 150), 0.12),
        new THREE.Vector3(worldHalfWidth * edgeReach * 0.94, monoY(techY, 160), -0.08),
        new THREE.Vector3(-worldHalfWidth * edgeReach * 0.90, monoY(faqY, 160), 0.16),
        // 7. Contact -> Right arc into centered Footer horizon convergence
        new THREE.Vector3(worldHalfWidth * edgeReach * 0.72, monoY(ctaY + 10, 140), -0.08),
        new THREE.Vector3(0, toWorldY(Math.max(minDocY + 42, journeyEndDocY)), 0.04),
      ];

      // Centripetal Catmull-Rom prevents loops/cusps; 720-point dense sweep ensures silky smooth bends
      const curve = new THREE.CatmullRomCurve3(waypoints, false, "centripetal");
      const dense = curve.getSpacedPoints(720);
      for (let k = 1; k < dense.length; k++) {
        if (dense[k].y >= dense[k - 1].y) {
          dense[k].y = dense[k - 1].y - 1e-4;
        }
      }
      const startY = dense[0].y;
      const endY = dense[dense.length - 1].y;
      let cursor = 0;

      for (let i = 0; i < SPLINE_SAMPLES; i++) {
        const t = i / (SPLINE_SAMPLES - 1);
        const targetY = THREE.MathUtils.lerp(startY, endY, t);
        while (cursor < dense.length - 2 && dense[cursor + 1].y >= targetY) {
          cursor++;
        }
        const pA = dense[cursor];
        const pB = dense[Math.min(cursor + 1, dense.length - 1)];
        const denom = pB.y - pA.y;
        const alpha = Math.abs(denom) > 1e-5 ? THREE.MathUtils.clamp((targetY - pA.y) / denom, 0, 1) : 0;
        splineArray[i].lerpVectors(pA, pB, alpha);
      }
    };

    measureDocumentJourney();

    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    let rawScrollY = window.scrollY || 0;
    let smoothScrollY = rawScrollY;
    let animId: number | null = null;
    let isTabActive = !document.hidden;
    let lastTimestamp = performance.now();
    let elapsed = 0;

    const onScroll = () => {
      rawScrollY = window.scrollY || 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced || isMobileViewport) return;
      mouseX = THREE.MathUtils.clamp((e.clientX / (viewportW || 1) - 0.5) * 2.0, -1, 1);
      mouseY = THREE.MathUtils.clamp(-(e.clientY / (viewportH || 1) - 0.5) * 2.0, -1, 1);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const syncScrollUniforms = () => {
      const progress = THREE.MathUtils.clamp(smoothScrollY / maxScroll, 0, 1);
      const focusDocY = smoothScrollY + viewportH * (0.50 + 0.40 * progress);
      uniforms.uScrollProgress.value = progress;
      uniforms.uStreamCenter.value = THREE.MathUtils.clamp(
        (focusDocY - journeyStartDocY) / Math.max(1, journeyEndDocY - journeyStartDocY),
        0,
        1
      );
      uniforms.uScrollWorldY.value = smoothScrollY * worldPerPx;

      // Priority hierarchy: Scroll always overrides secondary mouse attraction on outer nodes
      const scrollVelocityNorm = Math.min(1, Math.abs(rawScrollY - smoothScrollY) / 140);
      const scrollCalm =
        isMobileViewport || prefersReduced
          ? 0.0
          : THREE.MathUtils.clamp(
              (1.0 - THREE.MathUtils.smoothstep(progress, 0.0, 0.038)) * (1.0 - scrollVelocityNorm),
              0,
              1
            );
      uniforms.uScrollCalm.value = scrollCalm;

      if (scrollCalm > 0.005) {
        const cursorWorldX = targetMouseX * worldHalfWidth;
        const cursorWorldY = targetMouseY * worldHalfHeight;
        uniforms.uCursorLocal.value.set(
          THREE.MathUtils.clamp((cursorWorldX - heroWorldX) / heroWorldScale, -2.5, 2.5),
          THREE.MathUtils.clamp((cursorWorldY - (heroWorldY + uniforms.uScrollWorldY.value)) / heroWorldScale, -2.5, 2.5)
        );
      }

      if (constellationLines) {
        constellationLines.visible = SHOW_HERO_SIGNATURE_PARTICLE_A && !isMobileViewport && progress < 0.072;
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      uniforms.uReducedMotion.value = prefersReduced ? 1.0 : 0.0;

      if (prefersReduced) {
        uniforms.uMouse.value.set(0, 0);
        smoothScrollY = window.scrollY || 0;
        syncScrollUniforms();
        renderer.render(scene, camera);
      }
    };
    motionQuery.addEventListener("change", onMotionChange);

    const onVisibilityChange = () => {
      isTabActive = !document.hidden;
      if (isTabActive && animId === null) {
        lastTimestamp = performance.now();
        animId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    let resizeTimer: number | null = null;
    const scheduleMeasure = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        measureDocumentJourney();
      }, 120);
    };

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(document.body);
    window.addEventListener("resize", scheduleMeasure, { passive: true });

    // Re-measure cleanly once async Supabase products / fonts finish settling
    const settleTimer = window.setTimeout(measureDocumentJourney, 1200);

    const tick = (now: number) => {
      if (!isTabActive) {
        animId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      rawScrollY = window.scrollY || 0;

      if (prefersReduced) {
        smoothScrollY = rawScrollY;
      } else {
        elapsed += dt;
        uniforms.uTime.value = elapsed;

        // Continuous speed damping avoids step-changes during fast/slow scroll acceleration
        const delta = Math.abs(rawScrollY - smoothScrollY);
        const tSpeed = THREE.MathUtils.clamp((delta - 180) / Math.max(1, viewportH * 1.4 - 180), 0, 1);
        const smoothT = tSpeed * tSpeed * (3 - 2 * tSpeed);
        const speedRate = 11.0 + 13.0 * smoothT;
        const alpha = 1.0 - Math.exp(-dt * speedRate);
        smoothScrollY += (rawScrollY - smoothScrollY) * alpha;
        if (Math.abs(rawScrollY - smoothScrollY) < 0.25) {
          smoothScrollY = rawScrollY;
        }

        targetMouseX += (mouseX - targetMouseX) * 0.05;
        targetMouseY += (mouseY - targetMouseY) * 0.05;
        uniforms.uMouse.value.set(targetMouseX, targetMouseY);
      }

      syncScrollUniforms();

      renderer.render(scene, camera);
      animId = requestAnimationFrame(tick);
    };

    // Initial render
    smoothScrollY = window.scrollY || 0;
    syncScrollUniforms();
    renderer.render(scene, camera);
    animId = requestAnimationFrame(tick);

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.clearTimeout(settleTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", scheduleMeasure);
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();

      geometry.dispose();
      material.dispose();
      constellationGeo?.dispose();
      constellationMat?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webglReady) return null;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full z-[5] pointer-events-none select-none overflow-hidden"
      aria-hidden="true"
    />
  );
}
