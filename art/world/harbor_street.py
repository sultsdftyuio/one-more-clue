"""Cozy Harbor Old Town — 4-Building Direction 1: Rainy Harbor Cinema (2 px/cm, 7600 x 1760).

Matches our approved Direction 1 (Rainy Harbor Cinema) art direction + Night in the Woods animal cast:
  - Stormy coastal cloud sky, misty shipyard cranes, fishing trawler, wooden pallets & dumpsters
  - Weathered dark wet brickwork, conduit pipes, fire escapes, iron streetlamps, storm drains
  - Real vertically-mirrored, rippled wet-cobblestone puddle reflections along the foreground street!
  - ONLY 4 Iconic Buildings (tighter, richer, zero wasted empty walking):
      1. Harbor FM 99.1 Radio       (x =   40 ..  620 cm)  — weathered brick, pink ON AIR booth, tape deck, rooftop mast
      2. Harbor Dock Alley          (x =  620 ..  880 cm)  — foggy shipyard cranes, trawler, pallets, dumpster, streetlamp
      3. HALDEN INNOVATION BUILDING (x =  880 .. 2560 cm)  — THE BIG 6-ROOM CENTERPIECE seamlessly seated in the rainy street
      4. Harbor Pier Gap            (x = 2560 .. 2740 cm)  — misty lighthouse beam, sailboat, barrels, string lights
      5. Harbor Bakery & Bistro     (x = 2740 .. 3180 cm)  — warm amber sanctuary, brick oven, pastry display, candlelit bistro
      6. Black Cat Antiques         (x = 3230 .. 3700 cm)  — mossy slate gable, glowing emerald lamp, grandfather clock, attic piano

Outputs under src/assets/world/harbor/:
  plate-0.webp (3800x1760), plate-1.webp (3800x1760), plate-map.webp (4096x1024)
"""
from __future__ import annotations

import math
import random
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "art"))
sys.path.insert(0, str(HERE))

import numpy as np  # noqa: E402
import skia  # noqa: E402
from PIL import Image, ImageFilter  # noqa: E402

from cinema.film import font, text  # noqa: E402
from cinema.look import Look, finish  # noqa: E402
from cinema.textures import _fbm, _slate, _tile, _weave, _wood  # noqa: E402

OUT_DIR = ROOT / "src" / "assets" / "world" / "harbor"
OUT_DIR.mkdir(parents=True, exist_ok=True)
HALDEN_PLATE = ROOT / "src" / "assets" / "world" / "case-001" / "plate-0.webp"

P = 2.0  # 2 px per cm
XMIN, XMAX = -60.0, 3740.0
ZMIN, ZMAX = -80.0, 800.0
W = round((XMAX - XMIN) * P)  # 7600 px
H = round((ZMAX - ZMIN) * P)  # 1760 px
CUTS_CM = [1840.0]            # 2 clean phone-safe tiles: 3800 + 3800 px (both <= 4096!)

INK = "#0E1221"
OUTL = "#1B1824"
FB = 18.0
CEIL = 12.0

# Halden Innovation Building footprint on our 4-building street (x=880..2560 cm = 1680 cm wide = 3360 px)
HALDEN_X0 = 880.0
HALDEN_W_CM = 1680.0

ROOMS = {
    "records": (56.0, 604.0, 0.0, 265.0),
    "studio": (56.0, 604.0, 285.0, 535.0),
    "bakery": (2756.0, 3164.0, 0.0, 260.0),
    "bistro": (2756.0, 3164.0, 280.0, 515.0),
    "antiques": (3246.0, 3684.0, 0.0, 265.0),
    "attic": (3246.0, 3684.0, 285.0, 515.0),
}

LIGHTS = {
    "records": ((0.34, 0.32, 0.44), [(210, 215, 220, (1.20, 0.94, 0.78)), (460, 215, 215, (1.16, 0.98, 0.86))]),
    "studio": ((0.22, 0.25, 0.40), [(340, 465, 260, (1.46, 0.56, 0.96)), (160, 415, 200, (0.58, 1.04, 1.32)), (500, 440, 185, (0.88, 0.94, 1.20))]),
    "bakery": ((0.56, 0.44, 0.36), [(2845, 112, 240, (1.52, 1.04, 0.50)), (3035, 215, 225, (1.36, 1.12, 0.76))]),
    "bistro": ((0.44, 0.36, 0.42), [(2865, 455, 195, (1.32, 1.04, 0.70)), (3060, 455, 195, (1.32, 1.04, 0.70))]),
    "antiques": ((0.26, 0.36, 0.38), [(3465, 145, 235, (0.58, 1.38, 1.02)), (3605, 215, 185, (1.22, 1.04, 0.74)), (3310, 175, 165, (0.94, 0.96, 0.76))]),
    "attic": ((0.36, 0.32, 0.42), [(3465, 455, 240, (1.28, 1.04, 0.72))]),
}


def sx(x: float) -> float:
    return (x - XMIN) * P


def sy(z: float) -> float:
    return (ZMAX - z) * P


def rect_cm(x0: float, z0: float, x1: float, z1: float) -> skia.Rect:
    return skia.Rect.MakeLTRB(sx(min(x0, x1)), sy(max(z0, z1)), sx(max(x0, x1)), sy(min(z0, z1)))


def hex_col(h: str, a: float = 1.0) -> int:
    s = h.lstrip("#")
    return skia.Color(int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), int(max(0.0, min(1.0, a)) * 255))


def fill(h: str, a: float = 1.0, blend=None) -> skia.Paint:
    p = skia.Paint(Color=hex_col(h, a), AntiAlias=True, Style=skia.Paint.kFill_Style)
    if blend is not None:
        p.setBlendMode(blend)
    return p


def pen(h: str = OUTL, w_cm: float = 1.1, a: float = 1.0) -> skia.Paint:
    return skia.Paint(
        Color=hex_col(h, a),
        AntiAlias=True,
        Style=skia.Paint.kStroke_Style,
        StrokeWidth=w_cm * P,
        StrokeCap=skia.Paint.kRound_Cap,
        StrokeJoin=skia.Paint.kRound_Join,
    )


def lhex(rgb_vals) -> str:
    return "#%02X%02X%02X" % tuple(int(np.clip(v / 2.0 * 255.0, 0, 255)) for v in rgb_vals)


_TEX_CACHE: dict[str, skia.Image] = {}


def _make_plaster(hex_a: str, hex_b: str, seed: int) -> np.ndarray:
    a = np.array([int(hex_a.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)], dtype=np.float32)
    b = np.array([int(hex_b.lstrip("#")[i:i+2], 16) for i in (0, 2, 4)], dtype=np.float32)
    n = np.clip(_fbm(seed, 42, 4) * 0.25 + 0.5, 0, 1)[..., None]
    fine = np.random.default_rng(seed + 9).normal(0, 5.0, (512, 512, 1)).astype(np.float32)
    return np.clip(a * (1 - n) + b * n + fine, 0, 255)


def tex_paint(key: str, tile_cm: float = 120.0, dx: float = 0.0, a: float = 1.0) -> skia.Paint:
    if key not in _TEX_CACHE:
        makers = {
            "wood_warm": lambda: _wood("#3A2114", "#7C4E30", seed=11),
            "wood_dark": lambda: _wood("#221512", "#4E3224", seed=23),
            "wood_oak": lambda: _wood("#4D311E", "#996842", seed=31),
            "plaster_bakery": lambda: _make_plaster("#693D2D", "#8F5A42", seed=41),
            "plaster_bistro": lambda: _make_plaster("#422833", "#694150", seed=43),
            "plaster_antiques": lambda: _make_plaster("#1B3632", "#325951", seed=47),
            "plaster_attic": lambda: _make_plaster("#2A2227", "#47383B", seed=53),
            "plaster_records": lambda: _make_plaster("#2D2133", "#4E374F", seed=59),
            "plaster_studio": lambda: _make_plaster("#151A2E", "#262D4A", seed=61),
            "storm_clouds": lambda: _make_plaster("#131D30", "#2A3C54", seed=101),
            "slate": lambda: _slate(seed=29),
            "weave": lambda: _weave(),
            "tile_warm": lambda: _tile("#C9B89C", "#6E5F4E", seed=19),
        }
        rgb = np.clip(makers[key](), 0, 255).astype(np.uint8)
        rgba = np.dstack([rgb, np.full(rgb.shape[:2], 255, np.uint8)])
        _TEX_CACHE[key] = skia.Image.fromarray(np.ascontiguousarray(rgba), colorType=skia.kRGBA_8888_ColorType).withDefaultMipmaps()
    m = skia.Matrix()
    scale = (tile_cm * P) / 512.0
    m.setScale(scale, scale)
    m.postTranslate(dx * P, 0)
    sampling = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
    p = skia.Paint(Shader=_TEX_CACHE[key].makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, sampling, m), AntiAlias=True)
    if a < 1.0:
        p.setAlpha(int(a * 255))
    return p


def drop_shadow(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, blur_cm: float = 5.0, a: float = 0.36):
    sh = fill("#07050C", a)
    sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur_cm * P))
    c.drawRect(rect_cm(x0 + 3, z0 - 3, x1 + 3, z1 - 3), sh)


def floor_shadow(c: skia.Canvas, cx: float, z: float, rx: float, a: float = 0.44):
    sh = fill("#06040A", a)
    sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 4.5 * P))
    c.drawOval(rect_cm(cx - rx, z - 4, cx + rx, z + 5), sh)


def radial_glow(c: skia.Canvas, x: float, z: float, r_cm: float, col: str, a: float = 0.75):
    cx, cy, r = sx(x), sy(z), r_cm * P
    p = skia.Paint(
        AntiAlias=True,
        BlendMode=skia.BlendMode.kPlus,
        Shader=skia.GradientShader.MakeRadial((cx, cy), r, [hex_col(col, a), hex_col(col, a * 0.35), hex_col(col, 0.0)], [0.0, 0.45, 1.0]),
    )
    c.drawCircle(cx, cy, r, p)


def poly_cm(pts: list[tuple[float, float]]) -> skia.Path:
    p = skia.Path()
    p.moveTo(sx(pts[0][0]), sy(pts[0][1]))
    for x, z in pts[1:]:
        p.lineTo(sx(x), sy(z))
    p.close()
    return p


def box(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, col: str, outline: float = 1.0, r_cm: float = 0.0, a: float = 1.0, shadow: bool = False):
    if shadow:
        drop_shadow(c, x0, z0, x1, z1, 4.0, 0.30)
    r = rect_cm(x0, z0, x1, z1)
    if r_cm > 0:
        rr = skia.RRect.MakeRectXY(r, r_cm * P, r_cm * P)
        c.drawRRect(rr, fill(col, a))
        if outline > 0:
            c.drawRRect(rr, pen(OUTL, outline))
    else:
        c.drawRect(r, fill(col, a))
        if outline > 0:
            c.drawRect(r, pen(OUTL, outline))


def wtext(c: skia.Canvas, s: str, x: float, z: float, size_cm: float, col: str, align="center", face="display", a=1.0, blur=0.0):
    c.save()
    c.translate(sx(x), sy(z))
    c.scale(P, P)
    paint = fill(col, a)
    if blur > 0:
        paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    text(c, s, 0, 0, font(face, size_cm), paint, align=align)
    c.restore()


def brick_pattern(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, cols: tuple[str, ...], mortar: str, bw: float = 20.0, bh: float = 9.5):
    c.save()
    c.clipRect(rect_cm(x0, z0, x1, z1))
    c.drawRect(rect_cm(x0, z0, x1, z1), fill(mortar))
    rng = random.Random(int(x0 * 17 + z0 * 31))
    row, z = 0, z0
    while z < z1:
        off = (row % 2) * (bw * 0.5)
        x = x0 - off
        while x < x1:
            col = rng.choice(cols)
            c.drawRect(rect_cm(x + 0.9, z + 0.9, x + bw - 0.9, z + bh - 0.9), fill(col))
            c.drawLine(sx(x + 1.5), sy(z + bh - 1.3), sx(x + bw - 1.5), sy(z + bh - 1.3), pen("#FFF4E0", 0.5, 0.12))
            x += bw
        z += bh
        row += 1
    # Subtle rain-damp vertical weathering streaks on brick exterior!
    for sx_drip in range(int(x0) + 18, int(x1) - 18, 46):
        c.drawRect(rect_cm(sx_drip, z0, sx_drip + 10, z1), fill("#0B0F1A", rng.uniform(0.08, 0.18)))
    c.restore()


def scalloped_roof(c: skia.Canvas, x0: float, z_eave: float, x_peak: float, z_peak: float, x1: float, tile_cols: tuple[str, ...]):
    roof_poly = poly_cm([(x0 - 20, z_eave - 4), (x_peak, z_peak + 12), (x1 + 20, z_eave - 4), (x1 + 12, z_eave - 16), (x_peak, z_peak - 8), (x0 - 12, z_eave - 16)])
    c.save()
    c.clipPath(poly_cm([(x0 - 18, z_eave - 6), (x_peak, z_peak + 10), (x1 + 18, z_eave - 6)]))
    c.drawRect(rect_cm(x0 - 22, z_eave - 12, x1 + 22, z_peak + 14), fill(tile_cols[0]))
    rng = random.Random(int(x0 * 13))
    z, row = z_eave - 6, 0
    while z < z_peak + 8:
        x = x0 - 20 + (row % 2) * 8.0
        while x < x1 + 20:
            rr = skia.RRect.MakeRectXY(rect_cm(x, z, x + 15, z + 15), 4 * P, 4 * P)
            c.drawRRect(rr, fill(rng.choice(tile_cols)))
            c.drawRRect(rr, pen(OUTL, 0.65, 0.7))
            x += 16
        z += 13
        row += 1
    c.restore()
    c.drawPath(roof_poly, pen(OUTL, 1.8))


def rich_room_shell(c: skia.Canvas, name: str, wall_tex: str, floor_tex: str, trim: str, wainscot: str, crown: str = "#2C2736"):
    x0, x1, z0, z1 = ROOMS[name]
    r = rect_cm(x0, z0, x1, z1)
    c.drawRect(r, tex_paint(wall_tex, 145.0, dx=x0))
    c.drawRect(r, tex_paint("weave", 85.0, dx=x0, a=0.14))
    c.drawRect(rect_cm(x0, z0 + FB, x1, z0 + FB + 56), fill(wainscot, 0.58))
    for px in range(int(x0) + 14, int(x1) - 24, 52):
        box(c, px, z0 + FB + 8, px + 40, z0 + FB + 48, wainscot, outline=0.7, a=0.45)
    box(c, x0, z0 + FB + 54, x1, z0 + FB + 61, trim, outline=0.9)
    c.drawRect(rect_cm(x0, z0, x1, z0 + FB), tex_paint(floor_tex, 70.0, dx=x0))
    c.drawRect(rect_cm(x0, z0, x1, z0 + FB), skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(z0 + FB)), (0, sy(z0))], [hex_col("#000000", 0.38), hex_col("#000000", 0.0)])))
    box(c, x0, z0 + FB, x1, z0 + FB + 8, trim, outline=0.9)
    box(c, x0, z1 - CEIL, x1, z1, crown, outline=1.0)
    c.drawRect(rect_cm(x0, z1 - 56, x1, z1 - CEIL), skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(z1 - CEIL)), (0, sy(z1 - 56))], [hex_col("#06050E", 0.52), hex_col("#06050E", 0.0)])))
    c.drawRect(rect_cm(x0, z0, x0 + 34, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(sx(x0), 0), (sx(x0 + 34), 0)], [hex_col("#06050E", 0.48), hex_col("#06050E", 0.0)])))
    c.drawRect(rect_cm(x1 - 34, z0, x1, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(sx(x1), 0), (sx(x1 - 34), 0)], [hex_col("#06050E", 0.48), hex_col("#06050E", 0.0)])))


def draw_rich_stairs(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, steps: int = 10):
    carriage = poly_cm([(x0, z0), (x1, z1), (x1, z1 - 14), (x0 + 10, z0)])
    c.drawPath(carriage, fill("#261A18", 0.88))
    c.drawPath(carriage, pen(OUTL, 1.0))
    dx, dz = (x1 - x0) / steps, (z1 - z0) / steps
    for i in range(steps):
        px, pz = x0 + (i + 0.5) * dx, z0 + i * dz + 6
        c.drawLine(sx(px), sy(pz), sx(px), sy(pz + 42), pen("#52382B", 1.2))
    for i in range(steps):
        px, pz = x0 + i * dx, z0 + i * dz
        box(c, px, pz, px + dx + 3, pz + 7, "#8F6342", outline=0.9)
        c.drawLine(sx(px + 1), sy(pz + 6.5), sx(px + dx + 2), sy(pz + 6.5), pen("#D4A878", 0.7, 0.55))
    c.drawLine(sx(x0), sy(z0 + 48), sx(x1), sy(z1 + 48), pen("#7A5238", 3.4))
    c.drawLine(sx(x0), sy(z0 + 48), sx(x1), sy(z1 + 48), pen(OUTL, 1.0))
    box(c, x0 - 4, z0, x0 + 4, z0 + 54, "#613F2B", outline=0.9)
    box(c, x1 - 4, z1, x1 + 4, z1 + 54, "#613F2B", outline=0.9)


def draw_curtained_window(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, emit: bool, curtain_col: str = "#7A2E3D", arched: bool = False):
    if emit:
        radial_glow(c, (x0 + x1) * 0.5, (z0 + z1) * 0.5, 48, "#6E95D6", 0.14)
        return
    drop_shadow(c, x0, z0, x1, z1, 4.0, 0.3)
    r = rect_cm(x0, z0, x1, z1)
    if arched:
        rad = (x1 - x0) * 0.48 * P
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), fill("#121D33"))
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), pen("#DFD2BC", 3.2))
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), pen(OUTL, 1.1))
    else:
        box(c, x0, z0, x1, z1, "#121D33", outline=1.2)
        c.drawRect(r, pen("#DFD2BC", 2.8))
        c.drawRect(r, pen(OUTL, 1.0))
    mx, mz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
    c.drawLine(sx(mx), sy(z0), sx(mx), sy(z1), pen("#DFD2BC", 1.8))
    c.drawLine(sx(x0), sy(mz), sx(x1), sy(mz), pen("#DFD2BC", 1.8))
    c.drawLine(sx(x0 + 10), sy(z0 + 14), sx(x0 + 36), sy(z1 - 16), pen("#B8D4FF", 1.8, 0.18))
    w = x1 - x0
    for side in (-1, 1):
        cx0 = x0 - 6 if side < 0 else x1 - w * 0.24
        cx1 = x0 + w * 0.24 if side < 0 else x1 + 6
        drape = poly_cm([(cx0, z1 + 4), (cx1, z1 + 4), (cx1 - side * 5, z0 + 26), (cx1, z0 - 6), (cx0, z0 - 6)])
        c.drawPath(drape, fill(curtain_col))
        c.drawPath(drape, pen(OUTL, 1.0))
    c.drawLine(sx(x0 - 12), sy(z1 + 5), sx(x1 + 12), sy(z1 + 5), pen("#423128", 2.2))
    box(c, x0 - 8, z0 - 7, x1 + 8, z0, "#C9BAA2", outline=1.0)


def draw_pendant(c: skia.Canvas, x: float, z_ceil: float, z_lamp: float, shade_col: str, emit: bool):
    if not emit:
        c.drawLine(sx(x), sy(z_ceil), sx(x), sy(z_lamp + 12), pen(OUTL, 1.2))
        c.drawPath(poly_cm([(x - 16, z_lamp), (x - 7, z_lamp + 12), (x + 7, z_lamp + 12), (x + 16, z_lamp)]), fill(shade_col))
        c.drawPath(poly_cm([(x - 16, z_lamp), (x - 7, z_lamp + 12), (x + 7, z_lamp + 12), (x + 16, z_lamp)]), pen(OUTL, 1.2))
    else:
        c.drawOval(rect_cm(x - 9, z_lamp - 4, x + 9, z_lamp + 3), fill("#FFF4CC", 0.96))
        radial_glow(c, x, z_lamp - 8, 86, "#FFD680", 0.44)


def draw_street_lamp(c: skia.Canvas, x: float, emit: bool):
    """Ornate cast-iron rainy harbor streetlamp with curved scroll arm & dramatic golden fog cone!"""
    if not emit:
        box(c, x - 11, 0, x + 11, 24, "#1A2030", outline=1.4)
        box(c, x - 4, 24, x + 4, 274, "#202738", outline=1.2)
        c.drawArc(rect_cm(x - 14, 254, x + 28, 306), 180, 175, False, pen("#202738", 3.0))
        c.drawPath(poly_cm([(x + 8, 250), (x + 28, 250), (x + 32, 278), (x + 4, 278)]), fill("#524735"))
        c.drawPath(poly_cm([(x + 8, 250), (x + 28, 250), (x + 32, 278), (x + 4, 278)]), pen(OUTL, 1.4))
        c.drawPath(poly_cm([(x + 1, 278), (x + 18, 294), (x + 35, 278)]), fill("#161B29"))
    else:
        lx = x + 18
        c.drawPath(poly_cm([(lx - 9, 252), (lx + 9, 252), (lx + 12, 276), (lx - 12, 276)]), fill("#FFEBA8", 0.98))
        radial_glow(c, lx, 264, 148, "#FFD47A", 0.72)
        cone = poly_cm([(lx - 12, 250), (lx + 12, 250), (lx + 124, 0), (lx - 124, 0)])
        cp = skia.Paint(
            BlendMode=skia.BlendMode.kPlus,
            Shader=skia.GradientShader.MakeLinear([(0, sy(250)), (0, sy(0))], [hex_col("#FFD885", 0.28), hex_col("#FFD885", 0.0)]),
        )
        c.drawPath(cone, cp)


def draw_sky_and_harbor(c: skia.Canvas, emit: bool):
    """Direction 1 Stormy Rainy Harbor Sky, Foggy Shipyard Cranes, Moored Fishing Trawler, Pallets & Dumpsters!"""
    if not emit:
        sky = skia.Paint(
            Shader=skia.GradientShader.MakeLinear(
                [(0, 0), (0, sy(40))],
                [hex_col("#0D1524"), hex_col("#19263B"), hex_col("#2A3D54"), hex_col("#3E546B")],
                [0.0, 0.38, 0.74, 1.0],
            )
        )
        c.drawRect(skia.Rect.MakeWH(W, H), sky)
        # Painterly stormy coastal rain cloud texture blended into sky!
        c.drawRect(rect_cm(XMIN, 220, XMAX, ZMAX), tex_paint("storm_clouds", 380.0, a=0.45))

        # Distant stormy harbor horizon + misty city silhouettes
        hills = poly_cm([(-60, 0), (-60, 265), (600, 285), (880, 255), (2560, 270), (2740, 280), (3740, 265), (3740, 0)])
        c.drawPath(hills, fill("#1D2B40"))

        # Misty Harbor Bay Water
        water = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(235)), (0, sy(20))], [hex_col("#2B415C"), hex_col("#142236")]))
        c.drawRect(rect_cm(XMIN, 0, XMAX, 232), water)

        # ---- ICONIC DIRECTION 1 DOCK ALLEY (x = 620..880): Foggy Shipyard Cranes + Moored Fishing Trawler! ----
        # Towering coastal shipyard cranes in deep harbor mist!
        for cx, ch, boom_dx, col_c in [(676, 460, 128, "#293B52"), (760, 410, 96, "#324760")]:
            c.drawLine(sx(cx - 18), sy(210), sx(cx - 6), sy(ch), pen(col_c, 3.2))
            c.drawLine(sx(cx + 18), sy(210), sx(cx + 6), sy(ch), pen(col_c, 3.2))
            for tz in range(245, ch, 34):
                c.drawLine(sx(cx - 12), sy(tz), sx(cx + 12), sy(tz + 18), pen(col_c, 1.6))
            c.drawLine(sx(cx), sy(ch), sx(cx + boom_dx), sy(ch + 44), pen(col_c, 2.8))
            c.drawLine(sx(cx - 8), sy(ch - 32), sx(cx + boom_dx), sy(ch + 44), pen(col_c, 1.4))
            c.drawLine(sx(cx + boom_dx - 8), sy(ch + 40), sx(cx + boom_dx - 8), sy(ch - 65), pen(col_c, 1.2))
        # Misty Harbor Fog Veil over cranes & distant water!
        fog = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(360)), (0, sy(80))], [hex_col("#4E6985", 0.0), hex_col("#5C7A96", 0.34), hex_col("#2B415C", 0.10)], [0.0, 0.55, 1.0]))
        c.drawRect(rect_cm(610, 80, 890, 380), fog)

        # Moored Fishing Trawler in Dock Alley (x = 740..868)
        c.drawPath(poly_cm([(742, 166), (866, 166), (850, 134), (754, 134)]), fill("#243147"))
        c.drawPath(poly_cm([(742, 166), (866, 166), (850, 134), (754, 134)]), pen(INK, 1.3))
        c.drawLine(sx(746), sy(154), sx(858), sy(154), pen("#A8423B", 3.0))  # crimson hull stripe
        box(c, 784, 166, 834, 212, "#39485E", outline=1.2)
        box(c, 792, 184, 826, 202, "#F5D07A", outline=0.9)  # glowing warm wheelhouse window
        c.drawLine(sx(808), sy(212), sx(808), sy(278), pen("#1D2638", 2.0))
        c.drawLine(sx(808), sy(266), sx(764), sy(196), pen("#1D2638", 1.2))

        # Gritty Dock Alley Details: Green Steel Dumpster, Leaning Wooden Pallets, Iron Bollards!
        brick_pattern(c, 616, 0, 884, 72, ("#4E566B", "#42495C", "#5B647A"), "#232836", 26, 13)
        box(c, 616, 66, 884, 78, "#6E778F", outline=1.3)
        # Green steel dumpster (x=632..694)
        drop_shadow(c, 632, 8, 694, 62, 4.0, 0.42)
        box(c, 632, 8, 694, 58, "#2C4D46", outline=1.5, r_cm=2)
        c.drawPath(poly_cm([(629, 58), (697, 58), (693, 68), (633, 68)]), fill("#1F3834"))
        c.drawPath(poly_cm([(629, 58), (697, 58), (693, 68), (633, 68)]), pen(OUTL, 1.4))
        # Leaning wooden pallets beside dumpster!
        for px in (698, 712):
            box(c, px, 8, px + 10, 56, "#7A553B", outline=1.1)
        for pz in (18, 34, 48):
            c.drawLine(sx(696), sy(pz), sx(724), sy(pz), pen("#9E724E", 2.0))
        # Iron mooring bollards
        for bx in (752, 828):
            box(c, bx - 6, 68, bx + 6, 88, "#202636", outline=1.2)
            box(c, bx - 9, 84, bx + 9, 91, "#2E364D", outline=1.1)

        # ---- HARBOR PIER GAP (x = 2560..2740): Coastal Lighthouse & Sailboat! ----
        c.drawPath(poly_cm([(2634, 260), (2640, 386), (2658, 386), (2664, 260)]), fill("#E6DCCB"))
        c.drawPath(poly_cm([(2634, 260), (2640, 386), (2658, 386), (2664, 260)]), pen(OUTL, 1.1))
        box(c, 2638, 336, 2660, 354, "#BD3E3E", outline=0.7)
        box(c, 2636, 296, 2662, 314, "#BD3E3E", outline=0.7)
        box(c, 2639, 386, 2659, 404, "#FFE796", outline=1.0)
        c.drawPath(poly_cm([(2635, 404), (2649, 422), (2663, 404)]), fill("#BD3E3E"))
        # Sailboat in Pier gap
        c.drawPath(poly_cm([(2576, 166), (2630, 166), (2620, 150), (2584, 150)]), fill("#232B42"))
        c.drawPath(poly_cm([(2602, 168), (2602, 240), (2628, 174)]), fill("#E8DAC2", 0.85))
        c.drawLine(sx(2602), sy(166), sx(2602), sy(244), pen(OUTL, 1.2))
        # Pier stone seawall + wooden harbor barrel & crates
        for gx0, gx1 in ((2556, 2744), (3176, 3234)):
            brick_pattern(c, gx0, 0, gx1, 72, ("#4E566B", "#42495C", "#5B647A"), "#232836", 26, 13)
            box(c, gx0, 66, gx1, 78, "#6E778F", outline=1.3)
        box(c, 2576, 8, 2606, 48, "#6E452E", outline=1.2, r_cm=6, shadow=True)
        box(c, 2608, 8, 2644, 42, "#875C3C", outline=1.2, shadow=True)

        # ---- WET RAIN-SLICKED COBBLESTONE STREET + CURB + METAL STORM DRAINS! ----
        c.drawRect(rect_cm(XMIN, ZMIN, XMAX, 12), tex_paint("slate", 110.0))
        c.drawRect(rect_cm(XMIN, -8, XMAX, 12), fill("#333C54", 0.78))
        c.drawLine(sx(XMIN), sy(12), sx(XMAX), sy(12), pen(INK, 2.0))
        c.drawLine(sx(XMIN), sy(-8), sx(XMAX), sy(-8), pen(INK, 1.8))
        c.drawLine(sx(XMIN), sy(-10), sx(XMAX), sy(-10), pen("#7C92B5", 0.8, 0.35))  # wet curb sheen!
        rng_c = random.Random(77)
        for row, cz in enumerate([4, -18, -36, -54, -70]):
            x = XMIN + (row % 2) * 18
            while x < XMAX:
                col = "#46516E" if rng_c.random() < 0.36 else "#2C3347"
                box(c, x, cz - 10, x + 32, cz, col, outline=0.65, r_cm=2, a=0.72)
                x += 38
        # Metal storm drains along wet curb (classic Direction 1 gritty detail!)
        for dx in (210, 810, 1740, 2650, 3020, 3520):
            box(c, dx - 28, -26, dx + 28, -10, "#191E2B", outline=1.2)
            for gx in range(dx - 22, dx + 24, 8):
                c.drawLine(sx(gx), sy(-25), sx(gx), sy(-11), pen("#465066", 1.3))
    else:
        # Sweeping Golden Lighthouse Beam
        radial_glow(c, 2649, 396, 74, "#FFF2AA", 0.72)
        beam = poly_cm([(2649, 398), (2420, 466), (2420, 376)])
        bp = skia.Paint(
            BlendMode=skia.BlendMode.kPlus,
            Shader=skia.GradientShader.MakeLinear([(sx(2649), sy(398)), (sx(2420), sy(416))], [hex_col("#FFE899", 0.28), hex_col("#FFE899", 0.0)]),
        )
        c.drawPath(beam, bp)
        # Fishing trawler deck & wheelhouse lights
        radial_glow(c, 809, 192, 48, "#FFE08A", 0.56)
        radial_glow(c, 748, 170, 32, "#4FF2A8", 0.45)


def draw_building_1_radio(c: skia.Canvas, emit: bool):
    """Building 1 (x = 40..620): Harbor FM 99.1 Radio — weathered dark red brick, pipes, fire escape, ON AIR neon booth!"""
    if not emit:
        brick_pattern(c, 40, 0, 620, 554, ("#693938", "#572E2E", "#754341"), "#24161A", 20, 9.5)
        c.drawRect(rect_cm(40, 0, 620, 554), pen(OUTL, 2.2))
        box(c, 28, 550, 632, 574, "#232A3D", outline=2.0)

        # Towering Steel Radio Lattice Mast + Blinking Beacons + Satellite Dish + External Conduit Pipes & Fire Escape!
        c.drawLine(sx(298), sy(574), sx(340), sy(770), pen("#2D3852", 2.5))
        c.drawLine(sx(382), sy(574), sx(340), sy(770), pen("#2D3852", 2.5))
        for tz in (612, 650, 688, 726, 754):
            half = (770 - tz) * 0.21
            c.drawLine(sx(340 - half), sy(tz), sx(340 + half), sy(tz), pen("#2D3852", 1.8))
        box(c, 466, 574, 560, 620, "#354057", outline=1.5)
        c.drawArc(rect_cm(110, 586, 180, 654), 210, 120, False, pen("#8F9CB5", 3.2))
        c.drawLine(sx(145), sy(574), sx(145), sy(612), pen("#354057", 2.4))
        # External dark conduit pipes down left brick edge & wrought-iron fire escape balcony on right!
        c.drawLine(sx(32), sy(12), sx(32), sy(548), pen("#242B3D", 3.4))
        c.drawLine(sx(32), sy(548), sx(52), sy(548), pen("#242B3D", 3.0))
        box(c, 620, 290, 666, 302, "#1B2030", outline=1.3)
        for rx in (628, 640, 652, 664):
            c.drawLine(sx(rx), sy(302), sx(rx), sy(346), pen(INK, 1.3))
        c.drawLine(sx(620), sy(346), sx(666), sy(346), pen(INK, 1.6))
        c.drawLine(sx(642), sy(346), sx(642), sy(550), pen(INK, 1.5))

        # --- Upstairs Broadcast Studio (studio) ---
        rich_room_shell(c, "studio", "plaster_studio", "slate", "#3A4263", "#1C2136")
        for fx in range(80, 575, 32):
            for fz in (372, 422, 470):
                box(c, fx, fz, fx + 24, fz + 36, "#2A304E", outline=0.7)
        box(c, 266, 392, 424, 480, "#10182E", outline=1.5)
        c.drawLine(sx(286), sy(404), sx(328), sy(472), pen("#8AB6FF", 2.0, 0.16))
        box(c, 288, 486, 402, 518, "#3B1426", outline=1.5, r_cm=4)
        wtext(c, "ON AIR", 345, 509, 16, "#FF6390", face="display")
        # Twin Spoked Aluminum Reel-to-Reel Tape Deck + Analog VU Meters
        box(c, 84, 303, 190, 456, "#262C42", outline=1.5, shadow=True)
        box(c, 90, 386, 184, 448, "#181C2E", outline=1.0)
        for rx in (113, 161):
            c.drawCircle(sx(rx), sy(418), 18 * P, fill("#52392B"))
            c.drawCircle(sx(rx), sy(418), 18 * P, pen("#8F9BB5", 1.6))
            c.drawCircle(sx(rx), sy(418), 11 * P, fill("#3A435C"))
            for spoke in (0, 120, 240):
                a = math.radians(spoke + (18 if rx == 113 else 52))
                c.drawLine(sx(rx), sy(418), sx(rx + 15 * math.cos(a)), sy(418 + 15 * math.sin(a)), pen("#9BA8C4", 2.0))
            c.drawCircle(sx(rx), sy(418), 4.5 * P, fill("#C2CCE0"))
        box(c, 126, 386, 148, 394, "#7C88A3", outline=0.8)
        for vx in (98, 142):
            box(c, vx, 366, vx + 36, 380, "#FFF2CE", outline=0.8)
            c.drawLine(sx(vx + 18), sy(367), sx(vx + 26), sy(378), pen("#C93838", 1.0))
        # Studio Wall Clock + Tape Archive Rack on right
        c.drawCircle(sx(536), sy(482), 16 * P, fill("#E8ECF5"))
        c.drawCircle(sx(536), sy(482), 16 * P, pen(OUTL, 1.3))
        c.drawLine(sx(536), sy(482), sx(531), sy(492), pen(INK, 1.6))
        c.drawLine(sx(536), sy(482), sx(525), sy(477), pen(INK, 1.1))
        box(c, 502, 303, 586, 428, "#2D334D", outline=1.4, shadow=True)
        for tz in (338, 376, 408):
            c.drawLine(sx(504), sy(tz), sx(584), sy(tz), pen("#525C80", 1.4))
            for tx in range(510, 578, 12):
                box(c, tx, tz + 2, tx + 9, tz + 24, "#D96678" if (tx % 24 == 0) else "#4BA6B8", outline=0.5)
        # Broadcast Mixing Console, Glowing Waveform Monitor & Dual Boom Mics
        box(c, 224, 303, 474, 382, "#4B3A3D", outline=1.6, shadow=True)
        box(c, 232, 382, 288, 424, "#1A2238", outline=1.2)
        c.drawLine(sx(238), sy(402), sx(250), sy(412), pen("#5CF2B2", 1.3))
        c.drawLine(sx(250), sy(412), sx(262), sy(394), pen("#5CF2B2", 1.3))
        c.drawLine(sx(262), sy(394), sx(274), sy(416), pen("#5CF2B2", 1.3))
        c.drawLine(sx(274), sy(416), sx(282), sy(402), pen("#5CF2B2", 1.3))
        for mx in range(298, 444, 15):
            c.drawLine(sx(mx), sy(384), sx(mx), sy(404), pen("#9AA8C7", 1.4))
            box(c, mx - 3.5, 390 + (mx % 9), mx + 3.5, 396 + (mx % 9), "#F2B33D", outline=0.6)
        c.drawLine(sx(296), sy(382), sx(332), sy(434), pen(OUTL, 2.2))
        c.drawLine(sx(332), sy(434), sx(364), sy(420), pen(OUTL, 2.0))
        c.drawOval(rect_cm(358, 412, 376, 426), fill("#2B3247"))
        c.drawLine(sx(446), sy(382), sx(416), sy(430), pen(OUTL, 2.0))
        c.drawLine(sx(416), sy(430), sx(392), sy(418), pen(OUTL, 1.8))
        c.drawOval(rect_cm(384, 411, 400, 424), fill("#2B3247"))

        # --- Ground Floor Vinyl Record Shop & Lounge (records) ---
        rich_room_shell(c, "records", "plaster_records", "wood_warm", "#6B4A50", "#342333")
        box(c, 80, 18, 288, 206, "#4A3129", outline=1.5, shadow=True)
        rng_v = random.Random(99)
        pal = ["#E65C5C", "#F2B33D", "#4AB8B0", "#8B7CE6", "#E88B5A", "#FFF0D4"]
        for rz in (54, 110, 162):
            c.drawLine(sx(82), sy(rz), sx(286), sy(rz), pen("#785242", 1.8))
            for vx in range(90, 278, 10):
                box(c, vx, rz + 2, vx + 8, rz + 38, rng_v.choice(pal), outline=0.5)
        for gx in (334, 386):
            box(c, gx - 19, 148, gx + 19, 186, "#2A2438", outline=1.2, shadow=True)
            c.drawCircle(sx(gx), sy(167), 12 * P, fill("#E8BC54"))
            c.drawCircle(sx(gx), sy(167), 4 * P, fill("#D94A64"))
        box(c, 422, 134, 478, 198, "#F2DFC2", outline=1.2, shadow=True)
        box(c, 427, 152, 473, 192, "#D94A64", outline=0)
        wtext(c, "JAZZ", 450, 178, 11, "#FFF2D6", face="display")
        wtext(c, "99.1", 450, 146, 8, "#2A2033", face="display")
        box(c, 296, 18, 338, 56, "#8C5D3B", outline=1.2)
        for rx in range(300, 334, 7):
            box(c, rx, 56, rx + 5, 72, rng_v.choice(pal), outline=0.5)
        floor_shadow(c, 410, 18, 76)
        box(c, 348, 18, 482, 72, "#8A3B49", outline=1.5, r_cm=8)
        box(c, 360, 50, 470, 86, "#A84E5E", outline=1.2, r_cm=6)
        draw_rich_stairs(c, 502, 18, 590, 285, steps=10)
        draw_pendant(c, 210, 253, 214, "#E06C78", emit=False)
        draw_pendant(c, 450, 253, 214, "#E06C78", emit=False)
        box(c, 42, 262, 618, 288, "#1A182B", outline=1.6)
        wtext(c, "HARBOR FM · 99.1 RADIO", 330, 281, 16, "#FF7AA2", face="display")
    else:
        box(c, 290, 488, 400, 516, "#FF3878", outline=0, r_cm=4, a=0.42)
        wtext(c, "ON AIR", 345, 509, 16, "#FF7AA2", face="display", a=0.98, blur=2.0)
        radial_glow(c, 345, 502, 142, "#FF3878", 0.76)
        c.drawCircle(sx(340), sy(774), 5.5 * P, fill("#FF3B5C", 0.98))
        radial_glow(c, 340, 774, 58, "#FF2E4D", 0.78)
        for i in range(6):
            eh = 8 + ((i * 7) % 18)
            box(c, 98 + i * 13, 342, 107 + i * 13, 342 + eh, "#50F598" if i < 3 else "#FFD452", outline=0, a=0.95)
        radial_glow(c, 136, 354, 62, "#4BE896", 0.38)
        draw_pendant(c, 210, 253, 214, "#E06C78", emit=True)
        draw_pendant(c, 450, 253, 214, "#E06C78", emit=True)
        wtext(c, "HARBOR FM · 99.1 RADIO", 330, 281, 16, "#FF7AA2", face="display", a=0.52, blur=2.2)


def draw_building_3_bakery(c: skia.Canvas, emit: bool):
    """Building 3 (x = 2740..3180): Warm Amber Sanctuary Harbor Bakery & Bistro!"""
    ox = 2700.0  # local shift relative to earlier 40..520 design
    if not emit:
        brick_pattern(c, 2740, 0, 3180, 534, ("#BF966E", "#AD845E", "#A37B56"), "#594334", 20, 9.5)
        c.drawRect(rect_cm(2740, 0, 3180, 534), pen(OUTL, 2.2))
        brick_pattern(c, 2800, 582, 2852, 712, ("#A64938", "#8F3C2E", "#823429"), "#401E1A", 15, 8.5)
        c.drawRect(rect_cm(2800, 582, 2852, 712), pen(OUTL, 1.8))
        box(c, 2792, 710, 2860, 726, "#6E2E26", outline=1.5)
        scalloped_roof(c, 2740, 534, 2960, 668, 3180, ("#BD4D37", "#AB422E", "#C95A42", "#9C3B28"))
        gable = poly_cm([(2744, 530), (2960, 642), (3176, 530)])
        c.drawPath(gable, tex_paint("wood_oak", 90.0))
        c.drawPath(gable, pen(OUTL, 1.8))
        c.drawCircle(sx(2960), sy(582), 19 * P, fill("#FFE596"))
        c.drawCircle(sx(2960), sy(582), 19 * P, pen("#DFD2BC", 2.4))
        c.drawCircle(sx(2960), sy(582), 19 * P, pen(OUTL, 1.2))
        c.drawLine(sx(2941), sy(582), sx(2979), sy(582), pen(OUTL, 1.1))
        c.drawLine(sx(2960), sy(563), sx(2960), sy(601), pen(OUTL, 1.1))

        # Bistro Loft (bistro)
        rich_room_shell(c, "bistro", "plaster_bistro", "wood_warm", "#8A5B40", "#4A2A32")
        draw_curtained_window(c, 2914, 366, 3006, 464, emit=False, curtain_col="#8C3141", arched=True)
        box(c, 2780, 398, 2848, 454, "#D4A34C", outline=1.2, shadow=True)
        box(c, 2787, 405, 2841, 447, "#1E385A", outline=0.7)
        c.drawCircle(sx(2802), sy(435), 5 * P, fill("#FFE89E", 0.9))
        box(c, 3036, 398, 3086, 452, "#6E4730", outline=1.2, shadow=True)
        box(c, 3041, 403, 3081, 447, "#202A29", outline=0.7)
        wtext(c, "MENU", 3061, 441, 7.5, "#FFE8B0", face="display")
        box(c, 3102, 310, 3154, 458, "#422720", outline=1.3, shadow=True)
        for rz in (344, 382, 420):
            c.drawLine(sx(3104), sy(rz), sx(3152), sy(rz), pen("#784E3B", 1.6))
            for bx in (3112, 3126, 3140):
                box(c, bx - 3.5, rz + 2, bx + 3.5, rz + 22, "#2E6E52" if bx % 3 else "#8C2C3D", outline=0.7)
        for tx in (2852, 3036):
            floor_shadow(c, tx, 298, 40)
            box(c, tx - 30, 298, tx + 30, 344, "#C74642", outline=1.3, r_cm=3)
            box(c, tx - 30, 330, tx + 30, 346, "#FFF3DF", outline=1.1)
            box(c, tx - 3, 346, tx + 3, 362, "#FFF6D6", outline=0.8)
            box(c, tx - 44, 298, tx - 32, 334, "#69412E", outline=1.0)
            box(c, tx + 32, 298, tx + 44, 334, "#69412E", outline=1.0)
        draw_pendant(c, 2865, 503, 464, "#E39B3B", emit=False)
        draw_pendant(c, 3060, 503, 464, "#E39B3B", emit=False)

        # Ground Bakery (bakery)
        rich_room_shell(c, "bakery", "plaster_bakery", "tile_warm", "#8F5A3C", "#593528")
        for cx in range(2756, 3164, 22):
            c.drawRect(rect_cm(cx, 0, min(3164, cx + 22), FB), fill("#EFE0C6" if ((cx // 22) % 2 == 0) else "#362732"))
        drop_shadow(c, 2774, 18, 2912, 204, 5.0, 0.35)
        brick_pattern(c, 2774, 18, 2912, 204, ("#BA553E", "#A14532", "#C96349"), "#45201B", 17, 8.5)
        c.drawRect(rect_cm(2774, 18, 2912, 204), pen(OUTL, 1.8))
        arch = skia.RRect.MakeRectXY(rect_cm(2798, 76, 2888, 160), 38 * P, 38 * P)
        c.drawRRect(arch, fill("#210F10"))
        c.drawRRect(arch, pen(OUTL, 1.7))
        box(c, 2806, 18, 2880, 56, "#210F10", outline=1.3)
        for lx in (2818, 2836, 2854, 2870):
            c.drawCircle(sx(lx), sy(31), 7 * P, fill("#8C5735"))
        box(c, 2776, 214, 2910, 242, "#4A2E20", outline=1.1, shadow=True)
        box(c, 2780, 218, 2906, 238, "#1F2629", outline=0.6)
        wtext(c, "SOURDOUGH · COFFEE", 2843, 233, 7.0, "#FFE5A8", face="display")
        for sz in (132, 178):
            box(c, 2932, sz, 3080, sz + 9, "#9C643E", outline=1.2, shadow=True)
            for lx in (2952, 2988, 3024, 3060):
                c.drawOval(rect_cm(lx - 14, sz + 9, lx + 14, sz + 28), fill("#E39E46"))
                c.drawOval(rect_cm(lx - 14, sz + 9, lx + 14, sz + 28), pen(OUTL, 1.0))
        floor_shadow(c, 3006, 18, 78)
        box(c, 2930, 18, 3082, 82, "#7D4B30", outline=1.5)
        box(c, 2938, 82, 3024, 118, "#C2E8FF", outline=1.3, a=0.38)
        for px in (2954, 2980, 3006):
            c.drawOval(rect_cm(px - 9, 84, px + 9, 96), fill("#F0B85C"))
        box(c, 3032, 82, 3074, 122, "#9AA4B5", outline=1.2, r_cm=3)
        draw_rich_stairs(c, 3090, 18, 3156, 280, steps=10)
        draw_pendant(c, 3035, 248, 212, "#E6A345", emit=False)
        box(c, 2742, 258, 3178, 284, "#36221E", outline=1.6)
        wtext(c, "HARBOR BAKERY & BISTRO", 2960, 277, 15, "#FFE6A8", face="display")
        # Striped awning on left pier side!
        for i in range(6):
            ax = 2680 + i * 10
            c.drawPath(poly_cm([(ax, 226), (ax + 10, 226), (ax + 6, 202), (ax - 4, 202)]), fill("#D44842" if i % 2 == 0 else "#FFF4DF"))
            c.drawPath(poly_cm([(ax, 226), (ax + 10, 226), (ax + 6, 202), (ax - 4, 202)]), pen(OUTL, 0.9))
    else:
        c.drawOval(rect_cm(2810, 80, 2876, 128), fill("#FF962E", 0.96))
        c.drawOval(rect_cm(2822, 84, 2864, 112), fill("#FFF099", 0.98))
        radial_glow(c, 2843, 102, 140, "#FF9E38", 0.76)
        draw_pendant(c, 2865, 503, 464, "#E39B3B", emit=True)
        draw_pendant(c, 3060, 503, 464, "#E39B3B", emit=True)
        draw_pendant(c, 3035, 248, 212, "#E6A345", emit=True)
        for tx in (2852, 3036):
            c.drawCircle(sx(tx), sy(366), 3.5 * P, fill("#FFF099", 0.95))
            radial_glow(c, tx, 366, 34, "#FFC252", 0.48)
        radial_glow(c, 2960, 582, 42, "#FFE38C", 0.50)
        wtext(c, "HARBOR BAKERY & BISTRO", 2960, 277, 15, "#FFE6A8", face="display", a=0.45, blur=2.0)


def draw_building_4_antiques(c: skia.Canvas, emit: bool):
    """Building 4 (x = 3230..3700): Black Cat Antiques — steep mossy slate gable, glowing emerald banker's lamp & attic grand piano!"""
    if not emit:
        brick_pattern(c, 3230, 0, 3700, 534, ("#384A47", "#2E3D3B", "#435754"), "#1B2326", 22, 10.5)
        c.drawRect(rect_cm(3230, 0, 3700, 534), pen(OUTL, 2.2))
        scalloped_roof(c, 3230, 534, 3465, 682, 3700, ("#374052", "#2D3545", "#434F63", "#3B4F47"))
        gable = poly_cm([(3234, 530), (3465, 654), (3696, 530)])
        c.drawPath(gable, tex_paint("wood_dark", 100.0))
        c.drawPath(gable, pen(OUTL, 1.8))
        c.drawLine(sx(3465), sy(654), sx(3465), sy(530), pen("#2B211E", 3.4))
        c.drawLine(sx(3350), sy(592), sx(3580), sy(592), pen("#2B211E", 3.0))

        # Hanging glowing-eyed Black Cat sign in the narrow lane!
        c.drawLine(sx(3184), sy(242), sx(3230), sy(242), pen(INK, 2.0))
        box(c, 3186, 200, 3226, 234, "#2A3D39", outline=1.5, r_cm=5)
        c.drawCircle(sx(3206), sy(215), 8 * P, fill("#0D1214"))
        c.drawCircle(sx(3203), sy(216), 1.6 * P, fill("#73FAB8"))
        c.drawCircle(sx(3209), sy(216), 1.6 * P, fill("#73FAB8"))

        # Upstairs Attic Loft (attic)
        rich_room_shell(c, "attic", "plaster_attic", "wood_dark", "#6B4E3C", "#38292B")
        draw_curtained_window(c, 3422, 376, 3508, 470, emit=False, curtain_col="#3B544B")
        floor_shadow(c, 3315, 303, 58)
        box(c, 3264, 303, 3370, 356, "#6B3F2E", outline=1.4, r_cm=3)
        box(c, 3272, 356, 3354, 398, "#8A5B3D", outline=1.4, r_cm=3)
        for bx in (3286, 3340):
            c.drawLine(sx(bx), sy(303), sx(bx), sy(398), pen("#D6AA4F", 2.0))
        # Upright Antique Grand Piano with white & black keys + sheet music!
        floor_shadow(c, 3600, 303, 60)
        box(c, 3542, 303, 3556, 344, "#3A221A", outline=1.1)
        box(c, 3646, 303, 3660, 344, "#3A221A", outline=1.1)
        box(c, 3538, 338, 3664, 384, "#4A2B20", outline=1.5, r_cm=2)
        c.drawPath(poly_cm([(3544, 384), (3660, 384), (3648, 422), (3556, 392)]), fill("#361E18"))
        c.drawPath(poly_cm([(3544, 384), (3660, 384), (3648, 422), (3556, 392)]), pen(OUTL, 1.3))
        box(c, 3550, 348, 3652, 362, "#F5EDD8", outline=0.9)
        for kx in range(3556, 3648, 11):
            if (kx // 11) % 4 != 2:
                box(c, kx, 354, kx + 5, 362, "#1A161A", outline=0)
        box(c, 3584, 368, 3618, 392, "#FFF5DC", outline=0.8)
        draw_pendant(c, 3465, 503, 464, "#A67E42", emit=False)

        # Ground Antique Shop (antiques)
        rich_room_shell(c, "antiques", "plaster_antiques", "wood_dark", "#78533D", "#203632")
        floor_shadow(c, 3294, 18, 32)
        box(c, 3264, 18, 3324, 206, "#5E3524", outline=1.7, r_cm=4)
        c.drawPath(poly_cm([(3260, 206), (3294, 224), (3328, 206)]), fill("#5E3524"))
        c.drawCircle(sx(3294), sy(178), 17 * P, fill("#FFF1D0"))
        c.drawCircle(sx(3294), sy(178), 17 * P, pen(OUTL, 1.3))
        c.drawLine(sx(3294), sy(178), sx(3289), sy(188), pen("#1A1416", 1.8))
        c.drawLine(sx(3294), sy(178), sx(3283), sy(172), pen("#1A1416", 1.2))
        box(c, 3278, 52, 3310, 144, "#241410", outline=1.1)
        c.drawLine(sx(3294), sy(140), sx(3294), sy(80), pen("#E8BA54", 1.8))
        c.drawCircle(sx(3294), sy(76), 7.5 * P, fill("#E8BA54"))
        # Curio Cabinet + Antique Globe + Books + Ship-in-a-bottle + Key Rack!
        box(c, 3348, 58, 3534, 218, "#4A2D22", outline=1.5, shadow=True)
        for sz in (108, 162):
            c.drawLine(sx(3350), sy(sz), sx(3532), sy(sz), pen("#7D513C", 2.0))
        c.drawCircle(sx(3388), sy(188), 15 * P, fill("#4BB8A2"))
        c.drawCircle(sx(3388), sy(188), 15 * P, pen(OUTL, 1.1))
        for vx in (3450, 3492):
            c.drawOval(rect_cm(vx - 10, 166, vx + 10, 202), fill("#A85230"))
            c.drawOval(rect_cm(vx - 10, 166, vx + 10, 202), pen(OUTL, 1.0))
        for i, bcol in enumerate(("#8C2D38", "#2E5E4E", "#B58336", "#3E4B78")):
            bx = 3360 + i * 11
            box(c, bx, 110, bx + 9, 146, bcol, outline=0.6)
        box(c, 3464, 112, 3516, 134, "#8DD4CF", outline=1.0, r_cm=6, a=0.55)
        box(c, 3548, 146, 3610, 204, "#C99A44", outline=1.2, shadow=True)
        box(c, 3553, 151, 3605, 199, "#E8D5AE", outline=0.7)
        box(c, 3552, 96, 3604, 132, "#3D241C", outline=1.1)
        for kx in (3562, 3574, 3586, 3596):
            c.drawCircle(sx(kx), sy(122), 3 * P, fill("#E8BA54"))
            c.drawLine(sx(kx), sy(119), sx(kx), sy(105), pen("#E8BA54", 1.3))
        # Velvet Counter + Brass Cash Register + Emerald Banker's Lamp!
        floor_shadow(c, 3468, 18, 84)
        box(c, 3390, 18, 3548, 84, "#663E2A", outline=1.6)
        box(c, 3400, 84, 3436, 116, "#D4A346", outline=1.2, r_cm=3)
        box(c, 3458, 84, 3474, 106, "#D9AA4C", outline=1.0)
        c.drawPath(poly_cm([(3446, 104), (3488, 104), (3482, 120), (3452, 120)]), fill("#2BC77E"))
        c.drawPath(poly_cm([(3446, 104), (3488, 104), (3482, 120), (3452, 120)]), pen(OUTL, 1.3))
        draw_rich_stairs(c, 3606, 18, 3674, 285, steps=10)
        draw_pendant(c, 3605, 253, 214, "#C99D44", emit=False)
        box(c, 3232, 262, 3698, 288, "#1A2C29", outline=1.6)
        wtext(c, "BLACK CAT ANTIQUES", 3465, 281, 15, "#85F2C0", face="display")
    else:
        c.drawPath(poly_cm([(3448, 104), (3486, 104), (3480, 118), (3454, 118)]), fill("#73FAB8", 0.94))
        radial_glow(c, 3466, 112, 130, "#3BE092", 0.70)
        draw_pendant(c, 3605, 253, 214, "#C99D44", emit=True)
        draw_pendant(c, 3465, 503, 464, "#A67E42", emit=True)
        wtext(c, "BLACK CAT ANTIQUES", 3465, 281, 15, "#85F2C0", face="display", a=0.48, blur=2.0)


def draw_string_lights(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, sag: float, emit: bool):
    if not emit:
        p = skia.Path()
        p.moveTo(sx(x0), sy(z0))
        p.quadTo(sx((x0 + x1) * 0.5), sy(min(z0, z1) - sag), sx(x1), sy(z1))
        c.drawPath(p, pen(OUTL, 1.2))
    else:
        for i in range(1, 7):
            u = i / 7.0
            bx = (1 - u) ** 2 * x0 + 2 * (1 - u) * u * ((x0 + x1) * 0.5) + u ** 2 * x1
            bz = (1 - u) ** 2 * z0 + 2 * (1 - u) * u * (min(z0, z1) - sag) + u ** 2 * z1 - 4
            c.drawCircle(sx(bx), sy(bz), 3.2 * P, fill("#FFF0AE", 0.96))
            radial_glow(c, bx, bz, 28, "#FFD473", 0.45)


def draw_scene(c: skia.Canvas, emit: bool):
    draw_sky_and_harbor(c, emit)
    draw_building_1_radio(c, emit)
    draw_building_3_bakery(c, emit)
    draw_building_4_antiques(c, emit)
    for lx in (752, 2630):
        draw_street_lamp(c, lx, emit)
    draw_string_lights(c, 2560, 412, 2740, 380, 40, emit)


def draw_light_map(c: skia.Canvas):
    c.drawRect(skia.Rect.MakeWH(W, H), fill(lhex((0.76, 0.84, 1.02))))
    for name, (x0, x1, z0, z1) in ROOMS.items():
        amb, lamps = LIGHTS[name]
        r = rect_cm(x0, z0, x1, z1)
        c.save()
        c.clipRect(r)
        c.drawRect(r, fill(lhex(amb)))
        for x, z, rad, colr in lamps:
            cx, cy, rad_px = sx(x), sy(z), rad * P
            add = tuple(max(0.0, colr[i] - amb[i]) for i in range(3))
            p = skia.Paint(
                BlendMode=skia.BlendMode.kPlus,
                Shader=skia.GradientShader.MakeRadial(
                    (cx, cy), rad_px, [hex_col(lhex(add)), hex_col(lhex(tuple(v * 0.48 for v in add))), hex_col("#000000")], [0.0, 0.55, 1.0]
                ),
            )
            c.drawCircle(cx, cy, rad_px, p)
        c.restore()
    for lx in (770, 2648):
        cx, cy, r = sx(lx), sy(85), 225 * P
        p = skia.Paint(
            BlendMode=skia.BlendMode.kPlus,
            Shader=skia.GradientShader.MakeRadial((cx, cy), r, [hex_col(lhex((0.78, 0.60, 0.34))), hex_col("#000000")]),
        )
        c.drawCircle(cx, cy, r, p)


def render_pass(fn) -> np.ndarray:
    surf = skia.Surface(W, H)
    c = surf.getCanvas()
    c.clear(skia.ColorBLACK)
    fn(c)
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    return rgba[..., :3].astype(np.float32) / 255.0


def composite_halden_building(full: Image.Image) -> Image.Image:
    halden = Image.open(HALDEN_PLATE).convert("RGB")
    crop = halden.crop((96, 110, 3456, 1566))  # 3360 x 1456
    cw, ch = crop.size
    dst_x = round(sx(HALDEN_X0))
    dst_y = round(sy(-3) - ch)
    mask = np.full((ch, cw), 255, dtype=np.uint8)
    crop_arr = np.array(crop, dtype=np.float32)
    lum = crop_arr[:235] @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    sky_fade = np.clip((lum - 36.0) / 42.0, 0.0, 1.0)
    vert_ramp = np.linspace(0.0, 1.0, 235, dtype=np.float32)[:, None] ** 1.6
    mask[:235, :] = (np.maximum(sky_fade, vert_ramp) * 255).astype(np.uint8)
    for k in range(4):
        v = int((k + 1) / 5 * 255)
        mask[:, k] = np.minimum(mask[:, k], v)
        mask[:, cw - 1 - k] = np.minimum(mask[:, cw - 1 - k], v)
    out = full.copy()
    out.paste(crop, (dst_x, dst_y), Image.fromarray(mask, "L"))
    return out


def add_mirrored_puddle_reflections(full: Image.Image) -> Image.Image:
    """Direction 1 Secret Sauce: vertically flip the lit ground-floor buildings & neon signs,
    ripple horizontally like wet rainwater puddles, and reflect them gleaming onto the dark cobblestones!"""
    arr = np.array(full, dtype=np.float32) / 255.0
    curb_y = round(sy(-8))
    refl_h = H - curb_y  # ~144 px of wet cobblestone road below curb
    if refl_h <= 10:
        return full

    # Sample the bright strip above the curb (z = 0 .. 260 cm compressed vertically into road reflections)
    src_y0 = max(0, round(sy(290)))
    src_y1 = round(sy(0))
    src = arr[src_y0:src_y1, :, :]
    # Flip vertically & resize to reflection band height
    flipped = np.array(
        Image.fromarray((np.clip(src[::-1], 0, 1) * 255).astype(np.uint8)).resize((W, refl_h), Image.Resampling.BILINEAR),
        dtype=np.float32,
    ) / 255.0

    # Horizontal water-ripple displacement & soft vertical blur
    ys = np.arange(refl_h, dtype=np.float32)[:, None]
    xs = np.arange(W, dtype=np.float32)[None, :]
    ripple = (np.sin(ys * 0.42 + xs * 0.015) * 3.5 + np.sin(ys * 0.85) * 1.8).astype(np.int32)
    idx_x = np.clip(xs.astype(np.int32) + ripple, 0, W - 1)
    rippled = flipped[np.arange(refl_h)[:, None], idx_x]
    rippled_img = Image.fromarray((np.clip(rippled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.2))
    rippled = np.array(rippled_img, dtype=np.float32) / 255.0

    # Organic rain puddle mask along the street (strongest under glowing neon, streetlamps, bakery & antiques!)
    puddle_noise = np.tile(_fbm(303, 52, 3), (1, W // 512 + 2))[:refl_h, :W]
    puddle_mask = np.clip((puddle_noise + 0.32) * 1.35, 0.0, 1.0)
    vert_fade = (1.0 - (ys / refl_h) ** 1.25) * np.clip(ys / 14.0, 0.0, 1.0)
    # Boost bright glowing colors (neon pink, golden amber, emerald) in wet reflections!
    lum = rippled @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    bright_boost = np.clip((lum - 0.14) * 1.5, 0.0, 1.0)
    weight = (puddle_mask * vert_fade * (0.28 + 0.58 * bright_boost))[..., None]

    # Blend gleaming puddle reflection onto dark wet cobblestones!
    road = arr[curb_y:, :, :]
    arr[curb_y:, :, :] = np.clip(road * (1.0 - weight * 0.35) + rippled * weight * 0.92, 0.0, 1.0)
    return Image.fromarray((arr * 255 + 0.5).astype(np.uint8), "RGB")


def main():
    print(f"Painting 4-Building Direction 1: Rainy Harbor Cinema ({W} x {H})...")
    albedo = render_pass(lambda c: draw_scene(c, emit=False))
    light = render_pass(draw_light_map) * 2.0
    emit = render_pass(lambda c: draw_scene(c, emit=True))

    img = albedo * light + emit * 1.18
    del albedo, light, emit
    look = Look(
        bloom=0.48,
        bloom_threshold=0.68,
        halation=0.14,
        shadow_tint=(0.0, 0.010, 0.032),
        highlight_tint=(1.05, 1.0, 0.92),
        contrast=1.10,
        saturation=1.12,
        fringe=0.20,
        vignette=0.16,
        grain=0.015,
        flicker=0.0,
    )
    img = finish(np.clip(img, 0, 2), 0, look, exposure=1.12)
    full = Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")
    full = composite_halden_building(full)
    full = add_mirrored_puddle_reflections(full)

    preview = full.resize((2200, 510), Image.Resampling.LANCZOS)
    preview.save(HERE / "harbor-preview.png")

    # Remove stale plate-2.webp from earlier 5-building layout if present
    stale_p2 = OUT_DIR / "plate-2.webp"
    if stale_p2.exists():
        stale_p2.unlink()

    edges = [0] + [round((x - XMIN) * P) for x in CUTS_CM] + [W]
    for i in range(len(edges) - 1):
        tile = full.crop((edges[i], 0, edges[i + 1], H))
        tile.save(OUT_DIR / f"plate-{i}.webp", "WEBP", quality=92, method=6)
        print(f"  plate-{i}.webp: x={edges[i]} w={tile.size[0]} h={tile.size[1]}")
    full.resize((4096, 1024), Image.Resampling.LANCZOS).save(OUT_DIR / "plate-map.webp", "WEBP", quality=88, method=6)
    print("Done! Preview saved to art/world/harbor-preview.png")


if __name__ == "__main__":
    main()
