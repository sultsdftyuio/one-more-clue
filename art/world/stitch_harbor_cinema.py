"""Stitch our two Direction 1: Rainy Harbor Cinema painted plates seamlessly into optimized,
phone-safe Phaser 4 world tiles (plate-0.webp, plate-1.webp, plate-map.webp) and emit a
calibration grid image so room boxes, floors, stairs, and ambience align to the exact pixel!

World coordinate system (2 px/cm):
  Canvas: 6400 x 1800 px -> 3200 cm wide x 900 cm tall
  Tile 0: x = 0..3200 px    (Harbor FM Radio + Dock Alley + Halden Innovation Building)
  Tile 1: x = 3200..6400 px (Harbor Pier + Harbor Bakery & Bistro + Black Cat Antiques)
  Extent: x0 = 0, x1 = 3200 cm; z0 = -132 cm (wet cobblestones + storm drains), z1 = 768 cm (storm sky)
  Ground floor z = 0 sits at exact painted interior floor/curb y = 1536 px (85.33% down).
"""
from __future__ import annotations

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ARTIFACT_DIR = Path(r"C:\Users\sulta\.gemini\antigravity\brain\a11a8208-3ecc-4181-896c-b74cc29b3c45")
OUT_DIR = ROOT / "src" / "assets" / "world" / "harbor"
OUT_DIR.mkdir(parents=True, exist_ok=True)

LEFT_SRC = ARTIFACT_DIR / "cinema_plate_left_1798266270317.jpg"
RIGHT_SRC = ARTIFACT_DIR / "cinema_plate_right_1798266140576.jpg"

TILE_W = 3200
TILE_H = 1800
W = TILE_W * 2  # 6400 px
H = TILE_H      # 1800 px
P = 2.0         # 2 px/cm
# Ground floor z=0 is placed at y = 1536 px -> z1 = 1536 / 2 = 768 cm, z0 = -(1800 - 1536) / 2 = -132 cm
Z0 = -132.0
Z1 = 768.0


def find_curb_y(img: Image.Image) -> int:
    """Inspect dark horizontal curb band near bottom 82%..94% of image to verify alignment."""
    arr = np.array(img, dtype=np.float32)
    lum = arr.mean(axis=2)
    # Row-wise horizontal gradient strength near y = 84%..93%
    y0, y1 = int(img.height * 0.84), int(img.height * 0.93)
    diffs = np.abs(np.diff(lum[y0:y1], axis=0)).mean(axis=1)
    return y0 + int(np.argmax(diffs))


def main():
    left_raw = Image.open(LEFT_SRC).convert("RGB")
    right_raw = Image.open(RIGHT_SRC).convert("RGB")
    print(f"Native Left:  {left_raw.size}, curb_y={find_curb_y(left_raw)}")
    print(f"Native Right: {right_raw.size}, curb_y={find_curb_y(right_raw)}")

    # Resize each 16:9 panel crisply to 3200 x 1800 using high-quality Lanczos resampling
    left = left_raw.resize((TILE_W, TILE_H), Image.Resampling.LANCZOS)
    right = right_raw.resize((TILE_W, TILE_H), Image.Resampling.LANCZOS)

    # Exact measured vertical alignment from harbor-calibration-grid.png:
    # Shift right panel UP by 36 px (18 cm) so curb lines, ground floors (z=0), and 2nd floors (z=278) align pixel-for-pixel!
    # Mirror-reflect the bottom 36 px of wet cobblestones cleanly (zero stretched streak lines!).
    dy = -36
    shifted = Image.new("RGB", (TILE_W, TILE_H))
    shifted.paste(right, (0, dy))
    bot_mirror = right.crop((0, TILE_H + dy, TILE_W, TILE_H)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    shifted.paste(bot_mirror, (0, TILE_H + dy))
    right = shifted

    # Assemble full 6400 x 1800 seamless street
    full = Image.new("RGB", (W, H))
    full.paste(left, (0, 0))
    full.paste(right, (TILE_W, 0))

    # Feather the join column smoothly in stormy sky, harbor water & wet cobblestone curb so the seam disappears!
    arr = np.array(full, dtype=np.float32)
    seam = TILE_W
    half = 42
    for y_start, y_end, strength in ((0, 560, 0.85), (1530, H, 0.72)):
        left_edge = arr[y_start:y_end, seam - half - 1 : seam - half, :]
        right_edge = arr[y_start:y_end, seam + half : seam + half + 1, :]
        t = np.linspace(0.0, 1.0, half * 2, dtype=np.float32)[None, :, None]
        bridge = left_edge * (1.0 - t) + right_edge * t
        orig = arr[y_start:y_end, seam - half : seam + half, :]
        w_blend = (1.0 - np.abs(t * 2.0 - 1.0)) * strength
        arr[y_start:y_end, seam - half : seam + half, :] = orig * (1.0 - w_blend) + bridge * w_blend

    full = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")

    # Save clean overview preview
    full.resize((2400, 675), Image.Resampling.LANCZOS).save(HERE / "harbor-preview.png")

    # Save optimized phone-safe WebP tiles (quality 88 gives razor-sharp painterly detail + tiny download!)
    stale_p2 = OUT_DIR / "plate-2.webp"
    if stale_p2.exists():
        stale_p2.unlink()

    t0 = full.crop((0, 0, TILE_W, H))
    t1 = full.crop((TILE_W, 0, W, H))
    t0.save(OUT_DIR / "plate-0.webp", "WEBP", quality=88, method=6)
    t1.save(OUT_DIR / "plate-1.webp", "WEBP", quality=88, method=6)
    full.resize((4096, 1152), Image.Resampling.LANCZOS).save(OUT_DIR / "plate-map.webp", "WEBP", quality=84, method=6)
    for fn in ("plate-0.webp", "plate-1.webp", "plate-map.webp"):
        p = OUT_DIR / fn
        print(f"  {fn}: {p.stat().st_size // 1024} KB")

    # Emit a calibration grid overlay (half-res 3200x900) so we can verify exact room/floor/stair world cm!
    grid = full.resize((3200, 900), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(grid)
    # In half-res: 1 px = 1 cm! (x_cm = px_x, z_cm = Z1 - px_y)
    for x in range(0, 3200, 100):
        col = (255, 220, 80) if x % 200 == 0 else (120, 200, 255)
        draw.line([(x, 0), (x, 900)], fill=col, width=2 if x % 200 == 0 else 1)
        if x % 200 == 0:
            draw.rectangle([x + 2, 6, x + 56, 26], fill=(10, 12, 24))
            draw.text((x + 6, 10), f"x={x}", fill=(255, 230, 100))
    for z in range(-100, 750, 50):
        py = int(Z1 - z)
        col = (255, 90, 120) if z in (0, 250, 300) else (120, 255, 180)
        draw.line([(0, py), (3200, py)], fill=col, width=2 if z % 100 == 0 else 1)
        draw.rectangle([6, py - 18, 66, py - 2], fill=(10, 12, 24))
        draw.text((10, py - 15), f"z={z}", fill=(255, 150, 170) if z == 0 else (160, 255, 200))
    grid.save(HERE / "harbor-calibration-grid.png")
    print("Saved art/world/harbor-calibration-grid.png")


if __name__ == "__main__":
    main()
