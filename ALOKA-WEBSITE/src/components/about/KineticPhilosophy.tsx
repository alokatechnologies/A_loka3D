"use client";

import React, { useRef } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";

const ATMOSPHERIC_MOTES = [
  { left: "6%", top: "14%", size: 2, delay: 0, duration: 7.5, opacity: 0.55 },
  { left: "18%", top: "8%", size: 1.5, delay: 1.2, duration: 9, opacity: 0.4 },
  { left: "38%", top: "11%", size: 2, delay: 0.6, duration: 8.2, opacity: 0.5 },
  { left: "68%", top: "16%", size: 2.5, delay: 1.8, duration: 7.8, opacity: 0.65 },
  { left: "86%", top: "22%", size: 1.5, delay: 0.4, duration: 9.5, opacity: 0.45 },
  { left: "12%", top: "44%", size: 1.5, delay: 2.1, duration: 8.6, opacity: 0.45 },
  { left: "52%", top: "36%", size: 2, delay: 0.9, duration: 7.4, opacity: 0.55 },
  { left: "78%", top: "46%", size: 2, delay: 1.5, duration: 8.8, opacity: 0.5 },
  { left: "92%", top: "54%", size: 1.5, delay: 2.4, duration: 9.2, opacity: 0.35 },
  { left: "9%", top: "69%", size: 2, delay: 0.7, duration: 8.0, opacity: 0.5 },
  { left: "34%", top: "76%", size: 1.5, delay: 1.9, duration: 7.9, opacity: 0.45 },
  { left: "62%", top: "72%", size: 2, delay: 0.3, duration: 8.5, opacity: 0.6 },
  { left: "84%", top: "79%", size: 1.5, delay: 1.1, duration: 9.4, opacity: 0.4 },
  { left: "24%", top: "87%", size: 2, delay: 2.0, duration: 8.3, opacity: 0.45 },
  { left: "72%", top: "88%", size: 1.5, delay: 0.8, duration: 7.6, opacity: 0.4 },
];

const SILVER_TEXT_CLASS =
  "block font-sans font-light uppercase tracking-[0.03em] leading-[0.98] text-[clamp(2.5rem,9.5vw,3.8rem)] sm:text-[clamp(3.25rem,7vw,4.35rem)] lg:text-[clamp(2.65rem,4.65vw,4.8rem)] bg-[linear-gradient(168deg,#ffffff_0%,#e2e8f0_26%,#ffffff_48%,#94a3b8_74%,#f8fafc_100%)] bg-clip-text text-transparent drop-shadow-[0_0_26px_rgba(255,255,255,0.20)] select-none whitespace-nowrap";

export function KineticPhilosophy() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: false, amount: "some" });
  const prefersReducedMotion = useReducedMotion();
  const visible = prefersReducedMotion || isInView;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const parallaxY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [18, -18]);

  return (
    <motion.div
      ref={containerRef}
      style={{ y: parallaxY }}
      className="relative w-full py-6 sm:py-8 select-none"
      aria-label="THINK. BUILD. TRANSFORM."
    >
      {/* Soft borderless atmospheric illumination behind typography */}
      <div
        className="absolute -inset-x-6 inset-y-0 bg-[radial-gradient(ellipse_75%_65%_at_42%_48%,rgba(255,255,255,0.075),rgba(203,213,225,0.025)_48%,transparent_75%)] blur-2xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Tiny distant atmospheric glowing particles */}
      <div
        className="absolute -inset-x-4 -inset-y-4 overflow-hidden pointer-events-none"
        aria-hidden="true"
      >
        {ATMOSPHERIC_MOTES.map((mote, i) => (
          <motion.span
            key={i}
            className="absolute rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]"
            style={{
              left: mote.left,
              top: mote.top,
              width: mote.size,
              height: mote.size,
              opacity: mote.opacity,
            }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    y: [0, -7, 0],
                    opacity: [mote.opacity * 0.65, mote.opacity, mote.opacity * 0.65],
                  }
            }
            transition={{
              duration: mote.duration,
              delay: mote.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>

      {/* Typography + Aligned Horizontal Light Streaks */}
      <div className="relative z-10 w-full">
        {/* Horizontal Light Streaks (Passing Behind & Through Typography) */}
        <div
          className="absolute -inset-x-6 sm:-inset-x-10 inset-y-0 pointer-events-none z-20 overflow-hidden"
          aria-hidden="true"
        >
          {/* Streak 1 — Upper THINK. graze */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.78 } : { opacity: 0, x: -30 }}
            animate={visible ? { opacity: 0.80, x: 0 } : { opacity: 0, x: -30 }}
            transition={{ duration: 1.0, delay: 0.15, ease: "easeOut" }}
            className="absolute top-[18%] inset-x-0 h-[1px]"
          >
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            <motion.div
              animate={prefersReducedMotion ? undefined : { x: ["-15%", "85%", "-15%"] }}
              transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/2 -translate-y-1/2 left-[10%] w-28 sm:w-36 h-[2px] bg-gradient-to-r from-transparent via-white/95 to-transparent blur-[0.75px]"
            >
              <div className="absolute right-8 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white/85 blur-[2px]" />
            </motion.div>
          </motion.div>

          {/* Streak 2 — Cleanly between THINK. and BUILD. */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.85 } : { opacity: 0, x: 30 }}
            animate={visible ? { opacity: 0.88, x: 0 } : { opacity: 0, x: 30 }}
            transition={{ duration: 1.0, delay: 0.35, ease: "easeOut" }}
            className="absolute top-[35%] inset-x-0 h-[1px]"
          >
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/60 to-transparent" />
            <div className="w-full h-[4px] -mt-[2px] bg-gradient-to-r from-transparent via-white/18 to-transparent blur-[2px]" />
            <motion.div
              animate={prefersReducedMotion ? undefined : { x: ["75%", "-10%", "75%"] }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/2 -translate-y-1/2 left-[12%] w-32 sm:w-44 h-[2px] bg-gradient-to-r from-transparent via-white to-transparent blur-[0.5px]"
            >
              <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-3.5 h-2 rounded-full bg-white/95 blur-[2.5px]" />
            </motion.div>
          </motion.div>

          {/* Streak 3 — Cleanly between BUILD. and TRANSFORM. */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.72 } : { opacity: 0, x: -25 }}
            animate={visible ? { opacity: 0.75, x: 0 } : { opacity: 0, x: -25 }}
            transition={{ duration: 1.0, delay: 0.55, ease: "easeOut" }}
            className="absolute top-[67%] inset-x-0 h-[1px]"
          >
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/45 to-transparent" />
            <motion.div
              animate={prefersReducedMotion ? undefined : { x: ["-5%", "80%", "-5%"] }}
              transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/2 -translate-y-1/2 left-[8%] w-24 sm:w-32 h-[1.5px] bg-gradient-to-r from-transparent via-white/85 to-transparent blur-[0.5px]"
            />
          </motion.div>

          {/* Streak 4 — Lower Horizon Flare directly beneath TRANSFORM. */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0.95 } : { opacity: 0, scaleX: 0.7 }}
            animate={visible ? { opacity: 0.98, scaleX: 1 } : { opacity: 0, scaleX: 0.7 }}
            transition={{ duration: 1.1, delay: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-[1%] inset-x-0 h-[1.5px]"
          >
            <div className="w-full h-full bg-gradient-to-r from-transparent via-white/80 to-transparent" />
            <div className="w-full h-[6px] -mt-[3px] bg-gradient-to-r from-transparent via-white/28 to-transparent blur-[3px]" />
            <motion.div
              animate={prefersReducedMotion ? undefined : { x: ["15%", "55%", "15%"] }}
              transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/2 -translate-y-1/2 left-[8%] w-36 sm:w-48 h-[3px] bg-gradient-to-r from-transparent via-white to-transparent blur-[1px]"
            >
              <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-6 h-3 rounded-full bg-white blur-[4px]" />
            </motion.div>
          </motion.div>
        </div>

        {/* Three Kinetic Typography Lines */}
        <div className="relative z-10 flex flex-col items-start text-left space-y-1 sm:space-y-1.5">
          {/* 1. THINK. — Appears First */}
          <div className="overflow-hidden">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: "100%" }}
              animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: "100%" }}
              transition={{ duration: 0.75, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={SILVER_TEXT_CLASS}>THINK.</span>
            </motion.div>
          </div>

          {/* 2. BUILD. — Smooth Masked Reveal */}
          <div className="overflow-hidden">
            <motion.div
              initial={
                prefersReducedMotion
                  ? { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0)" }
                  : { opacity: 0, y: "100%", clipPath: "inset(0 100% 0 0)" }
              }
              animate={
                visible
                  ? { opacity: 1, y: 0, clipPath: "inset(0 0% 0 0)" }
                  : { opacity: 0, y: "100%", clipPath: "inset(0 100% 0 0)" }
              }
              transition={{ duration: 0.85, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={SILVER_TEXT_CLASS}>BUILD.</span>
            </motion.div>
          </div>

          {/* 3. TRANSFORM. — Dramatic Silver Light Sweep */}
          <div className="relative overflow-hidden">
            <motion.div
              initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: "100%" }}
              animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: "100%" }}
              transition={{ duration: 0.88, delay: 0.50, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className={SILVER_TEXT_CLASS}>TRANSFORM.</span>
            </motion.div>

            {/* Dramatic silver light sweep across TRANSFORM. */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: "-115%", opacity: 0 }}
                animate={visible ? { x: "135%", opacity: [0, 0.95, 0.85, 0] } : { x: "-115%", opacity: 0 }}
                transition={{ duration: 1.25, delay: 0.68, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent skew-x-[-20deg] mix-blend-screen blur-[2px]"
              />
            )}
          </div>
        </div>
      </div>

      {/* Subtle Reflective Floor Lighting Below TRANSFORM. */}
      <div
        className="relative w-full h-16 sm:h-20 overflow-hidden pointer-events-none select-none"
        aria-hidden="true"
      >
        {/* Mirrored softly blurred text reflection fading into pure black */}
        <div
          className="w-full origin-center opacity-[0.20] blur-[4px]"
          style={{
            transform: "scaleY(-0.74) translateY(18%)",
            maskImage: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, transparent 80%)",
            WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, transparent 80%)",
          }}
        >
          <span className={SILVER_TEXT_CLASS}>TRANSFORM.</span>
        </div>

        {/* Soft vertical specular light reflection shafts & floor mist */}
        <div className="absolute inset-x-0 top-0 h-16 bg-[radial-gradient(ellipse_66%_75%_at_40%_15%,rgba(255,255,255,0.14),rgba(203,213,225,0.05)_50%,transparent_80%)]" />
        <div className="absolute left-[10%] top-0 w-12 h-16 bg-gradient-to-b from-white/[0.14] via-white/[0.04] to-transparent blur-[6px]" />
        <div className="absolute left-[32%] top-0 w-18 h-16 bg-gradient-to-b from-white/[0.16] via-white/[0.05] to-transparent blur-[7px]" />
        <div className="absolute left-[58%] top-0 w-14 h-16 bg-gradient-to-b from-white/[0.12] via-white/[0.03] to-transparent blur-[6px]" />
      </div>
    </motion.div>
  );
}
