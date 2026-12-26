"""Demo 2 Foreground Occluder Cutter — cuts clean foreground props directly from our painted
Direction 1: Rainy Harbor Cinema plates (plate-0.webp, plate-1.webp) with soft feathered alpha
masks so Night-in-the-Woods characters physically walk BEHIND desks, counters, consoles & streetlamps!

Outputs under src/assets/world/harbor/front/:
  alley-lamp.webp, pier-lamp.webp, studio-console.webp, halden-desk.webp,
  bakery-counter.webp, antiques-counter.webp
"""
from __future__ import annotations

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT_DIR = ROOT / "src" / "assets" / "world" / "harbor"
FRONT_DIR = OUT_DIR / "front"
FRONT_DIR.mkdir(parents=True, exist_ok=True)

P = 2.0
X0, Z1 = 0.0, 768.0


def sx(x: float) -> int:
    return round((x - X0) * P)


def sy(z: float) -> int:
    return round((Z1 - z) * P)


def cut_box(full: Image.Image, name: str, x0: float, z0: float, x1: float, z1: float, poly_cm: list[tuple[float, float]] | None = None, feather: float = 2.0):
    px0, py0, px1, py1 = sx(x0), sy(z1), sx(x1), sy(z0)
    crop = full.crop((px0, py0, px1, py1)).convert("RGBA")
    w, h = crop.size
    mask = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(mask)
    if poly_cm:
        pts = [(sx(x) - px0, sy(z) - py0) for x, z in poly_cm]
        draw.polygon(pts, fill=255)
    else:
        draw.rounded_rectangle([2, 2, w - 3, h - 3], radius=6, fill=255)
    if feather > 0:
        mask = mask.filter(ImageFilter.GaussianBlur(feather))
    crop.putalpha(mask)
    crop.save(FRONT_DIR / f"{name}.webp", "WEBP", quality=92, method=6)
    print(f"  front/{name}.webp: {w}x{h}")


def main():
    p0 = Image.open(OUT_DIR / "plate-0.webp").convert("RGB")
    p1 = Image.open(OUT_DIR / "plate-1.webp").convert("RGB")
    full = Image.new("RGB", (p0.width + p1.width, p0.height))
    full.paste(p0, (0, 0))
    full.paste(p1, (p0.width, 0))

    # Cut foreground props at their exact calibrated Direction 1 pixel boxes!
    # 1. Dock Alley cast-iron streetlamp pole + lantern (x=678..752)
    cut_box(
        full,
        "alley-lamp",
        670,
        -24,
        760,
        280,
        poly_cm=[(688, -14), (712, -14), (712, 212), (754, 224), (754, 274), (682, 274), (682, 212)],
        feather=1.8,
    )
    # 2. Harbor Pier cast-iron streetlamp (x=1830..1892)
    cut_box(
        full,
        "pier-lamp",
        1815,
        -24,
        1905,
        280,
        poly_cm=[(1838, -20), (1882, -20), (1874, 200), (1894, 226), (1894, 276), (1826, 276), (1826, 226), (1846, 200)],
        feather=1.8,
    )
    # 3. Harbor FM Studio broadcast console (waist height so Nora's face & headphones stay 100% clear!)
    cut_box(full, "studio-console", 218, 282, 470, 352, feather=2.0)
    # 4. Halden Reception Desk (waist height)
    cut_box(full, "halden-desk", 1288, 2, 1454, 74, feather=2.0)
    # 5. Harbor Bakery Counter (waist height so Marco's face, mustache & apron stand proudly above it!)
    cut_box(full, "bakery-counter", 2174, 2, 2392, 80, feather=2.0)
    # 6. Black Cat Antiques Counter (waist height so Arthur's spectacles, bow tie & waistcoat stay 100% visible!)
    cut_box(full, "antiques-counter", 2816, 2, 3018, 80, feather=2.0)
    print("Done cutting Demo 2 Direction 1 foreground occluders!")


if __name__ == "__main__":
    main()
