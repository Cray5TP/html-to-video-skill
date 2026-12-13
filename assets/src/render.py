"""Renders the README stills from these HTML files. Run: python render.py   (needs playwright for python + chromium)."""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent
SIZES = {"hero": (1280, 640), "figs": (1700, 1000)}
FIGS = ["f1", "f2", "f3", "f4"]  # element ids in figs.html, saved as fig1..fig4.png

def write_data():
    """Expose analysis/results.json to the pages (file:// pages cannot fetch)."""
    r = json.loads((HERE.parents[1] / "analysis" / "results.json").read_text(encoding="utf8"))
    (HERE / "data.js").write_text("window.R = " + json.dumps(r) + ";\n", encoding="utf8")

def shoot(page, name, w, h):
    page.set_viewport_size({"width": w, "height": h})
    page.goto((HERE / f"{name}.html").as_uri())
    page.wait_for_load_state("networkidle")
    page.evaluate("document.fonts.ready")
    if name == "figs":
        for i, f in enumerate(FIGS, 1):
            page.locator("#" + f).screenshot(path=str(OUT / f"fig{i}.png"))
            print("wrote", OUT / f"fig{i}.png")
    else:
        page.screenshot(path=str(OUT / f"{name}.png"), clip={"x": 0, "y": 0, "width": w, "height": h})
        print("wrote", OUT / f"{name}.png")

if __name__ == "__main__":
    write_data()
    names = sys.argv[1:] or list(SIZES)
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(device_scale_factor=2)
        for n in names:
            shoot(page, n, *SIZES[n])
        b.close()
