"""Crafted Night-in-the-Woods-inspired character cast options drawn directly in Skia
(100% playable in-engine — ready to pack straight into Phaser sprite sheets once chosen!).

Generates two crisp comparison plates directly in the artifact directory:
  1. nitw_cast_a_animals.png  — Coastal Harbor Animals (Cat Detective Sam, Fox Mei, Bear Baker Marco, Owl Antique Arthur, Raven DJ Nora)
  2. nitw_cast_b_folk.png     — Angular Graphic Folk (Non-Animal NITW silhouettes, huge expressive eyes, slouchy indie coats & boots)
"""
from __future__ import annotations

import math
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

ARTIFACT_DIR = Path(r"C:\Users\sulta\.gemini\antigravity\brain\a11a8208-3ecc-4181-896c-b74cc29b3c45")
BG_REF = ARTIFACT_DIR / "dir_1_rainy_cinema_v2_1798262361725.jpg"
W, H = 1920, 1080


def col(h: str, a: float = 1.0) -> int:
    s = h.lstrip("#")
    return skia.Color(int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), int(max(0.0, min(1.0, a)) * 255))


def fill(h: str, a: float = 1.0) -> skia.Paint:
    return skia.Paint(Color=col(h, a), AntiAlias=True, Style=skia.Paint.kFill_Style)


def stroke(h: str, w: float = 3.0, a: float = 1.0) -> skia.Paint:
    return skia.Paint(
        Color=col(h, a),
        AntiAlias=True,
        Style=skia.Paint.kStroke_Style,
        StrokeWidth=w,
        StrokeCap=skia.Paint.kRound_Cap,
        StrokeJoin=skia.Paint.kRound_Join,
    )


def poly(pts: list[tuple[float, float]], corner: float = 0.0) -> skia.Path:
    p = skia.Path()
    p.moveTo(pts[0][0], pts[0][1])
    for x, y in pts[1:]:
        p.lineTo(x, y)
    p.close()
    if corner > 0:
        # Approximate smooth corners via PathEffect when drawing, or return path
        pass
    return p


def draw_poly(c: skia.Canvas, pts: list[tuple[float, float]], fill_hex: str, corner: float = 0.0, rim_hex: str | None = None, outline: tuple[str, float] | None = None):
    path = poly(pts)
    p = fill(fill_hex)
    if corner > 0:
        p.setPathEffect(skia.CornerPathEffect.Make(corner))
    c.drawPath(path, p)
    if outline:
        sp = stroke(outline[0], outline[1])
        if corner > 0:
            sp.setPathEffect(skia.CornerPathEffect.Make(corner))
        c.drawPath(path, sp)
    if rim_hex:
        c.save()
        c.clipPath(path)
        rp = stroke(rim_hex, 5.5, 0.72)
        if corner > 0:
            rp.setPathEffect(skia.CornerPathEffect.Make(corner))
        c.translate(3.0, 2.0)
        c.drawPath(path, rp)
        c.restore()


def nitw_eye(c: skia.Canvas, cx: float, cy: float, rx: float, ry: float, iris_hex: str, lid_top: float = 0.25, look_x: float = 0.0, look_y: float = 0.0, brow_tilt: float = 0.0):
    """Iconic Night-in-the-Woods soulful huge eyes: crisp almond sclera, vivid colored iris, big dark pupil, expressive heavy eyelid."""
    eye_rect = skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)
    eye_path = skia.Path()
    eye_path.addOval(eye_rect)

    # Sclera (warm off-white)
    c.drawPath(eye_path, fill("#F7F0DE"))

    c.save()
    c.clipPath(eye_path)
    # Huge colored iris (signature NITW look!)
    ix = cx + look_x * rx * 0.28
    iy = cy + look_y * ry * 0.22
    c.drawCircle(ix, iy, min(rx, ry) * 0.78, fill(iris_hex))
    # Big crisp dark pupil
    c.drawCircle(ix, iy, min(rx, ry) * 0.44, fill("#121524"))
    # Subtle crisp catchlight
    c.drawCircle(ix - rx * 0.18, iy - ry * 0.22, min(rx, ry) * 0.16, fill("#FFF9E8", 0.9))

    # Expressive heavy upper eyelid (gives attitude / mystery / tired charm!)
    if lid_top > 0.02:
        lid_y = cy - ry + (2 * ry * lid_top)
        tilt = brow_tilt * 10.0
        lid_poly = poly([(cx - rx - 6, cy - ry - 12), (cx + rx + 6, cy - ry - 12), (cx + rx + 6, lid_y + tilt), (cx - rx - 6, lid_y - tilt)])
        c.drawPath(lid_poly, fill("#131626", 0.92))
    c.restore()

    # Crisp dark lash ring around top
    c.drawPath(eye_path, stroke("#131626", 2.8))


def draw_legs_and_boots(c: skia.Canvas, cx: float, hip_y: float, foot_y: float, leg_col: str, boot_col: str, stance: float = 28.0, thick: float = 11.0):
    """Tapered Night-in-the-Woods legs + chunky angular indie boots (zero noodle sticks!)."""
    for side in (-1, 1):
        hx = cx + side * (stance * 0.72)
        fx = cx + side * stance
        # Soft ground shadow under boots
        c.drawOval(skia.Rect.MakeLTRB(fx - 26, foot_y - 7, fx + 28, foot_y + 9), fill("#080B18", 0.45))
        # Tapered leg pant
        leg = [
            (hx - thick * 0.85, hip_y),
            (hx + thick * 0.85, hip_y),
            (fx + thick * 0.52, foot_y - 14),
            (fx - thick * 0.52, foot_y - 14),
        ]
        draw_poly(c, leg, leg_col)
        # Chunky pointed angular boot
        boot = [
            (fx - thick * 0.65, foot_y - 18),
            (fx + thick * 0.65, foot_y - 18),
            (fx + side * 26, foot_y - 6),
            (fx + side * 24, foot_y + 2),
            (fx - side * 12, foot_y + 2),
        ]
        draw_poly(c, boot, boot_col, corner=3.0)


# ==============================================================================
# CAST STYLE A — NIGHT IN THE WOODS COASTAL ANIMALS
# ==============================================================================

def draw_animal_sam(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Sam the Detective — sleek Midnight Blue Cat (Mae-inspired huge golden eyes, pointed ears, slouchy ochre trench coat, crimson scarf, tilted fedora)."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)

    # Curled dark-blue cat tail peeking behind coat!
    tail = skia.Path()
    tail.moveTo(-36, -120)
    tail.cubicTo(-92, -108, -112, -158, -86, -184)
    c.drawPath(tail, stroke("#1F2A44", 15.0))
    c.drawPath(tail, stroke("#36486E", 4.0))

    draw_legs_and_boots(c, 0, -108, 0, "#1D243B", "#2F2220", stance=28, thick=11)

    # Slouchy oversized A-line mustard trench coat (classic NITW geometric coat!)
    draw_poly(c, [(-46, -242), (46, -242), (66, -98), (-64, -98)], "#D99B3B", corner=6, rim_hex="#FFE08C")
    # Crisp 2-tone cel shadow on right half of coat
    draw_poly(c, [(6, -242), (46, -242), (66, -98), (12, -98)], "#BA7D28", corner=4)
    # Coat collar lapels + belt + brass buckle + buttons
    draw_poly(c, [(-38, -242), (-6, -186), (-48, -196)], "#B57924", corner=3)
    draw_poly(c, [(38, -242), (6, -186), (48, -196)], "#9C651C", corner=3)
    draw_poly(c, [(-56, -162), (56, -162), (58, -146), (-58, -146)], "#754C1E", corner=2)
    draw_poly(c, [(-11, -164), (11, -164), (11, -144), (-11, -144)], "#F2C65C", corner=2)
    for by in (-190, -126):
        c.drawCircle(-14, by, 4.5, fill("#452D18"))
    # Tapered sleeves tucked cleanly into pockets (NO human hands!)
    draw_poly(c, [(-48, -234), (-70, -166), (-44, -142), (-34, -188)], "#C98D32", corner=6)
    draw_poly(c, [(48, -234), (70, -166), (44, -142), (34, -188)], "#A86E20", corner=6)

    # Fluttering crimson scarf wrapped high around neck
    draw_poly(c, [(-48, -252), (48, -252), (52, -220), (-52, -220)], "#C93B3B", corner=8, rim_hex="#FF8A7A")
    draw_poly(c, [(-44, -234), (-92, -214), (-106, -182), (-54, -206)], "#A82B2F", corner=5)
    draw_poly(c, [(16, -234), (44, -234), (48, -172), (18, -178)], "#B83236", corner=4)

    # Sleek angular Night-in-the-Woods CAT HEAD (wide cheek tufts, pointed ears!)
    # Pointed triangular ears
    draw_poly(c, [(-64, -326), (-76, -408), (-18, -356)], "#24304D", corner=5, rim_hex="#6884B8")
    draw_poly(c, [(-60, -338), (-66, -388), (-30, -354)], "#5C4059", corner=3)
    draw_poly(c, [(64, -326), (76, -408), (18, -356)], "#1D263E", corner=5)
    draw_poly(c, [(60, -338), (66, -388), (30, -354)], "#473147", corner=3)
    # Angular cat face silhouette with sharp cheek tufts
    head = [(-66, -342), (-30, -368), (30, -368), (66, -342), (82, -296), (62, -264), (0, -246), (-62, -264), (-82, -296)]
    draw_poly(c, head, "#263352", corner=10, rim_hex="#7A96C9")
    # Subtle lighter muzzle tuft
    draw_poly(c, [(-24, -280), (24, -280), (16, -254), (-16, -254)], "#36466B", corner=8)
    # HUGE soulful golden-amber Night in the Woods eyes!
    nitw_eye(c, -28, -304, 21, 23, "#F2B63D", lid_top=0.28, look_x=0.18, brow_tilt=0.25)
    nitw_eye(c, 28, -304, 21, 23, "#F2B63D", lid_top=0.28, look_x=0.18, brow_tilt=-0.25)
    # Tiny triangular pink-plum cat nose + smirk
    draw_poly(c, [(-8, -276), (8, -276), (0, -266)], "#D9757E", corner=2)
    c.drawLine(0, -266, 0, -258, stroke("#101424", 2.4))
    c.drawLine(-10, -258, 12, -261, stroke("#101424", 2.4))

    # Tilted Noir Detective Fedora perched between the cat ears!
    c.save()
    c.translate(2, -366)
    c.rotate(-7)
    draw_poly(c, [(-78, 8), (78, 8), (68, -4), (-68, -4)], "#26222E", corner=4)
    draw_poly(c, [(-46, -2), (-34, -46), (0, -38), (34, -46), (46, -2)], "#352F40", corner=5, rim_hex="#7A7391")
    draw_poly(c, [(-44, -2), (44, -2), (42, -13), (-42, -13)], "#C93B3B", corner=2)
    c.restore()

    c.restore()


def draw_animal_marco(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Marco the Baker — big warm broad-shouldered Coastal Bear (Angus-inspired!), pleated chef toque, thick mustache, flour apron."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)

    draw_legs_and_boots(c, 0, -104, 0, "#3B2F33", "#241918", stance=36, thick=15)

    # Big warm broad trapezoid bear torso in dark sweater + flour-dusted cream baker's apron!
    draw_poly(c, [(-78, -252), (78, -252), (88, -100), (-88, -100)], "#3D2B2C", corner=14, rim_hex="#8A6454")
    # Cream apron over torso
    draw_poly(c, [(-56, -242), (56, -242), (72, -100), (-72, -100)], "#F5EFE0", corner=8, rim_hex="#FFFFFF")
    draw_poly(c, [(10, -242), (56, -242), (72, -100), (14, -100)], "#E3DAC6", corner=4)
    # Pocket + flour smudges + red neckerchief
    draw_poly(c, [(-34, -172), (34, -172), (34, -130), (-34, -130)], "#EAE2D0", corner=5, outline=("#C4B9A3", 2.2))
    draw_poly(c, [(-42, -254), (42, -254), (24, -222), (-24, -222)], "#D4453B", corner=6)
    draw_poly(c, [(-6, -228), (16, -228), (22, -202), (-10, -206)], "#B5312A", corner=4)
    # Chunky bear arms resting at waist (clean tapered cuffs, no hands)
    draw_poly(c, [(-78, -240), (-104, -176), (-74, -144), (-58, -182)], "#6B4534", corner=12)
    draw_poly(c, [(78, -240), (104, -176), (74, -144), (58, -182)], "#543426", corner=12)

    # Friendly angular Bear Head (round side ears + warm caramel snout!)
    for side in (-1, 1):
        c.drawCircle(side * 58, -356, 22, fill("#6E4634"))
        c.drawCircle(side * 58, -356, 11, fill("#9E6B52"))
    draw_poly(c, [(-66, -342), (-46, -372), (46, -372), (66, -342), (72, -278), (44, -248), (-44, -248), (-72, -278)], "#7A4E3A", corner=16, rim_hex="#C48966")
    # Snout patch
    draw_poly(c, [(-36, -304), (36, -304), (42, -264), (-42, -264)], "#C79873", corner=14)
    # Soulful warm NITW eyes
    nitw_eye(c, -26, -322, 16, 17, "#6E9E6E", lid_top=0.14, look_x=-0.1)
    nitw_eye(c, 26, -322, 16, 17, "#6E9E6E", lid_top=0.14, look_x=-0.1)
    # Dark bear nose + big twirly dark-brown baker's mustache!
    draw_poly(c, [(-14, -296), (14, -296), (0, -280)], "#261816", corner=4)
    for side in (-1, 1):
        draw_poly(c, [(0, -278), (side * 24, -286), (side * 46, -268), (side * 22, -264)], "#36201A", corner=5)

    # Tall Puffy Pleated Chef's Toque!
    for px, py, pr in [(-34, -408, 28), (0, -422, 34), (34, -408, 28)]:
        c.drawCircle(px, py, pr, fill("#FAF6EC"))
    draw_poly(c, [(-46, -400), (46, -400), (42, -366), (-42, -366)], "#EBE4D5", corner=4, outline=("#CFC6B4", 2.0))
    for lx in (-18, 0, 18):
        c.drawLine(lx, -396, lx, -374, stroke("#CFC6B4", 2.5))

    c.restore()


def draw_animal_nora(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Nora the Radio DJ — sleek, sharp-beaked Coastal Raven/Crow (Bea-meets-indie DJ!), chunky pink studio headphones, oversized teal-slate hoodie."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)

    draw_legs_and_boots(c, 0, -112, 0, "#191C2B", "#D9457A", stance=25, thick=9.5)

    # Slouchy oversized dark-slate graphic hoodie + cyan soundwave print + lanyard
    draw_poly(c, [(-44, -248), (44, -248), (58, -106), (-56, -106)], "#2B3552", corner=10, rim_hex="#FF75A8")
    draw_poly(c, [(8, -248), (44, -248), (58, -106), (12, -106)], "#202840", corner=6)
    # Glowing cyan equalizer graphic across hoodie chest
    for i, bh in enumerate((12, 22, 32, 18, 28, 14)):
        bx = -28 + i * 10
        c.drawRect(skia.Rect.MakeLTRB(bx, -162 - bh, bx + 6, -162), fill("#5CE8D6"))
    # Hoodie hood collar + studio pass lanyard
    draw_poly(c, [(-44, -252), (44, -252), (38, -228), (-38, -228)], "#39466B", corner=8)
    c.drawLine(-14, -234, 4, -192, stroke("#FF6396", 3.2))
    c.drawLine(14, -234, 4, -192, stroke("#FF6396", 3.2))
    draw_poly(c, [(-8, -196), (16, -196), (16, -172), (-8, -172)], "#FFF4DC", corner=3)
    # Tapered hoodie sleeves
    draw_poly(c, [(-44, -238), (-64, -168), (-42, -146), (-32, -192)], "#26304A", corner=6)
    draw_poly(c, [(44, -238), (64, -168), (42, -146), (32, -192)], "#1C2438", corner=6)

    # Sharp angular Raven/Crow Head (sleek feathered crest + crisp pointed dark-gold beak!)
    draw_poly(c, [(-44, -366), (-18, -396), (4, -378), (22, -394), (48, -354), (56, -296), (30, -252), (-36, -252), (-56, -298)], "#1E2233", corner=10, rim_hex="#FF75A8")
    # Huge tired cool magenta-violet Night-in-the-Woods eyes!
    nitw_eye(c, -22, -310, 18, 20, "#FF699B", lid_top=0.38, look_x=-0.2, brow_tilt=-0.15)
    nitw_eye(c, 22, -310, 18, 20, "#FF699B", lid_top=0.38, look_x=-0.2, brow_tilt=0.15)
    # Sleek angular raven beak
    draw_poly(c, [(-10, -294), (10, -294), (24, -274), (0, -264), (-14, -276)], "#4A526B", corner=4, rim_hex="#8C97B5")
    c.drawLine(-10, -278, 20, -274, stroke("#101320", 2.2))

    # Chunky Glowing Pink Studio Headphones!
    arc_p = stroke("#2D334A", 11.0)
    c.drawArc(skia.Rect.MakeLTRB(-64, -398, 64, -272), 185, 170, False, arc_p)
    c.drawArc(skia.Rect.MakeLTRB(-64, -398, 64, -272), 190, 160, False, stroke("#FF6396", 4.0))
    for side in (-1, 1):
        draw_poly(c, [(side * 52, -338), (side * 72, -334), (side * 72, -290), (side * 52, -286)], "#FF5288", corner=7, rim_hex="#FFA8C6")

    c.restore()


def draw_animal_arthur(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Arthur the Antique Dealer — dignified Barn Owl with feathery ear tufts, brass spectacles, emerald tweed waistcoat & gold watch chain."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)

    draw_legs_and_boots(c, 0, -106, 0, "#262B36", "#3D261C", stance=26, thick=10.5)

    # Tailored Emerald Tweed Waistcoat + cream shirt sleeves + bow tie + gold pocket-watch chain!
    draw_poly(c, [(-50, -244), (50, -244), (56, -102), (-56, -102)], "#215C4B", corner=8, rim_hex="#68E8B5")
    draw_poly(c, [(8, -244), (50, -244), (56, -102), (10, -102)], "#19473A", corner=4)
    # Cream shirt collar V + crimson bow tie
    draw_poly(c, [(-22, -244), (22, -244), (0, -214)], "#F5EFE0", corner=2)
    draw_poly(c, [(-20, -238), (0, -228), (-20, -218)], "#B8353B", corner=2)
    draw_poly(c, [(20, -238), (0, -228), (20, -218)], "#B8353B", corner=2)
    c.drawCircle(0, -228, 5, fill("#E05258"))
    # Gold pocket-watch chain drape
    chain = skia.Path()
    chain.moveTo(0, -162)
    chain.quadTo(22, -138, 42, -154)
    c.drawPath(chain, stroke("#E8BE54", 3.2))
    # Sleeves
    draw_poly(c, [(-50, -234), (-66, -162), (-46, -148), (-38, -196)], "#EAE2CE", corner=6)
    draw_poly(c, [(50, -234), (66, -162), (46, -148), (38, -196)], "#D4CBB4", corner=6)

    # Angular Barn Owl Head with feathery ear tufts & heart-shaped cream facial disc!
    draw_poly(c, [(-62, -346), (-80, -390), (-30, -366), (30, -366), (80, -390), (62, -346), (68, -280), (42, -248), (-42, -248), (-68, -280)], "#7D6856", corner=12, rim_hex="#C4B299")
    # Cream owl facial disc
    draw_poly(c, [(-52, -338), (0, -348), (52, -338), (54, -284), (0, -258), (-54, -284)], "#EFE4CE", corner=16)
    # Huge wise amber owl eyes!
    nitw_eye(c, -25, -308, 19, 20, "#4DC99C", lid_top=0.22, look_x=0.1)
    nitw_eye(c, 25, -308, 19, 20, "#4DC99C", lid_top=0.22, look_x=0.1)
    # Brass spectacles frames!
    c.drawCircle(-25, -308, 23, stroke("#E0B348", 3.6))
    c.drawCircle(25, -308, 23, stroke("#E0B348", 3.6))
    c.drawLine(-2, -308, 2, -308, stroke("#E0B348", 3.6))
    # Tiny crisp hooked owl beak
    draw_poly(c, [(-8, -292), (8, -292), (0, -274)], "#D49B42", corner=2)

    c.restore()


# ==============================================================================
# CAST STYLE B — NIGHT IN THE WOODS ANGULAR GRAPHIC FOLK (NON-ANIMAL!)
# ==============================================================================

def draw_folk_sam(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Sam — sharp angular NITW-proportioned shadowed-face detective with huge glowing eyes under fedora, slouchy mustard trench & fluttering red scarf."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)
    draw_legs_and_boots(c, 0, -108, 0, "#1D243B", "#2F2220", stance=28, thick=11)
    draw_poly(c, [(-46, -242), (46, -242), (66, -98), (-64, -98)], "#D99B3B", corner=6, rim_hex="#FFE08C")
    draw_poly(c, [(6, -242), (46, -242), (66, -98), (12, -98)], "#BA7D28", corner=4)
    draw_poly(c, [(-56, -162), (56, -162), (58, -146), (-58, -146)], "#754C1E", corner=2)
    draw_poly(c, [(-11, -164), (11, -164), (11, -144), (-11, -144)], "#F2C65C", corner=2)
    draw_poly(c, [(-48, -234), (-70, -166), (-44, -142), (-34, -188)], "#C98D32", corner=6)
    draw_poly(c, [(48, -234), (70, -166), (44, -142), (34, -188)], "#A86E20", corner=6)
    draw_poly(c, [(-48, -252), (48, -252), (52, -220), (-52, -220)], "#C93B3B", corner=8, rim_hex="#FF8A7A")
    draw_poly(c, [(-44, -234), (-96, -214), (-110, -180), (-54, -206)], "#A82B2F", corner=5)
    # Sharp angular shadowed noir graphic head (like Oxenfree/NITW stylized silhouette — NOT a generic bean!)
    draw_poly(c, [(-54, -356), (54, -356), (60, -288), (34, -250), (-34, -250), (-60, -288)], "#181C2E", corner=10, rim_hex="#FFE08C")
    # Huge luminous golden eyes glowing out from fedora shadow!
    nitw_eye(c, -23, -304, 19, 21, "#F2B63D", lid_top=0.32, look_x=0.18, brow_tilt=0.25)
    nitw_eye(c, 23, -304, 19, 21, "#F2B63D", lid_top=0.32, look_x=0.18, brow_tilt=-0.25)
    # Fedora
    c.save()
    c.translate(2, -356)
    c.rotate(-6)
    draw_poly(c, [(-84, 8), (84, 8), (74, -4), (-74, -4)], "#26222E", corner=4)
    draw_poly(c, [(-48, -2), (-36, -50), (0, -40), (36, -50), (48, -2)], "#352F40", corner=5, rim_hex="#7A7391")
    draw_poly(c, [(-46, -2), (46, -2), (44, -13), (-44, -13)], "#C93B3B", corner=2)
    c.restore()
    c.restore()


def draw_folk_marco(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Marco — warm geometric graphic-novel baker with sharp angular cheeks, huge friendly eyes, puffy toque & flour apron."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)
    draw_legs_and_boots(c, 0, -104, 0, "#3B2F33", "#241918", stance=34, thick=14)
    draw_poly(c, [(-74, -252), (74, -252), (84, -100), (-84, -100)], "#3D2B2C", corner=12)
    draw_poly(c, [(-54, -242), (54, -242), (68, -100), (-68, -100)], "#F5EFE0", corner=8, rim_hex="#FFFFFF")
    draw_poly(c, [(10, -242), (54, -242), (68, -100), (14, -100)], "#E3DAC6", corner=4)
    draw_poly(c, [(-42, -254), (42, -254), (24, -222), (-24, -222)], "#D4453B", corner=6)
    draw_poly(c, [(-74, -240), (-98, -176), (-70, -146), (-56, -184)], "#4A3638", corner=10)
    draw_poly(c, [(74, -240), (98, -176), (70, -146), (56, -184)], "#362729", corner=10)
    # Crisp angular graphic head (warm terracotta-ochre flat tone + rosy triangle cheeks)
    draw_poly(c, [(-58, -356), (58, -356), (66, -290), (42, -250), (-42, -250), (-66, -290)], "#E8B78C", corner=12, rim_hex="#FFE2B8")
    draw_poly(c, [(-52, -288), (-32, -296), (-36, -274)], "#E37866", corner=3)
    draw_poly(c, [(52, -288), (32, -296), (36, -274)], "#E37866", corner=3)
    nitw_eye(c, -24, -316, 17, 18, "#4A7A58", lid_top=0.14)
    nitw_eye(c, 24, -316, 17, 18, "#4A7A58", lid_top=0.14)
    for side in (-1, 1):
        draw_poly(c, [(0, -282), (side * 26, -292), (side * 52, -272), (side * 24, -266)], "#36201A", corner=5)
    for px, py, pr in [(-34, -396, 28), (0, -410, 34), (34, -396, 28)]:
        c.drawCircle(px, py, pr, fill("#FAF6EC"))
    draw_poly(c, [(-48, -388), (48, -388), (44, -354), (-44, -354)], "#EBE4D5", corner=4, outline=("#CFC6B4", 2.0))
    c.restore()


def draw_folk_nora(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Nora — sharp asymmetrical spiky-bob graphic silhouette with huge tired neon-lit eyes, chunky pink studio headphones & hoodie."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)
    draw_legs_and_boots(c, 0, -112, 0, "#191C2B", "#D9457A", stance=25, thick=9.5)
    draw_poly(c, [(-44, -248), (44, -248), (58, -106), (-56, -106)], "#2B3552", corner=10, rim_hex="#FF75A8")
    for i, bh in enumerate((12, 22, 32, 18, 28, 14)):
        bx = -28 + i * 10
        c.drawRect(skia.Rect.MakeLTRB(bx, -162 - bh, bx + 6, -162), fill("#5CE8D6"))
    draw_poly(c, [(-44, -238), (-64, -168), (-42, -146), (-32, -192)], "#26304A", corner=6)
    draw_poly(c, [(44, -238), (64, -168), (42, -146), (32, -192)], "#1C2438", corner=6)
    # Sharp asymmetrical graphic hair + pale moonlit angular face
    draw_poly(c, [(-64, -342), (-46, -390), (26, -386), (62, -346), (68, -264), (36, -246), (-42, -246), (-68, -276)], "#181C2E", corner=6, rim_hex="#FF75A8")
    draw_poly(c, [(-44, -334), (44, -334), (48, -284), (24, -252), (-24, -252), (-48, -284)], "#D9D2DE", corner=10)
    # Angular bangs cutting diagonally across forehead!
    draw_poly(c, [(-54, -352), (52, -352), (48, -324), (8, -336), (-18, -314), (-52, -328)], "#181C2E", corner=3)
    nitw_eye(c, -21, -298, 17, 19, "#FF699B", lid_top=0.38, look_x=-0.18)
    nitw_eye(c, 21, -298, 17, 19, "#FF699B", lid_top=0.38, look_x=-0.18)
    c.drawLine(-8, -268, 12, -270, stroke("#181C2E", 2.8))
    # Pink Studio Headphones
    c.drawArc(skia.Rect.MakeLTRB(-64, -398, 64, -272), 185, 170, False, stroke("#2D334A", 11.0))
    c.drawArc(skia.Rect.MakeLTRB(-64, -398, 64, -272), 190, 160, False, stroke("#FF6396", 4.0))
    for side in (-1, 1):
        draw_poly(c, [(side * 52, -338), (side * 72, -334), (side * 72, -290), (side * 52, -286)], "#FF5288", corner=7, rim_hex="#FFA8C6")
    c.restore()


def draw_folk_arthur(c: skia.Canvas, cx: float, foot_y: float, scale: float = 1.0):
    """Arthur — sharp angular antique dealer with wild white side hair tufts, brass spectacles, emerald waistcoat & watch chain."""
    c.save()
    c.translate(cx, foot_y)
    c.scale(scale, scale)
    draw_legs_and_boots(c, 0, -106, 0, "#262B36", "#3D261C", stance=26, thick=10.5)
    draw_poly(c, [(-50, -244), (50, -244), (56, -102), (-56, -102)], "#215C4B", corner=8, rim_hex="#68E8B5")
    draw_poly(c, [(-22, -244), (22, -244), (0, -214)], "#F5EFE0", corner=2)
    draw_poly(c, [(-20, -238), (0, -228), (-20, -218)], "#B8353B", corner=2)
    draw_poly(c, [(20, -238), (0, -228), (20, -218)], "#B8353B", corner=2)
    c.drawCircle(0, -228, 5, fill("#E05258"))
    chain = skia.Path()
    chain.moveTo(0, -162)
    chain.quadTo(22, -138, 42, -154)
    c.drawPath(chain, stroke("#E8BE54", 3.2))
    draw_poly(c, [(-50, -234), (-66, -162), (-46, -148), (-38, -196)], "#EAE2CE", corner=6)
    draw_poly(c, [(50, -234), (66, -162), (46, -148), (38, -196)], "#D4CBB4", corner=6)
    # Wild angular white side hair tufts + sharp rectangular jaw
    for side in (-1, 1):
        draw_poly(c, [(side * 46, -342), (side * 82, -356), (side * 72, -326), (side * 86, -310), (side * 52, -296)], "#E6DFD1", corner=4)
    draw_poly(c, [(-48, -362), (48, -362), (54, -280), (32, -250), (-32, -250), (-54, -280)], "#D9C4AA", corner=10, rim_hex="#FFF2D6")
    nitw_eye(c, -23, -308, 18, 19, "#4DC99C", lid_top=0.22)
    nitw_eye(c, 23, -308, 18, 19, "#4DC99C", lid_top=0.22)
    c.drawCircle(-23, -308, 22, stroke("#E0B348", 3.6))
    c.drawCircle(23, -308, 22, stroke("#E0B348", 3.6))
    c.drawLine(-1, -308, 1, -308, stroke("#E0B348", 3.6))
    c.drawLine(-12, -268, 12, -268, stroke("#382824", 2.8))
    c.restore()


def render_sheet(filename: str, title: str, subtitle: str, members: list[tuple[str, str, object]]):
    # Use Direction 1's rainy harbor atmosphere blurred/dimmed gently behind a sleek rainy cobblestone stage!
    bg = Image.open(BG_REF).convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    bg_arr = (np.array(bg, dtype=np.float32) * 0.42).astype(np.uint8)
    bg_rgba = np.dstack([bg_arr, np.full((H, W), 255, np.uint8)])
    bg_img = skia.Image.fromarray(np.ascontiguousarray(bg_rgba), colorType=skia.kRGBA_8888_ColorType)

    surf = skia.Surface(W, H)
    c = surf.getCanvas()
    c.drawImage(bg_img, 0, 0)

    # Dark moody cinema gradient over bottom stage so the characters POP cleanly
    grad = skia.Paint(Shader=skia.GradientShader.MakeLinear([(0, 0), (0, H)], [col("#0A0F1F", 0.55), col("#0D1326", 0.25), col("#090C1A", 0.88)], [0.0, 0.52, 1.0]))
    c.drawRect(skia.Rect.MakeWH(W, H), grad)

    # Wet cobblestone stage deck along bottom
    c.drawRect(skia.Rect.MakeLTRB(0, 820, W, H), fill("#192036"))
    c.drawLine(0, 820, W, 820, stroke("#3A476E", 3.0))
    for i, (cx, glow_col) in enumerate([(275, "#FF5288"), (730, "#FFD470"), (1190, "#FF9E40"), (1645, "#4BE8A2")]):
        # Soft puddle glow under each character matching their building!
        p = skia.Paint(
            BlendMode=skia.BlendMode.kPlus,
            Shader=skia.GradientShader.MakeRadial((cx, 860), 210, [col(glow_col, 0.36), col(glow_col, 0.0)]),
        )
        c.save()
        c.translate(cx, 856)
        c.scale(1.0, 0.26)
        c.drawCircle(0, 0, 210, p)
        c.restore()

    # Draw all 4 characters tall, crisp, and proud!
    xs = [275, 730, 1190, 1645]
    for (name, role, fn), cx in zip(members, xs):
        fn(c, cx, 845, 1.24)
        text(c, name, cx, 932, font("display", 38), fill("#FFF6E3"), align="center")
        text(c, role, cx, 968, font("body", 21), fill("#A9B8D9"), align="center")

    # Clean top title banner
    text(c, title, 72, 92, font("display", 48), fill("#F7C85C"), align="left")
    text(c, subtitle, 72, 134, font("body", 23), fill("#E8EEFF", 0.92), align="left")

    out = ARTIFACT_DIR / filename
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    Image.fromarray(rgba[..., :3], "RGB").save(out)
    print(f"Saved {out.name}")


def main():
    render_sheet(
        "nitw_cast_a_animals.png",
        "CAST OPTION A · NIGHT IN THE WOODS COASTAL ANIMALS",
        "Angular flat-graphic silhouettes · Huge soulful eyes · Slouchy coats & boots · Built right in Skia for real in-game animation",
        [
            ("NORA", "Harbor FM · Raven DJ", draw_animal_nora),
            ("SAM", "Detective · Midnight Cat", draw_animal_sam),
            ("MARCO", "Harbor Bakery · Bear Baker", draw_animal_marco),
            ("ARTHUR", "Black Cat Antiques · Barn Owl", draw_animal_arthur),
        ],
    )
    render_sheet(
        "nitw_cast_b_folk.png",
        "CAST OPTION B · NIGHT IN THE WOODS GRAPHIC FOLK (NON-ANIMAL)",
        "Same NITW angular silhouettes, huge expressive eyes & slouchy indie outfits — stylized non-animal cast · 100% playable in Skia",
        [
            ("NORA", "Harbor FM · Radio DJ", draw_folk_nora),
            ("SAM", "Detective · Trench & Scarf", draw_folk_sam),
            ("MARCO", "Harbor Bakery · Head Baker", draw_folk_marco),
            ("ARTHUR", "Black Cat Antiques · Owner", draw_folk_arthur),
        ],
    )


if __name__ == "__main__":
    main()
