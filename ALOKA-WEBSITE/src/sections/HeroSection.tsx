"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Hero3DCanvas } from "@/components/3d/Hero3DCanvas";
import { HeroLightRays } from "@/components/ui/LightRays/HeroLightRays";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import styles from "./HeroSection.module.css";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const textColRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !sectionRef.current || !textColRef.current) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    gsap.registerPlugin(ScrollTrigger);
    let ctx: gsap.Context | null = null;

    const setupScroll = () => {
      ctx?.revert();
      ctx = null;
      if (motionQuery.matches || !sectionRef.current || !textColRef.current) return;

      ctx = gsap.context(() => {
        gsap.fromTo(
          textColRef.current,
          { y: 0, opacity: 1 },
          {
            y: -36,
            opacity: 0.25,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 0.15,
            },
          }
        );
      }, sectionRef);
    };

    setupScroll();
    motionQuery.addEventListener("change", setupScroll);

    const triggerSpherePulse = () => {
    window.dispatchEvent(new CustomEvent("aloka:hero-sphere-pulse"));
  };

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    const el = document.getElementById(sectionId);
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  };

  return () => {
      motionQuery.removeEventListener("change", setupScroll);
      ctx?.revert();
    };
  }, []);

  const triggerSpherePulse = () => {
    window.dispatchEvent(new CustomEvent("aloka:hero-sphere-pulse"));
  };

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) => {
    e.preventDefault();
    const el = document.getElementById(sectionId);
    if (!el) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative isolate overflow-hidden min-h-[100svh] pt-24 pb-8 sm:pt-28 sm:pb-10 lg:pt-14 lg:pb-4 xl:pt-16 xl:pb-5 flex flex-col justify-center"
    >
      {/* Full Hero Background LightRays (Layer 0) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <HeroLightRays />
      </div>

      {/* Background ambient lighting & subtle cinematic vignette (Layer 1) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[700px] h-[380px] sm:h-[700px] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.032)_0%,transparent_68%)]" />
        <div className="absolute top-1/3 right-1/4 w-[340px] sm:w-[580px] h-[340px] sm:h-[580px] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(255,255,255,0.04),transparent)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_88%_82%_at_50%_46%,transparent_54%,rgba(3,3,4,0.62)_100%)]" />
      </div>

      {/* Full-Width Living Intelligence Waves Canvas (Layer 2) */}
      <div className="absolute inset-0 z-[2] overflow-hidden pointer-events-none" aria-hidden="true">
        <Hero3DCanvas />
      </div>

      {/* Seamless Ambient Transition Gradient towards About Section (Layer 3 — shallow so bottom corner streams shine cleanly) */}
      <div className="absolute inset-x-0 bottom-0 h-14 md:h-20 pointer-events-none z-[3] overflow-hidden" aria-hidden="true">
        <div className="w-full h-full bg-gradient-to-b from-transparent to-[#050505]/75" />
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-8 items-center">
          {/* Left Column: Primary Typography & Context */}
          <div ref={textColRef} className="lg:col-span-6 flex flex-col items-start text-left pt-2 lg:pt-0 will-change-transform">
            {/* Tag Badge */}
            <LuxuryPill className={`${styles.heroReveal} mb-5 sm:mb-6`}>
              ALOKA TECHNOLOGIES
            </LuxuryPill>

            {/* Main Headline — High-End Aesthetic & Crisp Contrast */}
            <h1
              className={`${styles.heroReveal} ${styles.heroRevealDelay1} text-[clamp(2.2rem,4.55vw,4.65rem)] font-sans font-light tracking-[-0.025em] text-white leading-[1.06] mb-5 sm:mb-6 max-w-full break-words select-none antialiased [text-shadow:0_2px_24px_rgba(0,0,0,0.45)]`}
            >
              <span className="font-light tracking-[-0.025em] text-white">
                INTELLIGENCE
              </span>
              <br />
              <span className="font-extralight tracking-[-0.02em] text-white/95">BEYOND </span>
              <span className="font-light tracking-[0.005em] bg-gradient-to-r from-white via-neutral-200 to-neutral-400 bg-clip-text text-transparent">
                LIMITS.
              </span>
            </h1>

            {/* Supporting Text — Editorial Sans Clarity */}
            <p
              className={`${styles.heroReveal} ${styles.heroRevealDelay2} text-[15px] sm:text-base lg:text-[17px] text-neutral-300/95 max-w-[33.5rem] font-normal leading-[1.68] tracking-[0.005em] mb-7 sm:mb-8`}
            >
              Building intelligent products, autonomous systems, and digital platforms that transform visionary ideas into meaningful enterprise realities.
            </p>

            {/* Primary & Secondary Hero CTAs */}
            <div
              className={`${styles.heroReveal} ${styles.heroRevealDelay3} flex flex-wrap items-center gap-3.5 sm:gap-4`}
            >
              <a
                href="#products"
                onClick={(e) => scrollToSection(e, "products")}
                className="group inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-full bg-[#F5F7FA] hover:bg-white text-[#0B0D10] text-xs sm:text-[13px] font-semibold uppercase tracking-[0.06em] shadow-[0_0_24px_rgba(255,255,255,0.20)] hover:shadow-[0_0_32px_rgba(255,255,255,0.38)] transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 motion-reduce:transition-none motion-reduce:hover:transform-none cursor-pointer"
              >
                <span>EXPLORE OUR PRODUCTS</span>
                <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
              </a>
              <a
                href="#capabilities"
                onClick={(e) => scrollToSection(e, "capabilities")}
                className="inline-flex items-center justify-center px-6 sm:px-7 py-3.5 rounded-full bg-white/[0.03] hover:bg-white/[0.08] border border-white/25 hover:border-white/55 text-white/95 hover:text-white text-xs sm:text-[13px] font-medium uppercase tracking-[0.06em] backdrop-blur-sm transition-[transform,background-color,border-color,color] duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 motion-reduce:transition-none motion-reduce:hover:transform-none cursor-pointer"
              >
                OUR CAPABILITIES
              </a>
            </div>
          </div>

          {/* Right Column: Large 3D Particle A & Holographic Stand Slot (45-50% W, 80-90% H) */}
          <div className="lg:col-span-6 relative flex items-center justify-center w-full max-w-full">
            <div className="w-full max-w-[420px] sm:max-w-[520px] lg:max-w-full relative mx-auto flex items-center justify-center">
              {/* Interactive 3D Particle A Hit & Full-Scale Layout Anchor */}
              <button
                type="button"
                onClick={triggerSpherePulse}
                data-hero-a-anchor
                className="relative z-10 w-full h-[330px] sm:h-[420px] md:h-[460px] lg:h-[495px] xl:h-[520px] select-none cursor-pointer bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-2xl transition-transform duration-300 ease-out active:scale-[0.985] motion-reduce:transition-none"
                aria-label="Interactive 3D ALOKA Particle A sculpture — click to trigger energy ripple"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
