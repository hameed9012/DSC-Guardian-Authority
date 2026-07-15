# DeadScope Corporation — Website Reskin (Phase 1)

**Date:** 2026-07-15
**Scope:** Phase 1 of a larger platform (website → login/portal → Discord bot). This spec covers ONLY the public website reskin.

## Hard constraint
Do **not** change the template's structure, section order, layout, or animations (marquees, line-reveals, hover-lifts, char-in, the Three.js ASCII scene). Only change: **copy**, **color tokens**, and **images/video**.

## Stack (unchanged)
Next.js 16 (App Router), React 19, Tailwind v4, shadcn/ui, react-three-fiber + three, geist/instrument fonts. Single scrolling landing page: `app/page.tsx` → 13 `components/landing/*` sections.

## Color — "Scope Amber"
Rewrite `:root` tokens in `app/globals.css`:
- Background: warm near-black (amber-tinted hue instead of blue `260`).
- Foreground: warm off-white.
- Accent/primary highlight: amber ≈ `#f59e0b` (oklch).
- Replace the rainbow `.word-gradient` keyframe colors with an amber-range gradient.
- Keep all `@theme inline` wiring, radii, and utility animations intact.

## Copy per section (voice: corporate-security surface, cold, faintly threatening — matches the changelog voice)
- **navigation:** Services · Divisions · Pricing · About · Portal
- **hero:** "Eyes on. Always." + primary CTA "Request Protection" (→ Google Form placeholder `#`)
- **features → Our Services:** Private Security · Investigation · Supply Protection · Financial Services
- **how-it-works → How We Operate:** Request → Assessment → Deployment → Sign-off
- **infrastructure → Divisions & Capabilities:** SEU division, field medics, technicians, armored fleet
- **metrics:** contracts fulfilled, assets protected, response time (placeholder RP numbers)
- **integrations:** "Operating inside PARP™" presence strip (kept, re-captioned)
- **security → Discretion:** confidentiality / off-the-record pitch
- **developers → Join DeadScope:** recruitment perks + "Apply" (Google Form placeholder)
- **testimonials → Client Word:** RP client quote placeholders
- **pricing → Protection Tiers:** 3 tiers shown (Level 1 suits+pistols / Level 2 outfits+rifles / Level 3 outfits+technicians+armored). Prices = `$—` placeholders. Note "Levels 4–5 on request."
- **cta:** "Request Protection" band
- **footer:** links, PARP™ credit, "Personnel Portal — authorized access only"

## Assets
- Logo → DSC crosshair (black + white variants) into `public/`. User supplies files "soon"; use text/placeholder until then.
- All template photos (whale, shield, audit, etc.) → keep as placeholders now. Produce a **shot list** at the end for the user to capture in-game.

## Deferred (later phases)
Working callsign login, real prices, real images, founder/About page, the DeadScope Discord bot + shared DB.

## Done = 
Site builds, dev server runs, fully reskinned copy + Scope Amber, verified in browser. Login left as a styled non-functional "authorized access only" placeholder.
