import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const capture = path.join(root, 'capture.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'h2v-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const probe = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,nb_read_frames,avg_frame_rate:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.stdout);
  return { ...j.streams[0], duration: Number(j.format.duration) };
};

for (const name of ['kinetic-title', 'bar-chart', 'logo-reveal']) {
  test(`1 second of ${name}: 30 frames, 1920x1080, 1.0 s`, () => {
    const out = path.join(tmp, `${name}.mp4`);
    const r = spawnSync('node', [capture, path.join(root, 'examples', `${name}.html`), out, '--end', '1'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const p = probe(out);
    assert.equal(Number(p.nb_read_frames), 30);
    assert.equal(p.width, 1920);
    assert.equal(p.height, 1080);
    assert.equal(p.avg_frame_rate, '30/1');
    assert.ok(Math.abs(p.duration - 1) < 0.05, `duration ${p.duration}`);
  });
}

test('a page without META fails with a clear message', () => {
  const page = path.join(tmp, 'nometa.html');
  fs.writeFileSync(page, '<!doctype html><title>x</title><p>no contract here</p>');
  const r = spawnSync('node', [capture, page, path.join(tmp, 'x.mp4'), '--timeout', '2'], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /window\.META/);
  assert.match(r.stderr, /window\.seek/);
  assert.ok(!fs.existsSync(path.join(tmp, 'x.mp4')));
});

test('--still writes a JPEG of the requested time', () => {
  const out = path.join(tmp, 's.jpg');
  const r = spawnSync('node', [capture, path.join(root, 'examples', 'bar-chart.html'), '--still', '3', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.statSync(out).size > 5000);
});
