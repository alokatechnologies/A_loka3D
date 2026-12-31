import React from "react";
import { Navbar } from "@/components/navigation/Navbar";
import { HeroSection } from "@/sections/HeroSection";
import { IntroSection } from "@/sections/IntroSection";
import { ProductsSection } from "@/sections/ProductsSection";
import { CapabilitiesSection } from "@/sections/CapabilitiesSection";
import { ExperienceSection } from "@/sections/ExperienceSection";
import { HowItWorksSection } from "@/sections/HowItWorksSection";
import { TechnologySection } from "@/sections/TechnologySection";
import { FAQSection } from "@/sections/FAQSection";
import { CTASection } from "@/sections/CTASection";
import { Footer } from "@/components/footer/Footer";
import { SectionGalaxy } from "@/components/ui/Galaxy/SectionGalaxy";
import { ParticleJourneyLoader } from "@/components/3d/ParticleJourneyLoader";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-[#050505] text-white selection:bg-white/20 selection:text-white overflow-x-hidden">
      {/* 00. Seamless Continuous 3D Galaxy Cosmic Background */}
      <div className="fixed inset-0 w-full h-full z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <SectionGalaxy />
      </div>

      {/* 00b. Unified Continuous 3D Particle A -> Scroll Journey Stream */}
      <ParticleJourneyLoader />

      {/* 01. NAVIGATION */}
      <Navbar />

      <main className="relative flex flex-col">
        {/* 02. SECTION 1 — HERO */}
        <HeroSection />

        {/* 03a. SECTION 2 — INTRODUCTION (ABOUT ALOKA) */}
        <IntroSection />

        {/* 03b. SECTION 2B — OUR PRODUCTS (SUPABASE REALTIME) */}
        <ProductsSection />

        {/* 04. SECTION 3 — AI CAPABILITIES (POWERFUL FEATURES) */}
        <CapabilitiesSection />

        {/* 05. SECTION 4 — EXPERIENCE ALOKA (INTERACTIVE DEMO) */}
        <ExperienceSection />

        {/* 06. SECTION 5 — HOW IT WORKS (CONNECT, INTERACT, AUTOMATE, EXPERIENCE) */}
        <HowItWorksSection />

        {/* 07. SECTION 6 — TECHNOLOGY */}
        <TechnologySection />

        {/* 08. SECTION 7 — FAQ */}
        <FAQSection />

        {/* 09. SECTION 8 — FINAL CTA */}
        <CTASection />
      </main>

      {/* 10. SECTION 9 — FOOTER */}
      <Footer />
    </div>
  );
}
