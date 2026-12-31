"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface LuxuryPillProps {
  children: React.ReactNode;
  variant?: "brand" | "tag";
  showDot?: boolean;
  dotClassName?: string;
  className?: string;
  textClassName?: string;
}

/**
 * Unified Style 9 — Premium Luxury capsule badge used across all sections,
 * cards, and status indicators.
 */
export function LuxuryPill({
  children,
  variant = "brand",
  showDot = false,
  dotClassName = "bg-white",
  className,
  textClassName,
}: LuxuryPillProps) {
  if (variant === "tag") {
    return (
      <span
        className={cn(
          "luxury-pill gap-1.5 px-2.5 py-1",
          className
        )}
      >
        {showDot && (
          <span
            aria-hidden="true"
            className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0 shadow-[0_0_6px_rgba(255,255,255,0.75)]",
              dotClassName
            )}
          />
        )}
        <span
          className={cn(
            "text-[9.5px] sm:text-[10px] font-sans font-medium uppercase tracking-[0.16em] leading-none whitespace-nowrap",
            textClassName
          )}
        >
          {children}
        </span>
      </span>
    );
  }

  return (
    <div
      className={cn(
        "luxury-pill gap-2.5 sm:gap-3 px-4 py-1.5 sm:py-2",
        className
      )}
    >
      {/* Official ALOKA 'A' emblem mark — preserves authentic ratio without duplicating alt text */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/aloka-logo.png"
        alt=""
        aria-hidden="true"
        width={15}
        height={13}
        className="w-[14px] h-[12px] sm:w-[15px] sm:h-[13px] object-contain shrink-0 drop-shadow-[0_0_6px_rgba(255,255,255,0.45)] pointer-events-none"
      />
      <span aria-hidden="true" className="luxury-pill-divider" />
      <span
        className={cn(
          "text-[10.5px] sm:text-[11px] font-sans font-medium uppercase tracking-[0.21em] text-white/95 leading-none whitespace-nowrap",
          textClassName
        )}
      >
        {children}
      </span>
    </div>
  );
}
