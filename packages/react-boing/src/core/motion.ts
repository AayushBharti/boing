import type { SpringConfig } from './types.ts';

/** A live one-dimensional mass-spring-damper. Fields are read and written directly. */
export interface Spring {
  /** Current position. */
  value: number;
  /** Current velocity in units per second. */
  velocity: number;
  /** Rest position the spring pulls toward. */
  target: number;
  /** Spring constant. */
  stiffness: number;
  /** Friction. */
  damping: number;
  /** Moving mass. */
  mass: number;
}

/** A per-frame callback; receives dt in seconds and returns `false` to stop. */
export type FrameTask = (dt: number) => boolean | void;

/** Default physical parameters for live springs. */
const DEFAULT_CONFIG = { stiffness: 170, damping: 18, mass: 1 };
/** Fixed integration sub-step (s). */
const SUB_STEP = 1 / 240;
/** Velocity and distance under which a spring counts as resting. */
const REST_EPSILON = 0.05;
/** Longest frame delta passed to tasks (s). */
const MAX_DT = 0.1;
/** Delta used for the first frame after the loop starts (s). */
const FIRST_DT = 1 / 60;

/** Creates a spring resting at `value`; returns the mutable spring. */
export function createSpring(value: number, config: SpringConfig = {}): Spring {
  const spring: Spring = { value, velocity: 0, target: value, ...DEFAULT_CONFIG };
  retuneSpring(spring, config);
  return spring;
}

/** Merges the given physical parameters into the spring; omitted ones keep their values. Returns nothing. */
export function retuneSpring(spring: Spring, config: SpringConfig): void {
  spring.stiffness = config.stiffness ?? spring.stiffness;
  spring.damping = config.damping ?? spring.damping;
  spring.mass = config.mass ?? spring.mass;
}

/** Moves the spring to its target and stops it; returns nothing. */
export function snapSpring(spring: Spring): void {
  spring.value = spring.target;
  spring.velocity = 0;
}

/** Reports whether the spring is close enough to rest to be snapped. */
function isResting(spring: Spring): boolean {
  return (
    Math.abs(spring.velocity) < REST_EPSILON &&
    Math.abs(spring.value - spring.target) < REST_EPSILON
  );
}

/**
 * Advances the spring by `dt` seconds using semi-implicit Euler sub-steps.
 * Returns `true` while it is still moving, `false` once it rests (snapped).
 */
export function stepSpring(spring: Spring, dt: number): boolean {
  for (let covered = 0; covered < dt; covered += SUB_STEP) {
    const force = -spring.stiffness * (spring.value - spring.target) - spring.damping * spring.velocity;
    spring.velocity += (force / spring.mass) * SUB_STEP;
    spring.value += spring.velocity * SUB_STEP;
  }
  if (isResting(spring)) {
    snapSpring(spring);
    return false;
  }
  return true;
}

/** Tasks driven by the shared animation frame loop. */
const tasks = new Set<FrameTask>();
/** Whether a frame is currently requested. */
let running = false;
/** Timestamp of the previous frame, or `null` before the first one. */
let lastTime: number | null = null;

/** Runs one frame of every task and schedules the next one if needed; returns nothing. */
function runFrame(time: number): void {
  const dt = lastTime === null ? FIRST_DT : Math.min(MAX_DT, Math.max(0, (time - lastTime) / 1000));
  lastTime = time;
  for (const task of [...tasks]) {
    if (task(dt) === false) {
      tasks.delete(task);
    }
  }
  if (tasks.size > 0) {
    requestAnimationFrame(runFrame);
    return;
  }
  running = false;
  lastTime = null;
}

/**
 * Adds a task to the shared frame loop and starts the loop if idle. Adding the
 * same function twice does nothing. Without `requestAnimationFrame` the task
 * is kept but never run. Returns nothing.
 */
export function addFrameTask(task: FrameTask): void {
  tasks.add(task);
  if (running || typeof requestAnimationFrame !== 'function') {
    return;
  }
  running = true;
  requestAnimationFrame(runFrame);
}

/** Removes a task from the shared frame loop; returns nothing. */
export function removeFrameTask(task: FrameTask): void {
  tasks.delete(task);
}
