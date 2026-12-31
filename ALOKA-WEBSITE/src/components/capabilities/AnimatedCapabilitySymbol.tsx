"use client";

import React from "react";
import "./capability-symbols.css";

interface AnimatedCapabilitySymbolProps {
  id: string;
  paused?: boolean;
}

export function AnimatedCapabilitySymbol({
  id,
  paused = false,
}: AnimatedCapabilitySymbolProps) {
  return (
    <div
      className="relative w-14 h-14 flex items-center justify-center pointer-events-none select-none transition-transform duration-500 ease-out group-hover:scale-[1.06]"
      aria-hidden="true"
    >
      {/* Clean metallic silver + icy-blue glow intensifying softly on card hover */}
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(186,230,253,0.22)_0%,rgba(226,232,240,0.08)_46%,transparent_72%)] opacity-45 group-hover:opacity-95 transition-opacity duration-500" />

      <svg
        viewBox="0 0 64 64"
        fill="none"
        data-paused={paused ? "true" : "false"}
        data-capability-symbol={id}
        className="cap-sym relative z-10 w-full h-full overflow-visible opacity-85 group-hover:opacity-100 transition-opacity duration-500"
      >
        <defs>
          <linearGradient id={`holoSilver-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="55%" stopColor="#dbeafe" />
            <stop offset="100%" stopColor="#93c5fd" />
          </linearGradient>
          <linearGradient id={`holoPlane-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(226,232,240,0.22)" />
            <stop offset="100%" stopColor="rgba(147,197,253,0.05)" />
          </linearGradient>
        </defs>

        {/* 1. Distributed Systems Layers — Single animation: gentle vertical floating */}
        {id === "distributed-systems" && (
          <g>
            <g className="cap-float-3">
              <polygon
                points="32,37 49,44 32,51 15,44"
                fill={`url(#holoPlane-${id})`}
                stroke={`url(#holoSilver-${id})`}
                strokeWidth="1.05"
                strokeOpacity="0.72"
              />
            </g>
            <g className="cap-float-2">
              <polygon
                points="32,27 49,34 32,41 15,34"
                fill={`url(#holoPlane-${id})`}
                stroke={`url(#holoSilver-${id})`}
                strokeWidth="1.15"
                strokeOpacity="0.86"
              />
            </g>
            <g className="cap-float-1">
              <polygon
                points="32,17 49,24 32,31 15,24"
                fill="rgba(255,255,255,0.12)"
                stroke="#ffffff"
                strokeWidth="1.25"
              />
            </g>
          </g>
        )}

        {/* 2. AI Brain — Single animation: sequential node illumination */}
        {id === "intelligent-systems" && (
          <g>
            <path
              d="M20 35C16.2 33.4 14.5 29.4 15.8 25.5C16.6 22.8 18.8 21.1 21.4 20.5C22.8 16.5 27.1 14 31.8 14.4C35.8 14.7 39.2 17 40.9 20.3C44.8 20.7 48.2 23.8 48.5 28C48.8 31.7 46.5 34.8 43.2 35.8C42.5 38.9 39.9 41.2 36.8 41.6C35.3 41.8 34.1 43.6 33.8 46.2H29.4C29.1 43.1 27.8 41.2 25.4 40.4C22.2 39.3 20.4 37.5 20 35Z"
              fill={`url(#holoPlane-${id})`}
              stroke={`url(#holoSilver-${id})`}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <g stroke="#e0f2fe" strokeWidth="0.75" strokeOpacity="0.52">
              <line x1="21" y1="26" x2="29" y2="21" />
              <line x1="29" y1="21" x2="38" y2="23" />
              <line x1="38" y1="23" x2="43" y2="30" />
              <line x1="21" y1="26" x2="27" y2="33" />
              <line x1="27" y1="33" x2="36" y2="33" />
              <line x1="29" y1="21" x2="36" y2="33" />
              <line x1="29" y1="21" x2="27" y2="33" />
              <line x1="38" y1="23" x2="36" y2="33" />
              <line x1="36" y1="33" x2="43" y2="30" />
              <line x1="27" y1="33" x2="31.5" y2="41" />
              <line x1="36" y1="33" x2="31.5" y2="41" />
            </g>
            <circle cx="29" cy="21" r="1.5" fill="#ffffff" className="cap-pulse-0" />
            <circle cx="38" cy="23" r="1.4" fill="#bae6fd" className="cap-pulse-1" />
            <circle cx="21" cy="26" r="1.35" fill="#ffffff" className="cap-pulse-2" />
            <circle cx="36" cy="33" r="1.55" fill="#ffffff" className="cap-pulse-3" />
            <circle cx="27" cy="33" r="1.4" fill="#93c5fd" className="cap-pulse-4" />
            <circle cx="43" cy="30" r="1.3" fill="#e0f2fe" className="cap-pulse-1" />
            <circle cx="31.5" cy="41" r="1.35" fill="#ffffff" className="cap-pulse-2" />
          </g>
        )}

        {/* 3. Zero-Trust Shield — Single animation: subtle glow pulse */}
        {id === "zero-trust-security" && (
          <g>
            <path
              d="M32 13L46 18.2V31.5C46 40.5 39.8 47.4 32 50.8C24.2 47.4 18 40.5 18 31.5V18.2L32 13Z"
              fill={`url(#holoPlane-${id})`}
              stroke={`url(#holoSilver-${id})`}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M32 16.5L42.8 20.5V31.2C42.8 38.4 38.1 44 32 47C25.9 44 21.2 38.4 21.2 31.2V20.5L32 16.5Z"
              stroke="#e0f2fe"
              strokeWidth="0.65"
              strokeOpacity="0.4"
            />
            <g className="cap-shield-glow">
              <path
                d="M28.2 29.5V26.8C28.2 24.7 29.9 23 32 23C34.1 23 35.8 24.7 35.8 26.8V29.5"
                stroke="#ffffff"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <rect
                x="26"
                y="29.5"
                width="12"
                height="9.5"
                rx="2.2"
                fill="rgba(255,255,255,0.16)"
                stroke="#ffffff"
                strokeWidth="1.2"
              />
              <circle cx="32" cy="33.8" r="1.25" fill="#ffffff" />
              <line x1="32" y1="34.8" x2="32" y2="36.6" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          </g>
        )}

        {/* 4. Spatial 3D Cube — Single animation: slow controlled 3D rotation */}
        {id === "spatial-computing" && (
          <g className="cap-cube-rotate">
            <polygon points="32,14 47,22.5 32,31 17,22.5" fill="rgba(255,255,255,0.08)" />
            <polygon points="17,22.5 32,31 32,48 17,39.5" fill="rgba(147,197,253,0.06)" />
            <polygon points="32,31 47,22.5 47,39.5 32,48" fill="rgba(226,232,240,0.04)" />
            <g stroke="#93c5fd" strokeWidth="0.65" strokeOpacity="0.28" strokeDasharray="2 2">
              <line x1="32" y1="14" x2="32" y2="31" />
              <line x1="17" y1="39.5" x2="32" y2="31" />
              <line x1="47" y1="39.5" x2="32" y2="31" />
            </g>
            <polygon
              points="32,14 47,22.5 32,31 17,22.5"
              stroke="#ffffff"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <polyline
              points="17,22.5 17,39.5 32,48 32,31"
              stroke="#dbeafe"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polyline
              points="47,22.5 47,39.5 32,48"
              stroke="#93c5fd"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="31" r="1.5" fill="#ffffff" />
          </g>
        )}

        {/* 5. API Infrastructure Layers — Single animation: gentle vertical movement */}
        {id === "api-infrastructure" && (
          <g>
            <g className="cap-float-3">
              <polygon
                points="32,37 48,43.5 32,50 16,43.5"
                fill={`url(#holoPlane-${id})`}
                stroke="#93c5fd"
                strokeWidth="1.05"
                strokeOpacity="0.74"
              />
            </g>
            <g className="cap-float-2">
              <polygon
                points="32,27.5 48,34 32,40.5 16,34"
                fill="rgba(226,232,240,0.1)"
                stroke="#dbeafe"
                strokeWidth="1.15"
                strokeOpacity="0.9"
              />
            </g>
            <g className="cap-float-1">
              <polygon
                points="32,18 48,24.5 32,31 16,24.5"
                fill="rgba(255,255,255,0.14)"
                stroke="#ffffff"
                strokeWidth="1.25"
              />
            </g>
          </g>
        )}

        {/* 6. Cloud Data Architecture — Single animation: one travelling data pulse */}
        {id === "data-architecture" && (
          <g>
            <path
              d="M21 40.5H43.5C47.6 40.5 51 37.3 51 33.2C51 29.4 48.1 26.3 44.3 25.9C42.9 20.6 38.1 17 32.4 17C26.2 17 21 21.4 20.1 27.3C16.6 28 14 31.1 14 34.7C14 38.1 17.1 40.5 21 40.5Z"
              fill={`url(#holoPlane-${id})`}
              stroke={`url(#holoSilver-${id})`}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <line
              x1="32.5"
              y1="27"
              x2="32.5"
              y2="50"
              stroke="#e0f2fe"
              strokeWidth="0.9"
              strokeOpacity="0.38"
              strokeLinecap="round"
            />
            <circle cx="32.5" cy="38.5" r="1.7" fill="#ffffff" className="cap-single-pulse" />
          </g>
        )}
      </svg>
    </div>
  );
}
