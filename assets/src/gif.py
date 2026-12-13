"""Makes the README GIFs: animated HTML pages that define render(t), plus the 3 example videos."""
import pathlib, shutil, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[1]
GIFS = {"flow": (960, 540, 8.0), "terminal": (960, 600, 16.0)}
EXAMPLES = ["kinetic-title", "bar-chart", "logo-reveal"]
FPS = 15
FFMPEG = shutil.which("ffmpeg") or "ffmpeg"
PAL = "split[a][b];[a]palettegen=max_colors=192:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle"

def make(name):
    w, h, dur = GIFS[name]
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        b = p.chromium.launch(); page = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        page.goto((HERE / f"{name}.html").as_uri()); page.wait_for_load_state("networkidle"); page.evaluate("document.fonts.ready")
        for i in range(int(dur * FPS)):
            page.evaluate(f"render({i / FPS})")
            page.screenshot(path=f"{tmp}/f{i:04d}.png")
        b.close()
        out = HERE.parent / f"{name}.gif"
        subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{tmp}/f%04d.png", "-vf", PAL, "-loop", "0", str(out)], check=True)
        print("wrote", out, out.stat().st_size // 1024, "KB")

def example(name):
    """GIF of a real capture.mjs output (renders the mp4 first, then converts)."""
    mp4 = ROOT / "out" / f"{name}.mp4"
    subprocess.run(["node", str(ROOT / "capture.mjs"), str(ROOT / "examples" / f"{name}.html"), str(mp4)], check=True, stdout=subprocess.DEVNULL)
    out = HERE.parent / f"{name}.gif"
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", str(mp4), "-vf", f"fps={FPS},scale=640:-1:flags=lanczos,{PAL}", "-loop", "0", str(out)], check=True)
    print("wrote", out, out.stat().st_size // 1024, "KB")

if __name__ == "__main__":
    for n in sys.argv[1:] or [*GIFS, *EXAMPLES]:
        example(n) if n in EXAMPLES else make(n)
