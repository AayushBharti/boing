'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { chime, type HeldMode, type Position, type ToastType, toast } from 'react-boing';
import { CodeBlock } from '@/components/site/CodeBlock';
import { CopySwapIcon } from '@/components/site/icons';
import { RAIL, RAIL_CHIP, RAIL_OPTION, rovingIndex } from '@/components/site/rail';
import { useCopy } from '@/lib/clipboard';
import { cn } from '@/lib/cn';
import { toastCopy } from '@/lib/copy-toast';
import { cancelToasterMove, isToasterMoving, moveToaster } from '@/lib/move-toaster';
import { BASE, type ColorKey, COLORS, type Colors, DEFAULT, FILL, type Look, LOOKS, type Motion, restyle } from '@/lib/looks';
import { Group, POSITIONS, PositionGrid, Row, Segmented, Slider, Switch, TextField } from './controls';
import { type Behavior, type Content, DEFAULT_BEHAVIOR, DEFAULT_CONTENT, type DurationChoice, playgroundCode, SAMPLE, toastOptions } from './model';
import { type PageTone, Stage } from './Stage';
import { useStageToaster } from './use-stage-toaster';

const SWATCHES: [ColorKey | 'on', string][] = [...COLORS, ['on', 'Text on color']];
const DEBOUNCE_MS = 120;
/** Each ready-made look with its JSON, computed once so the pressed state is a string compare per render. */
const PRESETS = Object.entries(LOOKS).map(([name, look]) => ({ name, look, json: JSON.stringify(look) }));
const DEFAULT_JSON = JSON.stringify(DEFAULT);

const TYPES = [['success', 'Success'], ['error', 'Error'], ['warning', 'Warning'], ['info', 'Info'], ['loading', 'Loading']] as const;
const DURATIONS = [['auto', 'Auto'], [3000, '3s'], [10000, '10s'], [0, 'Never']] as const;
const HELD = [['replace', 'Replace'], ['list', 'List'], ['queue', 'Queue']] as const;
const HELD_HINT: Record<HeldMode, string> = {
  replace: 'A new toast takes over one that stays open.',
  list: 'One that stays keeps its place; new ones open beside it.',
  queue: 'New toasts wait until the one that stays is closed.',
};
const VIEWS = [['preview', 'Preview'], ['code', 'Code']] as const;
type View = (typeof VIEWS)[number][0];

/** Secondary button on the preview's action bar. */
const TOOL =
  'btn-press inline-flex h-9 cursor-pointer items-center rounded-[10px] px-3 text-[13px] font-medium text-ink shadow-[0_0_0_1px_rgb(5_10_23/0.1)] transition-colors duration-(--t-out) ease-hover hover:bg-paper';

const clone = (l: Look): Look => ({ ...l, colors: { ...l.colors } });
/** Resolves after `ms` milliseconds. Returns the promise. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** The color a swatch shows: the user's pick, else the filled or theme default. Returns a hex string. */
function swatchValue(look: Look, k: ColorKey | 'on'): string {
  if (look.colors[k]) {
    return look.colors[k];
  }
  if (k === 'on') {
    return '#ffffff';
  }
  return look.filled && k in FILL ? FILL[k as keyof typeof FILL] : BASE[look.theme][k];
}

interface ViewTabsProps {
  value: View;
  onPick: (view: View) => void;
  panelId: string;
}

/** Preview / Code tabs over the stage (`role="tablist"`, roving arrow keys, sliding chip). Returns the tablist. */
function ViewTabs({ value, onPick, panelId }: ViewTabsProps) {
  const index = VIEWS.findIndex(([v]) => v === value);
  const list = useRef<HTMLDivElement>(null);

  /** Arrow/Home/End handling: activates and focuses the target tab. Returns nothing. */
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const next = rovingIndex(event.key, index, VIEWS.length - 1);
    const target = next === undefined ? undefined : VIEWS[next];
    if (!target) {
      return;
    }
    event.preventDefault();
    onPick(target[0]);
    list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next as number]?.focus();
  }

  return (
    <div ref={list} role="tablist" aria-label="View" onKeyDown={onKeyDown} className={cn(RAIL, 'grid w-[164px] auto-cols-fr grid-flow-col bg-sunk')}>
      <span aria-hidden className={cn(RAIL_CHIP, 'left-[3px] transition-[translate]')} style={{ width: 'calc((100% - 6px) / 2)', translate: `${index * 100}% 0` }} />
      {VIEWS.map(([v, text], i) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={i === index}
          aria-controls={panelId}
          tabIndex={i === index ? 0 : -1}
          onClick={() => onPick(v)}
          className={cn(RAIL_OPTION, 'min-h-7 px-2 text-[13px] text-text-2 aria-selected:text-ink')}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * Playground workbench: on the left a live preview (an app screen with the real toaster on it, six drop spots that
 * move the toaster, Preview/Code tabs and Show / Promise / Dismiss); on the right an inspector with every option in
 * collapsible groups (toast content, extras, look, colors, toaster behavior) and a Copy code button. Returns the
 * workbench element.
 */
export function Playground() {
  const ids = useId();
  const stage = useRef<HTMLDivElement>(null);
  const lookRef = useRef<Look>(clone(DEFAULT));
  const contentRef = useRef<Content>(DEFAULT_CONTENT);
  const behaviorRef = useRef<Behavior>(DEFAULT_BEHAVIOR);
  const counter = useRef({ n: 0, id: 'pg-0' });
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  /** True while an edit restyles the open toast in place without changing its type: that update stays silent. */
  const quiet = useRef(false);
  const [look, setLook] = useState<Look>(lookRef.current);
  const [content, setContent] = useState<Content>(DEFAULT_CONTENT);
  const [behavior, setBehavior] = useState<Behavior>(DEFAULT_BEHAVIOR);
  const [view, setView] = useState<View>('preview');
  const [tone, setTone] = useState<PageTone>('light');
  const [colorDrafts, setColorDrafts] = useState<Colors>({});

  useStageToaster(stage);

  /**
   * Shows the sample toast. `fresh` always opens a new toast (so held modes can be tried). Otherwise the playground's
   * toast, if still on screen, morphs in place through `toast.update` (so edits never add toasts in list or queue
   * mode); when it is gone, a new one opens. Returns nothing.
   */
  const fire = (fresh = false) => {
    if (isToasterMoving()) {
      return; // the toaster is moving; the toast that opens at the new spot already carries the latest settings
    }
    const c = contentRef.current;
    const title = c.title.trim() || SAMPLE[c.type].title;
    const o = toastOptions(c, behaviorRef.current);
    const onScreen = toast.getState().toasts.some((t) => t.phase === 'enter' || t.phase === 'open');
    if (!fresh && onScreen) {
      const before = toast.getState();
      quiet.current = before.toasts.some((t) => t.type === c.type && (t.phase === 'enter' || t.phase === 'open'));
      toast.update(counter.current.id, {
        type: c.type,
        title,
        description: o.description ?? '',
        action: o.action ?? null,
        secondary: o.secondary ?? null,
        meta: o.meta ?? null,
        image: o.image ?? null,
        progress: o.progress ?? null,
        ...(o.duration !== undefined && { duration: o.duration }),
      });
      quiet.current = false;
      if (toast.getState() !== before) {
        return;
      }
    }
    counter.current.id = `pg-${++counter.current.n}`;
    toast.show(c.type, title, { id: counter.current.id, ...o });
  };

  /**
   * The sound setting for the toaster: the built-in tone for new toasts and type changes, but silent for edits that only
   * restyle or retype the open toast (the library sounds on every text change). Returns the configure value.
   */
  const soundFor = (on: boolean) => (on ? (type: ToastType) => !quiet.current && chime(type) : false);

  /** Debounces `f` under `key` so drags, typing and color pickers update at most every 120ms. Returns nothing. */
  const later = (key: string, f: () => void) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(f, DEBOUNCE_MS);
  };

  /** Every look change goes through here: update the look, then restyle and show the toast. Returns nothing. */
  const setLookPatch = (patch: Partial<Look>) => {
    const prev = lookRef.current;
    const next: Look = { ...prev, ...patch, colors: patch.colors ?? prev.colors };
    lookRef.current = next;
    setLook(next);
    setColorDrafts({});
    if (patch.theme) {
      toast.configure({ theme: next.theme });
    }
    restyle(prev, next, () => fire());
    // a resting toast does not redraw its corners on its own, so apply the new radius to it directly
    if (patch.radius !== undefined) {
      // read every height first, then write, so the loop never forces a layout between writes
      const toasts = [...document.querySelectorAll<HTMLElement>('.boing')];
      const heights = toasts.map((e) => e.offsetHeight);
      toasts.forEach((e, i) => e.style.setProperty('--r', `${Math.min(heights[i]! / 2, next.radius)}px`));
    }
  };

  /** Updates the sample toast's content and morphs the open toast to match (debounced for typing). Returns nothing. */
  const setContentPatch = (patch: Partial<Content>, debounce = false) => {
    const next = { ...contentRef.current, ...patch };
    contentRef.current = next;
    setContent(next);
    if (debounce) {
      later('content', () => fire());
    } else {
      fire();
    }
  };

  /** Switches the toast type, swapping in that type's sample text if the text was still the previous sample. Returns nothing. */
  const pickType = (type: ToastType) => {
    const c = contentRef.current;
    const sample = SAMPLE[c.type];
    setContentPatch({
      type,
      ...(c.title === sample.title && { title: SAMPLE[type].title }),
      ...(c.description === sample.description && { description: SAMPLE[type].description }),
    });
  };

  /** Moves the toaster (old toasts leave first, see lib/move-toaster) and opens one fresh toast at the new spot. Returns nothing. */
  const moveTo = (position: Position) => moveToaster(position, () => fire(true));

  /** Updates the toaster's behavior, applies it, and shows the toast so the change is visible. Returns nothing. */
  const setBehaviorPatch = (patch: Partial<Behavior>) => {
    const next = { ...behaviorRef.current, ...patch };
    behaviorRef.current = next;
    setBehavior(next);
    toast.configure({ held: next.held, sound: soundFor(next.sound) });
    if (patch.position) {
      moveTo(patch.position);
    } else {
      fire();
    }
  };

  /** Moves the toaster and returns to the preview (the drop spots and the Position grid both land here). Returns nothing. */
  const pickPosition = (position: Position) => {
    setView('preview');
    setBehaviorPatch({ position });
  };

  /** Plays a promise toast: loading, then this toast's title as the success. Returns nothing. */
  const playPromise = () => {
    const c = contentRef.current;
    void toast.promise(wait(1600), { loading: 'Saving…', success: c.title.trim() || SAMPLE.success.title, error: 'Could not save' });
  };

  /** Restores every setting to its default and shows the default toast. Returns nothing. */
  const resetAll = () => {
    contentRef.current = DEFAULT_CONTENT;
    setContent(DEFAULT_CONTENT);
    const moved = behaviorRef.current.position !== DEFAULT_BEHAVIOR.position;
    behaviorRef.current = DEFAULT_BEHAVIOR;
    setBehavior(DEFAULT_BEHAVIOR);
    toast.configure({ held: DEFAULT_BEHAVIOR.held, sound: soundFor(DEFAULT_BEHAVIOR.sound) });
    if (moved) {
      moveTo(DEFAULT_BEHAVIOR.position);
    }
    setLookPatch(clone(DEFAULT));
  };

  // runs once on mount: apply the defaults (after the stage hook) and show the first toast
  useEffect(() => {
    const t = timers.current;
    toast.configure({ position: DEFAULT_BEHAVIOR.position, held: DEFAULT_BEHAVIOR.held, sound: soundFor(DEFAULT_BEHAVIOR.sound) });
    setLookPatch(clone(DEFAULT));
    return () => {
      Object.values(t).forEach(clearTimeout);
      cancelToasterMove();
      restyle(DEFAULT, DEFAULT, () => undefined); // drop this page's look so other pages start clean
    };
  }, []);

  const lookJson = useMemo(() => JSON.stringify(look), [look]);
  const code = useMemo(() => playgroundCode(look, content, behavior), [look, content, behavior]);
  const { status: copyStatus, copy } = useCopy(() => code);
  const positionLabel = POSITIONS.find((p) => p.id === behavior.position)?.label ?? '';
  const heldLabel = HELD.find(([h]) => h === behavior.held)?.[1] ?? '';
  const lid = (name: string) => `${ids}-${name}`;
  const panelId = lid('view');

  return (
    <div className="grid overflow-clip rounded-card bg-white shadow-card lg:h-[calc(100dvh-208px)] lg:max-h-[920px] lg:min-h-[640px] lg:grid-cols-[minmax(0,1fr)_360px]">
      {/* Preview pane: sticky on small screens (the nav tucks away on scroll down) so each change is seen as it is made. */}
      <div className="sticky top-0 z-20 grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-2.5 bg-white p-3 max-lg:border-b max-lg:border-line lg:static">
        <div className="flex items-center justify-between gap-3">
          <ViewTabs value={view} onPick={setView} panelId={panelId} />
          <div className="flex items-center gap-2.5">
            <span id={lid('tone')} className="text-[13px] text-text-2 max-[399px]:sr-only">
              Page
            </span>
            <Segmented<PageTone> labelledBy={lid('tone')} items={[['light', 'Light'], ['dark', 'Dark']]} value={tone} onPick={setTone} className="w-[132px]" />
          </div>
        </div>

        <div id={panelId} role="tabpanel" aria-label={view === 'preview' ? 'Preview' : 'Code'} className="grid min-h-0 max-lg:h-[180px] sm:max-lg:h-[340px]">
          <Stage tone={tone} position={behavior.position} onPick={pickPosition} targetRef={stage} hidden={view !== 'preview'} />
          {view === 'code' && (
            <CodeBlock label="Your setup" className="flex min-h-0 flex-col [grid-area:1/1] [&_pre]:min-h-0 [&_pre]:flex-1 [&_pre]:overflow-auto">
              <pre tabIndex={0} aria-label="Generated code" data-lenis-prevent>
                <code>{code}</code>
              </pre>
            </CodeBlock>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setView('preview');
              fire(true);
            }}
            className="btn-press inline-flex h-9 cursor-pointer items-center rounded-[10px] bg-ink px-3.5 text-[13px] font-medium text-white transition-colors duration-(--t-out) ease-hover hover:bg-ink-hover"
          >
            Show toast
          </button>
          <button
            type="button"
            onClick={() => {
              setView('preview');
              playPromise();
            }}
            className={TOOL}
          >
            Promise
          </button>
          <button type="button" onClick={() => toast.dismiss()} className={TOOL}>
            Dismiss
          </button>
          <p className="m-0 ms-auto text-[13px] text-text-2 max-sm:hidden">
            {view === 'preview' ? 'Click a dashed spot to move toasts' : `${positionLabel} · ${heldLabel}`}
          </p>
        </div>
      </div>

      {/* Inspector */}
      <aside aria-label="Settings" className="flex min-h-0 flex-col lg:border-l lg:border-line">
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-line ps-5 pe-3">
          <h2 className="m-0 text-[14px] font-semibold text-ink">Settings</h2>
          <button
            type="button"
            onClick={resetAll}
            className="relative min-h-8 cursor-pointer rounded-[8px] px-2 text-[13px] text-text-2 transition-colors duration-(--t-out) ease-hover before:absolute before:-inset-y-1 hover:bg-paper hover:text-ink"
          >
            Reset all
          </button>
        </div>

        <div data-lenis-prevent className="min-h-0 flex-1 overscroll-contain lg:overflow-y-auto">
          <Group title="Toast">
            <Row label="Type" labelId={lid('type')} stacked>
              <Segmented<ToastType> labelledBy={lid('type')} items={TYPES} value={content.type} onPick={pickType} />
            </Row>
            <Row label="Title" htmlFor={lid('title')}>
              <TextField id={lid('title')} value={content.title} placeholder={SAMPLE[content.type].title} onChange={(title) => setContentPatch({ title }, true)} />
            </Row>
            <Row label="Description" labelId={lid('desc')}>
              <div className="flex items-center gap-2.5">
                <TextField
                  id={lid('desc-text')}
                  ariaLabel="Description text"
                  value={content.description}
                  disabled={!content.hasDescription}
                  placeholder="Second line"
                  onChange={(description) => setContentPatch({ description }, true)}
                />
                <Switch labelledBy={lid('desc')} checked={content.hasDescription} onChange={(hasDescription) => setContentPatch({ hasDescription })} />
              </div>
            </Row>
          </Group>

          <Group title="Extras">
            <Row label="Button" labelId={lid('action')}>
              <div className="flex items-center gap-2.5">
                <TextField
                  id={lid('action-text')}
                  ariaLabel="Button label"
                  value={content.actionLabel}
                  disabled={!content.hasAction}
                  placeholder="Undo"
                  onChange={(actionLabel) => setContentPatch({ actionLabel }, true)}
                />
                <Switch labelledBy={lid('action')} checked={content.hasAction} onChange={(hasAction) => setContentPatch({ hasAction })} />
              </div>
            </Row>
            <Row label="Second button" labelId={lid('secondary')} inline>
              <Switch labelledBy={lid('secondary')} checked={content.hasSecondary} onChange={(hasSecondary) => setContentPatch({ hasSecondary })} />
            </Row>
            <Row label="Timestamp" labelId={lid('meta')} inline>
              <Switch labelledBy={lid('meta')} checked={content.hasMeta} onChange={(hasMeta) => setContentPatch({ hasMeta })} />
            </Row>
            <Row label="Image instead of icon" labelId={lid('image')} inline>
              <Switch labelledBy={lid('image')} checked={content.hasImage} onChange={(hasImage) => setContentPatch({ hasImage })} />
            </Row>
            <Row label="Progress" labelId={lid('progress')}>
              <div className="flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <Slider
                    id={lid('progress-value')}
                    min={0}
                    max={100}
                    unit="%"
                    value={content.progress ?? 60}
                    disabled={content.progress === null}
                    onChange={(progress) => later('progress', () => setContentPatch({ progress }))}
                  />
                </div>
                <Switch labelledBy={lid('progress')} checked={content.progress !== null} onChange={(on) => setContentPatch({ progress: on ? 60 : null })} />
              </div>
            </Row>
          </Group>

          <Group title="Look">
            <Row label="Ready-made" labelId={lid('presets')} stacked>
              <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby={lid('presets')}>
                {PRESETS.map(({ name, look: p, json }) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={json === lookJson || (name === 'Default' && lookJson === DEFAULT_JSON)}
                    onClick={() => setLookPatch(clone(p))}
                    className="btn-press min-h-8 cursor-pointer rounded-[9px] bg-sunk px-2.5 text-[13px] font-medium text-ink transition-colors duration-(--t-out) ease-hover hover:bg-sunk-hover aria-pressed:bg-ink aria-pressed:text-white"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </Row>
            <Row label="Theme" labelId={lid('theme')}>
              <Segmented<'light' | 'dark'> labelledBy={lid('theme')} items={[['light', 'Light'], ['dark', 'Dark']]} value={look.theme} onPick={(theme) => setLookPatch({ theme })} />
            </Row>
            <Row label="Surface" labelId={lid('filled')}>
              <Segmented<'solid' | 'filled'>
                labelledBy={lid('filled')}
                items={[['solid', 'Solid'], ['filled', 'Filled']]}
                value={look.filled ? 'filled' : 'solid'}
                onPick={(v) => setLookPatch({ filled: v === 'filled' })}
              />
            </Row>
            <Row label="Size" labelId={lid('size')}>
              <Segmented<44 | 56> labelledBy={lid('size')} items={[[44, 'Normal'], [56, 'Large']]} value={look.size} onPick={(size) => setLookPatch({ size })} />
            </Row>
            <Row label="Corners" htmlFor={lid('radius')}>
              <Slider id={lid('radius')} min={0} max={22} unit="px" value={look.radius} onChange={(radius) => later('radius', () => setLookPatch({ radius }))} />
            </Row>
            <Row label="Success icon" labelId={lid('icon')}>
              <Segmented<'default' | 'heart'> labelledBy={lid('icon')} items={[['default', 'Check'], ['heart', 'Heart']]} value={look.icon} onPick={(icon) => setLookPatch({ icon })} />
            </Row>
          </Group>

          <Group title="Colors">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 py-1">
              {SWATCHES.map(([k, text]) => {
                const v = colorDrafts[k] ?? swatchValue(look, k);
                return (
                  // text-on-color only matters for filled toasts
                  <label
                    key={k}
                    hidden={k === 'on' && !look.filled}
                    className="group/sw relative flex min-h-10 min-w-0 cursor-pointer items-center gap-2.5 rounded-[9px] px-1.5 transition-colors duration-(--t-out) ease-hover hover:bg-paper has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--focus-ring)"
                  >
                    <input
                      type="color"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      aria-label={`${text} color`}
                      value={v}
                      onChange={(e) => {
                        const picked = e.target.value.toLowerCase();
                        setColorDrafts((d) => ({ ...d, [k]: picked }));
                        later('color', () => setLookPatch({ colors: { ...lookRef.current.colors, [k]: picked } }));
                      }}
                    />
                    <span
                      className="size-6 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(5_10_23/0.14)] transition-[scale] duration-150 ease-out group-active/sw:scale-[0.97] motion-reduce:transition-none"
                      style={{ background: v }}
                    />
                    <span className="grid min-w-0 leading-tight">
                      <span className="truncate text-[13px] text-ink">{text}</span>
                      <code className="font-mono text-[12px] text-text-2">{v}</code>
                    </span>
                  </label>
                );
              })}
            </div>
          </Group>

          <Group title="Toaster">
            <Row label="Position" labelId={lid('position')} hint="Or click a dashed spot on the preview.">
              <PositionGrid labelledBy={lid('position')} value={behavior.position} onPick={pickPosition} />
            </Row>
            <Row label="Auto-close" labelId={lid('duration')} hint="Auto: 5s. Errors, loading and toasts with buttons stay.">
              <Segmented<DurationChoice> labelledBy={lid('duration')} items={DURATIONS} value={behavior.duration} onPick={(duration) => setBehaviorPatch({ duration })} />
            </Row>
            <Row label="Stays open" labelId={lid('held')} hint={HELD_HINT[behavior.held]}>
              <Segmented<HeldMode> labelledBy={lid('held')} items={HELD} value={behavior.held} onPick={(held) => setBehaviorPatch({ held })} />
            </Row>
            <Row label="Motion" labelId={lid('motion')}>
              <Segmented<Motion> labelledBy={lid('motion')} items={[['default', 'Default'], ['soft', 'Bouncy'], ['snappy', 'Snappy']]} value={look.motion} onPick={(motion) => setLookPatch({ motion })} />
            </Row>
            <Row label="Sound" labelId={lid('sound')} inline>
              <Switch labelledBy={lid('sound')} checked={behavior.sound} onChange={(sound) => setBehaviorPatch({ sound })} />
            </Row>
          </Group>
        </div>

        <div className="sticky bottom-0 flex shrink-0 gap-2 border-t border-line bg-white p-3">
          <button
            type="button"
            onClick={async () => toastCopy(await copy(), { copied: 'Code copied', failHint: 'Open View code and copy it from there.' })}
            className="btn-press inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-ink text-[14px] font-medium text-white transition-colors duration-(--t-out) ease-hover hover:bg-ink-hover"
          >
            <CopySwapIcon copied={copyStatus === 'copied'} />
            {copyStatus === 'copied' ? 'Copied' : 'Copy code'}
          </button>
          <button
            type="button"
            aria-pressed={view === 'code'}
            onClick={() => setView(view === 'code' ? 'preview' : 'code')}
            className="btn-press inline-flex h-10 cursor-pointer items-center rounded-[11px] px-3.5 text-[14px] font-medium text-ink shadow-[0_0_0_1px_rgb(5_10_23/0.1)] transition-colors duration-(--t-out) ease-hover hover:bg-paper aria-pressed:bg-sunk"
          >
            View code
          </button>
        </div>
      </aside>
    </div>
  );
}
