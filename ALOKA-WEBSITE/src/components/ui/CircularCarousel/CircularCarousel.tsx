"use client";

import React, { useRef, useState, useEffect } from "react";
import { LuxuryPill } from "@/components/ui/LuxuryPill";

export interface CircularCarouselItem {
  id?: string | number;
  image: string;
  title?: string;
  subtitle?: string;
  description?: string;
  url?: string;
  category?: string;
  is_featured?: boolean;
}

export interface CircularCarouselProps {
  items: CircularCarouselItem[];
  preset?: "cylinder" | "orbit" | "wheel" | "panorama";
  intro?: "rise" | "assemble" | "spin" | "none";
  cardWidth?: number;
  aspectRatio?: number;
  speed?: number; // degrees per second
  captions?: boolean;
  autoplay?: "drift" | boolean;
  pauseOnHover?: boolean;
  className?: string;
  selectedId?: string | number | null;
  onItemClick?: (item: CircularCarouselItem, index: number) => void;
}

export function CircularCarousel({
  items = [],
  preset = "cylinder",
  intro = "rise",
  cardWidth = 220,
  aspectRatio = 1,
  speed = 14,
  captions = true,
  autoplay = "drift",
  pauseOnHover = true,
  className = "",
  selectedId = null,
  onItemClick,
}: CircularCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [hasEntered, setHasEntered] = useState<boolean>(intro === "none");
  const [responsiveCardWidth, setResponsiveCardWidth] = useState<number>(cardWidth);

  const rotationRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const isHoveredRef = useRef<boolean>(false);
  const isVisibleRef = useRef<boolean>(true);
  const velocityRef = useRef<number>(0);
  const lastPointerXRef = useRef<number>(0);
  const lastPointerTimeRef = useRef<number>(0);
  const dragDistanceRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Responsive cardWidth calculation for mobile, tablet and desktop
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current) return;
      const containerWidth = containerRef.current.clientWidth || window.innerWidth;
      if (containerWidth < 480) {
        setResponsiveCardWidth(Math.min(cardWidth, 165));
      } else if (containerWidth < 768) {
        setResponsiveCardWidth(Math.min(cardWidth, 190));
      } else {
        setResponsiveCardWidth(cardWidth);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [cardWidth]);

  // Entrance animation trigger
  useEffect(() => {
    if (intro !== "none") {
      const timer = setTimeout(() => {
        setHasEntered(true);
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [intro]);

  // Ensure minimum items to form a complete 3D cylindrical ring (min 8 panels)
  const displayItems = React.useMemo(() => {
    if (!items || items.length === 0) return [];
    const minPanels = 8;
    const repeatCount = Math.max(1, Math.ceil(minPanels / items.length));
    const result: (CircularCarouselItem & { panelKey: string; originalIndex: number })[] = [];

    for (let r = 0; r < repeatCount; r++) {
      for (let i = 0; i < items.length; i++) {
        result.push({
          ...items[i],
          panelKey: `${items[i].id || i}-${r}-${i}`,
          originalIndex: i,
        });
      }
    }
    return result;
  }, [items]);

  const totalPanels = displayItems.length;
  const angleStep = totalPanels > 0 ? 360 / totalPanels : 0;
  const cardHeight = responsiveCardWidth / aspectRatio;

  // Exact cylinder radius in pixels (with proportional breathing space)
  const radius = React.useMemo(() => {
    if (totalPanels <= 1) return 190;
    const tanVal = Math.tan(Math.PI / totalPanels);
    return Math.round((responsiveCardWidth / 2) / tanVal) + 10;
  }, [responsiveCardWidth, totalPanels]);

  // Generous container height to prevent top/bottom clipping in perspective
  const containerHeight = Math.round(cardHeight * 1.45) + 20;

  // Imperatively apply GPU-composited cylinder rotation without React re-renders
  const applyCarouselTransform = React.useCallback(
    (rotDeg: number) => {
      if (stageRef.current) {
        stageRef.current.style.transform = `rotateY(${rotDeg}deg)`;
      }
      if (!hasEntered || totalPanels === 0) return;

      const panels = panelRefs.current;
      for (let i = 0; i < totalPanels; i++) {
        const panelEl = panels[i];
        if (!panelEl) continue;
        const panelAngle = i * angleStep;
        const normalizedAngle = ((panelAngle + rotDeg) % 360 + 360) % 360;
        const cosAngle = Math.cos((normalizedAngle * Math.PI) / 180);
        const depthFactor = Math.max(0, (cosAngle + 0.5) / 1.5);
        panelEl.style.opacity = (0.68 + 0.32 * depthFactor).toFixed(3);
        panelEl.style.pointerEvents = cosAngle > -0.3 ? "auto" : "none";
        if (preset === "orbit") {
          panelEl.style.transform = `rotateY(${panelAngle}deg) translateZ(${radius}px) rotateY(${-panelAngle - rotDeg}deg)`;
        }
      }
    },
    [hasEntered, totalPanels, angleStep, preset, radius]
  );

  useEffect(() => {
    applyCarouselTransform(rotationRef.current);
  }, [applyCarouselTransform]);

  // Main animation loop: pauses cleanly off-screen & when tab is hidden
  useEffect(() => {
    if (totalPanels === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const stopLoop = () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };

    const startLoop = () => {
      if (animFrameRef.current !== null || prefersReduced) return;
      if (!isVisibleRef.current || document.hidden) return;
      lastTimeRef.current = performance.now();
      animFrameRef.current = requestAnimationFrame(loop);
    };

    const loop = (currentTime: number) => {
      animFrameRef.current = null;
      if (!isVisibleRef.current || document.hidden || prefersReduced) return;

      const deltaTime = Math.min(0.05, Math.max(0.001, (currentTime - lastTimeRef.current) / 1000));
      lastTimeRef.current = currentTime;

      let changed = false;
      if (!isDraggingRef.current) {
        if (Math.abs(velocityRef.current) > 0.08) {
          rotationRef.current += velocityRef.current * 0.42;
          velocityRef.current *= 0.93;
          changed = true;
        } else {
          velocityRef.current = 0;
          if (autoplay && (!pauseOnHover || !isHoveredRef.current) && speed !== 0) {
            rotationRef.current += speed * deltaTime;
            changed = true;
          }
        }

        if (changed) {
          rotationRef.current = ((rotationRef.current % 360) + 360) % 360;
          applyCarouselTransform(rotationRef.current);
        }
      }

      if (isVisibleRef.current && !document.hidden) {
        animFrameRef.current = requestAnimationFrame(loop);
      }
    };

    const containerEl = containerRef.current;
    let observer: IntersectionObserver | null = null;
    if (containerEl && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((entry) => entry.isIntersecting);
          isVisibleRef.current = visible;
          if (visible && !document.hidden) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(containerEl);
    }

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisibleRef.current) {
        startLoop();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      stopLoop();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [totalPanels, autoplay, pauseOnHover, speed, applyCarouselTransform]);

  // Pointer interaction handlers (Drag to rotate, Momentum, Click)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    velocityRef.current = 0;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
    dragDistanceRef.current = 0;

    if (containerRef.current) {
      containerRef.current.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - lastPointerXRef.current;
    const now = performance.now();
    const timeDelta = Math.max(now - lastPointerTimeRef.current, 1);

    dragDistanceRef.current += Math.abs(deltaX);

    const sensitivity = 0.3;
    rotationRef.current -= deltaX * sensitivity;
    rotationRef.current = ((rotationRef.current % 360) + 360) % 360;
    applyCarouselTransform(rotationRef.current);

    velocityRef.current = -(deltaX / timeDelta) * 15;

    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    if (containerRef.current) {
      try {
        containerRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Fallback for detached pointer capture
      }
    }
  };

  const handleCardClick = (item: CircularCarouselItem, originalIndex: number) => {
    // If pointer moved more than 6px, treat as drag rather than click
    if (dragDistanceRef.current > 6) return;

    if (onItemClick) {
      onItemClick(item, originalIndex);
    } else if (item.url) {
      window.open(item.url, "_blank", "noopener,noreferrer");
    }
  };

  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none touch-pan-y ${className}`}
      style={{
        height: `${containerHeight}px`,
        perspective: "1400px",
        perspectiveOrigin: "50% 50%",
      }}
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="region"
      aria-label="3D Circular Carousel Product Banners"
    >
      {/* 3D Cylindrical World Stage */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        <div
          ref={stageRef}
          className="relative w-0 h-0 flex items-center justify-center will-change-transform"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateY(${rotationRef.current}deg)`,
          }}
        >
          {displayItems.map((item, index) => {
            const panelAngle = index * angleStep;

            const normalizedAngle = ((panelAngle + rotationRef.current) % 360 + 360) % 360;
            const cosAngle = Math.cos((normalizedAngle * Math.PI) / 180);
            const depthFactor = Math.max(0, (cosAngle + 0.5) / 1.5);
            const cardOpacity = 0.68 + 0.32 * depthFactor;
            const isFrontSide = cosAngle > -0.3;

            const riseY = hasEntered ? 0 : 50;
            const riseOpacity = hasEntered ? cardOpacity : 0;

            let cardTransform = "";
            if (preset === "cylinder") {
              cardTransform = `rotateY(${panelAngle}deg) translateZ(${radius}px) translateY(${riseY}px)`;
            } else if (preset === "orbit") {
              cardTransform = `rotateY(${panelAngle}deg) translateZ(${radius}px) rotateY(${-panelAngle - rotationRef.current}deg) translateY(${riseY}px)`;
            } else if (preset === "wheel") {
              cardTransform = `rotateX(${panelAngle}deg) translateZ(${radius}px) translateY(${riseY}px)`;
            } else {
              cardTransform = `rotateY(${panelAngle}deg) translateZ(${-radius}px) translateY(${riseY}px)`;
            }

            const isSelected = selectedId !== null && (item.id === selectedId || String(item.id).startsWith(String(selectedId)));

            return (
              <div
                key={item.panelKey}
                ref={(el) => {
                  panelRefs.current[index] = el;
                }}
                onClick={() => handleCardClick(item, item.originalIndex)}
                className={`absolute rounded-2xl overflow-hidden cursor-pointer bg-[#0C0C0C] border transition-[border-color,box-shadow] duration-300 group ${
                  isSelected
                    ? "border-white/60 shadow-[0_0_25px_rgba(255,255,255,0.15)] ring-1 ring-white/30"
                    : "border-white/10 hover:border-white/35"
                } ${isFrontSide ? "pointer-events-auto" : "pointer-events-none"}`}
                style={{
                  width: `${responsiveCardWidth}px`,
                  height: `${cardHeight}px`,
                  left: `${-responsiveCardWidth / 2}px`,
                  top: `${-cardHeight / 2}px`,
                  transform: cardTransform,
                  transformStyle: "preserve-3d",
                  opacity: riseOpacity,
                  transition: hasEntered
                    ? `border-color 0.2s, box-shadow 0.2s`
                    : `transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${index * 0.04}s, opacity 0.7s ease-out ${index * 0.04}s`,
                  boxShadow: isFrontSide
                    ? `0 18px 40px -10px rgba(0, 0, 0, 0.85)`
                    : "none",
                }}
              >
                {/* Image Container with Aspect Ratio Preservation & Soft Ambient Gradient */}
                <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-5 overflow-hidden bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06)_0%,#101010_55%,#090909_100%)]">
                  {/* Sharp, Unstretched Product Banner / Logo */}
                  <img
                    src={item.image}
                    alt={item.title || "Product banner"}
                    className="relative z-10 max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-500 ease-out pointer-events-none select-none"
                    loading="lazy"
                    draggable={false}
                  />
                </div>

                {/* Ambient Specular Glass Sheen */}
                <div className="absolute inset-0 bg-gradient-to-tr from-white/[0.04] via-transparent to-transparent pointer-events-none z-10" />

                {/* Top Subtle Border Highlight */}
                <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none z-10" />

                {/* Optional Category/Featured Badges */}
                {item.is_featured && (
                  <LuxuryPill
                    variant="tag"
                    showDot={true}
                    className="absolute top-2.5 left-2.5 z-20"
                  >
                    Featured
                  </LuxuryPill>
                )}

                {item.category && (
                  <LuxuryPill
                    variant="tag"
                    className="absolute top-2.5 right-2.5 z-20"
                  >
                    {item.category}
                  </LuxuryPill>
                )}

                {/* Captions Overlay with Clear Contrast */}
                {captions && (item.title || item.subtitle || item.description) && (
                  <div className="absolute inset-x-0 bottom-0 p-3 pt-6 bg-gradient-to-t from-[#050505]/95 via-[#050505]/75 to-transparent flex flex-col justify-end text-left pointer-events-none z-20">
                    {item.title && (
                      <h4 className="text-xs sm:text-sm font-semibold font-sans text-white tracking-tight line-clamp-1 group-hover:text-silver-light transition-colors drop-shadow-sm">
                        {item.title}
                      </h4>
                    )}
                    {item.subtitle && (
                      <p className="text-[9px] font-mono uppercase tracking-[0.14em] text-neutral-300 mt-0.5 line-clamp-1 drop-shadow-sm">
                        {item.subtitle}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CircularCarousel;
