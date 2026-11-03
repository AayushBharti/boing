import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { springEasing } from './spring.ts';
import { buildCss, getSpringSettings, getSprings, injectStyles, setSprings } from './styles.ts';

/** Minimal element used by the fake document. */
interface FakeStyle {
  tag: string;
  attrs: Record<string, string>;
  nonce?: string;
  textContent: string;
  setAttribute(name: string, value: string): void;
}

/** Builds a fake document with just what injectStyles touches; returns it and its head list. */
function fakeDocument(): { doc: Document; head: FakeStyle[] } {
  const head: FakeStyle[] = [];
  const doc = {
    head: {
      prepend: (el: FakeStyle) => head.unshift(el),
    },
    createElement: (tag: string): FakeStyle => ({
      tag,
      attrs: {},
      textContent: '',
      setAttribute(name: string, value: string) {
        this.attrs[name] = value;
      },
    }),
    querySelector: (selector: string) =>
      selector === 'style[data-toast]'
        ? (head.find((el) => el.tag === 'style' && 'data-toast' in el.attrs) ?? null)
        : null,
  };
  return { doc: doc as unknown as Document, head };
}

/** Custom properties allowed without the `boing` prefix. */
const PRIVATE_VARS = new Set(['r', 'c', 'fill', 'on', 'tp', 'ap', 'md', 'pg', 'tx', 'dx', 'dy', 'y', 's']);

describe('springs', () => {
  it('start from the enter, morph and stack defaults', () => {
    assert.deepEqual(getSpringSettings(), {
      enter: { stiffness: 320, damping: 26 },
      morph: { stiffness: 340, damping: 27 },
      stack: { stiffness: 400, damping: 36 },
    });
    const springs = getSprings();
    assert.equal(springs.enter.duration, 558);
    assert.equal(springs.morph.duration, 542);
    assert.equal(springs.stack.duration, 425);
    assert.equal(getSprings(), springs, 'results are cached');
  });

  it('setSprings retunes one spring and invalidates the cache', () => {
    const before = getSprings();
    setSprings({ stack: { stiffness: 100, damping: 20 } });
    assert.notEqual(getSprings(), before);
    assert.equal(getSprings().stack.duration, 925);
    assert.equal(getSprings().enter.duration, 558);
    assert.ok(buildCss().includes('--boing-stack-dur:925ms'));
    setSprings({ stack: { stiffness: 400, damping: 36 } });
  });
});

describe('buildCss', () => {
  const css = buildCss();

  it('only uses boing-prefixed class names', () => {
    const classes = css.match(/\.-?[a-zA-Z_][\w-]*/g) ?? [];
    assert.ok(classes.length > 10);
    for (const name of classes) {
      assert.ok(name.startsWith('.boing'), `unexpected class ${name}`);
    }
  });

  it('only uses boing-prefixed keyframes', () => {
    const names = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
    assert.ok(names.length >= 13);
    for (const name of names) {
      assert.ok(name?.startsWith('boing-'), `unexpected keyframes ${name}`);
    }
  });

  it('only uses boing-prefixed custom properties apart from the private ones', () => {
    const vars = [...css.matchAll(/--([a-zA-Z][\w-]*)/g)].map((m) => m[1] ?? '');
    for (const name of vars) {
      assert.ok(name.startsWith('boing-') || PRIVATE_VARS.has(name), `unexpected --${name}`);
    }
  });

  it('consumes the radius variable and embeds the stack and enter springs', () => {
    const { stack, enter } = getSprings();
    assert.ok(css.includes('var(--boing-radius'));
    assert.ok(css.includes(`--boing-stack:${stack.easing}`));
    assert.ok(css.includes(`--boing-stack-dur:${stack.duration}ms`));
    assert.ok(css.includes(`--boing-pop:${enter.easing}`));
    assert.ok(css.includes(`--boing-pop-dur:${enter.duration}ms`));
    assert.equal(enter.easing, springEasing({ stiffness: 320, damping: 26 }).easing);
  });

  it('has balanced braces', () => {
    assert.equal(css.split('{').length, css.split('}').length);
  });
});

describe('injectStyles', () => {
  it('prepends one style element carrying the nonce', () => {
    const { doc, head } = fakeDocument();
    injectStyles(doc, { nonce: 'abc' });
    injectStyles(doc, { nonce: 'abc' });
    assert.equal(head.length, 1);
    const [style] = head;
    assert.equal(style?.tag, 'style');
    assert.equal(style?.attrs['data-toast'], '');
    assert.equal(style?.attrs.nonce, 'abc');
    assert.equal(style?.nonce, 'abc');
    assert.equal(style?.textContent, buildCss());
  });

  it('does nothing without a document', () => {
    assert.doesNotThrow(() => injectStyles());
  });

  it('setSprings rewrites an injected sheet', () => {
    const { doc, head } = fakeDocument();
    injectStyles(doc);
    globalThis.document = doc;
    try {
      setSprings({ stack: { stiffness: 100, damping: 20 } });
      assert.ok(head[0]?.textContent.includes('--boing-stack-dur:925ms'));
    } finally {
      setSprings({ stack: { stiffness: 400, damping: 36 } });
      Reflect.deleteProperty(globalThis, 'document');
    }
  });
});
