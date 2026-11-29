#!/usr/bin/env node
// Records the README demo GIF from the running docs site.
//
// Usage:  pnpm record:demo [--url http://localhost:5199/] [--out assets/demo.gif]
// Needs:  the docs dev or start server running at --url, Google Chrome installed, ffmpeg on PATH.
// Output: an 800px-wide looping GIF of one toast morphing through loading → success, error and undo.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const MAX_BYTES = 2 * 1024 * 1024;
const RUN_TIMEOUT_MS = 60_000;
const VIEWPORT = { width: 1280, height: 900 };
// Size of the area cropped around the toast; its centre is measured from the first toast on the page.
const CROP_SIZE = { w: 800, h: 104 };
// Wait this long for the first toast to appear, then this long for its entrance to settle before measuring it.
const TOAST_TIMEOUT_MS = 5000;
const TOAST_SETTLE_MS = 700;
// Buttons in the home toast dock, by label (apps/docs/components/home/demos.ts), and how long to watch each one.
const SEQUENCE = [
  ['Promise', 3200],
  ['Error', 2400],
  ['Undo', 2600],
];

/** File name of the i-th captured frame (f00000.png, f00001.png, …). Returns the name. */
function frameName(i) {
  return `f${String(i).padStart(5, '0')}.png`;
}

/** Logs a line with a severity prefix to stderr. */
function log(level, msg) {
  console.error(`[record-demo] ${level}: ${msg}`);
}

/** An expected failure with an optional remediation hint. main() reports it and exits 1 after cleanup. */
class RecordError extends Error {
  constructor(msg, hint) {
    super(msg);
    this.hint = hint;
  }
}

/** Throws a RecordError; never returns. */
function fail(msg, hint) {
  throw new RecordError(msg, hint);
}

/** Parses and validates CLI flags. Returns `{ url, out }` with `out` absolute. */
function readArgs() {
  const { values } = parseArgs({ options: { url: { type: 'string', default: 'http://localhost:5199/' }, out: { type: 'string', default: 'assets/demo.gif' } } });
  let url;
  try {
    url = new URL(values.url);
  } catch {
    fail(`--url is not a valid URL: ${values.url}`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    fail(`--url must be http(s): ${values.url}`);
  }
  if (!values.out.endsWith('.gif')) {
    fail(`--out must end in .gif: ${values.out}`);
  }
  return { url: url.href, out: resolve(values.out) };
}

/** Checks ffmpeg is on PATH and the site answers. Throws a RecordError with a hint otherwise. */
async function preflight(url) {
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) {
    fail('ffmpeg not found.', 'Install it, e.g. `brew install ffmpeg`.');
  }
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch {
    fail(`${url} is not reachable.`, 'Start the docs site first: `pnpm --filter docs dev -p 5199`.');
  }
  if (!res.ok) {
    fail(`${url} answered ${res.status}.`, 'Check the URL points at the home page.');
  }
}

/** Starts headless Chrome. Returns the browser; throws a RecordError if Chrome won't start. */
async function launch() {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  } catch (e) {
    fail(`Could not start Chrome: ${e.message.split('\n')[0]}`, 'Install Google Chrome.');
  }
  return browser;
}

/** Waits for the first toast to appear and settle, then centres the crop on it. Returns the crop rect in CSS px; throws a RecordError if no toast shows. */
async function measureToast(page) {
  const toast = page.locator('.boing').first();
  try {
    await toast.waitFor({ state: 'visible', timeout: TOAST_TIMEOUT_MS });
  } catch {
    fail(`No toast (.boing) appeared within ${TOAST_TIMEOUT_MS / 1000}s of the first button click.`, 'Check the home toast dock buttons still play a toast.');
  }
  await page.waitForTimeout(TOAST_SETTLE_MS);
  const box = await toast.boundingBox();
  if (!box) {
    fail('The toast has no bounding box.', 'Check the toast is rendered and visible.');
  }
  return {
    x: Math.max(0, Math.round(box.x + box.width / 2 - CROP_SIZE.w / 2)),
    y: Math.max(0, Math.round(box.y + box.height / 2 - CROP_SIZE.h / 2)),
    ...CROP_SIZE,
  };
}

/** Plays the demo sequence in `browser`, capturing timestamped frames via CDP screencast. Returns `{ list, crop }`: the concat list path and the crop rect in CSS px. */
async function record(browser, url, dir) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  // Show only the toast layer so the GIF has a clean background.
  await page.addStyleTag({ content: 'body *{visibility:hidden}.boing-viewport,.boing-viewport *{visibility:visible}' });
  await page.waitForTimeout(600);

  const frames = [];
  const cdp = await context.newCDPSession(page);
  cdp.on('Page.screencastFrame', (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  await page.waitForTimeout(400);
  let crop;
  for (const [label, ms] of SEQUENCE) {
    log('INFO', `playing ${label}`);
    const started = Date.now();
    // dispatchEvent works on the hidden buttons; a real click would refuse them.
    await page.getByRole('button', { name: label, exact: true, includeHidden: true }).first().dispatchEvent('click');
    crop ??= await measureToast(page);
    await page.waitForTimeout(Math.max(ms - (Date.now() - started), 0));
  }
  const end = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  if (frames.length < 10) {
    fail(`Only ${frames.length} frames captured.`, 'Make sure the page renders and the demo buttons exist.');
  }
  // ffmpeg concat list: each frame shown until the next one arrived.
  const lines = [];
  frames.forEach((f, i) => {
    const name = frameName(i);
    writeFileSync(join(dir, name), Buffer.from(f.data, 'base64'));
    const next = frames[i + 1]?.t ?? end;
    lines.push(`file '${name}'`, `duration ${Math.max(next - f.t, 0.001).toFixed(4)}`);
  });
  lines.push(`file '${frameName(frames.length - 1)}'`);
  const list = join(dir, 'list.txt');
  writeFileSync(list, lines.join('\n'));
  log('INFO', `captured ${frames.length} frames`);
  return { list, crop };
}

/** Crops to `crop`, then encodes the frame list to an optimised looping GIF at `out`. */
function encode({ list, crop }, out) {
  const cropFilter = `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}`;
  const filter = `${cropFilter},fps=25,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
  const res = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-filter_complex', filter, '-loop', '0', out], { stdio: 'inherit' });
  if (res.status !== 0) {
    fail('ffmpeg failed to encode the GIF.');
  }
}

/** Validates, records and encodes, racing an overall timeout. Always closes Chrome and deletes the temp dir. */
async function run() {
  const { url, out } = readArgs();
  await preflight(url);
  const dir = mkdtempSync(join(tmpdir(), 'boing-demo-'));
  let browser;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new RecordError(`Timed out after ${RUN_TIMEOUT_MS / 1000}s.`)), RUN_TIMEOUT_MS);
  });
  try {
    const work = (async () => {
      browser = await launch();
      encode(await record(browser, url, dir), out);
    })();
    work.catch(() => undefined); // after a timeout, its later rejection is already handled
    await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
    await browser?.close().catch(() => undefined);
    rmSync(dir, { recursive: true, force: true });
  }
  return out;
}

/** Entry point: runs the recording, reports expected failures with their hint (exit 1), then checks the GIF size. */
async function main() {
  let out;
  try {
    out = await run();
  } catch (e) {
    if (!(e instanceof RecordError)) {
      throw e;
    }
    log('ERROR', `${e.message}${e.hint ? `\n  → ${e.hint}` : ''}`);
    process.exit(1);
  }
  const size = statSync(out).size;
  if (size > MAX_BYTES) {
    log('WARNING', `${out} is ${(size / 1048576).toFixed(2)} MB, over the 2 MB budget. Shorten SEQUENCE or lower fps.`);
    process.exit(2);
  }
  log('INFO', `wrote ${out} (${(size / 1024).toFixed(0)} KB)`);
}

await main();
