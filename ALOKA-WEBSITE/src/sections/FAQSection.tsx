"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";

interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FAQ[] = [
  {
    id: "faq-1",
    category: "General",
    question: "What is ALOKA TECHNOLOGIES?",
    answer: "ALOKA TECHNOLOGIES is a parent technology innovation group and software engineering company. We engineer proprietary digital platforms, autonomous software systems, and specialized security solutions such as MuleShield.",
  },
  {
    id: "faq-2",
    category: "Products",
    question: "What products are currently developed by ALOKA TECHNOLOGIES?",
    answer: "Our portfolio spans proprietary platforms including MuleShield (our cybersecurity and fraud mitigation suite) as well as autonomous software platforms and spatial 3D web systems. All published platforms are managed directly through our verified product ecosystem.",
  },
  {
    id: "faq-3",
    category: "Security",
    question: "How does ALOKA ensure security and data isolation for enterprise clients?",
    answer: "We adhere strictly to zero-trust principles. Every product operates within isolated tenant sandboxes with end-to-end encryption for all data at rest and in transit. We perform continuous vulnerability testing and automated policy audits.",
  },
  {
    id: "faq-4",
    category: "Enterprise",
    question: "How can organizations partner with or deploy ALOKA platforms?",
    answer: "Organizations can engage with our engineering team for direct platform licensing, enterprise integrations, or custom architectural deployments. Contact our team directly through our inquiry channels below.",
  },
  {
    id: "faq-5",
    category: "Technology",
    question: "What technology stack powers ALOKA TECHNOLOGIES' applications?",
    answer: "Our systems are built on high-concurrency microservices, modern edge runtimes (Next.js, Node.js), distributed relational datastores (Supabase/PostgreSQL), and GPU-accelerated spatial computing engines (Three.js/WebGL).",
  },
];

export function FAQSection() {
  const [openId, setOpenId] = useState<string | null>("faq-1");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const categories = ["All", "General", "Products", "Security", "Enterprise", "Technology"];

  const filteredFaqs =
    selectedCategory === "All"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === selectedCategory);

  const toggleFaq = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <section id="faq" className="relative pt-10 pb-10 md:pt-14 md:pb-14 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Background ambient lighting (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/3 w-[620px] h-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center mb-10 md:mb-12">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.6, ease: CINEMATIC_EASE }}
            className="mb-4"
          >
            <LuxuryPill>Inquiries & Answers</LuxuryPill>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.08, ease: CINEMATIC_EASE }}
            className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 font-sans"
          >
            FREQUENTLY ASKED QUESTIONS.
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.75, delay: 0.16, ease: CINEMATIC_EASE }}
            className="text-base text-neutral-400 leading-relaxed font-light tracking-wide"
          >
            Essential information regarding ALOKA TECHNOLOGIES, our product ecosystem, and enterprise architecture.
          </motion.p>
        </div>

        {/* Category Filter Pills */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_BIDIRECTIONAL}
          transition={{ duration: 0.6, delay: 0.1, ease: CINEMATIC_EASE }}
          className="flex flex-wrap items-center justify-center gap-2 mb-10"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`luxury-pill luxury-pill-filter px-4 py-2 text-[11px] font-sans font-medium uppercase tracking-[0.16em] ${selectedCategory === cat
                ? "luxury-pill-active font-semibold"
                : "text-neutral-200 hover:text-white"
                }`}
            >
              {cat}
            </button>
          ))}
        </motion.div>

        {/* Accordion List */}
        <div className="flex flex-col gap-3.5">
          {filteredFaqs.map((faq, idx) => {
            const isOpen = openId === faq.id;

            return (
              <motion.div
                key={faq.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_BIDIRECTIONAL}
                transition={{ duration: 0.55, delay: idx * 0.05, ease: CINEMATIC_EASE }}
                className="rounded-2xl bg-neutral-950/80 border border-white/10 hover:border-white/20 transition-all duration-300 overflow-hidden"
              >
                <button
                  onClick={() => toggleFaq(faq.id)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="text-base sm:text-lg font-sans font-medium text-white">
                    {faq.question}
                  </span>
                  <div
                    className={`shrink-0 w-8 h-8 rounded-full bg-neutral-900 border border-white/10 flex items-center justify-center text-white transition-transform duration-300 ${isOpen ? "rotate-180 bg-white text-black" : ""
                      }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-6 pt-1 text-xs sm:text-sm text-neutral-400 leading-relaxed font-light border-t border-white/5">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
