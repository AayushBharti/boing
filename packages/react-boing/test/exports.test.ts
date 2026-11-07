import { describe, expect, it } from 'vitest';
import * as internal from '../src/internal.ts';
import * as pub from '../src/index.ts';

describe('public entry', () => {
  it('exports exactly Toaster, chime, springEasing and toast', () => {
    expect(Object.keys(pub).sort()).toEqual(['Toaster', 'chime', 'springEasing', 'toast']);
  });

  it('keeps the internals private', () => {
    for (const name of ['mountToaster', 'bindToast', 'createToaster', 'injectStyles', 'onToastKey']) {
      expect(name in pub).toBe(false);
    }
  });
});

describe('internal entry', () => {
  it('re-exports the core building blocks', () => {
    for (const name of [
      'toast',
      'createToaster',
      'TIMING',
      'springEasing',
      'injectStyles',
      'buildCss',
      'setSprings',
      'getSprings',
      'bindToast',
      'mountToaster',
      'onToastKey',
      'chime',
      'ICONS',
    ]) {
      expect(name in internal, name).toBe(true);
    }
  });
});
