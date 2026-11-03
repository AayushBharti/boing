import { springEasing } from './spring.ts';
import type { SpringConfig, SpringSettings } from './types.ts';

/** A spring rendered as a CSS easing plus its duration in ms. */
export interface SpringEasing {
  easing: string;
  duration: number;
}

/** The three named springs as CSS easings. */
export interface SpringEasings {
  enter: SpringEasing;
  morph: SpringEasing;
  stack: SpringEasing;
}

/** Physical configs of the three named springs, always fully present. */
export type SpringConfigs = Record<keyof SpringEasings, SpringConfig>;

/** Current spring configs; retuned by `setSprings`. */
const settings: SpringConfigs = {
  enter: { stiffness: 320, damping: 26 },
  morph: { stiffness: 340, damping: 27 },
  stack: { stiffness: 400, damping: 36 },
};

/** Cached easings for the current settings; `null` once invalidated. */
let cache: SpringEasings | null = null;

/** Returns a copy of the current spring configs (live motion reads these at bind time). */
export function getSpringSettings(): SpringConfigs {
  return { enter: { ...settings.enter }, morph: { ...settings.morph }, stack: { ...settings.stack } };
}

/** Returns the named springs as CSS easings, computing them once per settings change. */
export function getSprings(): SpringEasings {
  if (!cache) {
    cache = {
      enter: springEasing(settings.enter),
      morph: springEasing(settings.morph),
      stack: springEasing(settings.stack),
    };
  }
  return cache;
}

/** Copies only the defined fields of a spring config; returns the cleaned config. */
function definedFields(config: SpringConfig): SpringConfig {
  const out: SpringConfig = {};
  for (const key of ['stiffness', 'damping', 'mass'] as const) {
    const value = config[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  return out;
}

/**
 * Merges the given spring configs into the current settings (field by field,
 * undefined fields ignored), clears the easing cache and refreshes an injected
 * stylesheet if one exists. Returns nothing.
 */
export function setSprings(partial: SpringSettings): void {
  for (const key of ['enter', 'morph', 'stack'] as const) {
    const config = partial[key];
    if (config) {
      settings[key] = { ...settings[key], ...definedFields(config) };
    }
  }
  cache = null;
  if (typeof document === 'undefined') {
    return;
  }
  const sheet = document.querySelector('style[data-toast]');
  if (sheet) {
    sheet.textContent = buildCss();
  }
}

/** Options for `injectStyles`. */
export interface InjectOptions {
  /** CSP nonce placed on the style element. */
  nonce?: string;
}

/**
 * Adds the stylesheet to `doc` once, as the first child of `<head>` so app
 * styles loaded later win. Does nothing without a document or when a
 * `style[data-toast]` already exists. Returns nothing.
 */
export function injectStyles(doc?: Document, opts: InjectOptions = {}): void {
  const target = doc ?? (typeof document === 'undefined' ? undefined : document);
  if (!target || target.querySelector('style[data-toast]')) {
    return;
  }
  const style = target.createElement('style');
  style.setAttribute('data-toast', '');
  if (opts.nonce) {
    style.nonce = opts.nonce;
    style.setAttribute('nonce', opts.nonce);
  }
  style.textContent = buildCss();
  target.head.prepend(style);
}

/** Wraps a light and a dark value in `light-dark()`; returns the CSS value. */
function ld(light: string, dark: string): string {
  return `light-dark(${light},${dark})`;
}

/** Returns the rules for the viewport, its variables and the live regions. */
function viewportCss(springs: SpringEasings): string {
  const { stack, enter } = springs;
  return [
    `.boing-viewport{position:fixed;inset:0;z-index:2147483647;pointer-events:none;font:500 14px/1.3 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;color-scheme:light dark;`,
    `--boing-bg:${ld('#fff', '#0c0c0d')};--boing-fg:${ld('#0f0f13', '#fafafa')};`,
    `--boing-ring:${ld('oklch(0 0 0/.08)', 'oklch(1 0 0/.1)')};`,
    `--boing-shadow:0 0 0 1px var(--boing-ring),0 4px 12px -4px ${ld('oklch(0 0 0/.14)', 'oklch(0 0 0/.45)')};`,
    `--boing-success:${ld('#12a36b', '#4ade80')};--boing-error:${ld('#e5484d', '#f87171')};`,
    `--boing-warning:${ld('#c77d00', '#fbbf24')};--boing-info:${ld('#2f7de1', '#60a5fa')};`,
    '--boing-size:44px;--boing-radius:22px;--boing-gap:8px;--boing-pad:16px;--boing-stack-offset:10px;--boing-stack-scale:.05;',
    '--boing-y0:calc(var(--boing-dir,-1)*(var(--boing-size) + var(--boing-pad) + 24px));',
    `--boing-stack:${stack.easing};--boing-stack-dur:${stack.duration}ms;`,
    `--boing-pop:${enter.easing};--boing-pop-dur:${enter.duration}ms}`,
    '.boing-viewport[data-theme=light]{color-scheme:light}',
    '.boing-viewport[data-theme=dark]{color-scheme:dark}',
    '.boing-viewport[data-position^=top]{--boing-dir:-1}',
    '.boing-viewport[data-position^=bottom]{--boing-dir:1}',
    '.boing-viewport[data-position$=center]{--boing-ox:50%;--tx:-50%}',
    '.boing-viewport[data-position$=left]{--boing-ox:0%;--tx:0px}',
    '.boing-viewport[data-position$=right]{--boing-ox:100%;--tx:0px}',
    '.boing-viewport:dir(rtl){--boing-flip:-1}',
    '.boing-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}',
  ].join('');
}

/** Returns the rules for the stacked slots that position each toast. */
function slotCss(): string {
  return [
    '.boing-slot{position:absolute;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:grab;--boing-i:0;',
    '--y:calc(var(--boing-dir,-1)*-1*var(--boing-i)*var(--boing-stack-offset));--s:calc(1 - var(--boing-i)*var(--boing-stack-scale));',
    'transform:translate(calc(var(--tx) + var(--dx,0px)),calc(var(--y) + var(--dy,0px))) scale(var(--s));',
    'transform-origin:var(--boing-ox) var(--boing-oy);z-index:calc(100 - var(--boing-i));',
    'transition:transform var(--boing-stack-dur) var(--boing-stack),opacity .25s ease-out}',
    '.boing-viewport[data-list] .boing-slot{--y:calc(var(--boing-dir,-1)*-1*var(--boing-ey,0px));--s:1}',
    '.boing-slot[data-new],.boing-slot[data-dragging]{transition:none}',
    '.boing-slot[data-dragging]{cursor:grabbing}',
    '.boing-slot[data-flung]{transition:transform .38s cubic-bezier(.2,.8,.3,1),opacity .25s ease-out;opacity:0;pointer-events:none}',
    ".boing-slot::after{content:'';position:absolute;left:0;right:0;top:calc(var(--boing-gap)/-2);bottom:calc(var(--boing-gap)/-2);z-index:-1}",
    '.boing-viewport[data-position^=top] .boing-slot{top:calc(var(--boing-pad) + env(safe-area-inset-top,0px));--boing-oy:0%}',
    '.boing-viewport[data-position^=bottom] .boing-slot{bottom:calc(var(--boing-pad) + env(safe-area-inset-bottom,0px));--boing-oy:100%}',
    '.boing-viewport[data-position$=center] .boing-slot{left:50%}',
    '.boing-viewport[data-position$=left] .boing-slot{left:var(--boing-pad)}',
    '.boing-viewport[data-position$=right] .boing-slot{right:var(--boing-pad)}',
    '.boing-slot:focus-visible{outline:none}',
    '.boing-slot:focus-visible .boing{outline:2px solid var(--on);outline-offset:-5px}',
  ].join('');
}

/** Returns the rules for the pill itself and its per-type colors. */
function pillCss(): string {
  return [
    '.boing{--c:var(--boing-fg);--fill:var(--boing-bg);--on:var(--boing-fg);--tp:0;--ap:0;--md:.55s;',
    'position:relative;box-sizing:border-box;width:var(--boing-size);height:var(--boing-size);border:1px solid transparent;',
    'border-radius:var(--r,min(var(--boing-radius),calc(var(--boing-size)/2)));overflow:hidden;',
    'color:var(--on);background:var(--fill);box-shadow:var(--boing-shadow);',
    'translate:0 var(--boing-y0);scale:var(--boing-enter-scale,.5);opacity:0;will-change:translate,scale}',
    '.boing[data-ready]{--md:.05s}',
    '.boing[data-type=success]{--c:var(--boing-success)}',
    '.boing[data-type=error]{--c:var(--boing-error)}',
    '.boing[data-type=warning]{--c:var(--boing-warning)}',
    '.boing[data-type=info]{--c:var(--boing-info)}',
    '.boing[data-settled]{will-change:auto}',
    '.boing[data-settled] .boing-body{filter:none;transform:none}',
    '.boing[data-phase=exit]{animation:boing-out .15s ease-out both}',
  ].join('');
}

/** Returns the rules for the icon, image, glyph paths and per-type gestures. */
function iconCss(): string {
  const swap = 'boing-swap var(--boing-stack-dur) var(--boing-stack) .1s both';
  const pathN = '.boing-svg path:nth-child';
  return [
    '.boing-icon{position:absolute;inset-inline-start:-1px;top:-1px;width:var(--boing-size);height:var(--boing-size);display:grid;place-items:center}',
    '.boing-badge{position:relative;width:24px;height:24px;display:grid;place-items:center}',
    `.boing-media{width:28px;height:28px;border-radius:50%;object-fit:cover;outline:1px solid ${ld('oklch(0 0 0/.1)', 'oklch(1 0 0/.1)')};outline-offset:-1px;animation:${swap}}`,
    `.boing-svg{width:22px;height:22px;fill:none;stroke:var(--c);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:stroke .3s cubic-bezier(.2,0,0,1);animation:${swap}}`,
    '.boing-svg path{stroke-dasharray:1;stroke-dashoffset:1;animation:boing-draw .5s cubic-bezier(.4,0,.2,1) .15s forwards;transform-box:fill-box;transform-origin:center}',
    '.boing-svg path:first-child{stroke-dasharray:1 1;transition:stroke-dasharray .65s cubic-bezier(.4,0,.2,1)}',
    '.boing[data-type=loading] .boing-svg path:first-child{stroke-dasharray:.28 .72}',
    `${pathN}(n+2){animation-duration:.32s;animation-delay:var(--md)}`,
    `${pathN}(3){animation-delay:calc(var(--md) + .08s)}`,
    `.boing[data-type=success] .boing-svg{animation:${swap},boing-pulse .45s var(--boing-pop) calc(var(--md) + .25s)}`,
    ".boing[data-type=success] .boing-badge::after{content:'';position:absolute;inset:1px;border-radius:50%;border:1.5px solid var(--c);opacity:0;animation:boing-ripple .7s cubic-bezier(.2,0,0,1) calc(var(--md) + .25s)}",
    `.boing[data-type=error] .boing-svg{animation:${swap},boing-shake .42s cubic-bezier(.3,0,.3,1) calc(var(--md) + .3s)}`,
    `.boing[data-type=warning] ${pathN}(2){stroke-dasharray:none;stroke-dashoffset:0;animation:boing-drop .5s var(--boing-pop) var(--md) both}`,
    `.boing[data-type=warning] ${pathN}(3){stroke-dasharray:none;stroke-dashoffset:0;animation:boing-dot .38s var(--boing-pop) calc(var(--md) + .16s) both}`,
    `.boing[data-type=info] ${pathN}(2){animation-delay:calc(var(--md) + .16s)}`,
    `.boing[data-type=info] ${pathN}(3){stroke-dasharray:none;stroke-dashoffset:0;animation:boing-dot .4s var(--boing-pop) var(--md) both}`,
  ].join('');
}

/** Returns the rules for the body, copy, text, timer, progress bar and ghost. */
function bodyCss(): string {
  return [
    '.boing-body{position:absolute;inset-inline-start:calc(var(--boing-size) - 1px);top:-1px;display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;width:max-content;',
    'max-width:calc(100vw - 2*var(--boing-pad) - var(--boing-size) + 1px);min-height:var(--boing-size);padding-inline-end:8px;',
    'opacity:calc(var(--tp)*1.5 - .25);filter:blur(calc((1 - var(--tp))*10px));transform:translateX(calc((1 - var(--tp))*-12px*var(--boing-flip,1)))}',
    '.boing-body:has(button){padding-inline-end:8px;padding-bottom:0}',
    '.boing-body[data-wrapped]{padding-bottom:10px}',
    '.boing-body[data-wrapped] .boing-copy{flex-basis:100%;max-width:none}',
    '.boing-body[data-wrapped] .boing-copy+*{margin-inline-start:auto}',
    '.boing-copy{width:max-content;max-width:min(340px,calc(100vw - 176px));padding-block:12px;padding-inline:0 6px;line-height:1.4;text-wrap:pretty;overflow-wrap:anywhere}',
    '.boing-title{font-weight:550;font-variant-numeric:tabular-nums}',
    '.boing-count,.boing-meta{margin-inline-start:6px;opacity:.7}',
    '.boing-meta{font-weight:450;font-size:12px}',
    '.boing-desc{margin-top:3px;font-size:13px;font-weight:450;opacity:.65}',
    '.boing[data-phase=open] .boing-desc{animation:boing-in-up var(--boing-pop-dur) var(--boing-pop) .1s both}',
    '.boing-timer{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--c);opacity:.45;transform-origin:left;pointer-events:none;animation:boing-timer var(--boing-life) linear forwards}',
    '.boing-viewport:dir(rtl) .boing-timer{transform-origin:right}',
    '.boing-viewport:hover .boing-timer,.boing-viewport:has(:focus-visible) .boing-timer{animation-play-state:paused}',
    '.boing-progress{position:absolute;left:0;right:0;bottom:0;height:3px;background:color-mix(in srgb,var(--on) 14%,transparent);opacity:var(--tp);pointer-events:none}',
    ".boing-progress::after{content:'';position:absolute;inset:0;background:var(--c);transform-origin:left;transform:scaleX(var(--pg,0));transition:transform .3s cubic-bezier(.2,0,0,1)}",
    '.boing-viewport:dir(rtl) .boing-progress::after{transform-origin:right}',
    '.boing-ghost{position:absolute;inset-inline-start:0;top:0;pointer-events:none}',
  ].join('');
}

/** Returns the rules for the action, secondary and close buttons. */
function buttonCss(): string {
  const both = ':is(.boing-action,.boing-close)';
  return [
    `${both}{position:relative;flex-shrink:0;margin:0;border:0;color:inherit;font:inherit;cursor:pointer;background:transparent;`,
    'opacity:calc(var(--ap)*1.3 - .15);transform:scale(calc(.85 + var(--ap)*.15));transition:background-color .15s ease-out,scale .15s ease-out}',
    '.boing-action{height:30px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:600;background:var(--on);color:var(--fill)}',
    '.boing-secondary{background:transparent;color:color-mix(in srgb,var(--on) 65%,transparent);padding:0 10px}',
    '.boing-close{width:30px;height:30px;padding:0;border-radius:50%;display:grid;place-items:center}',
    '.boing-close svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}',
    `${both}::before{content:'';position:absolute;inset:-7px -3px}`,
    `.boing[data-phase=open] ${both}{animation:boing-in-btn var(--boing-pop-dur) var(--boing-pop) .16s backwards}`,
    '.boing[data-phase=open] .boing-secondary{animation-delay:.1s}',
    '@media (hover:hover){.boing-action:hover{background:color-mix(in srgb,var(--on) 82%,var(--fill))}',
    '.boing-secondary:hover,.boing-close:hover{background:color-mix(in srgb,var(--on) 10%,transparent);color:var(--on)}}',
    `${both}:active:not(:disabled){scale:.96}`,
    `${both}:focus-visible{outline:2px solid var(--on);outline-offset:2px}`,
  ].join('');
}

/** Returns every `@keyframes` block. */
function keyframesCss(): string {
  return [
    '@keyframes boing-out{to{transform:translateY(calc(var(--boing-dir,-1)*12px)) scale(.92);opacity:0;filter:blur(4px)}}',
    '@keyframes boing-swap{from{opacity:0;scale:.25;filter:blur(4px)}}',
    '@keyframes boing-timer{to{transform:scaleX(0)}}',
    '@keyframes boing-in-btn{from{opacity:0;translate:0 8px;filter:blur(4px)}}',
    '@keyframes boing-in-up{from{opacity:0;transform:translateY(12px);filter:blur(4px)}}',
    '@keyframes boing-draw{to{stroke-dashoffset:0}}',
    '@keyframes boing-pulse{40%{transform:scale(1.14)}}',
    '@keyframes boing-ripple{from{opacity:.55;transform:scale(1)}to{opacity:0;transform:scale(1.9)}}',
    '@keyframes boing-shake{20%{translate:-2.5px}45%{translate:2.5px}70%{translate:-1.5px}to{translate:0}}',
    '@keyframes boing-drop{from{opacity:0;translate:0 -5px}}',
    '@keyframes boing-dot{from{opacity:0;scale:0}}',
    '@keyframes boing-fade{from{opacity:0}}',
    '@keyframes boing-fade-out{to{opacity:0}}',
  ].join('');
}

/** Returns the reduced-motion overrides. */
function reducedMotionCss(): string {
  return [
    '@media (prefers-reduced-motion:reduce){',
    '.boing{translate:none!important;scale:none!important;animation:boing-fade .2s ease-out both}',
    '.boing[data-phase=exit],.boing-body{filter:none!important;transform:none!important}',
    '.boing-svg,.boing-desc,.boing-media,.boing-action,.boing-close,.boing-badge::after{animation:none!important}',
    '.boing-timer{display:none}',
    '.boing-svg path{animation:none!important;stroke-dashoffset:0!important}',
    '.boing-slot{transition:opacity .25s ease-out}',
    '}',
  ].join('');
}

/** Returns the complete stylesheet, embedding the current spring easings. */
export function buildCss(): string {
  return [
    viewportCss(getSprings()),
    slotCss(),
    pillCss(),
    iconCss(),
    bodyCss(),
    buttonCss(),
    keyframesCss(),
    reducedMotionCss(),
  ].join('');
}
