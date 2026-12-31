"use client";

import React from "react";
import { motion } from "framer-motion";
import { Search, Compass, ShieldCheck, Rocket } from "lucide-react";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";

export function HowItWorksSection() {
  const steps = [
    {
      number: "01",
      title: "Strategic Architecture",
      subtitle: "Discovery & Design",
      description: "We analyze high-impact domain problems, define deterministic system boundaries, and design scalable technical foundations.",
      icon: Search,
      bullets: ["Domain Modeling", "System Invariant Definition", "High-Security Blueprint"],
    },
    {
      number: "02",
      title: "Precision Engineering",
      subtitle: "Prototyping & Build",
      description: "Our lab crafts robust backend engines, intuitive interfaces, and proprietary algorithms with zero architectural shortcuts.",
      icon: Compass,
      bullets: ["Modern Primitives", "Resilient State Engines", "Low-Latency Execution"],
    },
    {
      number: "03",
      title: "Rigorous Verification",
      subtitle: "Security & Validation",
      description: "Every product undergoes multi-stage contract testing, penetration assessments, and automated resilience verification.",
      icon: ShieldCheck,
      bullets: ["Automated Test Matrix", "Penetration Testing", "Zero-Trust Enforcement"],
    },
    {
      number: "04",
      title: "Global Deployment",
      subtitle: "Scale & Reliability",
      description: "We deploy onto high-availability distributed infrastructure with real-time telemetry, continuous updates, and high SLA guarantees.",
      icon: Rocket,
      bullets: ["Cloud Infrastructure", "Real-Time Telemetry", "High-Availability SLA"],
    },
  ];

  return (
    <section id="how-it-works" className="relative pt-10 pb-10 md:pt-14 md:pb-14 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Background ambient lighting (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/4 w-[620px] h-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-10 md:mb-12">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.6, ease: CINEMATIC_EASE }}
            className="mb-4"
          >
            <LuxuryPill>Engineering Methodology</LuxuryPill>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 font-sans"
          >
            HOW WE BUILD.
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.16, ease: CINEMATIC_EASE }}
            className="text-base text-neutral-400 leading-relaxed font-light tracking-wide max-w-xl mx-auto"
          >
            A disciplined, four-phase engineering lifecycle transforming complex technical challenges into production-ready platforms.
          </motion.p>
        </div>

        {/* 4 Steps Timeline Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 1.0, ease: CINEMATIC_EASE }}
            className="hidden lg:block origin-left absolute top-14 left-12 right-12 h-[1px] bg-gradient-to-r from-white/10 via-white/30 to-white/10 pointer-events-none"
          />

          {steps.map((step, idx) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 28, scale: 0.96 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={VIEWPORT_BIDIRECTIONAL}
                transition={{ duration: 0.65, delay: idx * 0.1, ease: CINEMATIC_EASE }}
                className="group relative flex flex-col p-6 rounded-3xl bg-[#070709]/95 border border-white/10 hover:border-white/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(0,0,0,0.8)]"
              >
                {/* Step Number Top Badge & Icon */}
                <div className="flex items-center justify-between mb-6">
                  <span className="text-2xl font-bold font-mono text-neutral-400 group-hover:text-white transition-colors">
                    {step.number}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-white/10 flex items-center justify-center group-hover:border-white/30 transition-colors">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                </div>

                {/* Step Title & Subtitle */}
                <h3 className="text-lg font-semibold font-sans text-white mb-1 tracking-tight">
                  {step.title}
                </h3>
                <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider mb-3">
                  {step.subtitle}
                </span>

                {/* Description */}
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed font-light mb-5 flex-1">
                  {step.description}
                </p>

                {/* Bullets */}
                <div className="pt-3 border-t border-white/5 flex flex-col gap-1.5">
                  {step.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-center gap-2 text-[11px] text-neutral-400 font-mono">
                      <span className="w-1 h-1 rounded-full bg-white/40" />
                      <span>{bullet}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
