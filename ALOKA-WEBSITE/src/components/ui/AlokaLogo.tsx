"use client";

import React from "react";
import Image from "next/image";

interface AlokaLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | number;
  className?: string;
  withWordmark?: boolean;
  wordmarkSubtitle?: string;
  variant?: "plain" | "framed" | "glow";
  theme?: "white" | "dark";
  priority?: boolean;
}

export function AlokaLogo({
  size = "md",
  className = "",
  withWordmark = false,
  wordmarkSubtitle = "AI",
  variant = "plain",
  theme = "white",
  priority = false,
}: AlokaLogoProps) {
  // Dimension mapping (width in pixels, maintaining 582:509 aspect ratio)
  const sizeMap: Record<string, { w: number; h: number }> = {
    xs: { w: 22, h: 19 },
    sm: { w: 28, h: 25 },
    md: { w: 36, h: 32 },
    lg: { w: 48, h: 42 },
    xl: { w: 64, h: 56 },
  };

  const dims =
    typeof size === "number"
      ? { w: size, h: Math.round(size * (509 / 582)) }
      : sizeMap[size] || sizeMap.md;

  const src = theme === "dark" ? "/images/aloka-logo-dark.png" : "/images/aloka-logo.png";

  const logoElement = (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${
        variant === "framed"
          ? "p-2 rounded-xl bg-neutral-900/90 border border-white/20 shadow-[0_0_20px_rgba(255,255,255,0.06)]"
          : variant === "glow"
          ? "drop-shadow-[0_0_12px_rgba(255,255,255,0.35)]"
          : ""
      }`}
    >
      <Image
        src={src}
        alt="ALOKA TECHNOLOGIES Emblem"
        width={dims.w}
        height={dims.h}
        priority={priority}
        unoptimized={true}
        className="object-contain"
        style={{ width: `${dims.w}px`, height: `${dims.h}px` }}
      />
    </div>
  );

  if (!withWordmark) {
    return <span className={`inline-flex items-center ${className}`}>{logoElement}</span>;
  }

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {logoElement}
      <div className="flex flex-col">
        <span className="text-sm font-bold tracking-wider text-white flex items-center gap-1.5 leading-none">
          <span>ALOKA</span>
          {wordmarkSubtitle && (
            <span className="text-[11px] font-light text-neutral-400 tracking-widest uppercase">
              {wordmarkSubtitle}
            </span>
          )}
        </span>
        <span className="text-[9px] font-mono uppercase tracking-[0.22em] text-neutral-500 mt-0.5 leading-none">
          TECHNOLOGIES
        </span>
      </div>
    </div>
  );
}
