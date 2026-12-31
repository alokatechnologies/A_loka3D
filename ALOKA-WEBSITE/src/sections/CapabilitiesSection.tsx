"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";
import { AnimatedCapabilitySymbol } from "@/components/capabilities/AnimatedCapabilitySymbol";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import {
  Server,
  Cpu,
  ShieldCheck,
  Box,
  Layers,
  Database,
  ArrowUpRight,
} from "lucide-react";

interface CapabilityItem {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  metric: string;
}

// Interactive 3D Card with Gyroscopic Tilt & Specular Sheen
function CapabilityCard({
  item,
  index,
  paused,
}: {
  item: CapabilityItem;
  index: number;
  paused: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current || rafRef.current !== null) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const normX = x / Math.max(1, rect.width) - 0.5;
      const normY = y / Math.max(1, rect.height) - 0.5;
      el.style.transform = `perspective(1000px) rotateX(${(-normY * 10).toFixed(2)}deg) rotateY(${(normX * 10).toFixed(2)}deg)`;
      if (sheenRef.current) {
        const gx = ((x / Math.max(1, rect.width)) * 100).toFixed(1);
        const gy = ((y / Math.max(1, rect.height)) * 100).toFixed(1);
        sheenRef.current.style.background = `radial-gradient(400px circle at ${gx}% ${gy}%, rgba(255, 255, 255, 0.08), transparent 70%)`;
      }
    });
  };

  const handleMouseLeave = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (cardRef.current) {
      cardRef.current.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
    }
    if (sheenRef.current) {
      sheenRef.current.style.background =
        "radial-gradient(400px circle at 50% 50%, rgba(255, 255, 255, 0.02), transparent 70%)";
    }
  };

  const Icon = item.icon;

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, scale: 0.95, y: 24 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={VIEWPORT_BIDIRECTIONAL}
      transition={{ duration: 0.6, delay: index * 0.07, ease: CINEMATIC_EASE }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: "perspective(1000px) rotateX(0deg) rotateY(0deg)",
        transformStyle: "preserve-3d",
      }}
      className="group relative p-7 rounded-3xl bg-[#070709]/95 border border-white/10 hover:border-white/25 transition-[border-color,box-shadow] duration-300 hover:shadow-[0_20px_45px_rgba(0,0,0,0.85)] flex flex-col justify-between overflow-hidden"
    >
      {/* Specular Radial Light Sheen */}
      <div
        ref={sheenRef}
        className="absolute inset-0 rounded-3xl pointer-events-none transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(400px circle at 50% 50%, rgba(255, 255, 255, 0.02), transparent 70%)",
        }}
      />

      {/* Top ambient highlight line */}
      <div className="absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none" />

      <div className="relative z-10" style={{ transform: "translateZ(20px)" }}>
        {/* Top Bar: Icon, 3D Micro-Visual & Badge */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-neutral-900 border border-white/10 flex items-center justify-center group-hover:border-white/35 transition-colors shadow-inner">
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <LuxuryPill variant="tag">{item.badge}</LuxuryPill>
            </div>
          </div>

          {/* Integrated 3D Animated Holographic Symbol */}
          <AnimatedCapabilitySymbol id={item.id} paused={paused} />
        </div>

        {/* Title */}
        <h3 className="text-xl font-semibold font-sans text-white mb-2.5 tracking-tight group-hover:text-silver-light transition-colors">
          {item.title}
        </h3>

        {/* Description */}
        <p className="text-xs sm:text-sm text-neutral-400 font-light leading-relaxed">
          {item.description}
        </p>
      </div>

      <div
        className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-neutral-500 text-xs relative z-10"
        style={{ transform: "translateZ(10px)" }}
      >
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 animate-pulse" />
          <span className="font-mono text-[10px] uppercase text-neutral-400 tracking-wider">
            {item.metric}
          </span>
        </div>
        <ArrowUpRight className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all text-white" />
      </div>
    </motion.div>
  );
}

export function CapabilitiesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const capabilities: CapabilityItem[] = [
    {
      id: "distributed-systems",
      title: "Distributed Systems Engineering",
      description: "Fault-tolerant, high-concurrency backend architectures designed for massive scale and sub-millisecond latency guarantees.",
      icon: Server,
      badge: "Core Architecture",
      metric: "99.999% Fault Tolerance",
    },
    {
      id: "intelligent-systems",
      title: "Autonomous Intelligent Systems",
      description: "Stateful agentic workflows, deterministic execution loops, and multimodal contextual intelligence engines.",
      icon: Cpu,
      badge: "AI Engineering",
      metric: "Deterministic Loops",
    },
    {
      id: "zero-trust-security",
      title: "Zero-Trust Security & Isolation",
      description: "Cryptographic state verification, isolated memory sandboxes, and enterprise-grade policy enforcement.",
      icon: ShieldCheck,
      badge: "Cybersecurity",
      metric: "Cryptographic Isolation",
    },
    {
      id: "spatial-computing",
      title: "Spatial & 3D Web Platforms",
      description: "GPU-accelerated WebGL and Three.js experiences engineered for performance across desktop and mobile devices.",
      icon: Box,
      badge: "Graphics & UI",
      metric: "60 FPS GPU Pipeline",
    },
    {
      id: "api-infrastructure",
      title: "Enterprise API Infrastructure",
      description: "Resilient contract-tested APIs, event-driven streaming pipelines, and low-overhead microservice meshes.",
      icon: Layers,
      badge: "Integration",
      metric: "Real-Time Streaming",
    },
    {
      id: "data-architecture",
      title: "Resilient Data Architecture",
      description: "Real-time database synchronization, transactional integrity, and scalable cloud storage systems.",
      icon: Database,
      badge: "Cloud Data",
      metric: "ACID Consistency",
    },
  ];

  return (
    <section ref={sectionRef} id="capabilities" className="relative pt-10 pb-10 md:pt-14 md:pb-14 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Background ambient lighting (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-[620px] h-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mb-10 md:mb-12">
          {/* Pill Badge */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.6, ease: CINEMATIC_EASE }}
            className="mb-4"
          >
            <LuxuryPill>Verified Capabilities</LuxuryPill>
          </motion.div>

          {/* Heading */}
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 font-sans"
          >
            CORE TECHNOLOGY PILLARS.
          </motion.h2>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.16, ease: CINEMATIC_EASE }}
            className="text-base text-neutral-400 font-light leading-relaxed max-w-xl"
          >
            Engineered with modern software primitives, precision performance, and rigorous security boundaries.
          </motion.p>
        </div>

        {/* Balanced 3-Column Cohesive Card Architecture with Integrated 3D Micro-Visuals */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {capabilities.map((item, index) => (
            <CapabilityCard key={item.id} item={item} index={index} paused={!isVisible} />
          ))}
        </div>
      </div>
    </section>
  );
}
