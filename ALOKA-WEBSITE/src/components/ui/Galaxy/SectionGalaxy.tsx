"use client";

import React from "react";
import dynamic from "next/dynamic";

const Galaxy = dynamic(() => import("./Galaxy"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 w-full h-full bg-transparent" />,
});

export interface SectionGalaxyProps {
  density?: number;
  glowIntensity?: number;
  starSpeed?: number;
  speed?: number;
  rotationSpeed?: number;
  layers?: number;
  twinkleIntensity?: number;
  flareIntensity?: number;
  opacity?: number;
  focal?: [number, number];
  className?: string;
}

export function SectionGalaxy({
  density = 0.8,
  glowIntensity = 0.35,
  starSpeed = 0.08,
  speed = 0.25,
  rotationSpeed = 0.015,
  layers = 2,
  twinkleIntensity = 0,
  flareIntensity = 0.2,
  opacity = 0.35,
  focal = [0.5, 0.5],
  className = "",
}: SectionGalaxyProps) {
  return (
    <div
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none ${className}`}
    >
      <Galaxy
        density={density}
        glowIntensity={glowIntensity}
        starSpeed={starSpeed}
        speed={speed}
        rotationSpeed={rotationSpeed}
        layers={layers}
        twinkleIntensity={twinkleIntensity}
        flareIntensity={flareIntensity}
        opacity={opacity}
        dpr={0.85}
        clickWarp={false}
        intro={false}
        mouseInteraction={true}
        mouseRepulsion={false}
        transparent={true}
        lightMode={false}
        saturation={0}
        starColors={["#ffffff", "#e2e8f0", "#94a3b8", "#cbd5e1"]}
        focal={focal}
        className="w-full h-full pointer-events-none"
      />
    </div>
  );
}

