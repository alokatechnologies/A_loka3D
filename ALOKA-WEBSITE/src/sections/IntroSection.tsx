"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { KineticPhilosophy } from "@/components/about/KineticPhilosophy";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";

export function IntroSection() {
  const [heroMatchedHeight, setHeroMatchedHeight] = useState<number | null>(null);

  useEffect(() => {
    const heroEl = document.getElementById("hero");
    if (!heroEl) return;

    const syncHeight = () => {
      const h = Math.round(heroEl.getBoundingClientRect().height);
      if (h > 0) {
        setHeroMatchedHeight((prev) => (prev === h ? prev : h));
      }
    };

    syncHeight();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncHeight) : null;
    ro?.observe(heroEl);
    window.addEventListener("resize", syncHeight, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, []);

  return (
    <section
      id="about"
      style={heroMatchedHeight ? { minHeight: `${heroMatchedHeight}px` } : undefined}
      className="relative min-h-screen pt-20 pb-8 md:pt-24 md:pb-12 flex flex-col justify-center overflow-hidden bg-transparent w-full max-w-full"
    >
      {/* Seamless Ambient Transition Gradient from Hero Section */}
      <div className="absolute inset-x-0 top-0 h-44 md:h-60 pointer-events-none z-[1] overflow-hidden" aria-hidden="true">
        <div className="w-full h-full bg-gradient-to-b from-[#050505]/70 via-[#050505]/30 to-transparent" />
      </div>

      {/* Background ambient lighting & cinematic overhead white ray wash (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[540px] sm:w-[920px] h-[260px] sm:h-[340px] bg-[radial-gradient(ellipse_65%_75%_at_50%_0%,rgba(255,255,255,0.07),rgba(226,232,240,0.025)_45%,transparent_75%)]" />
        <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[620px] h-[380px] sm:h-[620px] rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.025)_0%,transparent_70%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full my-auto">
        {/* Section Header Tag Badge (Consistent with Hero aesthetic, zero dividing lines) */}
        <div className="flex items-center justify-center mb-6 sm:mb-8 lg:mb-14 max-w-full px-2">
          <LuxuryPill>About ALOKA TECHNOLOGIES</LuxuryPill>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-14 items-center w-full max-w-full">
          {/* Left Column: Kinetic Silver Typography (THINK. BUILD. TRANSFORM.) */}
          <div className="lg:col-span-5 flex items-center justify-start relative order-2 lg:order-1 w-full max-w-full">
            <KineticPhilosophy />
          </div>

          {/* Right Column: Modern Sans Editorial Introduction */}
          <div className="lg:col-span-7 flex flex-col items-start text-left order-1 lg:order-2 w-full min-w-0">
            {/* Main Section Headline — Modern Sans-Serif */}
            <motion.h2
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.75, ease: CINEMATIC_EASE }}
              className="text-[1.7rem] sm:text-4xl lg:text-[2.65rem] xl:text-[3rem] font-sans font-bold tracking-[-0.02em] leading-[1.15] mb-4 sm:mb-6 max-w-2xl"
            >
              <span className="block text-white">ENGINEERING THE FUTURE</span>
              <span className="block text-neutral-400 font-light mt-0.5">OF INTELLIGENCE.</span>
            </motion.h2>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.75, delay: 0.1, ease: CINEMATIC_EASE }}
              className="text-[15px] sm:text-base lg:text-[17px] text-neutral-300 font-normal leading-[1.68] mb-6 sm:mb-8 max-w-[38rem]"
            >
              ALOKA TECHNOLOGIES is an independent technology studio building intelligent software products, autonomous systems and advanced digital platforms. We combine engineering precision with forward-thinking innovation to create technology that solves complex challenges and delivers meaningful impact.
            </motion.p>

            {/* Learn More Button */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.7, delay: 0.18, ease: CINEMATIC_EASE }}
            >
              <a
                href="#products"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-semibold tracking-wider text-white bg-neutral-950/75 hover:bg-neutral-900/90 border border-white/20 hover:border-white/40 transition-[transform,background-color,border-color] duration-300 hover:scale-[1.02] active:scale-[0.98] uppercase"
              >
                <span>EXPLORE PRODUCT ECOSYSTEM</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
