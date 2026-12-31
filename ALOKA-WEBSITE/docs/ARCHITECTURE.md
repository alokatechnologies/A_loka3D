# ALOKA AI — ARCHITECTURE OVERVIEW

**Brand:** ALOKA AI  
**Tagline:** INTELLIGENCE BEYOND LIMITS.  
**Framework:** Next.js 15 (App Router) + React 19 / TypeScript / Tailwind CSS  
**3D Engine:** Three.js + React Three Fiber (`@react-three/fiber`) + Drei (`@react-three/drei`)  
**Animation:** Framer Motion + GSAP ScrollTrigger  

---

## 1. Directory Structure

```
ALOKA-WEBSITE/
├── public/
│   ├── favicon.ico
│   ├── models/
│   ├── images/
│   └── icons/
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout with font definitions and metadata
│   │   ├── page.tsx           # Main single-page marketing experience
│   │   ├── globals.css        # Tailwind directives, custom glassmorphism, animations
│   │   ├── sitemap.ts         # Static sitemap generator for SEO
│   │   └── robots.ts          # SEO crawler rules
│   ├── components/
│   │   ├── navigation/        # Navbar, mobile drawer, navigation links
│   │   ├── hero/              # Hero headline, CTA buttons, badges
│   │   ├── 3d/                # Hybrid 3D AI Core (Canvas, Orb, Rings, Particles, Fallback)
│   │   ├── cards/             # Capability cards, Persona cards, Tech cards
│   │   ├── buttons/           # Premium magnetic/spring buttons
│   │   ├── footer/            # Main footer, social links, legal
│   │   └── ui/                # Accordion, Dialog, Badges, Tooltips
│   ├── sections/              # 10 Main Page Sections
│   │   ├── HeroSection.tsx
│   │   ├── IntroSection.tsx
│   │   ├── CapabilitiesSection.tsx
│   │   ├── PersonasSection.tsx
│   │   ├── ExperienceSection.tsx
│   │   ├── HowItWorksSection.tsx
│   │   ├── TechnologySection.tsx
│   │   ├── FAQSection.tsx
│   │   └── CTASection.tsx
│   ├── animations/            # GSAP ScrollTrigger helpers, Framer Motion variants
│   ├── hooks/                 # useScrollPosition, useMediaQuery, usePrefersReducedMotion
│   ├── lib/                   # Utility functions (cn, formatting)
│   ├── styles/                # Color tokens, typography, glassmorphism utilities
│   └── types/                 # TypeScript interfaces (Persona, Capability, FAQItem)
├── tests/
│   ├── unit/                  # Vitest unit tests
│   └── e2e/                   # Playwright browser test specs
├── docs/
│   ├── SKILL_UTILIZATION_PLAN.md
│   ├── DEVELOPMENT_PROGRESS.md
│   ├── ARCHITECTURE.md
│   └── TEST_REPORT.md
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.mjs
```

---

## 2. 3D Hybrid AI Core Architecture

The 3D Hero scene is engineered using a layered architecture:
1. **Dynamic Client Loader (`HybridAICoreLoader.tsx`):** Wraps the Canvas in `next/dynamic` with `ssr: false` to avoid SSR hydration bugs.
2. **WebGL Detect & Fallback (`WebGLFallback.tsx`):** If WebGL is unsupported or disabled by hardware, displays a high-end CSS/SVG animated neural orb.
3. **Core Orb (`CentralEnergyOrb.tsx`):** Custom Icosahedron / Sphere geometry with noise shaders and additive blending.
4. **Orbital Rings (`OrbitalRings.tsx`):** 3 independent rotating torus rings tilted at harmonic angles (45°, -30°, 60°) with custom material roughness.
5. **Neural Particles (`ParticleField.tsx`):** Instanced buffer geometry of 1,200 particle nodes connected by subtle depth fog.
6. **Interaction Handler (`useInteractiveRig.ts`):** Smooth lerped mouse movement that tilts the camera slightly without disorienting the user.

---

## 3. Creative Color Hierarchy

* **Canvas Background:** `#08090B` (92% of layout canvas)
* **Surface Containers:** `#111318` with 1px border `rgba(255, 255, 255, 0.08)`
* **Active Accents:**
  * Electric Azure: `#3B82F6` (Technology & Atlas)
  * Neural Violet: `#8B5CF6` (Aura & AI Core)
  * Quantum Emerald: `#10B981` (Nova & Automation)
  * Rose Coral: `#FB7185` (Elysia & Creative Intelligence)
  * Solar Amber: `#F59E0B` (Kavya & Voice Intelligence)

