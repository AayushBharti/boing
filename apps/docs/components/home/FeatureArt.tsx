import { springEasing } from 'react-boing/internal';
import { cn } from '@/lib/cn';
import { BASE, LOOKS } from '@/lib/looks';

/*
 * Art for the home feature rows: drawings of real toasts that act out their feature on a quiet loop (globals.css
 * `.art-*`), eased by the library's own spring. Under reduced motion every loop is off and each piece rests on its
 * most telling frame. Toast colours come from lib/looks.ts: the library's theme defaults (BASE) and the "Brand" preset.
 */

const SUCCESS = BASE.light.success;
/** The "Brand" preset's background, shown as the custom look in ThemeArt. */
const BRAND_BG = LOOKS.Brand?.colors.bg;

/** Same closed form as react-boing's springEasing: damped spring from 0 to 1, zero initial velocity. Returns position. */
function springAt(t: number, stiffness: number, damping: number): number {
  const w0 = Math.sqrt(stiffness);
  const z = damping / (2 * Math.sqrt(stiffness));
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
}

const PLOT = { w: 320, h: 160, pad: 16, seconds: 0.9 };
const STIFFNESS = 260;
const DAMPING = 17;

/** SVG path of the spring above, 0 → 1 drawn bottom → top-ish with room for the overshoot. Returns the `d` string. */
function springPath(): string {
  const { w, h, pad, seconds } = PLOT;
  const steps = 90;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * seconds;
    const x = pad + (i / steps) * (w - pad * 2);
    const y = h - pad - springAt(t, STIFFNESS, DAMPING) * (h - pad * 2) * 0.8;
    points.push(`${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}

const SPRING_PATH = springPath();

/** The plotted spring as a CSS `linear()` easing, set as `--spring` on each art root for its keyframes. */
const SPRING_STYLE = { '--spring': springEasing({ stiffness: STIFFNESS, damping: DAMPING }).easing } as React.CSSProperties;
/** y of the resting value (1.0) in the plot. */
const REST_Y = PLOT.h - PLOT.pad - (PLOT.h - PLOT.pad * 2) * 0.8;

/** Status ring icon for a static pill: a check in a filled circle, or a loading arc. Returns an svg. */
function PillIcon({ kind }: { kind: 'success' | 'loading' }) {
  if (kind === 'loading') {
    return (
      <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
        <circle cx="10" cy="10" r="7" fill="none" stroke="rgb(11 18 34 / 0.14)" strokeWidth="2" />
        <path d="M10 3a7 7 0 0 1 7 7" fill="none" stroke="rgb(11 18 34 / 0.55)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="size-5 shrink-0">
      <circle cx="10" cy="10" r="9" fill={SUCCESS} />
      <path d="M6 10.4l2.6 2.5L14 7.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One toast morphing in place on a loop: "Uploading photo…" with a spinning arc reshapes into "Photo uploaded", with
 * the update call that does it underneath. Reduced motion shows the success frame. Returns decorative art.
 */
export function MorphArt() {
  return (
    <div aria-hidden className="flex flex-col items-center gap-5" style={SPRING_STYLE}>
      <div className="art-morph relative h-11 w-[163px] overflow-hidden rounded-full bg-white text-[14px] font-medium whitespace-nowrap text-ink shadow-lift">
        <span className="art-morph-from absolute inset-y-0 left-3 flex items-center gap-2.5 opacity-0">
          <span className="art-spin flex">
            <PillIcon kind="loading" />
          </span>
          Uploading photo…
        </span>
        <span className="art-morph-to absolute inset-y-0 left-3 flex items-center gap-2.5">
          <span className="art-pop flex">
            <PillIcon kind="success" />
          </span>
          Photo uploaded
        </span>
      </div>
      <code className="art-morph-code rounded-xl bg-white/70 px-3.5 py-1.5 font-mono text-[13px] whitespace-nowrap max-sm:px-3 max-sm:text-[12px] text-ink/80 ring-1 ring-ink/[0.06] ring-inset">
        toast.update(id, {'{'} type: &apos;success&apos; {'}'})
      </code>
    </div>
  );
}

/**
 * Plot of the spring `springEasing({ stiffness: 260, damping: 17 })` bakes, with its rest line and the call. On a loop
 * the curve draws itself and a dot rides it, overshooting and settling. Reduced motion shows the full curve. Returns art.
 */
export function SpringArt() {
  const { w, h, pad } = PLOT;
  return (
    <div className="mx-auto flex max-w-[400px] flex-col items-center gap-4">
      <svg aria-hidden viewBox={`0 0 ${w} ${h}`} className="w-full">
        <line x1={pad} x2={w - pad} y1={h - pad} y2={h - pad} stroke="rgb(255 255 255 / 0.18)" />
        <line x1={pad} x2={w - pad} y1={REST_Y} y2={REST_Y} stroke="rgb(255 255 255 / 0.28)" strokeDasharray="3 5" />
        <path d={SPRING_PATH} pathLength={1} className="art-draw" fill="none" stroke="var(--color-sky)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle r="5" fill="#fff" className="drop-shadow-[0_0_8px_rgb(110_160_255/0.9)] motion-reduce:hidden">
          <animateMotion dur="3.2s" repeatCount="indefinite" path={SPRING_PATH} keyPoints="0;1;1" keyTimes="0;0.45;1" calcMode="linear" />
        </circle>
      </svg>
      <code className="max-w-full rounded-xl bg-white/[0.08] px-4 py-1.5 text-center font-mono text-[13px] max-sm:px-3 max-sm:text-[12px] text-white/85 ring-1 ring-white/12 ring-inset">
        <span className="inline-block">springEasing({'{'}</span>{' '}
        <span className="inline-block">
          stiffness: {STIFFNESS}, damping: {DAMPING} {'}'})
        </span>
      </code>
    </div>
  );
}

/** Keycap with what it does, for the accessibility art; `className` names its press animation. Returns a div. */
function Key({ keys, label, className }: { keys: string; label: string; className: string }) {
  return (
    <div className="flex items-center gap-2 text-[13px] text-ink/70">
      <kbd className={cn(className, 'inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-white px-1.5 font-sans text-[13px] font-medium text-ink shadow-[0_0_0_1px_rgb(5_10_23/0.1),0_1px_0_rgb(5_10_23/0.12)]')}>{keys}</kbd>
      {label}
    </div>
  );
}

/**
 * Keyboard story on a loop: Alt+T lands focus on the undo toast's button, Esc dismisses the toast, and it springs back.
 * Reduced motion shows the button in focus. Returns decorative art.
 */
export function AccessArt() {
  return (
    <div aria-hidden className="flex flex-col items-center gap-6" style={SPRING_STYLE}>
      <div className="art-dismiss inline-flex h-11 items-center gap-2.5 rounded-full bg-white pr-1.5 pl-3 text-[14px] font-medium text-ink shadow-lift">
        <PillIcon kind="success" />
        Message deleted
        <span className="art-focus ml-2 inline-flex h-8 items-center rounded-full bg-sunk px-3.5 outline-2 outline-offset-2 outline-blue outline-solid">Undo</span>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
        <Key keys="Esc" label="Dismiss" className="art-key-esc" />
        <Key keys="Alt T" label="Focus the toast" className="art-key-focus" />
      </div>
    </div>
  );
}

const THEME_STYLE = {
  ...SPRING_STYLE,
  '--dark-bg': BASE.dark.bg,
  '--dark-fg': BASE.dark.fg,
  '--brand-bg': BRAND_BG,
} as React.CSSProperties;

/**
 * One toast cycling through the dark theme, the light theme and a custom look set with CSS variables, with the active
 * one named and the variables lit while they apply. Reduced motion shows the custom look. Returns decorative art.
 */
export function ThemeArt() {
  return (
    <div aria-hidden className="flex flex-col items-center gap-4" style={THEME_STYLE}>
      <div className="art-theme inline-flex h-11 items-center gap-2.5 rounded-[8px] pr-5 pl-3 text-[14px] font-medium text-white shadow-lift ring-1 ring-white/10" style={{ background: BRAND_BG }}>
        <PillIcon kind="success" />
        Changes saved
      </div>
      <div className="flex gap-1 text-[13px] font-medium">
        <span className="art-theme-label-dark rounded-full px-2.5 py-1 text-white/45">Dark</span>
        <span className="art-theme-label-light rounded-full px-2.5 py-1 text-white/45">Light</span>
        <span className="art-theme-label-custom rounded-full bg-white/12 px-2.5 py-1 text-white">Custom</span>
      </div>
      <code className="art-theme-code grid rounded-xl bg-white/[0.08] px-4 py-2 font-mono text-[13px] leading-relaxed text-white/85 ring-1 ring-white/12 ring-inset">
        <span>--boing-bg: {BRAND_BG};</span>
        <span>--boing-radius: 8px;</span>
      </code>
    </div>
  );
}
