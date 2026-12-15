"""Before/after for capture.mjs: a screen recording of the live page vs the frame-exact MP4, same page, same seconds.

  python analysis/before_after.py        (needs node + playwright + ffmpeg as in the README, plus `pip install playwright pillow`)
"""
import re
import subprocess
import tempfile
import textwrap
from pathlib import Path

import matplotlib
from PIL import Image, ImageDraw, ImageFont

W, PAD, PH = 1600, 40, 620  # canvas width, padding, panel image height
BG, PANEL, FG, DIM = (24, 24, 27), (39, 39, 42), (244, 244, 245), (161, 161, 170)


def _font(size, bold=False):
    name = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype(str(Path(matplotlib.get_data_path()) / "fonts" / "ttf" / name), size)


def grid(imgs, cols=2, w=380, h=300):
    """Tile images into a grid of cells (each fitted into w x h on white)."""
    rows = -(-len(imgs) // cols)
    g = Image.new("RGB", (cols * w, rows * h), "white")
    for i, im in enumerate(imgs):
        im = im.convert("RGB")
        im.thumbnail((w - 8, h - 8))
        g.paste(im, ((i % cols) * w + (w - im.width) // 2, (i // cols) * h + (h - im.height) // 2))
    return g


def compose(before, after, cap_before, cap_after, out):
    """Two labelled panels on a dark background, a short caption under each."""
    pw = (W - 3 * PAD) // 2
    ims = []
    for im in (before, after):
        im = im.convert("RGB")
        im.thumbnail((pw - 24, PH - 24))
        ims.append(im)
    ph = max(im.height for im in ims) + 24
    canvas = Image.new("RGB", (W, PAD + 70 + ph + 120), BG)
    d = ImageDraw.Draw(canvas)
    for k, (im, label, cap, col) in enumerate(zip(ims, ("Before", "After"), (cap_before, cap_after),
                                                  ((239, 120, 70), (52, 211, 153)))):
        x = PAD + k * (pw + PAD)
        d.text((x, PAD), label, font=_font(34, True), fill=col)
        d.rounded_rectangle((x, PAD + 70, x + pw, PAD + 70 + ph), 12, fill=PANEL)
        canvas.paste(im, (x + (pw - im.width) // 2, PAD + 70 + (ph - im.height) // 2))
        d.multiline_text((x, PAD + 70 + ph + 18), "\n".join(textwrap.wrap(cap, 62)), font=_font(19), fill=DIM, spacing=6)
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out)

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / "examples" / "bar-chart.html"
tmp = Path(tempfile.mkdtemp())
VW, VH, DUR = 1920, 1080, 5  # the page's META, see bar-chart.html


def frames(video):
    """Frame count and duration of a video, decoded for real (not read from the header)."""
    out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                          "stream=nb_read_frames,duration:format=duration", "-of", "default=nw=1", str(video)],
                         capture_output=True, text=True, check=True).stdout
    return int(re.search(r"nb_read_frames=(\d+)", out).group(1)), float(re.search(r"duration=([\d.]+)", out).group(1))


def strip(video, times):
    ims = []
    for i, t in enumerate(times):
        f = tmp / f"{video.stem}-{i}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(video), "-frames:v", "1", "-vf", "scale=640:-1", str(f)], check=True)
        ims.append(Image.open(f).copy())
    return grid(ims, cols=2, w=660, h=380)


# before: a real-time screen recording of the page (what a recorder gives you)
with sync_playwright() as p:
    b = p.chromium.launch(args=["--force-color-profile=srgb", "--hide-scrollbars"])
    ctx = b.new_context(viewport={"width": VW, "height": VH}, record_video_dir=str(tmp / "rec"), record_video_size={"width": VW, "height": VH})
    pg = ctx.new_page()
    pg.goto(PAGE.as_uri() + "?live")
    pg.wait_for_timeout(DUR * 1000 + 500)
    ctx.close()
    b.close()
rec = next((tmp / "rec").iterdir())
# after: the frame-exact render
mp4 = tmp / "render.mp4"
subprocess.run(["node", str(ROOT / "capture.mjs"), str(PAGE), str(mp4)], check=True, cwd=ROOT)

(nb, db), (na, da) = frames(rec), frames(mp4)
times = (0.5, 1.5, 2.5, 3.5)
compose(strip(rec, times), strip(mp4, times),
        f"Screen recording of the live page: {nb} frames, {db:.2f} s for a {DUR} s animation (frames at t = 0.5, 1.5, 2.5, 3.5 s)",
        f"capture.mjs render: {na} frames, {da:.2f} s, exactly fps x seconds (same four times)",
        ROOT / "assets" / "before-after.png")
