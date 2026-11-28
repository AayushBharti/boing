# Product

Boing: the website for `react-boing`, a zero-dependency React toast library. Confirmed with Aayush.

## Platform

web

## Stack

Next.js 16 App Router (all pages static), React 19, TypeScript, Tailwind CSS v4 via `@tailwindcss/postcss`, `next/font`, `next/og` for social cards. Library imported from source (`packages/react-boing`). Hosted at `https://boing.aayushbharti.in`.

## Users

React developers deciding which toast library to put in their app: frontend engineers on side projects and product teams. They arrive from GitHub, npm, search ("react toast", "react toast animation", "sonner alternative") or a shared link, usually on desktop, often with an editor open beside the browser.

## Product Purpose

Make a developer want Boing in their own app within seconds of landing, then get them from "want" to working code fast: install, `<Toaster />`, `toast()`. The site also lives under Aayush's personal domain, so it doubles as portfolio work and must show craft.

## Positioning

Feel-led. Competitors (sonner, react-hot-toast) own "simple" and "small". Boing's difference is motion you can feel: one toast that springs, squashes and morphs in place instead of stacking, driven by a real spring solver. Show that before describing it.

## Operating Context

- Home: persuade (live demos, install).
- Docs and guides: read (reference and SEO articles).
- Playground: operate (style a toast, copy CSS and code).

## Capabilities and Constraints

- Zero dependencies, no stylesheet import, React 18+, ESM and CJS.
- Toast types: success, error, warning, info, loading; promise, update in place, actions, progress, avatars, sound (optional), positions, light/dark/system themes, RTL, reduced motion.
- `springEasing({ stiffness, damping })` exported for reuse in CSS/WAAPI.
- No invented claims: no benchmarks, user counts, "fastest", or unverifiable comparisons.
- All existing routes keep their paths (SEO).

## Brand Commitments

- Name: **Boing** (package `react-boing`). Only the name is kept; logo, colours and fonts are open for replacement.
- Visual direction: sunrise-style hero and motion language in **blue**; see DESIGN.md.

## Evidence on Hand

The library itself (live toasts), its README and API, 11 guide pages, the playground. No logos, testimonials, stars or stats to show yet.

## Product Principles

- Show the motion first; the toast is the hero.
- Calm, not busy: one moment of motion per view, generous space, no decoration competing with the toasts (Aayush: "too busy" is the failure mode).
- Precise and trustworthy enough for production; playful in one place, not everywhere.
- Plain developer language, sentence case.

## Accessibility & Inclusion

WCAG 2.2 AA. Respect `prefers-reduced-motion` everywhere (no autoplay or logo motion under it). Visible keyboard focus, 24px minimum targets, readable at 200% zoom, works at 360px width.
