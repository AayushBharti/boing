# Boing design system

Purpose: the one visual system for every page of the Boing site (home, docs, playground, guides). Agents building UI read this first, then `PRODUCT.md`.

Direction (chosen by Aayush): a dusk-to-day "sunrise" layout and motion language in **blue**. A deep night-blue hero that brightens to a cool off-white page; a glowing "sun" that rises behind the headline; words that rise into place one at a time; a floating glass nav; a tilted showcase frame that flattens as you scroll; calm white cards below. All code, copy and artwork are our own.

## 1. Tokens (`app/globals.css`, Tailwind v4 `@theme`)

### Colour

| Token | Value | Use |
|---|---|---|
| `--color-ink-deep` | `#050a17` | top of hero, dark stage |
| `--color-ink-2` | `#0a1733` | hero band 2, dark feature bg |
| `--color-navy` | `#0b2f86` | hero band 3 (mid-sky) |
| `--color-blue` | `#1f5bff` | brand blue, hero band 4, primary accents |
| `--color-blue-hot` | `#3d7bff` | hero band 5, glows, focus-visible fill accents |
| `--color-sky` | `#b7cdff` | hero band 6 (near horizon) |
| `--color-paper` | `#f3f6fb` | page background (cool, never cream) |
| `--color-sunk` | `#e9eef6` | tab rails, inline code bg, pressed rows |
| `--color-ink` | `#0b1222` | body text, dark buttons |
| `--color-ink-hover` | `#1b2a4a` | dark button hover |
| `--color-text-2` | `rgb(11 18 34 / 0.62)` | secondary text (check AA on paper: must stay ≥ 4.5:1) |
| `--color-line` | `rgb(5 10 23 / 0.08)` | hairlines |
| `--color-paper-hover` | `#eef3fd` | white button hover on paper |
| `--color-sunk-hover` | `#e6ecf7` | white button hover on dark |
| `--color-code-bg` | `rgb(5 10 23 / 0.06)` | inline code on paper |
| `--color-on-dark` | `rgb(240 245 255)` | headings/hover text on the dark footer |
| `--color-on-dark-2` | `rgb(225 234 255 / 0.72)` | body text on the dark footer |

Shadows (blue-tinted, never grey):
- `--shadow-ring: 0 0 0 1px rgb(5 10 23 / 0.05)`
- `--shadow-card: 0 0 0 1px rgb(5 10 23 / .05), 0 1px 2px rgb(5 10 23 / .04), 0 18px 40px -28px rgb(15 45 130 / .25)`
- `--shadow-lift: 0 0 0 1px rgb(5 10 23 / .08), 0 1px 2px rgb(5 10 23 / .05), 0 24px 44px -26px rgb(15 45 130 / .34)`

Hero background (exact stops):
`linear-gradient(180deg, ink-deep 0%, ink-2 20%, navy 50%, blue 70%, blue-hot 78%, sky 90%, paper 100%)`, plus a film-grain overlay (inline SVG `feTurbulence` data URI) at `opacity .22; mix-blend-mode: overlay`.

### Type

- One family: **Google Sans Flex** via `next/font/google` (`variable: '--font-sans'`, `display: 'swap'`), fallback `ui-sans-serif, system-ui`. Mono: **Google Sans Code** (code only, `--font-gsc`).
- Body 16px/1.6, `letter-spacing: -0.01em`. Secondary 15px.
- Hero h1: `clamp(44px, 6.2vw, 84px)`, weight 600, `letter-spacing: -0.042em`, line-height 1.02, `text-wrap: balance`, colour white.
- Section h2: `clamp(32px, 3.6vw, 44px)`, weight 600, `letter-spacing: -0.03em`.
- Card h3: 24–26px, weight 500, `-0.02em`.
- Only these sizes: 13, 14, 15, 16, 18, 24, h2 clamp, h1 clamp. Sentence case. No all-caps eyebrows.

### Radius & spacing

Buttons/inputs 11px · tabs rail 13px / tab 10px · nav 16px · cards 24px (inner art 20px) · showcase frame 26px (stage 20px) · pills 999px. Gutter 24px (16px under 400px). Content max-width 1120px; reading column 680px.

### Motion

| Token | Value |
|---|---|
| `--ease-hover` | `cubic-bezier(.2,.8,.2,1)` (hover/press) |
| `--ease-out-expo` | `cubic-bezier(.16,1,.3,1)` (entrances, nav) |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` (nav tuck) |
| `--t-in` | `.14s` (hover in) |
| `--t-out` | `.2s` (hover out) |

Hover: transition only `background-color, color, box-shadow` with `--t-out`, hover duration `--t-in`. Press: `scale(.97)` over 150ms ease-out. Font weight never changes on hover or selection (colour signals state). Arrows in buttons/links nudge `translateX(3px)` on hover.

## 2. Motion choreography (exact)

All under `@media (prefers-reduced-motion: no-preference)` only. Reduced motion: no keyframes, no parallax, no smooth scroll, no tilt; everything renders in its final state.

Hero load (CSS keyframes, `animation-fill-mode: backwards`, ease `--ease-out-expo` unless noted):

| Element | Keyframe `from` | Duration | Delay |
|---|---|---|---|
| veil (dark overlay over hero) | opacity 1 → 0, ease `cubic-bezier(.25,1,.5,1)` | 1.1s | 0 |
| sun (glow disc behind headline) | `opacity .2; translate 0 38%; scale .78` | 1.4s | 0 |
| sun core | `hero-breathe`: to `opacity .86; translate 2.5% -4%; scale 1.08`, `ease-in-out`, infinite alternate | 16s | 1.4s |
| pill (small link chip above h1) | `opacity 0; translate 0 14px; scale .94` | .7s | .04s |
| each h1 word | `translate 0 112%; rotate 7deg` inside an `overflow:hidden` line mask, `transform-origin: left bottom` | .95s | .13s + i×.042s; +.05s extra at each line break |
| subhead | `opacity 0; translate 0 18px` | .8s | .43s |
| install button | same | .8s | .53s |
| secondary button | same | .8s | .60s |
| showcase | `opacity 0; translate 0 120px` (48px under 640px) | 1.2s | .5s |

Scroll-linked (one passive rAF-throttled scroll listener; progress `p = clamp(scrollY / 600, 0, 1)`):
- Showcase frame: `perspective: 1250px; perspective-origin: 50% 0` on the scene; frame `transform-origin: 50% 0`; `scale(0.84 + .16p) rotateX(26° × (1−p)) translateY(40px × (1−p))`. Flat at p=1.
- Hero glow layer: `scale(1 + .06p) translateY(37px × p)`.
- Hero content parallax (translateY = −scrollY × factor, only while hero visible): pill .24, h1 .167, subhead .111, actions .069.

Nav:
- Fixed, centred, `top: 18px`, `width: min(720px, 100% − 32px)`, height 50px, radius 16px, grid `1fr auto 1fr` (logo · links · GitHub).
- Over the dark hero: glass `rgb(5 10 23 / .38)` + `linear-gradient(rgb(255 255 255/.1),…)`, `backdrop-filter: blur(14px) saturate(140%)`, inset top highlight, links white 86%. GitHub button white.
- Over light content (`data-tone="light"`, set when the nav's bottom edge is past the hero): `rgb(255 255 255 / .74)` + `--shadow-lift`-like ring, links ink, GitHub button ink. Cross-fade the two backgrounds with `::before/::after` opacity .35s.
- Tuck: scrolling down past 120px sets `data-tucked` → `translate: 0 calc(-100% - 44px)` over .28s `--ease-in-out`; scrolling up returns over .36s `--ease-out-expo`. Never tuck while a menu is open or focus is inside the nav.
- Links: underline `::after` 1px, `scaleX(0)` → `scaleX(1)`, origin flips right→left on hover; current page keeps it.
- Under 720px: links collapse into a 36px menu button (two-line icon morphs to ×) opening a white panel (radius 16, `--shadow-lift`, fade+translateY(−6px) .12s). All targets ≥ 24px, no overflow at 360px.

Tabs (segmented control, playground): rail `--color-sunk` (on hero: `rgb(255 255 255/.5)`, no backdrop blur: it sits over the smooth sky gradient), selected tab is a white chip that **slides** between tabs (absolutely positioned indicator, transition `translate, width` .35s `--ease-out-expo`), selected tab text ink, others `--color-text-2`. Real `role="tablist"`, arrow-key navigation.

Smooth scroll: **Lenis** (`lenis` package, docs app only, never the library) with `lerp: .1`, disabled under reduced motion and on touch. Anchor links go through Lenis (`anchors: true`), which honours each target's `scroll-margin-top`; one global rule (`[id] { scroll-margin-top: var(--nav-clear) }`, `--nav-clear: 100px` in globals.css) clears the fixed nav for Lenis and native jumps alike, and sticky rails pin at the same `--nav-clear`.

Home feature art loops (`components/home/FeatureArt.tsx`, globals.css `.art-*`): each panel acts out its feature (loading toast morphs to success; the spring curve draws with a dot riding it; Alt+T focus → Esc dismiss → spring back; one toast cycling dark → light → custom with the CSS variables lit), eased by the library's own `springEasing()` passed as `--spring`. Off under reduced motion, where each rests on its most telling frame. Section reveal below the hero: none by default. At most one reveal per section (the art panel rises `opacity 0; translate 0 24px`, .8s expo) triggered once by IntersectionObserver.

## 3. Components

Shared (owned by the foundation, used everywhere):
- `components/site/SiteNav.tsx` — props `{ tone?: 'dark' | 'light' }` (`'dark'` = starts over a dark hero, flips to light on scroll; `'light'` = always light, for docs/guides/playground). Links: Docs `/docs/`, Playground `/playground/`, Guides `/react-toast/`, GitHub (REPO_URL) button with star icon (no fake count). Renders `<Logo />`.
- `components/site/SiteFooter.tsx` — logo, one-line description, link columns (Product: Docs, Playground; Guides: 4 top guides; Project: GitHub, npm), "MIT licence · Built by Aayush Bharti" (AUTHOR link). 24px targets.
- `components/brand/Logo.tsx` — keeps `<Link aria-label="Boing home" data-logo>`; new mark + wordmark "boing" (weight 600, -0.03em). Mark: a 21px rounded-square (radius 6) in `--color-blue` holding a white ball squashed onto its floor (ellipse) — the squash is the brand. Hover/mount: the ball does one spring squash using `springEasing` (keep existing behaviour), skipped under reduced motion. Must read at 16px and on dark and light.
- `app/icon.svg` — the mark alone, blue square, works on dark and light tabs.
- Hero primitives: `components/site/HeroSky.tsx` (client: gradient + grain + veil + sun + glow layer), `components/site/Hero.tsx` (server: `RiseWords`, `PillLink`, `ButtonLink`), `components/site/InstallButton.tsx` (client). `RiseWords` (splits a string into masked words with the stagger above; renders a real `<h1>` with the full text for SEO and screen readers), `InstallButton` (dark pill `rgb(5 10 23/.9)`, 1px white/12 border, `$ npm i react-boing`, 36px copy cell whose icon swaps copy→check with scale .6→1 .15s; copies to clipboard; `aria-live` "Copied").
- `components/site/Showcase.tsx` — scene + tilting frame (glass `rgb(255 255 255/.68)` radius 26, padding 6, `0 40px 90px -40px rgb(15 45 130/.5)` shadow) + stage (radius 20, bg `--color-ink-deep`, `aspect-ratio: 1200/694`).
- `components/site/Feature.tsx` — white card radius 24, padding 5, `--shadow-card`, two columns (art | text, alternate sides), min-height 320; art panel radius 20 in one of three skins: `light` (sky gradient `#c4d6ff → #dfe8ff → #f1f5ff` with faint white 1px guide lines and two concentric circles), `dark` (radial `#1f5bff` glow from bottom over `ink-2 → ink-deep`), `dawn` (`#eef3ff → #cfdcff → #a9c2ff`). Text: h3 + 15px body + optional link with arrow.
- `lib/motion.ts` — `useScrollFrame(listener)` (one shared passive, rAF-throttled scroll listener for the whole page) and `prefersReducedMotion()`.

## 4. Pages

- **Home** (Persuade): `SiteNav tone="dark"` → hero: pill chip ("Spring physics, zero dependencies" → links to `/react-toast-animation/`), h1 "Toasts that feel alive" (no full stop; keep, test depends on it), subhead (keep the tested sentence), `InstallButton` + white secondary "Read the docs →" → Showcase (TEMPORARY until a showcase video): the tilted frame (overlapping the hero by 280px) holding a light still: a mail app on a soft sky backdrop, the moment after a message is deleted, with one "Message deleted · Undo" toast. Under the buttons a quiet "Try it" row (`TryRow`): Success · Error · Promise · Undo · Progress chips fire real toasts on the page (the app toaster, `SITE_POSITION` bottom-right). No floating chrome. Then "How it feels" feature rows (5 `Feature`s, real capabilities only: morphs in place, spring you can tune with `springEasing`, accessible + reduced motion, styling with CSS variables, any corner). The first three carry a `RunCode` line (the call, plus Run, fires it on the page); the last ("Any corner of the screen") has `PositionArt`, a mini screen whose six cells move the page's real toaster and show `<Toaster position="…" />` (moves go through `lib/move-toaster.ts`: open toasts leave where they are, then the position applies and one toast opens there; never two on screen, never a toast sliding across; the playground uses the same helper), restoring `SITE_POSITION` on leaving home, a code section (`<Toaster />` + `toast()`), a closing dark CTA band reusing the hero sky inverted (small), `SiteFooter`.
- **Inner pages: docs, guides, playground**. NO sky band. `SiteNav tone="light"` (white glass pill from the start) on plain `bg-paper`, content starts ~140px from top.
  - Page head (left column, max 600px): kicker = 18px filled blue icon + label in `--color-blue` 14px/500 (e.g. "Docs", "Guide", "Playground"; one small inline SVG per section, not uppercase); h1 60px (clamp(32px,9vw,60px)) weight 600, letter-spacing -0.042em, line-height 1.03, ink, ends with a period where the title is a sentence; intro 18px/1.55 `text-text-2`, max 576px; then a row of two buttons: dark (`bg-ink`, 44px, radius 11, arrow) + light (white, ring, shadow).
  - Layout ≥1024px: content column ~810px wide starting at the left of a 1120px container, plus a right sticky rail "On this page" (13px label text-2, links 14px text-2, current link ink with a 2px `--color-blue` bar on its left, rail sticky at top 100px). Under 1024px the rail becomes a collapsible "On this page" disclosure above the content.
  - Sections: h2 32px/600 -0.032em with ~72px top spacing; prose 16.5px/1.62 ink; secondary paragraphs 18px text-2 only for intros; h3 17px/600 -0.02em; bullet lists: 22px left pad, 6px round `--color-blue` dot markers; inline code 15.5px Google Sans Code on `rgb(5 10 23/.06)` radius 6 padding 1px 5px.
  - Cards: grouped content (install methods, option groups, comparisons) sits in white cards radius 24, padding 24–26px, `--shadow-card`; 2×2 grids split by 1px `--color-line` hairlines inside one card.
  - Code blocks: `bg-ink-deep` radius 16, top bar 36px with a label in 12px white/55 (e.g. "Terminal", "app.tsx") and a "Copy" button (icon + word, white/70, hover white, aria-live "Copied"), body 13.5px/1.65 Google Sans Code, padding 16px 18px 18px, colour `rgb(235 242 255/.92)`, horizontal scroll inside the block only.
- **Docs / guides (old note, superseded by the block above)** (Read): `SiteNav tone="light"`, short sky header band (180–220px, same gradient compressed, no sun, h1 white), then a paper reading column (680px) with the toc as a sticky left rail on ≥1024px. Prose: 17px/1.7, h2 32px, code blocks `--color-ink-deep` radius 16 with a copy button, inline code `--color-sunk`. Demo buttons are white `btn-light` with ring.
- **Playground** (Operate, workbench; chosen by Aayush): `SiteNav tone="light"`, no kicker and no PageHead. A one-line head: h1 "Playground" 32px/600 -0.03em, a 15px intro, and Docs / Animation guide text links on the right. Then one white card (radius 24, `--shadow-card`, `overflow: clip`), viewport tall on `lg` (`calc(100dvh - 208px)`, 640–920px).
  - Preview pane (left, `minmax(0,1fr)`): top bar with Preview | Code tabs and a "Page" Light | Dark switch; the stage (radius 16) shows an inert "Account settings" app screen in that tone (hidden under 640px) with the real toaster on top (`--stage-toast-top:16px`); six dashed drop spots (`Stage.tsx`, mouse-only, `aria-hidden`, label shows on hover) move the toaster, the current spot is left out. The Code tab swaps the stage for the `CodeBlock` ("Your setup") in the same cell. Action bar: Show toast (dark, always opens a new toast), Promise, Dismiss, and a hint/readout. Under `lg` the pane is sticky at the top (stage 180px, 340px from 640px).
  - Inspector (right, 360px, `border-l`): "Settings" header + Reset all; its own scroll (`data-lenis-prevent`); collapsible `Group`s (13px semibold disclosure rows) of dense `Row`s (13px label, 92px column; `stacked`, `inline` variants): Toast (type, title, description), Extras (button, second button, timestamp, image, progress), Look (ready-made, theme, surface, size, corners, success icon), Colors (swatches), Toaster (position grid, auto-close, stays open, motion, sound). Sticky footer: Copy code (dark, full) + View code.
  - Edits morph the open toast through `toast.update` (never add toasts); only Show toast opens new ones. Code covers CSS, `<Toaster position>`, one `toast.configure` and the `toast.<type>()` call (`components/playground/model.ts`). Controls: `components/playground/controls.tsx`.
- **Sound:** the site plays the library's built-in tones (`SITE_SOUND` in `components/toaster.tsx`); every toast here follows a click. In the playground only new toasts and type changes sound (restyles and typing stay silent); its Sound switch turns them off.
- **Copy feedback:** every copy button (install pill, code blocks, playground Copy code) shows a real toast via `lib/copy-toast.ts`: "… copied", or "Could not copy" with how to copy by hand. The toast is the screen-reader announcement (no separate live region).

## 5. Rules

- One palette, one nav, one footer on every route. No other accent colours (status colours belong to the toasts themselves).
- Every interactive target ≥ 24×24px; focus-visible ring: 2px outline, 2px offset, neutral: `--focus-ring` is ink on paper and white on dark surfaces (`[data-hero]`, `footer`, `[data-tone=dark]`, `[data-dark-surface]`). Small controls extend their hit area with a `before:` pseudo-element (≥ 40px tall on desktop) without overlapping neighbours.
- No layout overflow at 360px. Test 1440, 768, 390.
- No invented numbers (stars, downloads, sizes, benchmarks).
- Routes, titles, canonical URLs, JSON-LD, OG and the tested strings stay as they are (`apps/docs/test/seo.test.mjs` must stay 17/17).
