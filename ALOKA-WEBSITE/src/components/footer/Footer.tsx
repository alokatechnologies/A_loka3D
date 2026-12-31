"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { AlokaLogo } from "@/components/ui/AlokaLogo";
import { NAV_LINKS } from "@/lib/constants";
import { CINEMATIC_EASE } from "@/animations/scrollConfig";

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const isFooterInView = useInView(footerRef, { once: false, amount: 0.01 });

  return (
    <footer ref={footerRef} className="relative z-10 pt-10 pb-12 md:pt-12 md:pb-14 bg-transparent">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={isFooterInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
        transition={{ duration: 0.7, ease: CINEMATIC_EASE }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 lg:gap-4">
          {/* Left: Brand Logo & Tagline */}
          <div className="flex items-center gap-3 shrink-0">
            <a href="#hero" className="flex items-center gap-2 group focus:outline-none" aria-label="ALOKA AI Home">
              <AlokaLogo size={28} withWordmark={true} variant="plain" />
            </a>

            <span className="hidden sm:inline text-[10.5px] xl:text-[11px] font-sans text-neutral-400 border-l border-white/10 pl-3 tracking-wider uppercase whitespace-nowrap">
              Intelligence Beyond Limits
            </span>
          </div>

          {/* Center: Navigation Links */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-center gap-x-4 xl:gap-x-6 gap-y-2 text-[10.5px] xl:text-[11px] font-mono uppercase tracking-[0.12em] text-neutral-400">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Right: Copyright & Admin Portal */}
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2.5 text-[10.5px] xl:text-[11px] font-mono text-neutral-500 shrink-0">
            <span className="whitespace-nowrap">© 2026 ALOKA TECHNOLOGIES. All rights reserved.</span>
            <span className="hidden sm:inline text-white/15" aria-hidden="true">|</span>
            <a
              href="/admin/login"
              className="text-[10.5px] xl:text-[11px] text-neutral-400 hover:text-white transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded px-1 whitespace-nowrap"
              title="Admin Portal"
            >
              Admin Portal
            </a>
          </div>
        </div>
      </motion.div>
    </footer>
  );
}
