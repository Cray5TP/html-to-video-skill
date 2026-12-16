<p align="center"><img src="assets/hero.png" alt="One HTML file, one exact MP4. 3 of 3 clips with exactly fps x seconds frames." width="100%"></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-191919?style=flat-square" alt="MIT"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A518-00a888?style=flat-square" alt="node 18+">
  <img src="https://img.shields.io/badge/tests-5_passing-00a888?style=flat-square" alt="5 tests passing">
  <img src="https://img.shields.io/badge/Claude_Code-skill-e76624?style=flat-square" alt="Claude Code skill">
</p>

<h1 align="center">🎬 3 of 3 clips came out<br>with exactly fps × seconds frames</h1>

<h3 align="center">Claude writes the animation as one HTML file; a 74-line CLI renders it to a frame-exact MP4.<br>Measured on three 1080p30 examples, against a screen recording of the same pages.</h3>

<br>

<table align="center"><tr>
<td align="center" width="33%"><h2>🎞️ 3 / 3</h2><b>clips with frames out = fps × s</b><br><sub>120, 150 and 120 frames at 1920x1080</sub></td>
<td align="center" width="33%"><h2>⏱️ 1.2–1.7 s</h2><b>to render 1 s of 1080p30</b><br><sub>browser start and encode included</sub></td>
<td align="center" width="33%"><h2>🔁 3 / 3</h2><b>identical when rendered twice</b><br><sub>screen recordings: 0 of 3</sub></td>
</tr></table>

<p align="center"><a href="#-install">🚀 Install</a> · <a href="#-results">📊 Results</a> · <a href="#%EF%B8%8F-how-it-works">⚙️ How it works</a> · <a href="README.ko.md">🇰🇷 한국어</a></p>

<p align="center">
  <img src="assets/kinetic-title.gif" alt="kinetic title example" width="32%">
  <img src="assets/bar-chart.gif" alt="animated bar chart example" width="32%">
  <img src="assets/logo-reveal.gif" alt="logo reveal example" width="32%">
</p>
<p align="center"><sub>The three files in <a href="examples/"><code>examples/</code></a>, rendered by <code>capture.mjs</code> (GIFs are downscaled copies of the MP4s).</sub></p>

## 🌱 New here?

Web pages can move: text slides in, charts grow, logos appear. This project turns such a moving web page into a normal video file (MP4). A screen recorder films the page in real time, so the result depends on how busy your computer was. Here, instead, the page is asked "what do you look like at exactly 0.033 seconds?", then "at 0.067 seconds?", and so on. Each answer is saved as a picture and the pictures are stitched into a video, so nothing is rushed or skipped. It is a "skill" for Claude Code, the AI coding assistant: you ask for an animation, it writes the page and renders it. It suits anyone who wants short animated titles or charts without learning video software. **3 of 3** means all three example videos came out with exactly the right number of frames (for a 4-second 30-frames-per-second clip, exactly 120).

> [!TIP]
> **Just want to try it?** `node capture.mjs examples/logo-reveal.html out/logo.mp4`, or install the skill and tell Claude Code: *"make a 4 second animated title that says Launch Day and render it to MP4."*

<p align="center"><img src="assets/flow.gif" alt="For every frame: seek(t), screenshot, pipe to ffmpeg" width="88%"></p>

## Before → After

<p align="center"><img src="assets/before-after.png" alt="Before and after" width="100%"></p>

The same bar-chart page, left as a real-time screen recording and right as a `capture.mjs` render, frames taken at the same four times. The recording has a different frame count and length than the page's fps × seconds; the render has exactly 150 frames. Regenerate with `python analysis/before_after.py`.

## 🤔 Why

Animations written for the web run on the wall clock: `requestAnimationFrame`, CSS transitions, timers. Recording that with a screen recorder gives a video whose length, frame rate and exact content depend on how busy the machine was. Here the page is a pure function instead, `seek(t)`, and the renderer asks for `t = 0, 1/30, 2/30, ...` and screenshots each answer. Nothing runs in real time.

That is a good fit for Claude Code: a model can write a self-contained HTML/SVG/CSS file, look at stills of it, fix it, and render it, with no editor in the loop.

| What | How |
|---|---|
| 🧩 **Page contract** | `window.META = {w, h, fps, dur}` and `window.seek(t)` (may return a Promise) |
| 🖼️ `--still t out.jpg` | one frame, about a second; look before you render |
| 🎞️ `out.mp4` | H.264 yuv420p crf 16, `fps × dur` frames |
| 🔊 `--audio a.wav` | mux audio (AAC 256k) |
| 🔭 `--scale 2` | a 1920x1080 page becomes 3840x2160 |
| ✂️ `--end s` | render only the first seconds |
| 🧠 `skills/html-to-video/SKILL.md` | the contract, commands, checks and common mistakes, for Claude Code |

## 🚀 Install

<p align="center"><img src="assets/terminal.gif" alt="still, full render, ffprobe frame count, and the error for a page without META" width="88%"></p>

```sh
git clone https://github.com/Cray5TP/html-to-video-skill
cd html-to-video-skill
npm install && npx playwright install chromium
npm link                                   # optional: puts `html-to-video` on PATH
cp -r skills/html-to-video ~/.claude/skills/   # Windows: %USERPROFILE%\.claude\skills\ (or $CLAUDE_CONFIG_DIR/skills)
```

Needs Node 18+ and `ffmpeg`/`ffprobe` on PATH. Then:

```sh
node capture.mjs examples/bar-chart.html out/bar-chart.mp4
node capture.mjs examples/bar-chart.html --still 3 out/still.jpg
node capture.mjs page.html out.mp4 --audio music.wav --end 3 --scale 2
```

## 📊 Results

Three examples (4 s, 5 s, 4 s), 1920x1080, 30 fps. Each was rendered twice with `capture.mjs`, and recorded twice in real time with Playwright's `recordVideo` (the same page with a `?live` rAF loop). Frames were counted with `ffprobe -count_frames` and compared with `ffmpeg -f framemd5`. Run on an AMD Ryzen 9 7950X3D (32 threads), Windows, Node 26, Playwright 1.66, 2026-12-14. Raw numbers: [`analysis/results.json`](analysis/results.json).

| Example | Wanted frames | `capture.mjs` frames | Render s per video s | Screen recording |
|---|--:|--:|--:|---|
| `kinetic-title` | 120 | **120** | 1.74 | 120 frames, 25 fps, 4.8 s |
| `bar-chart` | 150 | **150** | 1.22 | 131 frames, 25 fps, 5.2 s |
| `logo-reveal` | 120 | **120** | 1.31 | 109 frames, 25 fps, 4.4 s |

- **Exact frame count: 3 of 3.** Every render has `fps × dur` frames, correct size, and is frame-for-frame identical when rendered twice (md5 of every decoded frame).
- **The recording never matches by design.** Its frame rate is fixed at 25 fps and its length follows the wall clock. Put on a 30 fps timeline (`ffmpeg fps=30`) it contains **24, 26 and 24 exactly duplicated frames**; `capture.mjs` output has 0, 1 and 6, and those are the intentional holds at the end of an animation.
- **Honest part: the recording was smooth.** In my runs it had no dropped frame intervals (every gap was 40 ms) and no stalled frames, in all three examples and also in `kinetic-title` recorded with all 32 threads busy. The difference is exactness and repeatability, not smoothness.
- **Cost:** rendering is slower than real time under load. With every core busy, `kinetic-title` took 2.99 s per video second, and still produced 120 identical frames.

<table><tr>
<td width="50%"><img src="assets/fig1.png" alt="Fig. 1 render time"><br><sub><b>Fig. 1</b> Seconds to render 1 s of 1080p30 video: 1.22 to 1.74, and 2.99 with all cores busy.</sub></td>
<td width="50%"><img src="assets/fig2.png" alt="Fig. 2 frame count"><br><sub><b>Fig. 2</b> Frames out vs. wanted: 120/150/120 from capture.mjs, 120/131/109 from a recording.</sub></td>
</tr><tr>
<td><img src="assets/fig3.png" alt="Fig. 3 duplicated frames"><br><sub><b>Fig. 3</b> Exact duplicate frames on a 30 fps timeline: 0/1/6 vs. 24/26/24.</sub></td>
<td><img src="assets/fig4.png" alt="Fig. 4 reproducibility"><br><sub><b>Fig. 4</b> Same page rendered twice: 3 of 3 identical with capture.mjs, 0 of 3 with a recording.</sub></td>
</tr></table>

**What good vs. bad looks like:** "frames out" should equal "frames wanted" exactly (frames per second times seconds); any other number means the video's timing is off. "Identical when rendered twice" should be all of them: it means you get the same video every time. For render speed, lower is better; 1.2 to 1.7 s of work per second of video is fine for short clips. The screen-recording columns are the comparison: their frame counts and lengths drift from what the page asked for, and they contain repeated frames.

Reproduce: `npm run bench` (about 2 minutes). Tests: `npm test`.

## ⚙️ How it works

1. Open the page in headless Chromium, wait for `window.META` and `window.seek`, wait for `document.fonts.ready`, set the viewport to `META.w x META.h`.
2. For frame `f` in `0 ... round(dur × fps) - 1`: `await seek(f / fps)`, take a JPEG screenshot (quality 95).
3. Pipe the JPEGs to `ffmpeg` (`libx264`, crf 16, yuv420p, faststart). The input rate is set to `fps`, so timing is exact by construction.
4. Optionally mux audio. `--scale n` sets the device scale factor, so a 1920x1080 layout is captured at `n×` pixels.

A page without the contract exits with code 1 and says so (`capture: the page must define window.META = {w, h, fps, dur} and window.seek(t). Not found.`); there is a test for it.

## 🛠️ Customize

- Change the encoder settings in `capture.mjs` (`-crf`, `-preset`, `-pix_fmt`); it is one `spawn` call.
- Add your own pages to `examples/`; `analysis/bench.mjs` lists the three example names at the top.
- The skill file is plain Markdown: edit the rules to match your house style.

## ⚠️ Limits

- Three small examples on one machine; times vary run to run (the same example measured 1.26, 1.61 and 1.74 s per video second in three runs while building this).
- The screen recording is Playwright's headless `recordVideo` (VP8, 25 fps), not OBS or a GPU capture; other recorders will differ.
- Text is rendered with system fonts (`Segoe UI`, falling back to `system-ui`/Arial), so glyph shapes differ across operating systems. Bundle a font file for identical output.
- Frames are JPEG (quality 95) before H.264, so this is not lossless.
- `<video>` and audio inside the page do not follow `seek(t)`. 4K (`--scale 2`) works but was not benchmarked.
- Only the first 1-second renders are covered by tests; the full-length renders are covered by the benchmark script.

## 📖 Words used here

- **MP4 / H.264 / yuv420p / crf / AAC**: a common video file; H.264 is how its pictures are squeezed; yuv420p is a colour format nearly every player understands; crf is a quality dial (lower means better quality and a bigger file); AAC is the sound format.
- **Frame / fps / dur**: a frame is one still picture of a video, fps is frames per second, and dur is the length in seconds. So 30 fps for 4 s means 120 frames.
- **1080p30 / 1920x1080 / 4K**: video size in pixels (dots) and speed; 1080p30 is a sharp picture at 30 frames per second, and 4K is four times as many pixels.
- **Frame-exact**: the number and timing of frames is exactly what was asked for.
- **HTML / SVG / CSS / JavaScript**: the languages web pages are written in: structure, drawings, styling, and behaviour.
- **`requestAnimationFrame` / wall clock / real time**: web animation that follows the real clock, so it can stutter when the computer is busy.
- **`seek(t)` / `window.META`**: the two things a page must provide here: `META` states its size, speed and length, and `seek(t)` shows exactly what the page looks like at time t.
- **Pure function**: something that always gives the same output for the same input, so rerunning gives the same video.
- **Headless browser / Chromium / Playwright**: a browser run without a visible window, the open-source engine behind Chrome, and the tool used to control it.
- **Screenshot / JPEG**: a picture of the page, saved in a common compressed format (quality 95 is high).
- **Pipe**: sending data straight from one program into another without saving a file in between.
- **ffmpeg / ffprobe / mux / PATH**: a free video program, its measuring tool, joining sound with video, and the list of places the computer looks for programs.
- **Device scale factor (`--scale`)**: how many real pixels each page pixel gets; 2 makes the video twice as wide and tall.
- **Node / npm**: the program that runs JavaScript outside a browser, and its add-on installer.
- **CLI / skill**: a tool you use by typing commands; and a folder of instructions that Claude Code loads to learn how to do a job.
- **Claude Code**: Anthropic's AI coding assistant.
- **Screen recording / VP8 / `recordVideo`**: filming the screen in real time; VP8 is its video format; `recordVideo` is Playwright's recorder.
- **md5 / framemd5**: a short fingerprint of data. Comparing fingerprints of every frame shows whether two videos are identical.
- **Duplicated frames / dropped frames / stalled frames**: the same picture shown twice in a row, frames missing, and a picture that froze.
- **Lossless**: no quality lost when saving. These videos are not lossless.
- **Mock / pytest-style tests (`npm test`)**: automatic checks of the code.

## ⭐ If this helped

Star the repo so others find it, and open an issue with a page that rendered wrong.

## 📄 License

MIT
