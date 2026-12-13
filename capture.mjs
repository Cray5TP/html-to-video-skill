#!/usr/bin/env node
// capture.mjs - render one HTML page to MP4, one screenshot per frame.
// Contract: the page defines window.META = {w, h, fps, dur} and window.seek(t)
// (draw the page exactly as it looks at t seconds; may return a Promise).
//   node capture.mjs page.html out.mp4 [--audio a.wav] [--end 3] [--scale 2]
//   node capture.mjs page.html --still 2.5 out.jpg
// Needs: playwright (npm) with a chromium browser, and ffmpeg on PATH.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; };
const audio = opt('--audio');
const endArg = opt('--end');                       // render only the first N seconds
const scale = Number(opt('--scale') || 1);         // 2 = a 1920x1080 page becomes 3840x2160
const waitMs = Number(opt('--timeout') || 30) * 1000; // how long to wait for META + seek
const stillIdx = argv.indexOf('--still');
const still = stillIdx < 0 ? null : argv.splice(stillIdx, 3).slice(1);
const [page, out] = argv;
if (!page || (!out && !still)) {
  console.error('usage: capture.mjs page.html out.mp4 [--audio f] [--end s] [--scale n] [--timeout s]\n       capture.mjs page.html --still t out.jpg');
  process.exit(2);
}
if (!fs.existsSync(page)) { console.error(`capture: file not found: ${page}`); process.exit(2); }

const browser = await chromium.launch({ headless: true, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
const fail = async (msg) => { console.error(`capture: ${msg}`); await browser.close(); process.exit(1); };
const tab = await browser.newPage({ deviceScaleFactor: scale });
tab.on('pageerror', (e) => console.error(`page error: ${e.message}`));
await tab.goto(pathToFileURL(path.resolve(page)).href);
try {
  await tab.waitForFunction(() => window.META && typeof window.seek === 'function', null, { timeout: waitMs });
} catch {
  await fail('the page must define window.META = {w, h, fps, dur} and window.seek(t). Not found.');
}
await tab.evaluate(() => document.fonts.ready);
const M = await tab.evaluate(() => window.META);
if (!(M.w > 0 && M.h > 0 && M.dur > 0)) await fail(`bad META ${JSON.stringify(M)}: w, h and dur must be positive numbers`);
await tab.setViewportSize({ width: M.w, height: M.h });
// seek() is awaited by evaluate, so async pages (images, fonts) are fine
const shot = async (t) => { await tab.evaluate((x) => window.seek(x), t); return tab.screenshot({ type: 'jpeg', quality: 95 }); };

if (still) {
  fs.writeFileSync(still[1], await shot(Number(still[0])));
  console.log(still[1]);
} else {
  const fps = M.fps || 30, dur = endArg ? Number(endArg) : M.dur;
  const tmp = audio ? out.replace(/\.mp4$/, '_v.mp4') : out;
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(fps), '-i', '-',
    '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((r) => ff.on('close', r));
  ff.on('error', (e) => { console.error(`capture: cannot run ffmpeg (${e.message}). Is it on PATH?`); process.exit(1); });
  ff.stdin.on('error', () => {}); // ffmpeg died; the exit code below reports it
  const n = Math.round(dur * fps);
  for (let f = 0; f < n; f++) {
    const buf = await shot(f / fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (f % (fps * 2) === 0) process.stdout.write(`\r${(f / fps).toFixed(1)}/${dur}s`);
  }
  ff.stdin.end();
  if (await done !== 0) await fail('ffmpeg failed');
  if (audio) {
    const mux = await new Promise((r) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
      '-c:a', 'aac', '-b:a', '256k', '-shortest', out], { stdio: 'inherit' }).on('close', r));
    if (mux !== 0) await fail('audio mux failed');
    fs.rmSync(tmp);
  }
  console.log(`\n${out}`);
}
await browser.close();
