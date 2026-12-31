"use client";

import React from "react";
import { motion } from "framer-motion";
import { AlokaLogo } from "@/components/ui/AlokaLogo";

export function WebGLFallback({ className = "" }: { className?: string }) {
  return (
    <div className={`relative w-full h-[320px] sm:h-[380px] flex items-center justify-center overflow-hidden pointer-events-none max-w-full ${className}`}>
      {/* Background ambient radial gradients — pure white / silver glow */}
      <div className="absolute w-[240px] h-[240px] rounded-full bg-white/[0.04] blur-[80px] animate-pulse-subtle" />
      <div className="absolute w-[180px] h-[180px] rounded-full bg-white/[0.06] blur-[60px] animate-pulse-subtle delay-1000" />

      {/* Outer orbital ring */}
      <motion.div
        className="absolute w-[260px] h-[260px] sm:w-[320px] sm:h-[320px] rounded-full border border-white/20"
        style={{ borderStyle: "dashed", borderWidth: "1.5px" }}
        animate={{ rotate: 360 }}
        transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
      />

      {/* Middle orbital ring tilted */}
      <motion.div
        className="absolute w-[220px] h-[220px] sm:w-[280px] sm:h-[280px] rounded-full border border-silver/40"
        style={{ transform: "rotateX(65deg) rotateY(25deg)" }}
        animate={{ rotateZ: -360 }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
      />

      {/* Inner orbital ring */}
      <motion.div
        className="absolute w-[170px] h-[170px] sm:w-[220px] sm:h-[220px] rounded-full border border-white/30"
        style={{ transform: "rotateX(40deg) rotateY(-35deg)" }}
        animate={{ rotateZ: 360 }}
        transition={{ duration: 22, repeat: Infinity, ease: "linear" }}
      />

      {/* Central Metallic Glass Orb */}
      <motion.div
        className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-b from-neutral-800 to-black border border-white/30 shadow-[0_0_50px_rgba(255,255,255,0.15)] flex items-center justify-center"
        animate={{ scale: [1, 1.03, 1] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-neutral-950/80 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-inner">
          {/* Official ALOKA Logo Emblem */}
          <AlokaLogo size={44} variant="glow" priority />
        </div>
      </motion.div>

      {/* Floating silver mercury nodes */}
      {[
        { x: -80, y: -70, size: "w-3 h-3" },
        { x: 90, y: -50, size: "w-2.5 h-2.5" },
        { x: -90, y: 60, size: "w-3.5 h-3.5" },
        { x: 85, y: 75, size: "w-2.5 h-2.5" },
        { x: 0, y: -110, size: "w-3 h-3" },
      ].map((node, i) => (
        <motion.div
          key={i}
          className={`absolute ${node.size} rounded-full bg-gradient-to-tr from-neutral-400 to-white shadow-[0_0_15px_rgba(255,255,255,0.4)] border border-white/50`}
          style={{ transform: `translate(${node.x}px, ${node.y}px)` }}
          animate={{
            y: [node.y - 8, node.y + 8, node.y - 8],
            opacity: [0.7, 1, 0.7],
          }}
          transition={{ duration: 3.5 + i, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
