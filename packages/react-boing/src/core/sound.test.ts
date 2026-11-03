import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { chime } from './sound.ts';

interface Ramp {
  kind: string;
  value: number;
  time: number;
}

/** Records the automation calls made on one AudioParam. */
class FakeParam {
  value = 0;
  ramps: Ramp[] = [];
  /** Records a set-at-time call. */
  setValueAtTime(value: number, time: number): void {
    this.ramps.push({ kind: 'set', value, time });
  }
  /** Records a linear ramp. */
  linearRampToValueAtTime(value: number, time: number): void {
    this.ramps.push({ kind: 'linear', value, time });
  }
  /** Records an exponential ramp. */
  exponentialRampToValueAtTime(value: number, time: number): void {
    this.ramps.push({ kind: 'exp', value, time });
  }
}

/** A minimal audio node that remembers what it is connected to. */
class FakeNode {
  kind: string;
  targets: unknown[] = [];
  constructor(kind: string) {
    this.kind = kind;
  }
  /** Records a connection. */
  connect(target: unknown): void {
    this.targets.push(target);
  }
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}
class FakeFilter extends FakeNode {
  type = '';
  frequency = new FakeParam();
}
class FakeDelay extends FakeNode {
  delayTime = new FakeParam();
}
class FakeOscillator extends FakeNode {
  type = '';
  frequency = new FakeParam();
  startAt = -1;
  stopAt = -1;
  /** Records the start time. */
  start(time: number): void {
    this.startAt = time;
  }
  /** Records the stop time. */
  stop(time: number): void {
    this.stopAt = time;
  }
}

/** Stand-in AudioContext that keeps every node it creates. */
class FakeContext {
  static instances: FakeContext[] = [];
  state = 'running';
  currentTime = 2;
  destination = new FakeNode('destination');
  resumed = 0;
  gains: FakeGain[] = [];
  filters: FakeFilter[] = [];
  delays: FakeDelay[] = [];
  oscillators: FakeOscillator[] = [];
  constructor() {
    FakeContext.instances.push(this);
  }
  /** Records a resume request. */
  resume(): Promise<void> {
    this.resumed++;
    return Promise.resolve();
  }
  /** Creates a gain node. */
  createGain(): FakeGain {
    const node = new FakeGain('gain');
    this.gains.push(node);
    return node;
  }
  /** Creates a filter node. */
  createBiquadFilter(): FakeFilter {
    const node = new FakeFilter('filter');
    this.filters.push(node);
    return node;
  }
  /** Creates a delay node. */
  createDelay(): FakeDelay {
    const node = new FakeDelay('delay');
    this.delays.push(node);
    return node;
  }
  /** Creates an oscillator. */
  createOscillator(): FakeOscillator {
    const node = new FakeOscillator('osc');
    this.oscillators.push(node);
    return node;
  }
  /** Forgets every node created so far. */
  clear(): void {
    this.gains = [];
    this.filters = [];
    this.delays = [];
    this.oscillators = [];
  }
}

/** Returns the single fake context chime created. */
function context(): FakeContext {
  const ctx = FakeContext.instances[0];
  assert.ok(ctx, 'no AudioContext was created');
  return ctx;
}

describe('chime', () => {
  it('is silent and does not throw without AudioContext', () => {
    assert.equal(typeof globalThis.AudioContext, 'undefined');
    assert.doesNotThrow(() => chime('success'));
  });

  describe('with an AudioContext', () => {
    afterEach(() => {
      mock.restoreAll();
    });

    beforeEach(() => {
      (globalThis as Record<string, unknown>).AudioContext = FakeContext;
      mock.method(Math, 'random', () => 0.5);
      const ctx = FakeContext.instances[0];
      if (ctx) {
        ctx.clear();
        ctx.state = 'running';
        ctx.resumed = 0;
      }
    });

    it('plays nothing for loading', () => {
      chime('loading');
      assert.equal(FakeContext.instances[0]?.oscillators.length ?? 0, 0);
    });

    it('builds the master gain, lowpass and one faint echo', () => {
      chime('info', 0.5);
      const ctx = context();
      const [master, echo] = ctx.gains;
      const [lowpass] = ctx.filters;
      const [delay] = ctx.delays;
      assert.ok(master && echo && lowpass && delay);
      assert.equal(master.gain.value, 0.5 * 0.45);
      assert.equal(lowpass.type, 'lowpass');
      assert.equal(lowpass.frequency.value, 1300);
      assert.deepEqual(master.targets, [lowpass]);
      assert.deepEqual(lowpass.targets, [ctx.destination, delay]);
      assert.equal(delay.delayTime.value, 0.11);
      assert.deepEqual(delay.targets, [echo]);
      assert.equal(echo.gain.value, 0.1);
      assert.deepEqual(echo.targets, [ctx.destination]);
    });

    it('clamps the volume into 0..1', () => {
      chime('info', 3);
      assert.equal(context().gains[0]?.gain.value, 0.45);
      context().clear();
      chime('info', -1);
      assert.equal(context().gains[0]?.gain.value, 0);
    });

    const cues: Array<[string, Array<[number, number, number]>]> = [
      ['success', [[392, 0, 1], [523.3, 0.1, 1]]],
      ['error', [[233.1, 0, 1], [185, 0.13, 1]]],
      ['warning', [[349.2, 0, 0.8], [349.2, 0.16, 0.6]]],
      ['info', [[466.2, 0, 0.9]]],
    ];

    for (const [type, notes] of cues) {
      it(`plays the ${type} cue as two sine partials per note`, () => {
        chime(type as 'success', 1);
        const ctx = context();
        assert.equal(ctx.oscillators.length, notes.length * 2);
        notes.forEach(([freq, offset, level], n) => {
          const t = ctx.currentTime + offset;
          const partials: Array<[number, number, number]> = [
            [1, 0.6, 0.5],
            [2, 0.06, 0.15],
          ];
          partials.forEach(([mult, peak, decay], p) => {
            const osc = ctx.oscillators[n * 2 + p];
            assert.ok(osc);
            assert.equal(osc.type, 'sine');
            assert.equal(osc.frequency.value, freq * mult);
            assert.equal(osc.startAt, t);
            assert.equal(osc.stopAt, t + decay + 0.05);
            const env = osc.targets[0] as FakeGain;
            assert.deepEqual(env.targets, [ctx.gains[0]]);
            assert.deepEqual(env.gain.ramps, [
              { kind: 'set', value: 0.0001, time: t },
              { kind: 'linear', value: peak * level, time: t + 0.015 },
              { kind: 'exp', value: 0.0001, time: t + decay },
            ]);
          });
        });
      });
    }

    it('detunes each note by at most 0.4 %', (t) => {
      t.mock.method(Math, 'random', () => 1);
      chime('info');
      assert.equal(context().oscillators[0]?.frequency.value, 466.2 * 1.004);
    });

    it('reuses one context and resumes it when suspended', () => {
      context().state = 'suspended';
      chime('success');
      assert.equal(FakeContext.instances.length, 1);
      assert.equal(context().resumed, 1);
      assert.equal(context().oscillators.length, 4);
    });

    it('stays silent once the context is closed', () => {
      context().state = 'closed';
      chime('error');
      assert.equal(context().oscillators.length, 0);
    });

    it('swallows errors thrown by the audio graph', (t) => {
      t.mock.method(context(), 'createGain', () => {
        throw new Error('boom');
      });
      assert.doesNotThrow(() => chime('success'));
    });
  });
});
