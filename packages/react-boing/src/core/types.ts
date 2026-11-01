/** The kind of toast; picks its icon, color, sound and default lifetime. */
export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

/**
 * Where a toast is in its life: `enter` while it pops in, `open` while it is
 * readable and its timer can run, `closing` while it folds back to a dot and
 * `exit` while it fades out just before removal.
 */
export type Phase = 'enter' | 'open' | 'closing' | 'exit';

/** The screen corner or edge the toasts are anchored to. */
export type Position =
  | 'top-center'
  | 'top-left'
  | 'top-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right';

/** Color scheme: follow the OS (`system`) or force one. */
export type Theme = 'system' | 'light' | 'dark';

/**
 * What a new toast does while another one is visible:
 * `replace` morphs the visible one, `list` keeps toasts that wait for the
 * user next to quick ones, `queue` makes new toasts wait their turn.
 */
export type HeldMode = 'list' | 'queue' | 'replace';

/** Accessible text used by the renderer. */
export interface ToastLabels {
  /** Name of the landmark region that holds the toasts. */
  region: string;
  /** Accessible name of the close button. */
  dismiss: string;
}

/** A button shown inside a toast. */
export interface ToastAction {
  /** Visible button text. */
  label: string;
  /**
   * Runs when the button is pressed. Returning a patch morphs the toast with
   * it (buttons are removed unless the patch adds new ones); returning
   * anything else dismisses the toast.
   */
  onClick: () => void | ToastPatch;
}

/** Extra settings accepted when a toast is shown. */
export interface ToastOptions {
  /** Caller-chosen id; later `update`/`dismiss` calls can target it. */
  id?: string;
  /** Secondary line under the title. */
  description?: string;
  /** Main button. */
  action?: ToastAction;
  /** Quieter button rendered before the main one. */
  secondary?: ToastAction;
  /** Small muted text after the title (for example a timestamp). */
  meta?: string;
  /** Image URL shown in place of the type icon. */
  image?: string;
  /** Lifetime in ms; 0 keeps the toast until it is dismissed. */
  duration?: number;
  /** Progress bar fill between 0 and 1; omitted means no bar. */
  progress?: number;
  /** Extra class name added to the pill element. */
  className?: string;
}

/**
 * Changes applied to a toast that is already showing. Omitted (`undefined`)
 * keys are left alone; `null` removes an optional field.
 */
export interface ToastPatch {
  /** New title text. */
  title?: string;
  /** New description text. */
  description?: string;
  /** New type; also re-times the toast. */
  type?: ToastType;
  /** New lifetime in ms; 0 keeps the toast until dismissed. */
  duration?: number;
  /** New progress value, or `null` to hide the bar. */
  progress?: number | null;
  /** New main button, or `null` to remove it. */
  action?: ToastAction | null;
  /** New secondary button, or `null` to remove it. */
  secondary?: ToastAction | null;
  /** New meta text, or `null` to remove it. */
  meta?: string | null;
  /** New image URL, or `null` to go back to the type icon. */
  image?: string | null;
  /** New extra class, or `null` to remove it. */
  className?: string | null;
}

/** One toast as stored in the state snapshot. */
export interface ToastItem {
  /** Stable id; the rendered element is keyed on it. */
  id: string;
  /** Current kind of toast. */
  type: ToastType;
  /** Main text. */
  title: string;
  /** Optional second line. */
  description?: string;
  /** Current lifecycle phase. */
  phase: Phase;
  /** Lifetime in ms the toast was last timed with; 0 means it stays. */
  duration: number;
  /** Main button. */
  action?: ToastAction;
  /** Secondary button. */
  secondary?: ToastAction;
  /** Muted text after the title. */
  meta?: string;
  /** Image URL replacing the icon. */
  image?: string;
  /** Progress bar fill between 0 and 1. */
  progress?: number;
  /** How many identical calls this toast stands for (shown as ×N when > 1). */
  count: number;
  /** Extra class on the pill element. */
  className?: string;
}

/** Physical parameters of a damped spring. */
export interface SpringConfig {
  /** Spring constant; higher is snappier. Default 170. */
  stiffness?: number;
  /** Friction; higher settles with less bounce. Default 18. */
  damping?: number;
  /** Moving mass; higher is slower and heavier. Default 1. */
  mass?: number;
}

/** The three named springs that drive the toast motion. */
export interface SpringSettings {
  /** Arrival of a new toast. */
  enter?: SpringConfig;
  /** Opening of the pill and size changes. */
  morph?: SpringConfig;
  /** Stack shuffles, icon swaps and folding. */
  stack?: SpringConfig;
}

/**
 * Replacement glyphs per toast type: each entry is a list of SVG path `d`
 * strings drawn as strokes on a 24 × 24 canvas.
 */
export type ToastIcons = Partial<Record<ToastType, string[]>>;

/** Snapshot of everything a renderer needs. */
export interface ToasterState {
  /** Toasts in creation order (newest last). */
  toasts: ToastItem[];
  /** Anchor of the viewport. */
  position: Position;
  /** Color scheme. */
  theme: Theme;
  /** Accessible labels. */
  labels: ToastLabels;
  /** Text for the polite live region. */
  status: string;
  /** Text for the assertive live region. */
  alert: string;
}

/** Messages used by `toast.promise` for each stage of a promise. */
export interface PromiseMessages<T> {
  /** Title while the promise is pending. */
  loading: string;
  /** Title (or title builder) once it fulfils. */
  success: string | ((value: T) => string);
  /** Title (or title builder) once it rejects. */
  error: string | ((error: unknown) => string);
}

/** Store-wide settings accepted by `configure`. */
export interface ConfigureOptions {
  /** Anchor of the viewport. */
  position?: Position;
  /** Color scheme. */
  theme?: Theme;
  /** Label overrides, merged key by key. */
  labels?: Partial<ToastLabels>;
  /** `true` plays the built-in chime, a function is called per announced type. */
  sound?: boolean | ((type: ToastType) => void);
  /** Chime volume between 0 and 1. */
  volume?: number;
  /** Spring retuning, merged into the current settings. */
  springs?: SpringSettings;
  /** Icon replacements per type. */
  icons?: ToastIcons;
  /** How new toasts treat a visible one. */
  held?: HeldMode;
}
