import type { HeldMode, Position, ToastOptions, ToastType } from 'react-boing';
import { SITE_SOUND } from '@/components/toaster';
import { type Look, lookConfig, lookCss } from '@/lib/looks';

/*
 * The playground's state beyond the look (lib/looks.ts): what the sample toast says and how the toaster behaves, plus
 * the code a developer would paste for all three. The preview runs on exactly these values, so preview and code agree.
 */

/** What the sample toast contains. */
export interface Content {
  type: ToastType;
  title: string;
  description: string;
  hasDescription: boolean;
  actionLabel: string;
  hasAction: boolean;
  hasSecondary: boolean;
  hasMeta: boolean;
  hasImage: boolean;
  /** 0–100, or null for no progress bar. */
  progress: number | null;
}

/** Auto-close choice: 'auto' keeps the library's rule (5s, but errors, buttons and loading stay). */
export type DurationChoice = 'auto' | 3000 | 10000 | 0;

/** How the toaster behaves. */
export interface Behavior {
  position: Position;
  duration: DurationChoice;
  held: HeldMode;
  sound: boolean;
}

/** Sample title and description per type, swapped in when the type changes and the text was still the sample. */
export const SAMPLE: Record<ToastType, { title: string; description: string }> = {
  success: { title: 'Changes saved', description: 'Everything is up to date.' },
  error: { title: 'Payment failed', description: 'Your card was declined.' },
  warning: { title: 'Storage almost full', description: 'You have used 90% of your space.' },
  info: { title: 'Update available', description: 'Reload to get the new version.' },
  loading: { title: 'Uploading photo…', description: 'This can take a few seconds.' },
};

export const DEFAULT_CONTENT: Content = {
  type: 'success',
  title: SAMPLE.success.title,
  description: SAMPLE.success.description,
  hasDescription: true,
  actionLabel: 'Undo',
  hasAction: true,
  hasSecondary: false,
  hasMeta: false,
  hasImage: false,
  progress: null,
};

export const DEFAULT_BEHAVIOR: Behavior = { position: 'top-center', duration: 'auto', held: 'replace', sound: SITE_SOUND };

/** The avatar the preview shows when "Image" is on (the site icon, served by the app). */
export const PREVIEW_IMAGE = '/icon.svg';

/**
 * The toast options for `content` and `behavior`; buttons morph the toast into a short confirmation when pressed.
 * Returns the options (without an id).
 */
export function toastOptions(content: Content, behavior: Behavior): ToastOptions {
  const label = content.actionLabel.trim() || 'Undo';
  return {
    ...(content.hasDescription && content.description.trim() && { description: content.description.trim() }),
    ...(content.hasAction && { action: { label, onClick: () => ({ type: 'success', title: `${label} done`, action: null, secondary: null }) } }),
    ...(content.hasSecondary && { secondary: { label: 'Later', onClick: () => undefined } }),
    ...(content.hasMeta && { meta: 'now' }),
    ...(content.hasImage && { image: PREVIEW_IMAGE }),
    ...(content.progress !== null && { progress: content.progress / 100 }),
    ...(behavior.duration !== 'auto' && { duration: behavior.duration }),
  };
}

/** `s` as a single-quoted JS string literal. Returns the literal. */
const quote = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** The `toast.<type>(…)` call that shows this toast. Returns source text. */
function callCode(content: Content, behavior: Behavior): string {
  const title = content.title.trim() || SAMPLE[content.type].title;
  const label = content.actionLabel.trim() || 'Undo';
  const o: string[] = [];
  if (content.hasDescription && content.description.trim()) o.push(`description: ${quote(content.description.trim())}`);
  if (content.hasAction) o.push(`action: { label: ${quote(label)}, onClick: () => {} }`);
  if (content.hasSecondary) o.push(`secondary: { label: 'Later', onClick: () => {} }`);
  if (content.hasMeta) o.push(`meta: 'now'`);
  if (content.hasImage) o.push(`image: '/avatar.png'`);
  if (content.progress !== null) o.push(`progress: ${content.progress / 100}`);
  if (behavior.duration !== 'auto') o.push(`duration: ${behavior.duration}`);
  const opts = o.length ? `, {\n  ${o.join(',\n  ')},\n}` : '';
  return `toast.${content.type}(${quote(title)}${opts});`;
}

/**
 * Everything to paste for this setup: the CSS, the Toaster with its position, one configure call for theme, motion,
 * icons, held mode and sound, and the call that shows the toast. Returns the code as one string.
 */
export function playgroundCode(look: Look, content: Content, behavior: Behavior): string {
  const css = lookCss(look);
  const config = lookConfig(look);
  if (behavior.held !== 'replace') config.push(`held: '${behavior.held}'`);
  if (behavior.sound) config.push('sound: true');
  const toaster = behavior.position === 'top-center' ? '<Toaster />' : `<Toaster position="${behavior.position}" />`;
  return [
    css && `/* styles.css */\n${css}`,
    `// layout.tsx\n${toaster}`,
    config.length && `// once, at startup\ntoast.configure({\n  ${config.join(',\n  ')},\n});`,
    `// anywhere\n${callCode(content, behavior)}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
