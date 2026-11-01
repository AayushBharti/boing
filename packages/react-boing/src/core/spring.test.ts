import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { springEasing } from './spring.ts';

/** Parses the numbers out of a CSS `linear(...)` string; returns them in order. */
function points(easing: string): number[] {
  const match = /^linear\((.*)\)$/.exec(easing);
  assert.ok(match, `not a linear() easing: ${easing}`);
  return (match[1] ?? '').split(',').map(Number);
}

describe('springEasing', () => {
  it('a bouncy spring starts at 0, overshoots and lands on 1', () => {
    const { easing, duration } = springEasing({ stiffness: 260, damping: 17 });
    const p = points(easing);
    assert.equal(p[0], 0);
    assert.equal(p.at(-1), 1);
    assert.ok(Math.max(...p) > 1);
    assert.ok(duration > 100 && duration < 5000);
  });

  it('writes points without spaces in the shortest number form', () => {
    const { easing } = springEasing();
    assert.ok(!easing.includes(' '));
    assert.ok(easing.startsWith('linear(0,0.0213,'));
    assert.ok(easing.endsWith(',1)'));
  });

  const table: Array<[object, number, number, number, number, number]> = [
    [{}, 800, 49, 0.0213, 1.0374, 1.0499],
    [{ stiffness: 320, damping: 26 }, 558, 35, 0.0373, 1.0334, 1.0358],
    [{ stiffness: 340, damping: 27 }, 542, 34, 0.0394, 1.0304, 1.0341],
    [{ stiffness: 400, damping: 36 }, 425, 27, 0.044, 0.9628, 1.0015],
    [{ stiffness: 100, damping: 20 }, 925, 57, 0.0122, 0.9449, 1],
    [{ stiffness: 100, damping: 40 }, 2608, 158, 0.0112, 0.968, 1],
    [{ stiffness: 170, damping: 18, mass: 2 }, 1383, 84, 0.0112, 0.9804, 1.1722],
  ];

  for (const [config, duration, count, second, middle, max] of table) {
    it(`matches the acceptance row for ${JSON.stringify(config)}`, () => {
      const result = springEasing(config);
      const p = points(result.easing);
      assert.equal(result.duration, duration);
      assert.equal(p.length, count);
      assert.equal(p[0], 0);
      assert.equal(p[1], second);
      assert.equal(p[Math.floor(p.length / 2)], middle);
      assert.equal(Math.max(...p), max);
      assert.equal(p.at(-1), 1);
    });
  }
});
