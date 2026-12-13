// Benchmark: capture.mjs vs. a naive screen recording (playwright recordVideo) of the same page.
// Run: node analysis/bench.mjs   -> writes analysis/results.json
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'h2v-bench-'));
const names = ['kinetic-title', 'bar-chart', 'logo-reveal'];
const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28 });

const probe = (f) => {
  const j = JSON.parse(run('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,nb_read_frames,avg_frame_rate:format=duration', '-of', 'json', f]).stdout);
  const [a, b] = j.streams[0].avg_frame_rate.split('/').map(Number);
  return { width: j.streams[0].width, height: j.streams[0].height, frames: Number(j.streams[0].nb_read_frames),
    fps: Math.round((a / b) * 100) / 100, duration_s: Math.round(Number(j.format.duration) * 1000) / 1000 };
};
// md5 of every decoded frame; optional ffmpeg video filter (e.g. "fps=30" to resample to a 30 fps timeline)
const hashes = (f, vf = 'null') => run('ffmpeg', ['-v', 'error', '-i', f, '-an', '-fps_mode', 'passthrough', '-vf', vf, '-f', 'framemd5', '-']).stdout
  .split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').pop().trim());
const dupCount = (h) => h.filter((x, i) => i > 0 && x === h[i - 1]).length;
// frame timestamps: how many intervals are longer than 1.5x the median (a dropped frame) and the longest one
const timing = (f) => {
  const t = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=pts_time', '-of', 'csv=p=0', f]).stdout
    .split('\n').filter(Boolean).map((x) => parseFloat(x)).sort((a, b) => a - b);
  const d = t.slice(1).map((x, i) => x - t[i]); const med = [...d].sort((a, b) => a - b)[d.length >> 1];
  return { median_interval_ms: Math.round(med * 1000), gaps_over_1_5x: d.filter((x) => x > 1.5 * med + 1e-6).length, longest_interval_ms: Math.round(Math.max(...d) * 1000) };
};
// "stalled": frames identical (mean abs diff < 0.05/255 at 320x180) to the previous one, counted only between
// the first and last moving frame, so a held title or a lead-in does not count
const stalled = (f) => {
  const N = 320 * 180, b = run('ffmpeg', ['-v', 'error', '-i', f, '-an', '-fps_mode', 'passthrough', '-vf', 'scale=320:180,format=gray', '-f', 'rawvideo', '-']);
  const buf = Buffer.from(b.stdout, 'binary'); const n = buf.length / N; const d = [];
  for (let i = 1; i < n; i++) { let s = 0; for (let k = 0; k < N; k++) s += Math.abs(buf[i * N + k] - buf[(i - 1) * N + k]); d.push(s / N); }
  const mv = d.map((x, i) => (x > 0.05 ? i : -1)).filter((i) => i >= 0);
  const span = d.slice(mv[0], mv.at(-1) + 1);
  return { moving_span_frames: span.length, stalled_frames_in_span: span.filter((x) => x <= 0.05).length };
};
const results = { date: new Date().toLocaleDateString('sv'), node: process.version, playwright: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/playwright/package.json'))).version,
  ffmpeg: run('ffmpeg', ['-version']).stdout.split('\n')[0].trim(), cpu: os.cpus()[0].model.trim(), cores: os.cpus().length, os: `${os.type()} ${os.release()}`,
  resolution: '1920x1080', fps: 30, examples: {} };

async function measure(name) {
  const page = path.join(root, 'examples', `${name}.html`);
  const META = await (async () => { const b = await chromium.launch(); const t = await b.newPage(); await t.goto(pathToFileURL(page).href); const m = await t.evaluate(() => window.META); await b.close(); return m; })();
  const expected = META.fps * META.dur;

  // 1) frame-exact render, timed end to end (browser start + all frames + encode), twice for the determinism check
  const out1 = path.join(tmp, `${name}-a.mp4`), out2 = path.join(tmp, `${name}-b.mp4`);
  const t0 = performance.now(); const r1 = run('node', [path.join(root, 'capture.mjs'), page, out1]); const wall = (performance.now() - t0) / 1000;
  if (r1.status !== 0) throw new Error(r1.stderr);
  run('node', [path.join(root, 'capture.mjs'), page, out2]);
  const h1 = hashes(out1), same = JSON.stringify(h1) === JSON.stringify(hashes(out2));
  const ref = probe(out1);

  // 2) naive: real-time page (?live, requestAnimationFrame) recorded with playwright recordVideo, twice
  const record = async (tag) => {
    const vdir = path.join(tmp, `rec-${name}-${tag}`);
    const browser = await chromium.launch({ headless: true, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
    const ctx = await browser.newContext({ viewport: { width: META.w, height: META.h }, recordVideo: { dir: vdir, size: { width: META.w, height: META.h } } });
    const tab = await ctx.newPage();
    const r0 = performance.now();
    await tab.goto(pathToFileURL(page).href + '?live');
    await tab.waitForTimeout(META.dur * 1000 + 500);   // let the real-time animation play out
    await ctx.close(); await browser.close();
    return { file: path.join(vdir, fs.readdirSync(vdir)[0]), wall: (performance.now() - r0) / 1000 };
  };
  const r1b = await record('a'), r2b = await record('b');
  const rec = probe(r1b.file);
  const rs = hashes(r1b.file, 'fps=30');   // the same recording on a 30 fps timeline

  return {
    seconds: META.dur, expected_frames: expected,
    render: { wall_s: +wall.toFixed(2), wall_s_per_video_s: +(wall / META.dur).toFixed(2), ...ref,
      frames_match_expected: ref.frames === expected, ...timing(out1), ...stalled(out1), duplicate_frames_total: dupCount(h1), identical_on_rerun: same },
    naive_recording: { wall_s: +r1b.wall.toFixed(2), ...rec, ...timing(r1b.file), ...stalled(r1b.file),
      duplicate_frames_when_resampled_to_30fps: dupCount(rs), resampled_30fps_frames: rs.length,
      identical_on_rerun: JSON.stringify(hashes(r1b.file)) === JSON.stringify(hashes(r2b.file)) },
  };
}
for (const name of names) { results.examples[name] = await measure(name); console.log(name, JSON.stringify(results.examples[name])); }
// same comparison while every CPU core is busy (a normal dev machine running other things)
const load = Array.from({ length: os.cpus().length }, () => spawn('node', ['-e', 'for(;;){}'], { stdio: 'ignore' }));
results.under_full_cpu_load = { example: 'kinetic-title', ...await measure('kinetic-title') };
load.forEach((p) => p.kill());
console.log('load', JSON.stringify(results.under_full_cpu_load));
fs.writeFileSync(path.join(root, 'analysis', 'results.json'), JSON.stringify(results, null, 2) + '\n');
fs.rmSync(tmp, { recursive: true, force: true });
