"""Cut walk-behind furniture occluders for Cases 002, 003 and 004 straight from their painted plates.

    python art/world/cut_occluders.py

Writes crisp RGBA WebP cutouts under src/assets/world/<caseId>/front/<id>.webp matching the exact
outline boxes registered in src/lib/world/plates.ts.
"""
from __future__ import annotations

import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT_ROOT = os.path.join(ROOT, "src", "assets", "world")
P = 2.0
X0, Z1 = -60.0, 780.0

# Each entry: id -> (x0, z0, x1, z1) in world cm
OCCLUDERS = {
    "case-002": {
        "studioA-desk": (334, 318, 572, 408),
        "control-desk": (846, 318, 1090, 405),
        "green-sofa": (82, 18, 302, 128),
    },
    "case-003": {
        "pastry-island": (252, 318, 638, 412),
        "pass-counter": (1054, 318, 1502, 414),
        "table9-bar": (1984, 18, 2426, 126),
    },
    "case-004": {
        "lounge-table": (396, 318, 504, 382),
        "boot-bench": (1604, 318, 1789, 372),
        "boiler-desk": (636, 18, 750, 108),
    },
}


def cut_case(case_id: str, boxes: dict[str, tuple[float, float, float, float]]):
    d = os.path.join(OUT_ROOT, case_id)
    p0 = Image.open(os.path.join(d, "plate-0.webp")).convert("RGBA")
    p1 = Image.open(os.path.join(d, "plate-1.webp")).convert("RGBA")
    full = Image.new("RGBA", (p0.width + p1.width, p0.height))
    full.paste(p0, (0, 0))
    full.paste(p1, (p0.width, 0))

    front = os.path.join(d, "front")
    os.makedirs(front, exist_ok=True)
    for oid, (x0, z0, x1, z1) in boxes.items():
        px0 = round((x0 - X0) * P)
        py0 = round((Z1 - z1) * P)
        px1 = round((x1 - X0) * P)
        py1 = round((Z1 - z0) * P)
        crop = full.crop((px0, py0, px1, py1))
        out = os.path.join(front, f"{oid}.webp")
        crop.save(out, "WEBP", quality=92, method=6)
        print(f"{case_id}/front/{oid}.webp: {crop.size[0]}x{crop.size[1]} ({os.path.getsize(out) // 1024} KB)")


def main():
    for cid, boxes in OCCLUDERS.items():
        cut_case(cid, boxes)


if __name__ == "__main__":
    main()
