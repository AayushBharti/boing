import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLOSE_ICON, ICONS, setIcons } from './icons.ts';

describe('icons', () => {
  it('every type starts with the same full ring from the top', () => {
    const ring = ICONS.loading[0];
    assert.ok(ring?.startsWith('M12 3'));
    assert.equal(ICONS.loading.length, 1);
    for (const type of ['success', 'error', 'warning', 'info'] as const) {
      assert.equal(ICONS[type][0], ring);
    }
  });

  it('adds the expected number of marks per type', () => {
    assert.equal(ICONS.success.length, 2);
    assert.equal(ICONS.error.length, 3);
    assert.equal(ICONS.warning.length, 3);
    assert.equal(ICONS.info.length, 3);
    assert.equal(CLOSE_ICON.length, 2);
  });

  it('setIcons replaces a type with a copy and ignores empty lists', () => {
    const mine = ['M1 1'];
    setIcons({ success: mine, error: [] });
    mine.push('M2 2');
    assert.deepEqual(ICONS.success, ['M1 1']);
    assert.equal(ICONS.error.length, 3);
  });
});
