import type { SpringConfig } from './types.ts';

/** Default spring: a lively settle with a small overshoot. */
const DEFAULTS = { stiffness: 170, damping: 18, mass: 1 };
/** Sampling step used to find the settle time (s). */
const SCAN_STEP = 1 / 120;
/** Longest time scanned for the settle point (s). */
const SCAN_LIMIT = 5;
/** Distance from the target that still counts as moving. */
const SETTLE_EPSILON = 0.001;
/** Shortest duration ever reported (s). */
const MIN_SETTLE = 0.05;

/**
 * Builds the closed-form position of a spring released at rest from 0
 * toward 1; returns a function from time (s) to position.
 */
function springCurve(stiffness: number, damping: number, mass: number): (t: number) => number {
  const omega = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));

  if (zeta < 1) {
    const omegaD = omega * Math.sqrt(1 - zeta * zeta);
    const ratio = (zeta * omega) / omegaD;
    return (t) =>
      1 - Math.exp(-zeta * omega * t) * (Math.cos(omegaD * t) + ratio * Math.sin(omegaD * t));
  }

  if (zeta === 1) {
    return (t) => 1 - Math.exp(-omega * t) * (1 + omega * t);
  }

  const root = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega * (zeta - root);
  const r2 = -omega * (zeta + root);
  return (t) => 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
}

/** Scans the curve for the moment it stays within tolerance; returns seconds. */
function settleTime(curve: (t: number) => number): number {
  let last = -1;
  for (let t = 0; t <= SCAN_LIMIT; t += SCAN_STEP) {
    if (Math.abs(1 - curve(t)) > SETTLE_EPSILON) {
      last = t;
    }
  }
  const settle = last < 0 ? 0 : last + SCAN_STEP;
  return Math.max(MIN_SETTLE, settle);
}

/**
 * Converts a damped spring into a CSS `linear()` easing that moves 0 → 1.
 * Returns `{ easing, duration }` with the duration in whole milliseconds.
 */
export function springEasing(config: SpringConfig = {}): { easing: string; duration: number } {
  const stiffness = config.stiffness ?? DEFAULTS.stiffness;
  const damping = config.damping ?? DEFAULTS.damping;
  const mass = config.mass ?? DEFAULTS.mass;
  const curve = springCurve(stiffness, damping, mass);
  const settle = settleTime(curve);
  const steps = Math.max(2, Math.ceil(settle * 60));

  const values: number[] = [];
  for (let i = 0; i <= steps; i++) {
    values.push(Math.round(curve((i / steps) * settle) * 10000) / 10000);
  }
  values[steps] = 1;

  return { easing: `linear(${values.join(',')})`, duration: Math.round(settle * 1000) };
}
