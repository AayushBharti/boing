import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  addFrameTask,
  createSpring,
  removeFrameTask,
  retuneSpring,
  snapSpring,
  stepSpring,
} from './motion.ts';

describe('spring simulation', () => {
  it('starts at rest with the default config', () => {
    const s = createSpring(10);
    assert.deepEqual(
      { value: s.value, velocity: s.velocity, target: s.target },
      { value: 10, velocity: 0, target: 10 },
    );
    assert.deepEqual(
      { stiffness: s.stiffness, damping: s.damping, mass: s.mass },
      { stiffness: 170, damping: 18, mass: 1 },
    );
    assert.equal(stepSpring(s, 1 / 60), false);
  });

  it('moves toward a new target and snaps once it rests', () => {
    const s = createSpring(0);
    s.target = 100;
    assert.equal(stepSpring(s, 1 / 60), true);
    assert.ok(s.value > 0 && s.velocity > 0);
    let frames = 0;
    while (stepSpring(s, 1 / 60)) {
      frames++;
      assert.ok(frames < 1000, 'spring never settled');
    }
    assert.equal(s.value, 100);
    assert.equal(s.velocity, 0);
  });

  it('keeps its velocity when retargeted mid-flight', () => {
    const s = createSpring(0);
    s.target = 100;
    stepSpring(s, 0.05);
    const velocity = s.velocity;
    s.target = 0;
    assert.equal(s.velocity, velocity);
  });

  it('can be retuned while moving', () => {
    const s = createSpring(0, { stiffness: 320, damping: 26 });
    s.target = 1;
    stepSpring(s, 0.02);
    retuneSpring(s, { stiffness: 380, damping: 36 });
    assert.deepEqual([s.stiffness, s.damping, s.mass], [380, 36, 1]);
  });

  it('a retune keeps the fields it does not mention (A3)', () => {
    const s = createSpring(0, { stiffness: 320, damping: 26, mass: 2 });
    retuneSpring(s, { damping: 40 });
    assert.deepEqual([s.stiffness, s.damping, s.mass], [320, 40, 2]);
  });

  it('snap jumps to the target with no velocity', () => {
    const s = createSpring(5);
    s.target = 50;
    s.velocity = 300;
    snapSpring(s);
    assert.deepEqual([s.value, s.velocity], [50, 0]);
  });
});

describe('shared frame loop', () => {
  let queued: Array<(time: number) => void> = [];
  let requests = 0;

  /** Runs the pending animation frame at the given timestamp; returns nothing. */
  function frame(time: number): void {
    const callbacks = queued;
    queued = [];
    for (const cb of callbacks) {
      cb(time);
    }
  }

  beforeEach(() => {
    queued = [];
    requests = 0;
    globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
      requests++;
      queued.push(cb);
      return requests;
    };
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'requestAnimationFrame');
  });

  it('drives every task from one frame request and drops tasks that return false', () => {
    const seen: number[] = [];
    let runs = 0;
    const a = (dt: number) => {
      seen.push(dt);
      return true;
    };
    const b = () => {
      runs++;
      return runs < 2;
    };
    addFrameTask(a);
    addFrameTask(b);
    addFrameTask(a);
    assert.equal(requests, 1);
    frame(1000);
    frame(1050);
    frame(1500);
    assert.equal(runs, 2);
    assert.equal(seen.length, 3);
    assert.equal(seen[1], 0.05);
    assert.equal(seen[2], 0.1, 'dt is capped at 0.1 s');
    removeFrameTask(a);
    frame(1516);
    assert.equal(queued.length, 0, 'loop stops when no task remains');
  });

  it('restarts the loop when a task is added after it stopped', () => {
    addFrameTask(() => false);
    frame(10);
    assert.equal(queued.length, 0);
    addFrameTask(() => false);
    assert.equal(queued.length, 1);
    frame(20);
  });
});
