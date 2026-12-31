"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Mail, Clock, Send, CheckCircle2 } from "lucide-react";
import { AlokaLogo } from "@/components/ui/AlokaLogo";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";

export function CTASection() {
  const [copied, setCopied] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const corporateEmail = "contact@aloka.technology";

  useEffect(() => {
    if (prefersReducedMotion || !sectionRef.current || !gridRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        gridRef.current,
        { y: 24 },
        {
          y: -14,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top bottom",
            end: "bottom bottom",
            scrub: 0.7,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReducedMotion]);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(corporateEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section ref={sectionRef} id="contact" className="relative pt-12 pb-14 md:pt-16 md:pb-20 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Ambient 3D Perspective Horizon Grid (Strictly Clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div ref={gridRef} className="absolute inset-x-0 bottom-0 h-[380px] overflow-hidden [perspective:800px] opacity-40">
          <div
            className="absolute inset-0 origin-bottom"
            style={{
              transform: "rotateX(72deg) translateY(40px)",
              backgroundImage: `
                linear-gradient(to right, rgba(255, 255, 255, 0.08) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255, 255, 255, 0.08) 1px, transparent 1px)
              `,
              backgroundSize: "60px 60px",
              maskImage: "linear-gradient(to top, rgba(0,0,0,1) 20%, transparent 85%)",
              WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,1) 20%, transparent 85%)",
            }}
          />
        </div>

        {/* Background ambient lighting */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[480px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.028)_0%,transparent_68%)]" />

        {/* Curved horizon light arc */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-[radial-gradient(ellipse_70%_100%_at_50%_100%,rgba(255,255,255,0.08),transparent)]" />
        <div className="absolute inset-x-12 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center flex flex-col items-center">
        {/* Luminous Brand Emblem (True Transparent White Logo) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.75, ease: CINEMATIC_EASE }}
          className="mb-8"
        >
          <AlokaLogo size={48} variant="glow" />
        </motion.div>

        {/* Main Headline */}
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
          className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white mb-5 font-sans leading-[1.08]"
        >
          CONNECT WITH <span className="font-light text-neutral-400">ALOKA.</span>
        </motion.h2>

        {/* Subheading */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.75, delay: 0.14, ease: CINEMATIC_EASE }}
          className="text-base sm:text-lg text-neutral-400 font-light tracking-wide mb-10 max-w-xl mx-auto"
        >
          Whether exploring enterprise partnership, platform licensing, or direct product deployment, our engineering group is ready.
        </motion.p>

        {/* Working Contact Channels Module */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.75, delay: 0.22, ease: CINEMATIC_EASE }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg mx-auto mb-10"
        >
          {/* Channel 1: Corporate Inquiries */}
          <div className="p-5 rounded-2xl bg-[#070709]/95 border border-white/10 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-white/10 flex items-center justify-center text-white mb-3">
              <Mail className="w-4 h-4" />
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1">
              Direct Inquiries
            </span>
            <span className="text-xs font-medium text-white break-all">
              contact@aloka.technology
            </span>
          </div>

          {/* Channel 2: Response SLA */}
          <div className="p-5 rounded-2xl bg-[#070709]/95 border border-white/10 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-white/10 flex items-center justify-center text-white mb-3">
              <Clock className="w-4 h-4" />
            </div>
            <span className="text-xs font-mono uppercase tracking-wider text-neutral-400 mb-1">
              Response Time
            </span>
            <span className="text-xs font-medium text-white">
              Within 24 Business Hours
            </span>
          </div>
        </motion.div>

        {/* Action Buttons: Direct Email / Copy Email */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.75, delay: 0.28, ease: CINEMATIC_EASE }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href={`mailto:${corporateEmail}?subject=ALOKA%20TECHNOLOGIES%20Inquiry`}
            className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full text-xs font-bold tracking-wider text-black bg-white hover:bg-neutral-200 shadow-[0_0_25px_rgba(255,255,255,0.25)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 uppercase"
          >
            <span>SEND EMAIL INQUIRY</span>
            <Send className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>

          <button
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-2 px-6 py-4 rounded-full text-xs font-semibold tracking-wider text-white bg-neutral-950/75 hover:bg-neutral-900/90 border border-white/15 hover:border-white/30 transition-[background-color,border-color] duration-300"
          >
            {copied ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-mono">EMAIL COPIED</span>
              </>
            ) : (
              <span className="font-mono">COPY EMAIL ADDRESS</span>
            )}
          </button>
        </motion.div>
      </div>
    </section>
  );
}
