# ALOKA AI — PRIORITISED NEXT IMPROVEMENTS ROADMAP

**Document Purpose:** Prioritized recommendations for the next development phase of the ALOKA AI 3D marketing website.  
**Execution Rule:** These improvements are documented for user review and approval prior to implementation.

---

## Priority 1: High-Impact Performance & Loading Optimizations

### 1.1 Dynamic Client-Side Code Splitting for 3D Scenes
- **Current State:** `Brain3DCanvas.tsx` and `Cube3DCanvas.tsx` are imported directly in their respective section components.
- **Proposed Improvement:** Wrap both with `next/dynamic` (`ssr: false`) alongside a lightweight SVG skeleton loader (matching `Hero3DCanvas.tsx`).
- **Benefit:** Reduces initial JavaScript parse time on slower mobile connections and isolates WebGL initialization completely to the client.

### 1.2 Self-Hosted Local Web Typography (Geist or Inter Variable)
- **Current State:** The website falls back to system sans-serif (`-apple-system, BlinkMacSystemFont, Segoe UI, Roboto`) to support offline environments without Google Font downloads.
- **Proposed Improvement:** Download self-hosted WOFF2 font files for `Geist` or `Inter` into `public/fonts/` and configure `@font-face` in `globals.css`.
- **Benefit:** Guarantees 100% typography consistency across Linux, Windows, macOS, Android, and iOS devices with zero external network requests.

### 1.3 Unused Dependency Housekeeping (`gsap`)
- **Current State:** `gsap` is listed in `package.json` dependencies but is unused (all animations rely on Framer Motion and Three.js).
- **Proposed Improvement:** Run `npm uninstall gsap` to trim the node modules payload.
- **Benefit:** Keeps dependencies minimal and auditable.

---

## Priority 2: Visual Polish & Spatial Micro-Interactions

### 2.1 WebGL Context Recovery Notification
- **Current State:** If the client GPU crashes or resets, Three.js canvases gracefully stop, but do not show an interactive "Restore 3D View" button.
- **Proposed Improvement:** Add a `webglcontextlost` event listener that displays a subtle "Reload 3D" pill in case of GPU reset.
- **Benefit:** Enhanced resilience for older mobile hardware.

### 2.2 Soundwave Audio Haptics (Frontend Simulated Sound)
- **Current State:** The Voice Pod in the Experience demo animates visually when tapped.
- **Proposed Improvement:** Optional subtle acoustic click/tone using the Web Audio API synthesizer (no external audio files needed) when toggling the microphone.
- **Benefit:** Multi-sensory luxury feel.

### 2.3 Interactive 3D Cube Exploded View on Hover
- **Current State:** The 3D isometric glass cube hovers and rotates smoothly.
- **Proposed Improvement:** On hovering the 3D canvas, subtly expand the layered plinths outward along the Y-axis to simulate an "exploded view" of the architecture.
- **Benefit:** Engages tech-savvy visitors with interactive spatial discovery.

---

## Priority 3: SEO, Social Sharing & Analytics Preparation

### 3.1 OpenGraph Social Share Card (`public/og-image.png`)
- **Current State:** `layout.tsx` defines OpenGraph title and description, but references a placeholder image.
- **Proposed Improvement:** Create a bespoke 1200x630px high-contrast monochrome social share image featuring the 3D orb and "INTELLIGENCE BEYOND LIMITS." headline.
- **Benefit:** Rich link previews when shared on Twitter/X, LinkedIn, Discord, and Slack.

### 3.2 JSON-LD Structured Data Schema
- **Current State:** Metadata is standard HTML tags.
- **Proposed Improvement:** Embed a `SoftwareApplication` / `Organization` JSON-LD schema in `layout.tsx`.
- **Benefit:** Enhances Google Search rich snippet rankings and brand knowledge graph indexing.

