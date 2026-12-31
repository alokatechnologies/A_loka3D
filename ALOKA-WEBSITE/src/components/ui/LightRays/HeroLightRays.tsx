"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LightRays = dynamic(() => import("./LightRays"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 w-full h-full bg-transparent" />,
});

export function HeroLightRays() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none select-none">
      <LightRays
        raysOrigin="top-center"
        raysColor="#ffffff"
        raysSpeed={prefersReducedMotion ? 0 : 0.14}
        lightSpread={1.36}
        rayLength={3.1}
        glow={0.22}
        haze={0.14}
        followMouse={!prefersReducedMotion}
        mouseInfluence={0.04}
        rayDensity={1.75}
        tilt={0}
        raySharpness={0.42}
        atmosphere={0.54}
        intensity={0.34}
        fadeDistance={1.25}
        saturation={0}
        noiseAmount={0}
        distortion={0}
        pulsating={false}
        cursorShadow={false}
        clickPulse={false}
        intro={false}
        lightMode={false}
        maxDevicePixelRatio={1.5}
        className="w-full h-full pointer-events-none"
      />
    </div>
  );
}
