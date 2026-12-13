---
name: html-to-video
description: Make a video by writing one HTML file and rendering it to a frame-exact MP4 with ffmpeg. Use when the user asks for an animated title, logo reveal, chart animation, explainer clip, lower third or any short motion graphic that can be drawn in the browser, or asks to turn an HTML/CSS/SVG/canvas animation into mp4. Not for editing existing footage.
---

# html-to-video

You write the animation as **one HTML file**. A small CLI (`html-to-video`, or `node capture.mjs` in the repo root) opens it in headless Chromium, calls `seek(t)` for every frame, screenshots it and pipes the frames to ffmpeg. The page never runs in real time, so the video has exactly `fps x dur` frames and the same page always gives the same video.

## Setup (once)

```sh
git clone https://github.com/Cray5TP/html-to-video-skill && cd html-to-video-skill
npm install && npx playwright install chromium
npm link            # puts `html-to-video` on PATH (or call `node capture.mjs` from the repo root)
```

`ffmpeg` and `ffprobe` must be on PATH. Check with `ffmpeg -version`. If the command is missing, tell the user and stop; do not install system packages yourself.

## The page contract

The page must define two globals, before or at load:

```html
<script>
window.META = { w: 1920, h: 1080, fps: 30, dur: 4 };   // pixels, frames per second, seconds
window.seek = (t) => { /* draw the page exactly as it looks at t seconds */ };
seek(0);                                                // show something sensible without the CLI
</script>
```

Rules, all of them matter:

1. **`seek(t)` is a pure function of `t`.** Set styles/attributes/canvas from `t` only. Calling `seek(2)` then `seek(1)` must give the same picture as calling `seek(1)` directly. Jumps backwards are normal.
2. **No time of its own.** No `requestAnimationFrame` timing, `setTimeout`, `setInterval`, `Date.now()`, `performance.now()`. No CSS `transition`, no CSS `@keyframes` (they run on the wall clock). Use `t` and your own easing functions.
3. **No unseeded randomness.** Replace `Math.random()` with a small seeded PRNG (mulberry32) created once at load, and derive per-element values from the element index, not from call order.
4. **Fonts and images are ready before frame 0.** The CLI waits for `document.fonts.ready`, but a web font that nothing uses yet is not loaded. Put the text in the DOM at load, or `await document.fonts.load('700 1em "Name"')`. `seek` may return a Promise (the CLI awaits it): use that for `img.decode()`. Prefer system fonts or a local `@font-face` file; remote fonts make renders depend on the network.
5. **Fixed size.** The viewport is set to `META.w x META.h`. Lay the page out in those pixels (`#stage{width:1920px;height:1080px;overflow:hidden}`), not in `vw`/`vh` tricks that you have not checked.
6. **Hold by clamping.** `const p = Math.min(1, Math.max(0, (t - start) / length))`, then ease `p`. After `dur` the last state just stays.
7. Optional: add a `?live` preview that plays the animation in real time by calling `seek(elapsed)` from `requestAnimationFrame`. It is for people watching the page in a browser; the CLI never uses it.

Minimal skeleton to start from: copy the closest file in `examples/` (`kinetic-title.html`, `bar-chart.html`, `logo-reveal.html`) and change it.

## Commands

```sh
html-to-video page.html out.mp4                      # full render, H.264, yuv420p, crf 16
html-to-video page.html --still 2.5 out.jpg          # one frame at t = 2.5 s
html-to-video page.html out.mp4 --end 1              # only the first second
html-to-video page.html out.mp4 --scale 2            # 1920x1080 page -> 3840x2160 video
html-to-video page.html out.mp4 --audio music.wav    # mux audio, AAC 256k, cut to the shorter stream
html-to-video page.html out.mp4 --timeout 60         # seconds to wait for META and seek (default 30)
```

Exit code 1 with a message on stderr if the page has no `META`/`seek`, `META` is malformed, or ffmpeg fails.

## Checks (do these before the long render)

1. **Stills first.** Render 4 to 6 stills at the key moments (start, mid-animation, just after each element settles, end) and look at every one. Fix overlap, clipped text, wrong colours here; a still takes about a second.
2. **Short render.** `--end 1` and open or probe it. Catches a broken page cheaply.
3. **Full render, then verify the numbers:**
   ```sh
   ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_read_frames -of default=nw=1 out.mp4
   ```
   `nb_read_frames` must equal `fps x dur`, width/height must equal `META.w`/`META.h` (times `--scale`).
4. Report to the user: the output path (full), size, duration, frame count. Say what you did not check (for example: you did not watch the full video in motion).

Render time is roughly 1.2 to 1.7 s per second of 1080p30 video on a fast desktop, longer for heavy blur/shadows or `--scale 2`. For a clip over about 20 s, run it in the background and tell the user.

## Common mistakes

- **Animation looks frozen or all frames identical.** The page animates with CSS `@keyframes`/`transition` or rAF instead of `seek(t)`. Move that logic into `seek`.
- **Different result on each render.** Unseeded `Math.random()`, `Date.now()`, or state that `seek` mutates (accumulating values). Make `seek` stateless.
- **Text jumps or reflows at the first frame.** The web font loaded late. Use system fonts or wait for the font as in rule 4.
- **Wrong frame count.** `fps x dur` is rounded: `dur: 4.01` at 30 fps gives 120 frames. Use whole-frame durations.
- **Blurry or oversized stage.** The page was laid out for a different width than `META.w`. Fix the stage to `META.w x META.h`.
- **Page error in the console.** The CLI prints `page error: ...` from the page; fix it, the render usually still runs but looks wrong.
- **Video or audio elements inside the page.** `<video>` does not follow `seek(t)`. Pre-extract frames to images and swap `img.src` in `seek`, or make the video outside and use `--audio` for the sound.
- **Huge `box-shadow`/`filter: blur` on large areas** make every frame slow; use them on small elements or pre-render them.
