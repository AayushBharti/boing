import type { ToastType } from './types.ts';

/** One note of a cue: frequency (Hz), start offset (s) and level (0..1). */
type Note = readonly [frequency: number, offset: number, level: number];
/** One partial of a note: frequency multiple, peak gain and decay end (s). */
type Overtone = readonly [multiple: number, peak: number, decay: number];

/** Notes played per type; loading is intentionally silent. */
const CUES: Record<Exclude<ToastType, 'loading'>, readonly Note[]> = {
  success: [
    [392, 0, 1],
    [523.3, 0.1, 1],
  ],
  error: [
    [233.1, 0, 1],
    [185, 0.13, 1],
  ],
  warning: [
    [349.2, 0, 0.8],
    [349.2, 0.16, 0.6],
  ],
  info: [[466.2, 0, 0.9]],
};

/** The two sine partials that give each note its soft mallet tone. */
const PARTIALS: readonly Overtone[] = [
  [1, 0.6, 0.5],
  [2, 0.06, 0.15],
];

/** Overall loudness at volume 1. */
const MASTER_LEVEL = 0.45;
/** Lowpass cutoff that rounds off the tone (Hz). */
const LOWPASS_HZ = 1300;
/** Delay before the echo (s). */
const ECHO_DELAY = 0.11;
/** Loudness of the echo. */
const ECHO_LEVEL = 0.1;
/** Near-silent gain used as envelope floor (exponential ramps cannot hit 0). */
const FLOOR = 0.0001;
/** Attack time of each note (s). */
const ATTACK = 0.015;
/** Extra run time after the decay before an oscillator stops (s). */
const TAIL = 0.05;
/** Maximum random detune as a fraction of the pitch (±0.4 %). */
const DETUNE = 0.008;

/** Shared audio context, created on first use. */
let shared: AudioContext | null = null;

/** Returns the page's audio context, creating it lazily; `null` when audio is unavailable. */
function getContext(): AudioContext | null {
  if (shared) {
    return shared;
  }
  if (typeof AudioContext === 'undefined') {
    return null;
  }
  shared = new AudioContext();
  return shared;
}

/** Clamps a volume into 0..1 (non-numbers become 0); returns the clamped value. */
function clampVolume(volume: number): number {
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 0;
}

/**
 * Builds the per-call output chain: master gain → lowpass → speakers, plus one
 * faint echo of the lowpass output. Returns the master gain notes feed into.
 */
function buildOutput(ctx: AudioContext, volume: number): GainNode {
  const master = ctx.createGain();
  master.gain.value = clampVolume(volume) * MASTER_LEVEL;
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = LOWPASS_HZ;
  const delay = ctx.createDelay();
  delay.delayTime.value = ECHO_DELAY;
  const echo = ctx.createGain();
  echo.gain.value = ECHO_LEVEL;

  master.connect(lowpass);
  lowpass.connect(ctx.destination);
  lowpass.connect(delay);
  delay.connect(echo);
  echo.connect(ctx.destination);
  return master;
}

/** Schedules one note (both partials) into `output`; returns nothing. */
function playNote(ctx: AudioContext, output: GainNode, [frequency, offset, level]: Note): void {
  const t = ctx.currentTime + offset;
  const pitch = frequency * (1 + (Math.random() - 0.5) * DETUNE);
  for (const [multiple, peak, decay] of PARTIALS) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = pitch * multiple;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(FLOOR, t);
    envelope.gain.linearRampToValueAtTime(peak * level, t + ATTACK);
    envelope.gain.exponentialRampToValueAtTime(FLOOR, t + decay);
    osc.connect(envelope);
    envelope.connect(output);
    osc.start(t);
    osc.stop(t + decay + TAIL);
  }
}

/** Asks a suspended context to resume without waiting for it; returns nothing. */
function wake(ctx: AudioContext): void {
  if (ctx.state !== 'suspended') {
    return;
  }
  const pending = ctx.resume();
  if (pending && typeof pending.catch === 'function') {
    pending.catch(() => undefined);
  }
}

/**
 * Plays the short synthesized cue for a toast type at `volume` (0..1).
 * Silent for `loading`, without Web Audio, or when the context is closed.
 * Never throws. Returns nothing.
 */
export function chime(type: ToastType, volume = 0.5): void {
  if (type === 'loading') {
    return;
  }
  try {
    const ctx = getContext();
    if (!ctx || ctx.state === 'closed') {
      return;
    }
    wake(ctx);
    const output = buildOutput(ctx, volume);
    for (const note of CUES[type]) {
      playNote(ctx, output, note);
    }
  } catch {
    // Audio is decoration: a broken or blocked audio stack must never break a toast.
  }
}
