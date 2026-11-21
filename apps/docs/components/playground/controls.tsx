'use client';

import { useId, useRef, useState } from 'react';
import type { Position } from 'react-boing';
import { RAIL, RAIL_CHIP, RAIL_OPTION, rovingIndex } from '@/components/site/rail';
import { cn } from '@/lib/cn';

/*
 * Inspector controls for the playground workbench (DESIGN.md §4 Playground): collapsible groups of dense label/control
 * rows, the segmented rail, a switch, a text field, a slider and the six-cell position grid. Each is keyboard-operable
 * and labelled.
 */

const LABEL = 'text-[13px] text-text-2';

interface GroupProps {
  title: string;
  children: React.ReactNode;
}

/** A collapsible inspector group: a full-width disclosure button over its rows, open by default. Returns a section. */
export function Group({ title, children }: GroupProps) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="border-b border-line last:border-b-0">
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="flex h-11 w-full cursor-pointer items-center justify-between px-5 text-[13px] font-semibold text-ink transition-colors duration-(--t-out) ease-hover hover:bg-paper"
        >
          {title}
          <svg aria-hidden viewBox="0 0 16 16" className={cn('size-4 text-text-2 transition-[rotate] duration-200 ease-out motion-reduce:transition-none', !open && '-rotate-90')}>
            <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </h3>
      <div id={id} hidden={!open} className="grid gap-1 px-5 pb-4">
        {children}
      </div>
    </section>
  );
}

interface RowProps {
  label: string;
  /** id of the control the label names; omit for groups, which get `aria-labelledby={labelId}` instead. */
  htmlFor?: string;
  labelId?: string;
  /** One short line under the control. */
  hint?: string;
  /** Label above a full-width control (wide rails). */
  stacked?: boolean;
  /** Label left, small control (a switch) pushed right. */
  inline?: boolean;
  children: React.ReactNode;
}

/** A dense label/control row: 92px label column by default. Returns the row. */
export function Row({ label, htmlFor, labelId, hint, stacked = false, inline = false, children }: RowProps) {
  return (
    <div
      className={cn(
        'grid min-h-10 min-w-0 grid-cols-[92px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 py-1',
        stacked && 'grid-cols-1',
        inline && 'grid-cols-[minmax(0,1fr)_auto]',
      )}
    >
      {htmlFor ? (
        <label className={LABEL} htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className={LABEL} id={labelId}>
          {label}
        </span>
      )}
      <div className={cn('min-w-0', inline && 'flex justify-end')}>{children}</div>
      {hint && <p className={cn('m-0 text-[12px] leading-snug text-text-2', !stacked && !inline && 'col-start-2', inline && 'col-span-2')}>{hint}</p>}
    </div>
  );
}

interface SegmentedProps<T extends string | number> {
  labelledBy: string;
  items: readonly (readonly [T, string])[];
  value: T;
  onPick: (v: T) => void;
  /** Extra rail classes (the rail is sunk by default). */
  className?: string;
}

/**
 * Segmented control on the tabs rail: a `role="radiogroup"` of equal-width options with roving focus (arrow keys,
 * Home, End) and a white chip that slides to the checked option. Returns the radiogroup element.
 */
export function Segmented<T extends string | number>({ labelledBy, items, value, onPick, className }: SegmentedProps<T>) {
  const index = Math.max(
    0,
    items.findIndex(([v]) => v === value),
  );
  const group = useRef<HTMLDivElement>(null);

  /** Arrow/Home/End handling: picks and focuses the target option. Returns nothing. */
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const next = rovingIndex(event.key, index, items.length - 1);
    const target = next === undefined ? undefined : items[next];
    if (!target) {
      return;
    }
    event.preventDefault();
    onPick(target[0]);
    group.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next as number]?.focus();
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      className={cn(RAIL, 'grid w-full auto-cols-fr grid-flow-col bg-sunk', className)}
    >
      <span
        aria-hidden
        className={cn(RAIL_CHIP, 'left-[3px] transition-[translate]')}
        style={{ width: `calc((100% - 6px) / ${items.length})`, translate: `${index * 100}% 0` }}
      />
      {items.map(([v, text], i) => (
        <button
          key={String(v)}
          type="button"
          role="radio"
          aria-checked={i === index}
          tabIndex={i === index ? 0 : -1}
          onClick={() => onPick(v)}
          className={cn(RAIL_OPTION, 'min-h-7 truncate px-1 text-[13px] text-text-2 aria-checked:text-ink')}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  labelledBy: string;
}

/** An on/off switch (`role="switch"`), 36×20 with a 40px tall hit area. Returns the button. */
export function Switch({ checked, onChange, labelledBy }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
      className="group relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-ink/15 transition-colors duration-(--t-out) ease-hover before:absolute before:-inset-x-1 before:-inset-y-2.5 aria-checked:bg-blue"
    >
      <span className="ml-0.5 size-4 rounded-full bg-white shadow-[0_1px_2px_rgb(5_10_23/0.25)] transition-[translate] duration-200 ease-out group-aria-checked:translate-x-4 motion-reduce:transition-none" />
    </button>
  );
}

interface TextFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Accessible name when no visible label points at the field. */
  ariaLabel?: string;
}

/** A single-line text input, 36px tall. Returns the input. */
export function TextField({ id, value, onChange, placeholder, disabled, ariaLabel }: TextFieldProps) {
  return (
    <input
      id={id}
      type="text"
      value={value}
      placeholder={placeholder}
      disabled={disabled}
      aria-label={ariaLabel}
      maxLength={80}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full min-w-0 rounded-[9px] bg-sunk px-2.5 text-[13px] text-ink outline-none placeholder:text-text-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--focus-ring) disabled:opacity-45"
    />
  );
}

interface SliderProps {
  id: string;
  /** Committed value; the slider re-syncs to it when it changes from outside (preset, reset). */
  value: number;
  min: number;
  max: number;
  unit: string;
  /** Called on every drag step (the caller debounces any restyle). */
  onChange: (value: number) => void;
  disabled?: boolean;
}

/**
 * Range slider with its own draft state, so dragging re-renders only this row rather than the whole playground.
 * Returns the slider and its readout.
 */
export function Slider({ id, value, min, max, unit, onChange, disabled }: SliderProps) {
  const [draft, setDraft] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    setSynced(value);
    setDraft(value);
  }
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_4.5ch] items-center gap-2.5">
      <input
        id={id}
        className="m-0 h-6 min-w-0 cursor-pointer accent-blue disabled:cursor-default disabled:opacity-45"
        type="range"
        min={min}
        max={max}
        value={draft}
        disabled={disabled}
        onChange={(e) => {
          const next = Number(e.target.value);
          setDraft(next);
          onChange(next);
        }}
      />
      <output className="text-end text-[13px] text-text-2 tabular-nums" htmlFor={id}>
        {draft}
        {unit}
      </output>
    </div>
  );
}

/** The six toaster positions in grid order (top row, then bottom row), with their accessible names. */
export const POSITIONS: readonly { id: Position; label: string }[] = [
  { id: 'top-left', label: 'Top left' },
  { id: 'top-center', label: 'Top center' },
  { id: 'top-right', label: 'Top right' },
  { id: 'bottom-left', label: 'Bottom left' },
  { id: 'bottom-center', label: 'Bottom center' },
  { id: 'bottom-right', label: 'Bottom right' },
];

/** Where the mini toast sits inside a cell, mirroring the position on the screen. */
const ALIGN: Record<Position, string> = {
  'top-left': 'items-start justify-start',
  'top-center': 'items-start justify-center',
  'top-right': 'items-start justify-end',
  'bottom-left': 'items-end justify-start',
  'bottom-center': 'items-end justify-center',
  'bottom-right': 'items-end justify-end',
};

interface PositionGridProps {
  labelledBy: string;
  value: Position;
  onPick: (position: Position) => void;
}

/**
 * A miniature screen split into six cells, one per toaster position, with a small dark toast in the selected one. A
 * `role="radiogroup"` with roving focus (arrow keys, Home, End). Returns the radiogroup.
 */
export function PositionGrid({ labelledBy, value, onPick }: PositionGridProps) {
  const group = useRef<HTMLDivElement>(null);

  /** Arrow/Home/End handling: picks and focuses the target cell. Returns nothing. */
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const next = rovingIndex(
      event.key,
      POSITIONS.findIndex((p) => p.id === value),
      POSITIONS.length - 1,
    );
    const target = next === undefined ? undefined : POSITIONS[next];
    if (!target) {
      return;
    }
    event.preventDefault();
    onPick(target.id);
    group.current?.querySelector<HTMLElement>(`[data-position="${target.id}"]`)?.focus();
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-labelledby={labelledBy}
      onKeyDown={onKeyDown}
      className="grid aspect-[16/10] w-full max-w-[152px] grid-cols-3 grid-rows-2 gap-0.5 rounded-[10px] bg-sunk p-0.5"
    >
      {POSITIONS.map((p) => {
        const selected = p.id === value;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={p.label}
            title={p.label}
            data-position={p.id}
            tabIndex={selected ? 0 : -1}
            onClick={() => onPick(p.id)}
            className={cn(
              'group flex cursor-pointer rounded-[8px] p-1 transition-colors duration-(--t-out) ease-hover',
              selected ? 'bg-white shadow-[0_1px_2px_rgb(5_10_23/0.08)]' : 'hover:bg-white/60',
              ALIGN[p.id],
            )}
          >
            <span className={cn('h-1.5 w-5 rounded-full', selected ? 'bg-ink' : 'bg-ink/15 group-hover:bg-blue/50')} />
          </button>
        );
      })}
    </div>
  );
}
