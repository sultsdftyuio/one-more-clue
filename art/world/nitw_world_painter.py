"""Demo 1 — True Night-in-the-Woods Cohesive Layered World Painter (6400 x 1800 at 2 px/cm).

Built in the EXACT same flat-graphic angular art language as our Night-in-the-Woods animal cast:
  - ZERO messy black clipart box outlines on backgrounds!
  - Bold flat angular architectural planes, subtle organic paper grain, layered misty silhouettes
    (distant harbor cranes, fishing trawler, lighthouse headland, dark rain clouds)
  - Dramatic flat-graphic diagonal light cones, neon reflections, and crisp cel-shaded room depth
  - Exact same 4-building coordinate system as Direction 1 (x=0..3200 cm, z=-132..768 cm,
    ground z=0, upstairs z=278) so BOTH demos share every room, staircase, and interactive prop!
  - Also exports matching foreground occluder cutouts under src/assets/world/harbor/nitw-front/
    so characters physically walk BEHIND streetlamps, counters, desks, and studio consoles!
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
from cinema.textures import _fbm  # noqa: E402

OUT_DIR = ROOT / "src" / "assets" / "world" / "harbor"
FRONT_DIR = OUT_DIR / "nitw-front"
OUT_DIR.mkdir(parents=True, exist_ok=True)
FRONT_DIR.mkdir(parents=True, exist_ok=True)

P = 2.0
X0, X1 = 0.0, 3200.0
Z0, Z1 = -132.0, 768.0
W = round((X1 - X0) * P)  # 6400 px
H = round((Z1 - Z0) * P)  # 1800 px
TILE_W = 3200


def sx(x: float) -> float:
    return (x - X0) * P


def sy(z: float) -> float:
    return (Z1 - z) * P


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


def dpoly(c: skia.Canvas, pts: list[tuple[float, float]], col: str, a: float = 1.0, corner: float = 0.0):
    p = fill(col, a)
    if corner > 0:
        p.setPathEffect(skia.CornerPathEffect.Make(corner * P))
    c.drawPath(poly(pts), p)


def rect(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, col: str, a: float = 1.0, r_cm: float = 0.0):
    r = rcm(x0, z0, x1, z1)
    if r_cm > 0:
        c.drawRRect(skia.RRect.MakeRectXY(r, r_cm * P, r_cm * P), fill(col, a))
    else:
        c.drawRect(r, fill(col, a))


def wtext(c: skia.Canvas, s: str, x: float, z: float, size_cm: float, col: str, face="display", align="center", a=1.0, blur=0.0):
    c.save()
    c.translate(sx(x), sy(z))
    c.scale(P, P)
    paint = fill(col, a)
    if blur > 0:
        paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    text(c, s, 0, 0, font(face, size_cm), paint, align=align)
    c.restore()


def glow(c: skia.Canvas, x: float, z: float, r_cm: float, col: str, a: float = 0.5):
    cx, cy, r = sx(x), sy(z), r_cm * P
    p = skia.Paint(
        AntiAlias=True,
        BlendMode=skia.BlendMode.kPlus,
        Shader=skia.GradientShader.MakeRadial((cx, cy), r, [hex_col(col, a), hex_col(col, a * 0.3), hex_col(col, 0.0)], [0.0, 0.48, 1.0]),
    )
    c.drawCircle(cx, cy, r, p)


def nitw_brick_strip(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, base_col: str, accent_cols: tuple[str, ...]):
    """Authentic Night-in-the-Woods brickwork: solid flat wall with sparse, crisp accent brick clusters (NOT noisy grid lines!)."""
    rect(c, x0, z0, x1, z1, base_col)
    rng = random.Random(int(x0 * 13 + z0 * 7))
    for _ in range(int((x1 - x0) * (z1 - z0) / 1400)):
        bx = rng.uniform(x0 + 4, x1 - 24)
        bz = rng.uniform(z0 + 4, z1 - 14)
        bw = rng.uniform(14, 24)
        rect(c, bx, bz, bx + bw, bz + 8, rng.choice(accent_cols), a=0.72, r_cm=1.0)


def nitw_room(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, wall_a: str, wall_b: str, wainscot: str, floor_col: str, depth_col: str):
    """Lineless flat-graphic NITW cutaway room with 1-point angled side walls, soft floor perspective & clean ceiling beam!"""
    # Subtle vertical gradient back wall (warm/cool atmospheric depth)
    bg = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(z1)), (0, sy(z0))], [hex_col(wall_a), hex_col(wall_b)]))
    c.drawRect(rcm(x0, z0, x1, z1), bg)
    # Angled cutaway side walls (gives genuine 2.5D room depth in pure flat NITW shapes!)
    dpoly(c, [(x0, z0), (x0 + 24, z0 + 18), (x0 + 24, z1 - 14), (x0, z1)], depth_col, a=0.55)
    dpoly(c, [(x1, z0), (x1 - 24, z0 + 18), (x1 - 24, z1 - 14), (x1, z1)], depth_col, a=0.62)
    # Wainscoting panel band
    rect(c, x0 + 20, z0 + 16, x1 - 20, z0 + 66, wainscot, a=0.82)
    rect(c, x0 + 20, z0 + 64, x1 - 20, z0 + 70, depth_col, a=0.45)
    # Perspective floor strip (trapezoid!)
    dpoly(c, [(x0, z0), (x1, z0), (x1 - 22, z0 + 18), (x0 + 22, z0 + 18)], floor_col)
    # Crisp flat ceiling soffit shadow
    dpoly(c, [(x0, z1), (x1, z1), (x1 - 22, z1 - 14), (x0 + 22, z1 - 14)], depth_col, a=0.72)


def nitw_stairs(c: skia.Canvas, x0: float, z0: float, x1: float, z1: float, col_wood: str, col_shadow: str, steps: int = 10):
    """Clean lineless angular NITW staircase with solid stringer & crisp highlight treads."""
    dpoly(c, [(x0, z0), (x1, z1), (x1, z1 - 18), (x0 + 14, z0)], col_shadow)
    dx, dz = (x1 - x0) / steps, (z1 - z0) / steps
    for i in range(steps):
        px, pz = x0 + i * dx, z0 + i * dz
        rect(c, px - 2, pz, px + abs(dx) + 8, pz + 7, col_wood)
        c.drawLine(sx(px), sy(pz + 6.5), sx(px + abs(dx) + 6), sy(pz + 6.5), pen("#FFF2D4", 0.9, 0.35))
    c.drawLine(sx(x0), sy(z0 + 44), sx(x1), sy(z1 + 44), pen(col_wood, 3.0))
    for i in range(0, steps + 1, 2):
        px, pz = x0 + i * dx, z0 + i * dz
        c.drawLine(sx(px), sy(pz + 6), sx(px), sy(pz + 44), pen(col_shadow, 1.4))


def draw_sky_and_harbor(c: skia.Canvas):
    """Lush Night-in-the-Woods layered graphic twilight/storm sky, graphic cloud bands, cranes, trawler & lighthouse!"""
    sky = skia.Paint(
        Shader=skia.GradientShader.MakeLinear(
            [(0, 0), (0, sy(0))],
            [hex_col("#0E1529"), hex_col("#192742"), hex_col("#2B415C"), hex_col("#465D75")],
            [0.0, 0.36, 0.72, 1.0],
        )
    )
    c.drawRect(skia.Rect.MakeWH(W, H), sky)

    # Signature Night-in-the-Woods layered flat graphic storm cloud silhouettes!
    dpoly(c, [(0, 768), (0, 620), (340, 650), (680, 580), (1120, 635), (1560, 570), (2060, 645), (2540, 585), (2940, 640), (3200, 600), (3200, 768)], "#121C33", a=0.72, corner=28)
    dpoly(c, [(0, 768), (0, 685), (420, 640), (880, 705), (1380, 635), (1860, 695), (2380, 645), (2880, 700), (3200, 665), (3200, 768)], "#0B1122", a=0.65, corner=24)

    # Layered Distant Harbor Headlands & Pine Silhouettes (pure NITW coastal Possum Springs energy!)
    dpoly(c, [(0, 180), (540, 290), (740, 260), (960, 295), (1580, 255), (1780, 310), (2040, 265), (2550, 285), (3200, 240), (3200, 0), (0, 0)], "#1E2F47")
    # Stylized triangular NITW pine trees on distant lighthouse bluff (x=1600..1760)!
    for px, ph in [(1608, 72), (1636, 94), (1668, 66), (1736, 78)]:
        dpoly(c, [(px - 20, 260), (px, 260 + ph), (px + 20, 260)], "#162336")

    # Dark Graphic Harbor Water with crisp flat reflection bands
    water = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, sy(240)), (0, sy(0))], [hex_col("#27405C"), hex_col("#132136")]))
    c.drawRect(rcm(0, 0, 3200, 240), water)
    for wx, wz, ww, wcol in [
        (690, 180, 120, "#FFE099"),
        (780, 140, 150, "#68B5D9"),
        (1710, 190, 140, "#FFE6A3"),
        (1840, 145, 110, "#9EC4E6"),
    ]:
        rect(c, wx - ww / 2, wz, wx + ww / 2, wz + 5, wcol, a=0.32, r_cm=2.5)

    # ---- DOCK ALLEY (x = 530..976): Iconic Graphic Shipyard Cranes + Moored Fishing Trawler + Dumpster + Pallets! ----
    for cx, ch, boom in [(655, 445, 130), (775, 395, 105)]:
        c.drawLine(sx(cx - 20), sy(210), sx(cx - 6), sy(ch), pen("#2D435E", 4.0))
        c.drawLine(sx(cx + 20), sy(210), sx(cx + 6), sy(ch), pen("#2D435E", 4.0))
        for tz in range(245, ch, 36):
            c.drawLine(sx(cx - 12), sy(tz), sx(cx + 12), sy(tz + 18), pen("#2D435E", 2.0))
        c.drawLine(sx(cx), sy(ch), sx(cx + boom), sy(ch + 48), pen("#2D435E", 3.6))
        c.drawLine(sx(cx + boom - 10), sy(ch + 44), sx(cx + boom - 10), sy(ch - 70), pen("#2D435E", 1.6))
    # Fishing Trawler (flat NITW graphic silhouette!)
    dpoly(c, [(760, 168), (924, 168), (904, 128), (776, 128)], "#24354D", corner=3)
    rect(c, 766, 152, 916, 160, "#BD4B42")
    rect(c, 816, 168, 882, 224, "#3B4E69", r_cm=3)
    rect(c, 826, 190, 872, 212, "#FFE394", r_cm=2)
    c.drawLine(sx(848), sy(224), sx(848), sy(296), pen("#1C283B", 2.6))
    glow(c, 848, 286, 36, "#50F5B0", 0.65)
    glow(c, 849, 200, 64, "#FFE08A", 0.45)

    # Stone Seawall + Dumpster + Leaning Wooden Pallets in Dock Alley
    rect(c, 526, 0, 980, 74, "#4A566E")
    rect(c, 526, 68, 980, 82, "#6E7C99")
    # Weathered green dumpster
    dpoly(c, [(556, 4), (636, 4), (636, 64), (556, 64)], "#2A544B", corner=3)
    dpoly(c, [(552, 62), (640, 62), (634, 74), (558, 74)], "#1C3B36", corner=2)
    # Leaning wooden pallets
    for px in (644, 658):
        rect(c, px, 4, px + 9, 58, "#8C6040", r_cm=1.5)
    for pz in (16, 34, 50):
        rect(c, 642, pz, 670, pz + 5, "#B07D52")

    # ---- HARBOR PIER (x = 1564..2010): Sweeping Graphic Lighthouse + Sailboat + Barrels + String Lights! ----
    dpoly(c, [(1688, 252), (1696, 396), (1720, 396), (1728, 252)], "#EFE6D5")
    rect(c, 1692, 338, 1724, 360, "#D44842")
    rect(c, 1690, 294, 1726, 316, "#D44842")
    rect(c, 1695, 396, 1721, 418, "#FFF0A6")
    dpoly(c, [(1689, 418), (1708, 440), (1727, 418)], "#D44842")
    # Sweeping lighthouse cone!
    beam = poly([(1708, 408), (1990, 450), (1990, 366)])
    c.drawPath(beam, skia.Paint(BlendMode=skia.BlendMode.kPlus, Shader=skia.GradientShader.MakeLinear([(sx(1708), sy(408)), (sx(1990), sy(408))], [hex_col("#FFE899", 0.42), hex_col("#FFE899", 0.0)])))
    glow(c, 1708, 408, 86, "#FFF2AA", 0.72)
    # Sailboat
    dpoly(c, [(1776, 166), (1856, 166), (1842, 146), (1788, 146)], "#243047")
    dpoly(c, [(1816, 170), (1816, 266), (1854, 176)], "#F2E6D0", a=0.9)
    dpoly(c, [(1812, 170), (1812, 246), (1786, 176)], "#D6C5A7", a=0.82)
    # Pier seawall + barrels & crates
    rect(c, 1560, 0, 2014, 74, "#4A566E")
    rect(c, 1560, 68, 2014, 82, "#6E7C99")
    rect(c, 1612, 4, 1648, 52, "#7D4E32", r_cm=8)
    rect(c, 1652, 4, 1696, 46, "#9C6944", r_cm=2)
    # String lights across pier
    p_str = skia.Path()
    p_str.moveTo(sx(1564), sy(310))
    p_str.quadTo(sx(1720), sy(230), sx(2010), sy(290))
    c.drawPath(p_str, pen("#182033", 1.5))
    for i in range(1, 8):
        u = i / 8.0
        bx = (1 - u) ** 2 * 1564 + 2 * (1 - u) * u * 1720 + u ** 2 * 2010
        bz = (1 - u) ** 2 * 310 + 2 * (1 - u) * u * 230 + u ** 2 * 290 - 4
        c.drawCircle(sx(bx), sy(bz), 3.6 * P, fill("#FFF0AA"))
        glow(c, bx, bz, 30, "#FFD473", 0.55)

    # ---- WET NIGHT-IN-THE-WOODS COBBLESTONE STREET + CURB + STORM DRAINS ----
    rect(c, 0, Z0, 3200, 8, "#222B40")
    rect(c, 0, -48, 3200, 8, "#35415C")
    rect(c, 0, -56, 3200, -46, "#182033")
    c.drawLine(sx(0), sy(-46), sx(3200), sy(-46), pen("#85A2CC", 1.0, 0.35))
    rng_c = random.Random(55)
    for row, cz in enumerate([-10, -28, -68, -90, -112]):
        x = (row % 2) * 20
        while x < 3200:
            col = "#465578" if rng_c.random() < 0.35 else "#2A344D"
            rect(c, x, cz - 11, x + 36, cz, col, a=0.72, r_cm=2.5)
            x += 42
    for dx in (240, 740, 1410, 1840, 2240, 2900):
        rect(c, dx - 30, -76, dx + 30, -56, "#141A29", r_cm=2)
        for gx in range(dx - 22, dx + 24, 9):
            c.drawLine(sx(gx), sy(-74), sx(gx), sy(-58), pen("#465370", 1.5))


def draw_buildings(c: skia.Canvas):
    # ==========================================================================
    # BUILDING 1: HARBOR FM 99.1 RADIO (x = 46..548)
    # ==========================================================================
    nitw_brick_strip(c, 46, 0, 548, 548, "#6E3A3C", ("#87494B", "#54292C", "#7A4244"))
    rect(c, 34, 544, 560, 566, "#2A324A", r_cm=2)
    # Rooftop steel broadcast tower + blinking red beacons
    c.drawLine(sx(144), sy(566), sx(178), sy(742), pen("#33405E", 3.0))
    c.drawLine(sx(212), sy(566), sx(178), sy(742), pen("#33405E", 3.0))
    for tz in (604, 646, 688, 722):
        half = (742 - tz) * 0.19
        c.drawLine(sx(178 - half), sy(tz), sx(178 + half), sy(tz), pen("#33405E", 2.0))
    c.drawCircle(sx(178), sy(744), 6 * P, fill("#FF3B6B"))
    glow(c, 178, 744, 68, "#FF2E5C", 0.85)
    # Sign on roof
    rect(c, 198, 566, 408, 608, "#291B24", r_cm=5)
    rect(c, 204, 572, 402, 602, "#E8D5B0", r_cm=3)
    wtext(c, "HARBOR FM", 303, 596, 22, "#5E2329")
    # Iron fire escape on right wall
    rect(c, 548, 286, 594, 298, "#1A2033")
    for fx in (556, 568, 580, 592):
        c.drawLine(sx(fx), sy(298), sx(fx), sy(346), pen("#1A2033", 1.8))
    c.drawLine(sx(548), sy(346), sx(594), sy(346), pen("#1A2033", 2.0))

    # Studio (2F: z=278..525)
    nitw_room(c, 64, 278, 530, 525, "#1E263D", "#2E3A59", "#182036", "#232B42", "#121729")
    for fx in range(96, 496, 36):
        for fz in (365, 412, 456):
            rect(c, fx, fz, fx + 26, fz + 36, "#283352", a=0.7, r_cm=2)
    rect(c, 280, 384, 444, 468, "#111A30", r_cm=3)
    # Glowing pink ON AIR sign!
    rect(c, 398, 418, 498, 452, "#45142C", r_cm=5)
    wtext(c, "ON AIR", 448, 442, 16, "#FF69A0")
    glow(c, 448, 435, 130, "#FF387C", 0.72)
    # Spoked Reel-to-Reel Tape Deck + glowing EQ bars!
    rect(c, 88, 296, 186, 444, "#2B344F", r_cm=4)
    for rx in (114, 160):
        c.drawCircle(sx(rx), sy(408), 18 * P, fill("#4D382B"))
        c.drawCircle(sx(rx), sy(408), 11 * P, fill("#8A98B8"))
        c.drawCircle(sx(rx), sy(408), 4.5 * P, fill("#1C2236"))
    for i, eh in enumerate((14, 28, 42, 24, 38, 18)):
        rect(c, 206 + i * 15, 378, 217 + i * 15, 378 + eh, "#50F598" if i < 3 else "#FFD452", r_cm=1.5)
    glow(c, 250, 396, 75, "#4FF2A8", 0.36)

    # Vinyl Lounge (1F: z=0..256)
    nitw_room(c, 64, 0, 530, 256, "#422C38", "#5E3E4B", "#36202C", "#543628", "#241620")
    rect(c, 86, 18, 254, 198, "#4A2E26", r_cm=3)
    rng_v = random.Random(12)
    pal = ["#E65C5C", "#F2B33D", "#4AB8B0", "#8B7CE6", "#E88B5A", "#FFF0D4"]
    for rz in (54, 108, 158):
        rect(c, 90, rz, 250, rz + 6, "#7A503E")
        for vx in range(96, 244, 11):
            rect(c, vx, rz + 6, vx + 8, rz + 40, rng_v.choice(pal))
    for gx in (296, 344, 392):
        rect(c, gx - 18, 146, gx + 18, 182, "#261E30", r_cm=2)
        c.drawCircle(sx(gx), sy(164), 12 * P, fill("#F2C45A"))
        c.drawCircle(sx(gx), sy(164), 4 * P, fill("#D94A64"))
    # Velvet sofa + record bin + wooden stairs
    rect(c, 280, 18, 404, 68, "#943A4B", r_cm=10)
    rect(c, 290, 48, 394, 86, "#B54D60", r_cm=8)
    nitw_stairs(c, 456, 14, 514, 278, "#966542", "#472C20", 10)
    glow(c, 320, 210, 110, "#FFD68A", 0.38)

    # ==========================================================================
    # BUILDING 2: HALDEN INNOVATION BUILDING (x = 958..1582) — THE BIG MODERN LAB!
    # ==========================================================================
    rect(c, 958, 0, 1582, 548, "#C7C4BA", r_cm=2)
    rect(c, 948, 536, 1592, 558, "#9E9B92", r_cm=2)
    rect(c, 1368, 558, 1546, 622, "#7C828F", r_cm=3)
    wtext(c, "HALDEN INNOVATION", 1185, 586, 24, "#FFFFFF")
    glow(c, 1185, 578, 150, "#A8D4FF", 0.35)

    # Lab 4 (2F left: x=976..1364) + Corridor (2F right: x=1372..1564)
    nitw_room(c, 976, 278, 1364, 525, "#2B4659", "#3D6278", "#223847", "#3A495C", "#182836")
    # Big rainy night lab window
    rect(c, 1014, 362, 1196, 466, "#16263D", r_cm=3)
    for mx in (1074, 1134):
        c.drawLine(sx(mx), sy(362), sx(mx), sy(466), pen("#526E85", 2.4))
    c.drawLine(sx(1014), sy(414), sx(1196), sy(414), pen("#526E85", 2.4))
    # Whiteboard + Robotics Workbench + Articulated Arm + Cyan Monitors!
    rect(c, 1222, 362, 1338, 452, "#F2EFE8", r_cm=3)
    c.drawLine(sx(1236), sy(424), sx(1318), sy(424), pen("#3B7EA8", 2.0))
    c.drawLine(sx(1236), sy(402), sx(1296), sy(402), pen("#E05448", 2.0))
    rect(c, 1068, 296, 1268, 344, "#4A586E", r_cm=3)
    c.drawLine(sx(1124), sy(344), sx(1106), sy(396), pen("#8A9EB5", 4.5))
    c.drawLine(sx(1106), sy(396), sx(1148), sy(412), pen("#8A9EB5", 3.8))
    rect(c, 1184, 344, 1244, 384, "#5CE1FF", r_cm=3)
    glow(c, 1180, 460, 175, "#7CE8FF", 0.42)

    nitw_room(c, 1372, 278, 1564, 525, "#6E6352", "#8C7D66", "#4D453B", "#524D47", "#38322B")
    for dx in (1396, 1468):
        rect(c, dx, 296, dx + 52, 434, "#7A5D44", r_cm=2)
    rect(c, 1528, 296, 1556, 368, "#D4DCE6", r_cm=3)
    rect(c, 1532, 368, 1552, 404, "#7CC7F5", r_cm=6)
    glow(c, 1468, 480, 120, "#FFE2A6", 0.42)

    # Security (1F left: x=976..1256) + Reception Lobby (1F right: x=1264..1564)
    nitw_room(c, 976, 0, 1256, 256, "#1E2F42", "#2C435C", "#162433", "#2A384A", "#101A26")
    # 6 glowing CCTV monitors + steel lockers!
    for row in range(2):
        for col_i in range(3):
            mx = 1004 + col_i * 42
            mz = 124 + row * 38
            rect(c, mx, mz, mx + 36, mz + 30, "#7CE0FF", r_cm=2)
    glow(c, 1068, 156, 120, "#5CC8FF", 0.45)
    rect(c, 1152, 18, 1216, 186, "#4A5A70", r_cm=2)

    nitw_room(c, 1264, 0, 1564, 256, "#7A6A54", "#998569", "#5C4736", "#665A4D", "#40342A")
    rect(c, 1316, 114, 1396, 174, "#BD8952", r_cm=3)
    for px, pz in [(1324, 146), (1348, 148), (1370, 138), (1336, 124)]:
        rect(c, px, pz, px + 18, pz + 18, "#FFF4DC", r_cm=1)
    nitw_stairs(c, 1506, 14, 1388, 278, "#5A657A", "#2C3342", 10)
    glow(c, 1380, 200, 140, "#FFE0A3", 0.42)

    # ==========================================================================
    # BUILDING 3: HARBOR BAKERY & BISTRO (x = 1994..2502)
    # ==========================================================================
    nitw_brick_strip(c, 1994, 0, 2502, 540, "#B08964", ("#C79E77", "#94704F", "#A6805C"))
    # Steep terracotta NITW roof + smoking chimney
    dpoly(c, [(1974, 536), (2248, 678), (2522, 536)], "#B54836", corner=4)
    dpoly(c, [(1994, 536), (2248, 654), (2502, 536)], "#8F3729")
    rect(c, 2384, 586, 2442, 696, "#9E4032", r_cm=2)
    # Striped side awning on left pier side
    for i in range(5):
        ax = 1940 + i * 11
        dpoly(c, [(ax, 214), (ax + 11, 214), (ax + 5, 184), (ax - 6, 184)], "#D94A42" if i % 2 == 0 else "#FFF4DF")

    # Bistro Loft (2F: z=278..520)
    nitw_room(c, 2010, 278, 2486, 520, "#59343C", "#784850", "#42242B", "#633D2B", "#2E191F")
    # Arched harbor window + crimson drapes
    r_win = rcm(2204, 348, 2298, 456)
    c.drawRRect(skia.RRect.MakeRectXY(r_win, 46 * P, 46 * P), fill("#192B45"))
    dpoly(c, [(2192, 458), (2224, 458), (2216, 344), (2192, 344)], "#A63442", corner=4)
    dpoly(c, [(2278, 458), (2310, 458), (2310, 344), (2286, 344)], "#A63442", corner=4)
    # Candlelit bistro tables + wine rack
    for tx in (2102, 2250, 2386):
        rect(c, tx - 28, 294, tx + 28, 340, "#F5E9D5", r_cm=3)
        c.drawCircle(sx(tx), sy(354), 4 * P, fill("#FFF09E"))
        glow(c, tx, 354, 48, "#FFC252", 0.55)
    glow(c, 2250, 450, 145, "#FFD280", 0.36)

    # Ground Bakery (1F: z=0..256)
    nitw_room(c, 2010, 0, 2486, 256, "#7A4834", "#9E6044", "#573124", "#D4B896", "#3D211A")
    for cx in range(2010, 2486, 22):
        rect(c, cx, 0, min(2486, cx + 22), 18, "#F5E8D0" if ((cx // 22) % 2 == 0) else "#362733")
    # Glowing brick bread oven
    rect(c, 2036, 18, 2158, 188, "#BD563E", r_cm=6)
    c.drawRRect(skia.RRect.MakeRectXY(rcm(2058, 70, 2136, 146), 36 * P, 36 * P), fill("#241012"))
    c.drawOval(rcm(2068, 74, 2126, 118), fill("#FF962E"))
    c.drawOval(rcm(2080, 78, 2114, 104), fill("#FFF099"))
    glow(c, 2097, 98, 155, "#FF9E38", 0.78)
    # Bread shelves with scored loaves
    for sz in (128, 174):
        rect(c, 2180, sz, 2348, sz + 9, "#9C643E", r_cm=2)
        for lx in (2202, 2242, 2282, 2324):
            c.drawOval(rcm(lx - 15, sz + 9, lx + 15, sz + 29), fill("#E8A448"))
    nitw_stairs(c, 2422, 14, 2454, 278, "#94623E", "#4A2E1E", 10)
    rect(c, 2088, 254, 2410, 282, "#36221E", r_cm=4)
    wtext(c, "HARBOR BAKERY & BISTRO", 2249, 274, 15, "#FFE8AD")

    # ==========================================================================
    # BUILDING 4: BLACK CAT ANTIQUES (x = 2656..3172)
    # ==========================================================================
    nitw_brick_strip(c, 2656, 0, 3172, 540, "#3D524F", ("#4E6663", "#2D3D3B", "#465C59"))
    dpoly(c, [(2636, 536), (2914, 686), (3192, 536)], "#3A4659", corner=4)
    dpoly(c, [(2656, 536), (2914, 660), (3172, 536)], "#2B3442")
    # Hanging glowing-eyed black cat sign in narrow lane!
    c.drawLine(sx(2582), sy(262), sx(2656), sy(262), pen("#121726", 2.2))
    rect(c, 2588, 208, 2638, 252, "#1E2E2B", r_cm=6)
    c.drawCircle(sx(2613), sy(228), 11 * P, fill("#0A0D14"))
    c.drawCircle(sx(2609), sy(230), 2.0 * P, fill("#6BF7B8"))
    c.drawCircle(sx(2617), sy(230), 2.0 * P, fill("#6BF7B8"))

    # Attic Loft (2F: z=278..520)
    nitw_room(c, 2672, 278, 3156, 520, "#33292D", "#4D3D40", "#292024", "#473126", "#1D161A")
    rect(c, 2800, 366, 2880, 456, "#192B45", r_cm=3)
    # Leather trunks + Brass Telescope + Rosewood Grand Piano!
    rect(c, 2694, 296, 2784, 344, "#754632", r_cm=4)
    rect(c, 2702, 344, 2774, 382, "#945E3E", r_cm=4)
    c.drawLine(sx(2822), sy(296), sx(2842), sy(358), pen("#3A2922", 2.0))
    c.drawLine(sx(2862), sy(296), sx(2842), sy(358), pen("#3A2922", 2.0))
    c.drawLine(sx(2816), sy(348), sx(2866), sy(384), pen("#E8BA54", 4.5))
    rect(c, 2948, 336, 3076, 384, "#4A2A20", r_cm=3)
    dpoly(c, [(2954, 384), (3072, 384), (3056, 424), (2968, 392)], "#361D17")
    rect(c, 2960, 346, 3064, 360, "#FAF2DE", r_cm=1)
    for kx in range(2968, 3058, 11):
        rect(c, kx, 352, kx + 5, 360, "#17141C")
    glow(c, 2914, 460, 140, "#FFD88A", 0.36)

    # Antique Shop (1F: z=0..256)
    nitw_room(c, 2672, 0, 3156, 256, "#1D3B36", "#2E5950", "#162E2B", "#473024", "#112422")
    # Tall Grandfather Clock
    rect(c, 2714, 18, 2770, 198, "#5E3524", r_cm=4)
    c.drawCircle(sx(2742), sy(164), 16 * P, fill("#FFF2D4"))
    c.drawLine(sx(2742), sy(132), sx(2742), sy(72), pen("#E8BA54", 2.0))
    c.drawCircle(sx(2742), sy(68), 7 * P, fill("#E8BA54"))
    # Curio Shelves + Globes + Keys
    rect(c, 2796, 56, 2962, 206, "#4A2D22", r_cm=3)
    c.drawCircle(sx(2832), sy(178), 15 * P, fill("#4BB8A2"))
    for i, bcol in enumerate(("#9C3642", "#2E6655", "#C99238", "#48588C")):
        rect(c, 2870 + i * 14, 108, 2880 + i * 14, 148, bcol, r_cm=1)
    rect(c, 2982, 104, 3042, 152, "#38221A", r_cm=2)
    for kx in (2992, 3006, 3020, 3032):
        c.drawCircle(sx(kx), sy(140), 3 * P, fill("#E8BA54"))
        c.drawLine(sx(kx), sy(137), sx(kx), sy(118), pen("#E8BA54", 1.4))
    nitw_stairs(c, 3092, 14, 2992, 278, "#8A5E3E", "#40281C", 10)
    rect(c, 2746, 254, 3082, 282, "#172926", r_cm=4)
    wtext(c, "BLACK CAT ANTIQUES", 2914, 274, 15, "#87F5C2")
    glow(c, 2910, 118, 160, "#38E695", 0.58)


def add_mirrored_puddles(full: Image.Image) -> Image.Image:
    arr = np.array(full, dtype=np.float32) / 255.0
    curb_y = round(sy(-48))
    refl_h = H - curb_y
    src = arr[round(sy(260)):round(sy(0)), :, :]
    flipped = np.array(
        Image.fromarray((np.clip(src[::-1], 0, 1) * 255).astype(np.uint8)).resize((W, refl_h), Image.Resampling.BILINEAR),
        dtype=np.float32,
    ) / 255.0
    ys = np.arange(refl_h, dtype=np.float32)[:, None]
    xs = np.arange(W, dtype=np.float32)[None, :]
    ripple = (np.sin(ys * 0.40 + xs * 0.015) * 3.5).astype(np.int32)
    rippled = flipped[np.arange(refl_h)[:, None], np.clip(xs.astype(np.int32) + ripple, 0, W - 1)]
    rippled = np.array(Image.fromarray((np.clip(rippled, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2.0)), dtype=np.float32) / 255.0
    puddle_noise = np.tile(_fbm(199, 48, 3), (1, W // 512 + 2))[:refl_h, :W]
    puddle_mask = np.clip((puddle_noise + 0.34) * 1.4, 0.0, 1.0)
    vert_fade = (1.0 - (ys / refl_h) ** 1.2) * np.clip(ys / 12.0, 0.0, 1.0)
    lum = rippled @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    weight = (puddle_mask * vert_fade * (0.26 + 0.58 * np.clip((lum - 0.12) * 1.5, 0.0, 1.0)))[..., None]
    arr[curb_y:, :, :] = np.clip(arr[curb_y:, :, :] * (1.0 - weight * 0.35) + rippled * weight * 0.90, 0.0, 1.0)
    return Image.fromarray((arr * 255 + 0.5).astype(np.uint8), "RGB")


def draw_foreground_occluder(name: str, x0: float, z0: float, x1: float, z1: float, draw_fn):
    """Paint a crisp transparent-background NITW foreground prop that characters walk BEHIND!"""
    w_px = round((x1 - x0) * P)
    h_px = round((z1 - z0) * P)
    surf = skia.Surface(w_px, h_px)
    c = surf.getCanvas()
    c.clear(skia.ColorTRANSPARENT)
    c.save()
    c.translate(-sx(x0), -sy(z1))
    draw_fn(c)
    c.restore()
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    Image.fromarray(rgba, "RGBA").save(FRONT_DIR / f"{name}.webp", "WEBP", quality=92, method=6)


def draw_streetlamp_prop(c: skia.Canvas, lx: float):
    rect(c, lx - 11, -18, lx + 11, 20, "#181E2E", r_cm=3)
    rect(c, lx - 4, 20, lx + 4, 246, "#20283D")
    c.drawArc(rcm(lx - 8, 224, lx + 30, 276), 180, 175, False, pen("#20283D", 3.2))
    dpoly(c, [(lx + 10, 222), (lx + 30, 222), (lx + 34, 250), (lx + 6, 250)], "#FFEBA8")
    dpoly(c, [(lx + 3, 250), (lx + 20, 266), (lx + 37, 250)], "#161B29")
    glow(c, lx + 20, 236, 95, "#FFD47A", 0.55)


def export_nitw_occluders():
    """Export all 6 foreground occluders matching exact world boxes so characters walk BEHIND desks/counters/lamps!"""
    # 1. Dock Alley Streetlamp
    draw_foreground_occluder("alley-lamp", 670, -24, 760, 280, lambda c: draw_streetlamp_prop(c, 696))
    # 2. Harbor Pier Streetlamp
    draw_foreground_occluder("pier-lamp", 1815, -24, 1905, 280, lambda c: draw_streetlamp_prop(c, 1842))
    # 3. Harbor FM Studio Console (waist height so Nora stays clearly visible above it!)
    def studio_console(c):
        rect(c, 224, 284, 464, 344, "#4A3A40", r_cm=4)
        rect(c, 224, 336, 464, 348, "#6E565E", r_cm=2)
    draw_foreground_occluder("studio-console", 218, 282, 470, 352, studio_console)
    # 4. Halden Reception Desk (waist height)
    def halden_desk(c):
        rect(c, 1296, 4, 1446, 66, "#5E4538", r_cm=4)
        rect(c, 1292, 60, 1450, 72, "#85634F", r_cm=2)
        rect(c, 1344, 24, 1398, 46, "#E8DFCE", r_cm=2)
        wtext(c, "HALDEN", 1371, 40, 8, "#262028")
    draw_foreground_occluder("halden-desk", 1288, 2, 1454, 74, halden_desk)
    # 5. Harbor Bakery Counter (waist height so Marco's face, mustache & apron show proudly!)
    def bakery_counter(c):
        rect(c, 2180, 4, 2386, 66, "#7D4C30", r_cm=4)
        rect(c, 2176, 60, 2390, 72, "#A66A46", r_cm=2)
        rect(c, 2188, 66, 2306, 79, "#C2E8FF", a=0.55, r_cm=3)
    draw_foreground_occluder("bakery-counter", 2174, 2, 2392, 80, bakery_counter)
    # 6. Black Cat Antiques Counter (waist height so Arthur's spectacles & waistcoat show proudly!)
    def antiques_counter(c):
        rect(c, 2826, 4, 3008, 66, "#613A28", r_cm=4)
        rect(c, 2822, 60, 3012, 72, "#87543A", r_cm=2)
        dpoly(c, [(2882, 70), (2928, 70), (2920, 80), (2890, 80)], "#2FD485", corner=2)
    draw_foreground_occluder("antiques-counter", 2816, 2, 3018, 80, antiques_counter)


def main():
    print(f"Painting Demo 1: Cohesive Night-in-the-Woods Layered World ({W} x {H})...")
    surf = skia.Surface(W, H)
    c = surf.getCanvas()
    c.clear(skia.ColorBLACK)
    draw_sky_and_harbor(c)
    draw_buildings(c)
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    arr = rgba[..., :3].astype(np.float32) / 255.0

    look = Look(
        bloom=0.34,
        bloom_threshold=0.72,
        halation=0.10,
        shadow_tint=(0.0, 0.008, 0.024),
        highlight_tint=(1.04, 1.0, 0.94),
        contrast=1.08,
        saturation=1.10,
        fringe=0.0,
        vignette=0.14,
        grain=0.018,
        flicker=0.0,
    )
    arr = finish(np.clip(arr, 0, 2), 0, look, exposure=1.08)
    full = Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")
    full = add_mirrored_puddles(full)

    full.resize((2200, 620), Image.Resampling.LANCZOS).save(HERE / "harbor-nitw-preview.png")
    full.crop((0, 0, TILE_W, H)).save(OUT_DIR / "nitw-plate-0.webp", "WEBP", quality=88, method=6)
    full.crop((TILE_W, 0, W, H)).save(OUT_DIR / "nitw-plate-1.webp", "WEBP", quality=88, method=6)
    full.resize((4096, 1152), Image.Resampling.LANCZOS).save(OUT_DIR / "nitw-plate-map.webp", "WEBP", quality=84, method=6)

    export_nitw_occluders()
    print("Done! Saved nitw-plate-0/1/map.webp + 6 foreground occluders in nitw-front/")


if __name__ == "__main__":
    main()
