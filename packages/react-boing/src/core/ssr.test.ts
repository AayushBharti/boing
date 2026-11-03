import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

describe('server rendering', () => {
  it('every core module imports without DOM or audio globals', async () => {
    for (const name of ['window', 'document', 'matchMedia', 'requestAnimationFrame', 'AudioContext']) {
      assert.equal(name in globalThis, false, `${name} should be absent`);
    }
    const modules = ['types', 'spring', 'motion', 'store', 'sound', 'icons', 'styles', 'bind', 'vanilla', 'index'];
    for (const name of modules) {
      await assert.doesNotReject(import(`./${name}.ts`), `importing ${name}.ts threw`);
    }
  });
});
