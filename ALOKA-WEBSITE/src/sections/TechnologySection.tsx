"use client";

import React from "react";
import { motion } from "framer-motion";
import { Server, Lock, Activity, ShieldAlert } from "lucide-react";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";

export function TechnologySection() {
  const techCards = [
    {
      icon: Server,
      title: "Resilient Distributed Mesh",
      description: "Distributed microservices deployed across low-latency edge regions with automatic failover, load shedding, and deterministic consensus.",
    },
    {
      icon: Lock,
      title: "Zero-Trust Cryptographic Isolation",
      description: "Ephemeral compute environments, end-to-end encrypted datastores, and strict tenant isolation verified by continuous policy audits.",
    },
    {
      icon: Activity,
      title: "Real-Time Telemetry & Observability",
      description: "Sub-millisecond event streaming, distributed tracing, and automated anomaly detection providing absolute system visibility.",
    },
    {
      icon: ShieldAlert,
      title: "Active Threat Mitigation",
      description: "Continuous automated penetration checks, runtime attack surface monitoring, and proactive defense against web and cloud vulnerabilities.",
    },
  ];

  return (
    <section id="technology" className="relative pt-10 pb-10 md:pt-14 md:pb-14 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Background ambient lighting (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 right-1/4 w-[620px] h-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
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
            <LuxuryPill>Infrastructure</LuxuryPill>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 font-sans"
          >
            ENTERPRISE ARCHITECTURE.
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.16, ease: CINEMATIC_EASE }}
            className="text-base text-neutral-400 leading-relaxed font-light tracking-wide max-w-xl mx-auto"
          >
            Our core technical infrastructure is designed for high availability, zero-trust integrity, and mission-critical enterprise operations.
          </motion.p>
        </div>

        {/* 4 Architecture Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {techCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, x: idx % 2 === 0 ? -20 : 20, y: 18 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={VIEWPORT_BIDIRECTIONAL}
                transition={{ duration: 0.65, delay: idx * 0.09, ease: CINEMATIC_EASE }}
                className="group relative p-8 rounded-3xl bg-[#070709]/95 border border-white/10 hover:border-white/25 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_35px_rgba(0,0,0,0.8)]"
              >
                <div className="w-12 h-12 rounded-2xl bg-neutral-900 border border-white/10 flex items-center justify-center mb-6 group-hover:border-white/30 transition-colors">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-semibold font-sans text-white mb-2.5 tracking-tight group-hover:text-silver-light transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed font-light">
                  {card.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
