"""Render 3 clearly distinct upgraded art-style showcase plates (preserving One More Clue's DNA:
2D side-view cutaway, crisp architectural storytelling, and the iconic geometric shape cast)
so the owner can pick the exact visual direction for the 4-building Cozy Harbor street.

Outputs directly into the conversation artifact directory:
  - style_a_storybook.png   (Golden Dusk Storybook — warm sunset gouache, plum ink, cozy editorial)
  - style_b_daylight.png    (Crisp Daylight Print — bright Wes Anderson / MicroMacro pastel cutaway)
  - style_c_velvet_noir.png (Velvet Noir Cinema — high-contrast sharp cel-shaded night & vivid neon)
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
from PIL import Image  # noqa: E402

from cinema.film import font, text  # noqa: E402
from cinema.look import Look, finish  # noqa: E402
from cinema.textures import _fbm  # noqa: E402

CAST_DIR = ROOT / "src" / "assets" / "world" / "harbor"

ARTIFACT_DIR = Path(r"C:\Users\sulta\.gemini\antigravity\brain\a11a8208-3ecc-4181-896c-b74cc29b3c45")
OUT_W, OUT_H = 1920, 960
# World coordinate window: x = 0..1280 cm, z = -60..580 cm -> 1.5 px/cm (crisp 1920 x 960)
P = 1.5
XMIN, ZMIN, ZMAX = 0.0, -60.0, 580.0


def sx(x: float) -> float:
    return (x - XMIN) * P


def sy(z: float) -> float:
    return (ZMAX - z) * P


def rcm(x0: float, z0: float, x1: float, z1: float) -> skia.Rect:
    return skia.Rect.MakeLTRB(sx(min(x0, x1)), sy(max(z0, z1)), sx(max(x0, x1)), sy(min(z0, z1)))


def hex_col(h: str, a: float = 1.0) -> int:
    s = h.lstrip("#")
    return skia.Color(int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), int(max(0.0, min(1.0, a)) * 255))


def fill(h: str, a: float = 1.0, blend=None) -> skia.Paint:
    p = skia.Paint(Color=hex_col(h, a), AntiAlias=True, Style=skia.Paint.kFill_Style)
    if blend is not None:
        p.setBlendMode(blend)
    return p


def pen(h: str, w_cm: float = 1.4, a: float = 1.0) -> skia.Paint:
    return skia.Paint(
        Color=hex_col(h, a),
        AntiAlias=True,
        Style=skia.Paint.kStroke_Style,
        StrokeWidth=w_cm * P,
        StrokeCap=skia.Paint.kRound_Cap,
        StrokeJoin=skia.Paint.kRound_Join,
    )


def poly(pts: list[tuple[float, float]]) -> skia.Path:
    p = skia.Path()
    p.moveTo(sx(pts[0][0]), sy(pts[0][1]))
    for x, z in pts[1:]:
        p.lineTo(sx(x), sy(z))
    p.close()
    return p


def wtext(c: skia.Canvas, s: str, x: float, z: float, size_cm: float, col: str, face="display", align="center", a=1.0, blur=0.0):
    c.save()
    c.translate(sx(x), sy(z))
    c.scale(P, P)
    paint = fill(col, a)
    if blur > 0:
        paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    text(c, s, 0, 0, font(face, size_cm), paint, align=align)
    c.restore()


def radial(c: skia.Canvas, x: float, z: float, r_cm: float, col: str, a: float = 0.65, blend=skia.BlendMode.kPlus):
    cx, cy, rad = sx(x), sy(z), r_cm * P
    p = skia.Paint(
        AntiAlias=True,
        BlendMode=blend,
        Shader=skia.GradientShader.MakeRadial((cx, cy), rad, [hex_col(col, a), hex_col(col, a * 0.3), hex_col(col, 0.0)], [0.0, 0.5, 1.0]),
    )
    c.drawCircle(cx, cy, rad, p)


def box(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, col: str, ink: str, lw: float = 1.4, r_cm: float = 0.0, a: float = 1.0, shadow_a: float = 0.0):
    if shadow_a > 0:
        sh = fill(ink, shadow_a)
        sh.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 3.0 * P))
        c.drawRect(rcm(x0 + 3.5, z0 - 3.5, x1 + 3.5, z1 - 3.5), sh)
    r = rcm(x0, z0, x1, z1)
    if r_cm > 0:
        rr = skia.RRect.MakeRectXY(r, r_cm * P, r_cm * P)
        c.drawRRect(rr, fill(col, a))
        if lw > 0:
            c.drawRRect(rr, pen(ink, lw))
    else:
        c.drawRect(r, fill(col, a))
        if lw > 0:
            c.drawRect(r, pen(ink, lw))


def brick_wall(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, cols: tuple[str, ...], mortar: str, ink: str, bw: float = 20, bh: float = 9.5):
    c.save()
    c.clipRect(rcm(x0, z0, x1, z1))
    c.drawRect(rcm(x0, z0, x1, z1), fill(mortar))
    rng = random.Random(int(x0 * 19 + z0 * 7))
    z, row = z0, 0
    while z < z1:
        x = x0 - (row % 2) * (bw * 0.5)
        while x < x1:
            c.drawRect(rcm(x + 0.9, z + 0.9, x + bw - 0.9, z + bh - 0.9), fill(rng.choice(cols)))
            c.drawLine(sx(x + 1.5), sy(z + bh - 1.4), sx(x + bw - 1.5), sy(z + bh - 1.4), pen("#FFFFFF", 0.5, 0.16))
            x += bw
        z += bh
        row += 1
    c.restore()
    c.drawRect(rcm(x0, z0, x1, z1), pen(ink, 2.2))


def roof_shingles(c: skia.Canvas, x0: float, z_eave: float, xp: float, zp: float, x1: float, cols: tuple[str, ...], ink: str):
    tri = poly([(x0 - 16, z_eave - 4), (xp, zp + 10), (x1 + 16, z_eave - 4)])
    c.save()
    c.clipPath(tri)
    c.drawRect(rcm(x0 - 18, z_eave - 10, x1 + 18, zp + 12), fill(cols[0]))
    rng = random.Random(int(x0 * 11))
    z, row = z_eave - 6, 0
    while z < zp + 8:
        x = x0 - 18 + (row % 2) * 7.5
        while x < x1 + 18:
            rr = skia.RRect.MakeRectXY(rcm(x, z, x + 14.5, z + 12), 3.5 * P, 3.5 * P)
            c.drawRRect(rr, fill(rng.choice(cols)))
            c.drawRRect(rr, pen(ink, 0.8, 0.6))
            x += 15
        z += 11
        row += 1
    c.restore()
    c.drawPath(tri, pen(ink, 2.2))


def load_character_tile(sheet_idx: int, frame_idx: int, height_cm: float, tint: tuple[float, float, float] = (1.0, 1.0, 1.0)) -> Image.Image:
    """Slice a real sticker-rimmed OMC character directly from our packed harbor sprite sheets."""
    sheet = Image.open(CAST_DIR / f"cast-{sheet_idx}.webp").convert("RGBA")
    col, row = frame_idx % 6, frame_idx // 6
    x0 = 24 + col * (300 + 24)
    y0 = 24 + row * (420 + 24)
    crop = sheet.crop((x0, y0, x0 + 300, y0 + 420))
    arr = np.array(crop, dtype=np.float32)
    arr[..., 0] = np.clip(arr[..., 0] * tint[0], 0, 255)
    arr[..., 1] = np.clip(arr[..., 1] * tint[1], 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * tint[2], 0, 255)
    img = Image.fromarray(arr.astype(np.uint8), "RGBA")
    target_h = int(height_cm * P * 1.44)
    target_w = int(target_h * (300 / 420))
    return img.resize((target_w, target_h), Image.Resampling.LANCZOS)


# ==============================================================================
# STYLE DEFINITIONS — 3 CLEARLY DIFFERENT ART DIRECTIONS (SAME OMC DNA!)
# ==============================================================================
STYLES = {
    "style_a_storybook": {
        "title": "STYLE A · GOLDEN DUSK STORYBOOK",
        "subtitle": "Warm coastal sunset · Painterly gouache walls · Deep plum ink · Storybook charm",
        "ink": "#2E1C2B",
        "sky": ["#352C52", "#6E4A6D", "#C76B6B", "#F2A56B", "#FFE09E"],
        "sky_stops": [0.0, 0.28, 0.56, 0.80, 1.0],
        "water": ["#4C5A7A", "#2E3552"],
        "hills": "#4A3A59",
        "clouds": ("#F5B88E", 0.55),
        "stars": False,
        "sun_glow": (495, 290, 260, "#FFE094", 0.55),
        "street_base": "#665A69",
        "street_cobble": ("#857582", "#706270", "#96858F"),
        "bakery_brick": ("#E3B686", "#D9A878", "#CCA070"),
        "bakery_mortar": "#8F664C",
        "bakery_roof": ("#D45B42", "#C44D37", "#E06D52", "#B54530"),
        "bakery_wall": "#F5D7B2",
        "bakery_wainscot": "#B57852",
        "bistro_wall": "#E8C0A8",
        "bistro_wainscot": "#87474F",
        "halden_frame": "#E6DDD0",
        "halden_wall_top": "#C8D6D8",
        "halden_wall_bot": "#D4D1C7",
        "halden_accent": "#4A7A8C",
        "antiques_brick": ("#6E8A7F", "#5F7A70", "#7D998D"),
        "antiques_roof": ("#4F5D73", "#434F63", "#5C6D85", "#4D6B63"),
        "antiques_wall": "#B8D4C2",
        "antiques_wainscot": "#456B5E",
        "attic_wall": "#DFC7A8",
        "sign_face": "display",
        "sign_bg": "#45242B",
        "sign_fg": "#FFEBB8",
        "lamp_col": "#FFD475",
        "lamp_a": 0.42,
        "sunbeams": True,
        "rain": False,
        "grain": 0.022,
        "paper_tint": (1.04, 1.00, 0.94),
        "char_rim": "#FFF6E3",
        "char_tint": (1.03, 0.99, 0.94),
        "look": Look(bloom=0.22, bloom_threshold=0.82, halation=0.10, shadow_tint=(0.02, 0.005, 0.025), highlight_tint=(1.05, 0.99, 0.90), contrast=1.06, saturation=1.10, fringe=0.0, vignette=0.10, grain=0.020, flicker=0.0),
    },
    "style_b_daylight": {
        "title": "STYLE B · CRISP DAYLIGHT PRINT",
        "subtitle": "Clean coastal afternoon · Wes Anderson / MicroMacro pastels · Ultra-readable crisp cel-shading",
        "ink": "#1C2438",
        "sky": ["#78B5DB", "#9ED0EB", "#CBE7F5", "#EEF6FA"],
        "sky_stops": [0.0, 0.35, 0.72, 1.0],
        "water": ["#4D90B8", "#356F96"],
        "hills": "#7DA3B8",
        "clouds": ("#FFFFFF", 0.88),
        "stars": False,
        "sun_glow": None,
        "street_base": "#9BA5B5",
        "street_cobble": ("#B5BFCE", "#A3AEBF", "#C4CDD9"),
        "bakery_brick": ("#F2CBA2", "#E8BE94", "#F7D6B2"),
        "bakery_mortar": "#BA926E",
        "bakery_roof": ("#E05F48", "#D1513B", "#EB6E57", "#C24632"),
        "bakery_wall": "#FFF3DE",
        "bakery_wainscot": "#D48B57",
        "bistro_wall": "#FCE3D2",
        "bistro_wainscot": "#B84A52",
        "halden_frame": "#F4F1E8",
        "halden_wall_top": "#DCEBF0",
        "halden_wall_bot": "#EAE6DA",
        "halden_accent": "#3B7EA8",
        "antiques_brick": ("#7BA89C", "#6C998D", "#8AB5AA"),
        "antiques_roof": ("#5B6E8A", "#4F607A", "#687D9C", "#547A70"),
        "antiques_wall": "#D4EDE0",
        "antiques_wainscot": "#3E7868",
        "attic_wall": "#F2E2C6",
        "sign_face": "body",
        "sign_bg": "#1C2438",
        "sign_fg": "#FFF7E6",
        "lamp_col": "#FFE28A",
        "lamp_a": 0.14,
        "sunbeams": False,
        "rain": False,
        "grain": 0.012,
        "paper_tint": (1.01, 1.01, 1.00),
        "char_rim": "#FFFFFF",
        "char_tint": (1.02, 1.02, 1.02),
        "look": Look(bloom=0.06, bloom_threshold=0.94, halation=0.0, shadow_tint=(0.0, 0.005, 0.015), highlight_tint=(1.01, 1.01, 1.00), contrast=1.05, saturation=1.08, fringe=0.0, vignette=0.04, grain=0.010, flicker=0.0),
    },
    "style_c_velvet_noir": {
        "title": "STYLE C · VELVET NOIR CINEMA",
        "subtitle": "Deep midnight indigo · Razor-sharp cel-lit pools · Vivid neon rim-light · Rainy drama",
        "ink": "#0C0F1D",
        "sky": ["#060A18", "#0E1733", "#1A264D", "#2B2C59"],
        "sky_stops": [0.0, 0.40, 0.78, 1.0],
        "water": ["#192D52", "#0B142B"],
        "hills": "#121A33",
        "clouds": ("#303B66", 0.25),
        "stars": True,
        "sun_glow": None,
        "street_base": "#20273D",
        "street_cobble": ("#303A59", "#242C45", "#3C486B"),
        "bakery_brick": ("#855543", "#734636", "#96634F"),
        "bakery_mortar": "#331D1A",
        "bakery_roof": ("#A33A31", "#8F3129", "#B5443A", "#7D2A24"),
        "bakery_wall": "#5C362C",
        "bakery_wainscot": "#381F1C",
        "bistro_wall": "#3D2433",
        "bistro_wainscot": "#241421",
        "halden_frame": "#BFC7D9",
        "halden_wall_top": "#2E3B59",
        "halden_wall_bot": "#383F54",
        "halden_accent": "#4FD4FF",
        "antiques_brick": ("#2C4242", "#223636", "#354F4F"),
        "antiques_roof": ("#283247", "#1F2738", "#323E57", "#243D38"),
        "antiques_wall": "#1D3B38",
        "antiques_wainscot": "#122624",
        "attic_wall": "#2B2433",
        "sign_face": "display",
        "sign_bg": "#111629",
        "sign_fg": "#5CF5C0",
        "lamp_col": "#FFCF66",
        "lamp_a": 0.72,
        "sunbeams": False,
        "rain": True,
        "grain": 0.016,
        "paper_tint": (0.98, 1.00, 1.05),
        "char_rim": "#F7F2E6",
        "char_tint": (0.98, 1.00, 1.04),
        "look": Look(bloom=0.42, bloom_threshold=0.72, halation=0.14, shadow_tint=(0.0, 0.01, 0.035), highlight_tint=(1.04, 1.00, 0.94), contrast=1.14, saturation=1.18, fringe=0.18, vignette=0.18, grain=0.014, flicker=0.0),
    },
}


def make_paper_overlay(w: int, h: int, seed: int) -> np.ndarray:
    """Subtle watercolor / editorial paper tooth texture."""
    fbm = _fbm(seed, 28, 3)  # 512x512
    tile = np.tile(fbm, (h // 512 + 2, w // 512 + 2))[:h, :w]
    return tile[..., None]


def paint_room(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, wall_col: str, wainscot_col: str, floor_col: str, ink: str, style_key: str, stripe: bool = False):
    box(c, x0, z0, x1, z1, wall_col, ink, lw=0)
    # Subtle wallpaper vertical stripes for Storybook & Daylight!
    if stripe:
        for wx in range(int(x0) + 12, int(x1) - 6, 22):
            c.drawRect(rcm(wx, z0 + 62, wx + 8, z1 - 12), fill("#FFFFFF" if style_key != "style_c_velvet_noir" else "#000000", 0.12))
    # Wainscoting panels
    box(c, x0, z0 + 16, x1, z0 + 62, wainscot_col, ink, lw=0.8)
    for px in range(int(x0) + 12, int(x1) - 24, 44):
        box(c, px, z0 + 22, px + 34, z0 + 54, wainscot_col, ink, lw=0.7, a=0.65)
    c.drawLine(sx(x0), sy(z0 + 62), sx(x1), sy(z0 + 62), pen(ink, 1.4))
    # Wood/tile floor band
    box(c, x0, z0, x1, z0 + 16, floor_col, ink, lw=0.9)
    # Crisp architectural ceiling shadow (cel-shaded band for Daylight/Noir, soft wash for Storybook!)
    if style_key == "style_b_daylight":
        c.drawRect(rcm(x0, z1 - 24, x1, z1), fill(ink, 0.12))
        c.drawRect(rcm(x0, z0, x0 + 18, z1), fill(ink, 0.08))
    elif style_key == "style_c_velvet_noir":
        c.drawRect(rcm(x0, z1 - 44, x1, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(z1)), (0, sy(z1 - 44))], [hex_col("#050814", 0.65), hex_col("#050814", 0.0)])))
        c.drawRect(rcm(x0, z0, x0 + 28, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(sx(x0), 0), (sx(x0 + 28), 0)], [hex_col("#050814", 0.55), hex_col("#050814", 0.0)])))
        c.drawRect(rcm(x1 - 28, z0, x1, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(sx(x1), 0), (sx(x1 - 28), 0)], [hex_col("#050814", 0.55), hex_col("#050814", 0.0)])))
    else:
        c.drawRect(rcm(x0, z1 - 36, x1, z1), skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(z1)), (0, sy(z1 - 36))], [hex_col(ink, 0.25), hex_col(ink, 0.0)])))
    box(c, x0, z1 - 10, x1, z1, ink, ink, lw=0, a=0.22)


def draw_window(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, sky_top: str, sky_bot: str, curtain: str, ink: str, arched: bool = False):
    r = rcm(x0, z0, x1, z1)
    sky_p = skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeLinear([(0, sy(z1)), (0, sy(z0))], [hex_col(sky_top), hex_col(sky_bot)]))
    if arched:
        rad = (x1 - x0) * 0.48 * P
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), sky_p)
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), pen("#FFF4E2", 3.0))
        c.drawRRect(skia.RRect.MakeRectXY(r, rad, rad), pen(ink, 1.4))
    else:
        c.drawRect(r, sky_p)
        c.drawRect(r, pen("#FFF4E2", 2.6))
        c.drawRect(r, pen(ink, 1.4))
    mx, mz = (x0 + x1) * 0.5, (z0 + z1) * 0.5
    c.drawLine(sx(mx), sy(z0), sx(mx), sy(z1), pen("#FFF4E2", 1.8))
    c.drawLine(sx(x0), sy(mz), sx(x1), sy(mz), pen("#FFF4E2", 1.8))
    c.drawLine(sx(x0 + 8), sy(z0 + 12), sx(x0 + 30), sy(z1 - 14), pen("#FFFFFF", 2.0, 0.25))
    w = x1 - x0
    for side in (-1, 1):
        cx0 = x0 - 6 if side < 0 else x1 - w * 0.24
        cx1 = x0 + w * 0.24 if side < 0 else x1 + 6
        dr = poly([(cx0, z1 + 3), (cx1, z1 + 3), (cx1 - side * 4, z0 + 22), (cx1, z0 - 4), (cx0, z0 - 4)])
        c.drawPath(dr, fill(curtain))
        c.drawPath(dr, pen(ink, 1.2))
    box(c, x0 - 7, z0 - 6, x1 + 7, z0, "#E3D6BE", ink, lw=1.1)


def render_style(style_key: str) -> Path:
    st = STYLES[style_key]
    ink = st["ink"]
    is_dark = style_key == "style_c_velvet_noir"
    is_day = style_key == "style_b_daylight"

    surf = skia.Surface(OUT_W, OUT_H)
    c = surf.getCanvas()

    # 1. SKY & HARBOR BAY
    sky_paint = skia.Paint(
        Shader=skia.GradientShader.MakeLinear([(0, 0), (0, sy(30))], [hex_col(h) for h in st["sky"]], st["sky_stops"])
    )
    c.drawRect(skia.Rect.MakeWH(OUT_W, OUT_H), sky_paint)

    if st["stars"]:
        rng = random.Random(42)
        for _ in range(110):
            c.drawCircle(sx(rng.uniform(0, 1280)), sy(rng.uniform(310, 570)), rng.uniform(0.9, 1.9) * P, fill("#FFF7DE", rng.uniform(0.35, 0.92)))

    if st["sun_glow"]:
        gx, gz, gr, gcol, ga = st["sun_glow"]
        radial(c, gx, gz, gr, gcol, ga, blend=skia.BlendMode.kSrcOver)

    # Stylized Harbor Clouds (painterly soft clouds for A, crisp puffy graphic clouds for B, subtle mist for C)
    ccol, ca = st["clouds"]
    for cx, cz, cw, ch in [(490, 480, 130, 26), (920, 520, 165, 30), (160, 520, 110, 22)]:
        if is_day:
            # Crisp graphic Wes Anderson clouds
            c.drawRRect(skia.RRect.MakeRectXY(rcm(cx - cw * 0.5, cz, cx + cw * 0.5, cz + ch), 12 * P, 12 * P), fill(ccol, ca))
            c.drawCircle(sx(cx - cw * 0.18), sy(cz + ch * 0.95), ch * 0.65 * P, fill(ccol, ca))
            c.drawCircle(sx(cx + cw * 0.14), sy(cz + ch * 0.85), ch * 0.55 * P, fill(ccol, ca))
        else:
            p = fill(ccol, ca)
            p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 14 * P))
            c.drawOval(rcm(cx - cw * 0.6, cz - ch * 0.4, cx + cw * 0.6, cz + ch * 0.6), p)

    # Coastal headlands + Harbor Lighthouse in pier gap (x=405..575)
    c.drawPath(poly([(0, 0), (0, 210), (390, 220), (490, 200), (590, 215), (960, 195), (1280, 215), (1280, 0)]), fill(st["hills"]))
    water_p = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(185)), (0, sy(10))], [hex_col(st["water"][0]), hex_col(st["water"][1])]))
    c.drawRect(rcm(0, 0, 1280, 185), water_p)

    # Water shimmer ripples in pier gap
    for wx, wz, ww in [(465, 145, 76), (510, 118, 62), (480, 92, 84)]:
        box(c, wx - ww / 2, wz, wx + ww / 2, wz + 3.5, "#FFF0C2" if not is_day else "#FFFFFF", ink, lw=0, r_cm=2, a=0.45)

    # Lighthouse (x=506)
    c.drawPath(poly([(492, 196), (497, 308), (515, 308), (520, 196)]), fill("#F7EFE2"))
    c.drawPath(poly([(492, 196), (497, 308), (515, 308), (520, 196)]), pen(ink, 1.4))
    box(c, 495, 258, 517, 276, "#D44842", ink, lw=0.9)
    box(c, 493, 222, 519, 240, "#D44842", ink, lw=0.9)
    box(c, 496, 308, 516, 326, "#FFE68A", ink, lw=1.2)
    c.drawPath(poly([(492, 326), (506, 342), (520, 326)]), fill("#D44842"))
    c.drawPath(poly([(492, 326), (506, 342), (520, 326)]), pen(ink, 1.3))
    # Sailboat (x=454)
    c.drawPath(poly([(428, 142), (480, 142), (470, 126), (436, 126)]), fill("#2B354D"))
    c.drawPath(poly([(454, 144), (454, 210), (480, 148)]), fill("#FFF5E4"))
    c.drawPath(poly([(451, 144), (451, 198), (434, 148)]), fill("#E8D4B8"))
    c.drawLine(sx(453), sy(142), sx(453), sy(214), pen(ink, 1.5))

    # Stone Harbor Seawall in Pier gap (x=405..585)
    brick_wall(c, 405, 0, 585, 62, ("#878E9E", "#777E8F", "#969DAD") if not is_dark else ("#485069", "#3B4259", "#555E7A"), "#3B4154" if not is_dark else "#1C2133", ink, 24, 12)
    box(c, 402, 56, 588, 68, "#A6AEBD" if not is_dark else "#5E6782", ink, lw=1.4)

    # Cobblestone Street across full bottom
    box(c, 0, -60, 1280, 10, st["street_base"], ink, lw=0)
    rng_c = random.Random(88)
    for row, cz in enumerate([4, -14, -32, -50]):
        x = (row % 2) * 18
        while x < 1280:
            box(c, x, cz - 10, x + 32, cz, rng_c.choice(st["street_cobble"]), ink, lw=0.75, r_cm=2)
            x += 36
    c.drawLine(sx(0), sy(10), sx(1280), sy(10), pen(ink, 2.2))

    # ==========================================================================
    # BUILDING 1: HARBOR BAKERY & BISTRO (x = 28..406)
    # ==========================================================================
    brick_wall(c, 28, 0, 406, 424, st["bakery_brick"], st["bakery_mortar"], ink, 20, 9.5)
    # Chimney
    brick_wall(c, 82, 466, 124, 558, ("#C4523E", "#B04634", "#D4614A"), "#5C2822", ink, 14, 8)
    box(c, 76, 556, 130, 568, "#8F362B", ink, lw=1.6)
    # Scalloped Terracotta Roof
    roof_shingles(c, 28, 424, 217, 536, 406, st["bakery_roof"], ink)
    gable = poly([(32, 420), (217, 514), (402, 420)])
    c.drawPath(gable, fill("#B87E52" if not is_dark else "#543628"))
    c.drawPath(gable, pen(ink, 1.8))
    c.drawCircle(sx(217), sy(466), 16 * P, fill("#FFE89E"))
    c.drawCircle(sx(217), sy(466), 16 * P, pen(ink, 1.5))
    c.drawLine(sx(201), sy(466), sx(233), sy(466), pen(ink, 1.1))
    c.drawLine(sx(217), sy(450), sx(217), sy(482), pen(ink, 1.1))

    # Bistro Upstairs (z=224..410)
    paint_room(c, 42, 224, 392, 410, st["bistro_wall"], st["bistro_wainscot"], "#7D4E32" if not is_dark else "#3D241C", ink, style_key, stripe=True)
    draw_window(c, 178, 294, 256, 376, st["sky"][0], st["sky"][-1], "#A83B4A", ink, arched=True)
    # Framed harbor seascape + Bistro chalkboard
    box(c, 64, 314, 122, 366, "#D9A64C", ink, lw=1.3, shadow_a=0.18)
    box(c, 70, 320, 116, 360, "#355C7D", ink, lw=0.8)
    c.drawCircle(sx(84), sy(348), 5 * P, fill("#FFE596"))
    box(c, 294, 316, 344, 366, "#5C3A28", ink, lw=1.3, shadow_a=0.18)
    box(c, 299, 321, 339, 361, "#22302E", ink, lw=0.8)
    wtext(c, "MENU", 319, 355, 7.5, "#FFEBB5")
    # Candlelit bistro tables
    for tx in (132, 300):
        box(c, tx - 26, 240, tx + 26, 276, "#CC4A45", ink, lw=1.3, r_cm=3)
        box(c, tx - 26, 266, tx + 26, 278, "#FFF6E6", ink, lw=1.1)
        box(c, tx - 2.5, 278, tx + 2.5, 291, "#FFF5CF", ink, lw=0.8)
        c.drawCircle(sx(tx), sy(295), 3 * P, fill("#FFB838"))

    # Bakery Ground Floor (z=0..206)
    paint_room(c, 42, 0, 392, 206, st["bakery_wall"], st["bakery_wainscot"], "#C9A27A", ink, style_key)
    for cx in range(42, 392, 18):
        c.drawRect(rcm(cx, 0, min(392, cx + 18), 16), fill("#FFF2DB" if ((cx // 18) % 2 == 0) else "#382833"))
    # Brick Oven
    brick_wall(c, 58, 16, 174, 168, ("#C95D42", "#B54E36", "#D96C4F"), "#542720", ink, 15, 8)
    arch = skia.RRect.MakeRectXY(rcm(78, 62, 154, 132), 32 * P, 32 * P)
    c.drawRRect(arch, fill("#241012"))
    c.drawRRect(arch, pen(ink, 1.6))
    c.drawOval(rcm(88, 65, 144, 108), fill("#FF962E"))
    c.drawOval(rcm(100, 68, 132, 94), fill("#FFF29E"))
    # Bread Shelves + Sourdough Loaves + Pastry Counter
    for sz in (110, 148):
        box(c, 198, sz, 326, sz + 8, "#A36840", ink, lw=1.2, shadow_a=0.16)
        for lx in (216, 248, 280, 310):
            c.drawOval(rcm(lx - 13, sz + 8, lx + 13, sz + 24), fill("#E8A448"))
            c.drawOval(rcm(lx - 13, sz + 8, lx + 13, sz + 24), pen(ink, 1.0))
    box(c, 196, 16, 330, 68, "#875234", ink, lw=1.5)
    box(c, 202, 68, 280, 98, "#C7EAFF", ink, lw=1.2, a=0.45)
    box(c, 290, 68, 322, 100, "#A6B0C2", ink, lw=1.2, r_cm=3)
    # Stairs
    for i in range(8):
        box(c, 338 + i * 6.5, 16 + i * 26, 349 + i * 6.5, 22 + i * 26, "#9C6D49", ink, lw=0.9)
    # Sign + Striped Awning
    box(c, 30, 204, 404, 226, st["sign_bg"], ink, lw=1.6)
    wtext(c, "HARBOR BAKERY & BISTRO", 217, 220, 13, st["sign_fg"], face=st["sign_face"])
    for i in range(6):
        ax = 406 + i * 8
        c.drawPath(poly([(ax, 184), (ax + 8, 184), (ax + 12, 164), (ax + 4, 164)]), fill("#D94A42" if i % 2 == 0 else "#FFF7E8"))
        c.drawPath(poly([(ax, 184), (ax + 8, 184), (ax + 12, 164), (ax + 4, 164)]), pen(ink, 1.0))

    # ==========================================================================
    # BUILDING 2: HALDEN INNOVATION BUILDING SLICE (x = 582..910)
    # ==========================================================================
    box(c, 582, 0, 910, 444, st["halden_frame"], ink, lw=2.2)
    box(c, 616, 444, 678, 480, "#A8B0BF" if not is_dark else "#454F6B", ink, lw=1.5, r_cm=3)
    c.drawCircle(sx(636), sy(462), 11 * P, fill("#6A748A"))
    c.drawCircle(sx(636), sy(462), 11 * P, pen(ink, 1.1))
    wtext(c, "HALDEN INNOVATION", 760, 472, 16, "#FFFFFF" if is_dark else ink, face=st["sign_face"])

    # Halden Upstairs (Lab 4 / Office)
    paint_room(c, 598, 232, 894, 424, st["halden_wall_top"], "#52667A" if not is_dark else "#232F4A", "#465266", ink, style_key)
    draw_window(c, 622, 306, 702, 392, st["sky"][0], st["sky"][-1], "#4B6882", ink)
    # Whiteboard + HALO blueprint + Workbench + glowing cyan monitor!
    box(c, 728, 326, 846, 396, "#FAF6ED", ink, lw=1.5, shadow_a=0.18)
    wtext(c, "HALO v3", 787, 384, 10, "#1C2438", face="body")
    c.drawLine(sx(742), sy(362), sx(830), sy(362), pen("#3B7EA8", 1.8))
    c.drawLine(sx(742), sy(346), sx(808), sy(346), pen("#E05448", 1.8))
    box(c, 718, 248, 874, 294, "#687085", ink, lw=1.5)
    box(c, 758, 294, 814, 326, "#1E2B45", ink, lw=1.3)
    box(c, 762, 298, 810, 322, st["halden_accent"], ink, lw=0)

    # Halden Ground Floor (Lobby + Reception)
    paint_room(c, 598, 0, 894, 214, st["halden_wall_bot"], "#735845" if not is_dark else "#3D2E2A", "#636B7D", ink, style_key)
    wtext(c, "HALDEN INNOVATION BUILDING", 762, 186, 11.5, "#38302B" if not is_dark else "#F2E2C6", face=st["sign_face"])
    # Open stairs on left + Reception desk + Corkboard + Security monitors
    for i in range(8):
        box(c, 608 + i * 7, 16 + i * 25, 622 + i * 7, 22 + i * 25, "#9BA4B5", ink, lw=0.9)
    box(c, 706, 16, 848, 76, "#5C473C" if not is_dark else "#3B3136", ink, lw=1.6, shadow_a=0.16)
    box(c, 746, 34, 808, 56, "#D6DCE6", ink, lw=1.0)
    wtext(c, "RECEPTION", 777, 49, 7.5, "#1C2438", face="body")
    box(c, 718, 108, 796, 158, "#C99A63", ink, lw=1.3, shadow_a=0.15)
    for px, pz in [(726, 134), (750, 136), (770, 128), (736, 116)]:
        box(c, px, pz, px + 18, pz + 16, "#FFF7E6", ink, lw=0.7)

    # ==========================================================================
    # BUILDING 3: BLACK CAT ANTIQUES (x = 958..1258)
    # ==========================================================================
    brick_wall(c, 958, 0, 1258, 424, st["antiques_brick"], "#2E3D3A" if is_dark else "#4E635D", ink, 20, 10)
    roof_shingles(c, 958, 424, 1108, 540, 1258, st["antiques_roof"], ink)
    gable3 = poly([(962, 420), (1108, 518), (1254, 420)])
    c.drawPath(gable3, fill("#4F3B34" if not is_dark else "#2B2224"))
    c.drawPath(gable3, pen(ink, 1.8))

    # Hanging Black Cat Sign (left alley)
    c.drawLine(sx(918), sy(196), sx(958), sy(196), pen(ink, 2.0))
    box(c, 922, 162, 954, 190, "#243834", ink, lw=1.4, r_cm=4)
    c.drawCircle(sx(938), sy(175), 7 * P, fill("#0D1214"))
    c.drawCircle(sx(935.5), sy(176), 1.4 * P, fill("#6BF7B8"))
    c.drawCircle(sx(940.5), sy(176), 1.4 * P, fill("#6BF7B8"))

    # Attic Upstairs (z=224..410)
    paint_room(c, 972, 224, 1244, 410, st["attic_wall"], "#5E4338" if not is_dark else "#2E2226", "#593E30", ink, style_key)
    draw_window(c, 1072, 296, 1142, 376, st["sky"][0], st["sky"][-1], "#3D6659", ink)
    # Grand Piano with white & black keys!
    box(c, 1148, 240, 1234, 292, "#4F2E22", ink, lw=1.4)
    box(c, 1154, 266, 1228, 278, "#FFF6E3", ink, lw=0.9)
    for kx in range(1160, 1224, 9):
        box(c, kx, 271, kx + 4, 278, ink, ink, lw=0)
    # Steamer trunk
    box(c, 988, 240, 1058, 288, "#7D4834", ink, lw=1.4, r_cm=3)
    c.drawLine(sx(1004), sy(240), sx(1004), sy(288), pen("#E0B354", 2.0))
    c.drawLine(sx(1042), sy(240), sx(1042), sy(288), pen("#E0B354", 2.0))

    # Ground Antiques Shop (z=0..206)
    paint_room(c, 972, 0, 1244, 206, st["antiques_wall"], st["antiques_wainscot"], "#4F3629", ink, style_key, stripe=True)
    # Grandfather clock
    box(c, 984, 16, 1032, 168, "#633826", ink, lw=1.6, r_cm=3)
    c.drawCircle(sx(1008), sy(144), 14 * P, fill("#FFF4D6"))
    c.drawCircle(sx(1008), sy(144), 14 * P, pen(ink, 1.2))
    c.drawLine(sx(1008), sy(144), sx(1004), sy(153), pen(ink, 1.5))
    c.drawLine(sx(1008), sy(144), sx(999), sy(139), pen(ink, 1.1))
    c.drawLine(sx(1008), sy(118), sx(1008), sy(64), pen("#E8BA54", 1.8))
    c.drawCircle(sx(1008), sy(60), 6.5 * P, fill("#E8BA54"))
    # Curio shelves + globe + counter + emerald banker's lamp!
    box(c, 1050, 56, 1188, 174, "#4D3024", ink, lw=1.4, shadow_a=0.16)
    c.drawCircle(sx(1082), sy(148), 13 * P, fill("#4BC4AA"))
    c.drawCircle(sx(1082), sy(148), 13 * P, pen(ink, 1.1))
    box(c, 1084, 16, 1206, 68, "#6E422C", ink, lw=1.5)
    c.drawPath(poly([(1126, 82), (1162, 82), (1156, 96), (1132, 96)]), fill("#2FD485"))
    c.drawPath(poly([(1126, 82), (1162, 82), (1156, 96), (1132, 96)]), pen(ink, 1.3))
    box(c, 960, 204, 1256, 226, "#1A2E2B", ink, lw=1.6)
    wtext(c, "BLACK CAT ANTIQUES", 1108, 220, 13, "#87F5C2" if is_dark else "#FFEBB8", face=st["sign_face"])

    # Streetlamp in Pier Gap (x=504)
    box(c, 496, 0, 512, 18, "#252B3D", ink, lw=1.3)
    box(c, 501, 18, 507, 198, "#2B3347", ink, lw=1.2)
    c.drawPath(poly([(494, 198), (514, 198), (518, 224), (490, 224)]), fill("#FFEBA8"))
    c.drawPath(poly([(494, 198), (514, 198), (518, 224), (490, 224)]), pen(ink, 1.4))
    c.drawPath(poly([(486, 224), (504, 238), (522, 224)]), fill("#1E2436"))

    # ==========================================================================
    # ATMOSPHERE & LIGHTING PASS (DISTINCT PER STYLE!)
    # ==========================================================================
    if st["sunbeams"]:
        # Warm slanting golden-hour sunset beams across the pier & through bistro/lab windows!
        for bx0, bz0, bx1, bz1 in [(406, 410, 620, 0), (178, 370, 320, 224), (622, 386, 770, 232)]:
            beam = poly([(bx0, bz0), (bx0 + 70, bz0), (bx1 + 85, bz1), (bx1, bz1)])
            bp = skia.Paint(
                BlendMode=skia.BlendMode.kPlus,
                Shader=skia.GradientShader.MakeLinear([(sx(bx0), sy(bz0)), (sx(bx1), sy(bz1))], [hex_col("#FFE094", 0.24), hex_col("#FFE094", 0.0)]),
            )
            c.drawPath(beam, bp)

    if st["lamp_a"] > 0.2:
        radial(c, 504, 212, 118, st["lamp_col"], st["lamp_a"])
        radial(c, 116, 92, 110, "#FF9E38", st["lamp_a"] * 0.85)
        radial(c, 1144, 92, 108, "#38E695", st["lamp_a"] * 0.82)
        radial(c, 786, 310, 95, st["halden_accent"], st["lamp_a"] * 0.55)
        if is_dark:
            # Crisp theatrical light cone under streetlamp + neon puddle reflections!
            cone = poly([(492, 198), (516, 198), (595, 0), (413, 0)])
            cp = skia.Paint(BlendMode=skia.BlendMode.kPlus, Shader=skia.GradientShader.MakeLinear([(0, sy(198)), (0, sy(0))], [hex_col("#FFD475", 0.28), hex_col("#FFD475", 0.0)]))
            c.drawPath(cone, cp)
            for px, pcol in [(220, "#FFAE4D"), (504, "#FFD670"), (760, "#52C7FF"), (1130, "#3CE899")]:
                c.save()
                c.translate(sx(px), sy(-20))
                c.scale(1.0, 0.24)
                p = skia.Paint(BlendMode=skia.BlendMode.kPlus, Shader=skia.GradientShader.MakeRadial((0, 0), 90 * P, [hex_col(pcol, 0.34), hex_col(pcol, 0.0)]))
                c.drawCircle(0, 0, 90 * P, p)
                c.restore()

    if st["rain"]:
        rng_r = random.Random(77)
        for _ in range(95):
            rx, rz = rng_r.uniform(0, 1280), rng_r.uniform(0, 560)
            c.drawLine(sx(rx), sy(rz), sx(rx - 7), sy(rz - 26), pen("#A8C8FF", 0.9, 0.32))

    # Convert Skia canvas to numpy & run cinema finish + subtle paper texture
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    arr = rgba[..., :3].astype(np.float32) / 255.0
    if style_key == "style_a_storybook":
        tooth = make_paper_overlay(OUT_W, OUT_H, 17)
        arr = np.clip(arr * (1.0 + tooth * 0.032), 0, 1)
    arr = finish(arr, 0, st["look"], exposure=1.04)
    img = Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")

    # ==========================================================================
    # COMPOSITE REAL OMC GEOMETRIC CHARACTERS RIGHT INSIDE THE SCENE!
    # ==========================================================================
    placements = [
        (0, 0, 252, 8, 96),     # Marco the Baker in Harbor Bakery
        (1, 8, 686, 8, 96),     # Sam the Detective in Halden Lobby
        (0, 8, 1110, 8, 96),    # Arthur in Black Cat Antiques
    ]
    for sh, fr, cx, cz, ch in placements:
        sp = load_character_tile(sh, fr, ch, tint=st["char_tint"])
        px = int(sx(cx) - sp.width / 2)
        py = int(sy(cz) - sp.height + 16)
        img.paste(sp, (px, py), sp)

    # Top-left clean Style Label Pill so the user can compare effortlessly
    ov = skia.Surface(OUT_W, OUT_H)
    oc = ov.getCanvas()
    oc.clear(skia.ColorTRANSPARENT)
    pill = skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(28, 22, 820, 108), 18, 18)
    oc.drawRRect(pill, fill("#141829", 0.90))
    oc.drawRRect(pill, pen("#FFF4DC", 2.0))
    text(oc, st["title"], 52, 62, font("display", 32), fill("#F7C85C"), align="left")
    text(oc, st["subtitle"], 52, 92, font("body", 17), fill("#FFF4DC", 0.92), align="left")
    ov_rgba = ov.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    ov_img = Image.fromarray(ov_rgba, "RGBA")
    img.paste(ov_img, (0, 0), ov_img)

    out_path = ARTIFACT_DIR / f"{style_key}.png"
    img.save(out_path)
    print(f"Saved {out_path.name} ({img.size[0]}x{img.size[1]})")
    return out_path


def main():
    for key in ("style_a_storybook", "style_b_daylight", "style_c_velvet_noir"):
        render_style(key)


if __name__ == "__main__":
    main()
