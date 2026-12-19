"""Renders all character-bearing evidence photos across Cases 001–004 using the real 16-suspect cast kit.

    PYTHONPATH=art python -m world.cinema.all_photos check

Writes:
- public/evidence/<name>.webp       (2400 x 1800, SCALE = 1.5)
- public/evidence/hd/<name>.webp    (4800 x 3600, SCALE = 3.0)
- art/out/photos/<name>-check.png   (phone view + red clue boxes + 4:3 close-up crops, when `check` is passed)

Photos without people (case001-incident, case002-studio, case002-greenroom, case003-table1, case003-pass-1,
case003-pass-3, case003-pastry, case004-video-3, case004-garden) have no character changes and stay untouched.
"""
from __future__ import annotations

import math
import random
import sys
from concurrent.futures import ProcessPoolExecutor
from dataclasses import replace

import numpy as np
import skia
from omc_art.cast.base import lapels
from omc_art.cast.case001 import RENA, SQUIRES
from omc_art.cast.case002 import VINCE
from omc_art.cast.case003 import BERTRAND, OLU
from omc_art.cast.case004 import GRETA, OTTO, REGINALD
from omc_art.cast.colors import HAIR_BLACK, HAIR_BLACK_DK
from omc_art.paint import curve as cast_curve, fill as cast_fill
from omc_art.palette import CORAL, CORAL_DK, CREAM, INK, MUSTARD, SWEAT, TEAL
from PIL import Image

from .case001 import campus_view, rain_streaks
from .case001_photos import (
    H,
    LINE,
    W,
    curve_path,
    exit_doors,
    lab_wall,
    lobby_furniture,
    onto,
    oscilloscope,
    outlined,
    security_desk,
    shadowed,
    wet_floor_cone,
)
from .film import ROOT, fill, font, glow, lerp, linear, poly, radial, rrect, stroke, text
from .kit import box, cast_member, soft_shadow
from .look import Look, finish
from .textures import surface, weave

OUT = ROOT / "out" / "photos"
EVIDENCE = ROOT.parent / "public" / "evidence"
EVIDENCE_HD = EVIDENCE / "hd"

PHOTO_LOOK = Look(bloom=0.1, bloom_threshold=0.9, halation=0.05, contrast=1.06, saturation=1.02, fringe=0.6, vignette=0.2, grain=0.014, flicker=0)
CCTV_LOOK = Look(bloom=0.18, bloom_threshold=0.8, halation=0, contrast=1.1, saturation=0, fringe=0, vignette=0.12, grain=0.028, flicker=0)
WARM_LOOK = Look(bloom=0.2, bloom_threshold=0.78, halation=0.12, shadow_tint=(0.06, 0.03, 0.02), contrast=1.08, saturation=1.06, fringe=0.6, vignette=0.26, grain=0.016, flicker=0)
PHONE_LOOK = Look(bloom=0.24, bloom_threshold=0.8, halation=0.14, shadow_tint=(0.015, 0.03, 0.075), contrast=1.1, saturation=1.02, fringe=0.8, vignette=0.3, grain=0.02, flicker=0)


# ===========================================================================
# CASE 001 — case001-linkedin, case001-lobby
# ===========================================================================

BENCH_BACK = 790


def _rena_blazer_only(c, ch, mood):
    """Rena's blazer and parted hair without the generic centre lanyard, so V-117 sits cleanly on her lapel."""
    lapels(c, ch, "#3A2F55", "#2A2140", 292, open_w=20)
    hair = skia.Path()
    hair.moveTo(110, 60)
    hair.lineTo(290, 60)
    hair.lineTo(290, 150)
    hair.quadTo(270, 108, 226, 104)
    hair.quadTo(190, 104, 172, 120)
    hair.quadTo(150, 112, 110, 140)
    hair.close()
    c.drawPath(hair, cast_fill(HAIR_BLACK))
    cast_curve(c, (226, 66), (222, 86), (226, 104), width=4, color=HAIR_BLACK_DK)


RENA_LINKEDIN = replace(RENA, body=_rena_blazer_only)


def bench_c001(c):
    top = poly([(-120, BENCH_BACK), (1312, BENCH_BACK), (1470, H + 20), (-120, H + 20)])
    soft_shadow(c, box(-20, BENCH_BACK - 28, 1316, BENCH_BACK + 4), 0, -6, 12, 0.34)
    c.drawPath(top, surface("steel", 1.3))
    c.drawPath(top, linear((0, BENCH_BACK), (0, H), [(0, "#404A6D", 0.5), (1, "#1E2542", 0.34)]))
    rng = random.Random(21)
    c.save()
    c.clipPath(top, doAntiAlias=True)
    for _ in range(70):
        x, y, a, n = rng.uniform(0, 1360), rng.uniform(BENCH_BACK + 8, H), rng.uniform(-0.2, 0.2), rng.uniform(26, 130)
        c.drawLine(x, y, x + math.cos(a) * n, y + math.sin(a) * n, stroke("#D7DCEA", rng.uniform(1, 2), rng.uniform(0.08, 0.26)))
    for x, y, r in ((640, 900, 16), (1210, 880, 12), (88, 830, 11)):
        c.drawCircle(x, y, r, fill("#14182E", 0.4))
    c.restore()
    c.drawPath(poly([(-120, BENCH_BACK), (1312, BENCH_BACK)], close=False), stroke("#AEB6D0", 4, 0.9))
    c.drawPath(top, stroke(INK, LINE))


def cutting_mat(c):
    corners = [(92, 866), (640, 866), (662, 1118), (40, 1118)]
    shape = poly(corners)
    soft_shadow(c, shape, 0, 5, 4, 0.35)
    c.drawPath(shape, fill("#2B7A68"))
    with onto(c, (600, 280), corners):
        for x in range(0, 601, 30):
            c.drawLine(x, 0, x, 280, stroke("#7FD3B8", 1.4, 0.55))
        for y in range(0, 281, 30):
            c.drawLine(0, y, 600, y, stroke("#7FD3B8", 1.4, 0.55))
        for x, s in ((30, "1"), (150, "5"), (300, "10"), (450, "15")):
            text(c, s, x + 4, 22, font("body", 16), fill("#BDEBD8"))
    c.drawPath(shape, stroke(INK, 4))


def breadboard(c):
    corners = [(150, 930), (392, 926), (408, 1040), (140, 1046)]
    shape = poly(corners)
    soft_shadow(c, shape, 3, 7, 5, 0.45)
    c.drawPath(shape, fill("#F0EBDD"))
    with onto(c, (260, 120), corners):
        for row in (12, 22, 32, 44, 54, 70, 80, 96, 106):
            for k in range(6, 256, 10):
                c.drawCircle(k, row, 1.7, fill("#54586A"))
        c.drawLine(6, 6, 254, 6, stroke("#C94545", 2))
        c.drawLine(6, 114, 254, 114, stroke("#2A4FB0", 2))
        chip = box(84, 40, 150, 80)
        c.drawPath(chip, fill("#20243F"))
        for k in range(6):
            c.drawLine(90 + k * 11, 36, 90 + k * 11, 42, stroke("#AEB6D0", 3))
            c.drawLine(90 + k * 11, 78, 90 + k * 11, 84, stroke("#AEB6D0", 3))
        wires = [((16, 14), (60, -30), (110, 22), "#EF5B5B"), ((36, 104), (80, 150), (130, 96), "#2A4FB0"),
                 ((166, 22), (200, -20), (230, 44), "#3FB8AF"), ((176, 96), (220, 130), (244, 74), "#F2B33D"), ((60, 54), (120, 100), (170, 54), "#7A66D6")]
        for a, b, d, colour in wires:
            c.drawPath(curve_path(a, b, d), stroke(colour, 4))
        for x, colour in ((196, "#EF5B5B"), (214, "#3FB8AF"), (232, "#F2B33D")):
            c.drawCircle(x, 92, 6, fill(colour))
            c.drawCircle(x - 2, 90, 2, fill("#FFFFFF", 0.9))
    c.drawPath(shape, stroke(INK, 3))


def soldering_kit(c):
    stand = rrect(446, 858, 590, 884, 8)
    shadowed(c, stand, fill("#30354F"), 3, 3, 5, 4, 0.5)
    c.drawLine(466, 860, 560, 816, stroke("#C4CAD8", 6))
    c.drawLine(556, 818, 590, 802, stroke(CORAL, 12))
    c.drawPath(curve_path((590, 802), (640, 800), (660, 830), (680, 870), (640, 866)), stroke("#20243F", 4))
    side = rrect(452, 912, 512, 958, 6)
    soft_shadow(c, side, 2, 6, 4, 0.4)
    c.drawPath(side, linear((452, 0), (512, 0), [(0, "#8D9AB8", 1), (0.5, "#E3E7F0", 1), (1, "#8D9AB8", 1)]))
    for y in range(918, 954, 5):
        c.drawLine(453, y, 511, y, stroke("#6F7AAC", 1.5, 0.8))
    c.drawPath(side, stroke(INK, 3))
    top, hole = skia.Path(), skia.Path()
    top.addOval(skia.Rect.MakeLTRB(446, 900, 518, 926))
    hole.addOval(skia.Rect.MakeLTRB(470, 908, 494, 918))
    c.drawPath(top, fill("#30354F"))
    c.drawPath(top, stroke(INK, 3))
    c.drawPath(hole, fill("#0C0E1C"))
    c.drawPath(curve_path((512, 950), (540, 980), (526, 990)), stroke("#C4CAD8", 3))
    c.drawPath(curve_path((512, 1034), (470, 1092), (540, 1106), (610, 1116), (654, 1040)), stroke("#2A2F5C", 8))
    visor = skia.Path()
    visor.moveTo(510, 1012)
    visor.quadTo(580, 996, 650, 1012)
    visor.quadTo(662, 1050, 640, 1068)
    visor.quadTo(606, 1078, 592, 1050)
    visor.quadTo(580, 1040, 568, 1050)
    visor.quadTo(554, 1078, 520, 1068)
    visor.quadTo(498, 1050, 510, 1012)
    visor.close()
    shadowed(c, visor, fill("#CFE3EE", 0.66), 4, 3, 6, 5, 0.35)
    c.drawLine(528, 1020, 556, 1014, stroke("#FFFFFF", 5, 0.8))


def laptop_c001(c):
    deck = poly([(722, 872), (1012, 856), (1068, 930), (746, 958)])
    soft_shadow(c, deck, 2, 10, 8, 0.5)
    lid = poly([(726, 668), (1000, 630), (1016, 856), (722, 874)])
    c.drawPath(deck, fill("#4A5175"))
    with onto(c, (300, 80), [(722, 872), (1012, 856), (1068, 930), (746, 958)]):
        for r in range(4):
            for k in range(13):
                c.drawPath(rrect(10 + k * 21.5, 6 + r * 13, 28 + k * 21.5, 17 + r * 13, 2), fill("#1E2240"))
        c.drawPath(rrect(106, 60, 194, 78, 2), fill("#39406A"))
    c.drawPath(deck, stroke(INK, 4))
    outlined(c, lid, fill("#2A2F52"), 4)
    corners = [(740, 684), (988, 650), (1002, 842), (736, 858)]
    c.drawPath(poly(corners), fill("#DCE6F8"))
    with onto(c, (500, 340), corners):
        c.drawRect(skia.Rect.MakeWH(500, 52), fill("#2A2F5C"))
        c.drawCircle(28, 26, 10, fill(TEAL))
        text(c, "Lab 4 crew", 50, 37, font("body", 28), fill(CREAM))
        text(c, "8:58", 488, 35, font("body", 22), fill(CREAM, 0.75), align="right")
        for colour, x0, x1, y in (("#AEBBDD", 18, 370, 70), ("#F2B33D", 18, 460, 150)):
            c.drawPath(rrect(x0, y, x1, y + 66, 16), fill(colour))
            rng = random.Random(y)
            for line_ in range(2):
                x = x0 + 18
                while x < x1 - 50:
                    n = rng.uniform(16, 44)
                    c.drawLine(x, y + 24 + line_ * 20, x + n, y + 24 + line_ * 20, stroke(INK, 5, 0.55))
                    x += n + 10
        c.drawPath(rrect(18, 276, 482, 322, 22), fill("#F2F5FC"))
        c.drawLine(40, 299, 150, 299, stroke(INK, 5, 0.2))
    c.drawPath(poly(corners), stroke(INK, 3))
    c.drawPath(poly([(742, 686), (830, 674), (780, 856), (736, 858)]), fill("#FFFFFF", 0.1))
    c.save()
    c.rotate(-6, 760, 850)
    sticky = box(716, 806, 800, 876)
    soft_shadow(c, sticky, 2, 4, 3, 0.45)
    c.drawPath(sticky, fill("#E8CF7A"))
    text(c, "DEMO 9AM!", 758, 834, font("type", 12), fill(INK), align="center")
    text(c, "battery??", 758, 856, font("type", 12), fill("#B23A3A"), align="center")
    c.restore()
    glow(c, (870, 760), 260, "#BFD8FF", 0.1)


def mug_c001(c, x, y, s=1.0):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    soft_shadow(c, rrect(-42, 60, 54, 86, 14), 0, 4, 7, 0.4)
    c.drawPath(curve_path((40, 14), (86, 8), (82, 40), (78, 66), (38, 56)), stroke(INK, 14))
    c.drawPath(curve_path((40, 14), (86, 8), (82, 40), (78, 66), (38, 56)), stroke("#E9E2D0", 7))
    body = rrect(-44, -8, 44, 84, 12)
    outlined(c, body, linear((-44, 0), (44, 0), [(0, "#F4EDDD", 1), (0.6, "#E9E2D0", 1), (1, "#BDB5A3", 1)]), 4)
    top = skia.Path()
    top.addOval(skia.Rect.MakeLTRB(-44, -22, 44, 8))
    c.drawPath(top, fill("#E9E2D0"))
    c.drawPath(top, stroke(INK, 4))
    inner = skia.Path()
    inner.addOval(skia.Rect.MakeLTRB(-36, -16, 36, 4))
    c.drawPath(inner, fill("#3B2416"))
    text(c, "No.1", 0, 34, font("display", 22), fill(CORAL_DK), align="center")
    text(c, "PROF", 0, 56, font("type", 15), fill(INK), align="center")
    c.drawPath(curve_path((-24, -4), (-30, 24), (-20, 60)), stroke("#7A4A28", 3, 0.5))
    c.restore()


def pizza_box(c):
    corners = [(1082, 972), (1316, 962), (1396, 1150), (1100, 1172)]
    shape = poly(corners)
    soft_shadow(c, shape, 0, 8, 7, 0.45)
    c.drawPath(shape, fill("#C9A474"))
    c.save()
    c.clipPath(shape, doAntiAlias=True)
    weave(c, shape, "paper", 1.1)
    c.restore()
    c.drawPath(shape, stroke(INK, 4))
    with onto(c, (340, 220), corners):
        c.drawPath(rrect(30, 22, 310, 198, 12), fill("#B98D5C"))
        slice_ = poly([(84, 64), (240, 88), (120, 180)])
        c.drawPath(slice_, fill("#F2B33D"))
        c.drawPath(curve_path((84, 64), (160, 54), (240, 88)), stroke("#B9762F", 18))
        for x, y in ((134, 92), (178, 104), (132, 132)):
            c.drawCircle(x, y, 13, fill(CORAL_DK))
        c.drawPath(slice_, stroke(INK, 3))
        for x, y in ((262, 150), (246, 170), (272, 176)):
            c.drawCircle(x, y, 3, fill("#7A4A28", 0.7))


def notebook_c001(c):
    corners = [(762, 996), (1010, 990), (1048, 1144), (744, 1152)]
    shape = poly(corners)
    soft_shadow(c, shape, 0, 7, 6, 0.42)
    c.drawPath(shape, fill("#F7F3E5"))
    weave(c, shape, "paper", 0.9)
    with onto(c, (300, 180), corners):
        for y in range(26, 176, 18):
            c.drawLine(10, y, 290, y, stroke("#8FB0D9", 1.5, 0.7))
        c.drawLine(44, 0, 44, 180, stroke("#D98080", 1.5, 0.8))
        for i, s in enumerate(("Lens ok at 40 deg", "Hinge: swap screw", "Charge test again", "Ask E. re room 9am")):
            text(c, s, 52, 22 + i * 36, font("type", 17), fill("#2A2F5C", 0.82))
    c.drawPath(shape, stroke(INK, 3.5))
    for y in range(1006, 1146, 15):
        c.drawCircle(752, y, 3, stroke("#30354F", 2.5))
    c.save()
    c.rotate(-16, 980, 1094)
    pen_ = rrect(866, 1088, 1086, 1102, 6)
    shadowed(c, pen_, fill("#2A4FB0"), 3, 2, 5, 3, 0.45)
    c.drawPath(poly([(1086, 1089), (1104, 1095), (1086, 1101)]), fill("#E4D8BF"))
    c.restore()


def small_things(c):
    c.save()
    c.translate(-208, 0)
    jar = rrect(614, 720, 690, 830, 10)
    for x, h, colour in ((626, 68, CORAL), (644, 92, TEAL), (660, 76, MUSTARD), (674, 60, "#7A66D6")):
        tip = x + (x - 650) * 0.12
        c.drawLine(x, 780, tip, 768 - h, stroke("#C4CAD8", 5))
        grip = rrect(tip - 7, 714 - h, tip + 7, 774 - h, 5)
        outlined(c, grip, fill(colour), 2.5)
    soft_shadow(c, jar, 2, 6, 5, 0.35)
    c.drawPath(jar, fill("#DCEAF2", 0.34))
    c.drawPath(jar, stroke(INK, 3.5))
    c.drawLine(626, 730, 626, 818, stroke("#FFFFFF", 4, 0.5))
    c.restore()
    outer, hole = skia.Path(), skia.Path()
    outer.addOval(skia.Rect.MakeLTRB(1030, 806, 1116, 868))
    hole.addOval(skia.Rect.MakeLTRB(1054, 824, 1092, 850))
    c.drawPath(outer, fill("#20243F"))
    c.drawPath(outer, stroke(INK, 3))
    c.drawPath(hole, fill("#5A6595"))
    c.drawPath(hole, stroke(INK, 3))
    cell = rrect(1140, 862, 1236, 900, 6)
    shadowed(c, cell, fill("#E9E2D0"), 3, 2, 5, 3, 0.4)
    text(c, "CELL 3", 1176, 887, font("type", 13), fill(INK), align="center")
    c.drawCircle(1222, 881, 5, fill("#5CE0A0"))
    c.drawPath(curve_path((1236, 878), (1290, 860), (1262, 812), (1244, 760), (1246, 672)), stroke("#20243F", 4))


def kestrel_mark(c, x, y, s, colour=CORAL):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    bird = skia.Path()
    bird.moveTo(15, 1)
    bird.quadTo(14, -4, 9, -5)
    bird.quadTo(5, -5, 3, -3)
    bird.lineTo(-9, -15)
    bird.quadTo(-5, -5, -5, -1)
    bird.lineTo(-16, 1)
    bird.lineTo(-13, 6)
    bird.lineTo(-4, 4)
    bird.quadTo(4, 8, 10, 2)
    bird.quadTo(12, 1, 15, 1)
    bird.close()
    c.drawPath(bird, fill(colour))
    c.drawCircle(9.5, -1.5, 1, fill("#101014"))
    c.restore()


def lab_floor(c):
    floor = poly([(1312, BENCH_BACK), (W, BENCH_BACK), (W, H), (1470, H)])
    c.drawPath(floor, surface("tile", 0.5))
    c.drawPath(floor, fill("#3B4170", 0.42))
    c.drawRect(skia.Rect.MakeLTRB(1312, 770, W, 794), fill("#3B4170"))
    c.drawLine(1312, 794, W, 794, stroke(INK, 3))


def chair(c):
    glow(c, (1486, 1140), 150, "#000000", 0.4, blend=skia.BlendMode.kSrcOver)
    c.drawLine(1486, 900, 1486, 1086, stroke("#AEB6D0", 15))
    c.drawLine(1486, 900, 1486, 1086, stroke(INK, 3, 0.5))
    for dx, dy in ((-84, 40), (-40, 62), (46, 62), (88, 40)):
        c.drawLine(1486, 1086, 1486 + dx, 1086 + dy, stroke("#2A2F52", 15))
        wheel = skia.Path()
        wheel.addOval(skia.Rect.MakeLTRB(1486 + dx - 16, 1086 + dy - 6, 1486 + dx + 16, 1086 + dy + 22))
        outlined(c, wheel, fill("#39406A"), 3)
    back = rrect(1396, 610, 1576, 860, 30)
    outlined(c, back, fill("#465081"), 4)
    seat = rrect(1376, 866, 1596, 918, 22)
    outlined(c, seat, fill("#465081"), 4)
    weave(c, seat, "linen", 0.8)


def renas_things(c):
    c.drawPath(curve_path((1508, 908), (1534, 842), (1560, 908)), stroke("#A8A8A0", 8))
    tote = poly([(1494, 900), (1578, 900), (1588, 1058), (1484, 1064)])
    shadowed(c, tote, fill("#ADADA5"), 3.5, 3, 6, 5, 0.4)
    c.save()
    c.clipPath(tote, doAntiAlias=True)
    weave(c, tote, "linen", 0.8)
    c.drawLine(1484, 986, 1590, 978, stroke("#7F7F78", 3))
    c.restore()
    coat = skia.Path()
    coat.moveTo(1384, 628)
    coat.cubicTo(1420, 584, 1552, 584, 1588, 628)
    coat.cubicTo(1600, 720, 1602, 820, 1596, 884)
    coat.quadTo(1488, 912, 1380, 888)
    coat.cubicTo(1372, 820, 1372, 720, 1384, 628)
    coat.close()
    soft_shadow(c, coat, 6, 12, 12, 0.45)
    c.drawPath(coat, linear((1372, 0), (1600, 0), [(0, "#8A70A8", 1), (0.5, "#6F5890", 1), (1, "#54416F", 1)]))
    weave(c, coat, "linen", 0.65)
    c.drawPath(coat, stroke(INK, LINE))
    for pts in (((1432, 650), (1418, 770), (1430, 880)), ((1568, 660), (1580, 770), (1566, 884))):
        c.drawPath(curve_path(*pts), stroke("#3B2C52", 4, 0.75))
    c.drawPath(curve_path((1474, 622), (1466, 760), (1476, 898)), stroke(INK, 4))
    for y in (690, 760, 830):
        c.drawCircle(1456, y, 8, fill("#B7A3CC"))
        c.drawCircle(1456, y, 8, stroke(INK, 2.5))
    collar = skia.Path()
    collar.moveTo(1416, 606)
    collar.quadTo(1486, 584, 1556, 606)
    collar.lineTo(1536, 650)
    collar.quadTo(1486, 622, 1436, 650)
    collar.close()
    c.drawPath(collar, fill("#54416F"))
    c.drawPath(collar, stroke(INK, 4))
    strap = curve_path((1476, 668), (1522, 684), (1526, 746))
    c.drawPath(strap, stroke("#08080C", 8))
    c.drawPath(strap, stroke("#4A4A56", 1.5, 0.9))
    c.save()
    c.rotate(5, 1526, 780)
    card = rrect(1496, 742, 1556, 830, 6)
    soft_shadow(c, card, 3, 4, 3, 0.45)
    c.drawPath(card, fill("#101014"))
    c.drawPath(card, stroke("#000000", 2.5))
    c.drawPath(rrect(1516, 748, 1536, 754, 2), fill("#54416F"))
    kestrel_mark(c, 1526, 773, 1.5)
    c.restore()
    pocket = poly([(1484, 798), (1578, 790), (1582, 866), (1490, 874)])
    c.drawPath(pocket, linear((1484, 0), (1582, 0), [(0, "#7A6398", 1), (1, "#5D4A79", 1)]))
    weave(c, pocket, "linen", 0.65)
    c.drawPath(pocket, stroke(INK, 4))
    c.drawLine(1488, 806, 1578, 798, stroke("#3B2C52", 2.5, 0.8))


def visitor_badge(c, feet, scale):
    x = feet[0] + 26 * scale
    y = feet[1] - 186 * scale
    c.save()
    c.rotate(3, x, y)
    c.drawPath(rrect(x - 6, y - 16, x + 6, y + 2, 3), fill(CORAL))
    c.drawPath(rrect(x - 6, y - 16, x + 6, y + 2, 3), stroke(INK, 2))
    tag = rrect(x - 30, y, x + 30, y + 40, 3)
    c.drawPath(tag, fill(CREAM))
    c.drawPath(tag, stroke(INK, 2.5))
    text(c, "VISITOR", x, y + 16, font("body", 10.5), fill(INK), align="center")
    text(c, "V-117", x, y + 33, font("display", 14), fill(CORAL_DK), align="center")
    c.restore()


def room_light(c):
    c.drawRect(skia.Rect.MakeWH(W, 620), linear((0, 40), (0, 620), [(0, "#FFF4D8", 0.07), (1, "#FFF4D8", 0)], blend=skia.BlendMode.kPlus))
    for x in (400, 1200):
        c.drawPath(rrect(x - 216, 14, x + 216, 42, 5), fill("#FFFFFF", 0.9))
        glow(c, (x, 40), 300, "#FFFDF2", 0.1)
    glow(c, (800, 760), 640, "#FFF6E6", 0.04)
    c.drawRect(skia.Rect.MakeWH(W, H), radial((800, 560), 1080, [(0, "#10142E", 0), (0.6, "#10142E", 0), (1, "#10142E", 0.24)], blend=skia.BlendMode.kMultiply))


def paint_c001_linkedin(c):
    lab_wall(c, -2)
    prof = (606, 912)
    rena = (1122, 880)
    glow(c, (prof[0] + 16, 720), 240, "#000000", 0.22, blend=skia.BlendMode.kSrcOver)
    glow(c, (rena[0] + 16, 720), 230, "#000000", 0.22, blend=skia.BlendMode.kSrcOver)
    cast_member(c, SQUIRES, prof, 1.08)
    cast_member(c, RENA_LINKEDIN, rena, 1.08)
    visitor_badge(c, rena, 1.08)
    lab_floor(c)
    chair(c)
    renas_things(c)
    bench_c001(c)
    oscilloscope(c)
    cutting_mat(c)
    breadboard(c)
    small_things(c)
    soldering_kit(c)
    laptop_c001(c)
    notebook_c001(c)
    mug_c001(c, 1010, 900, 0.72)
    pizza_box(c)
    room_light(c)


FLOOR_TOP = 640
VANISH = (800, 300)


def lobby_room(c):
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, 66), fill("#D8D8D4"))
    for x in (180, 620, 1060, 1460):
        c.drawCircle(x, 34, 18, fill("#FFFFFF"))
        glow(c, (x, 40), 170, "#FFFFFF", 0.3)
    wall = box(0, 66, W, FLOOR_TOP)
    c.drawPath(wall, linear((0, 66), (0, FLOOR_TOP), [(0, "#A6A9B0", 1), (1, "#7C7F88", 1)]))
    weave(c, wall, "paper", 1.3)
    c.drawRect(skia.Rect.MakeLTRB(0, 500, W, FLOOR_TOP), surface("wood", 0.7))
    c.drawRect(skia.Rect.MakeLTRB(0, 500, W, FLOOR_TOP), fill("#9CA0A8", 0.42))
    c.drawLine(0, 500, W, 500, stroke(INK, 4))
    floor = box(0, FLOOR_TOP, W, H)
    c.drawPath(floor, surface("marble", 1.2))
    c.drawPath(floor, fill("#8C9098", 0.78))
    for x in range(-1600, 3400, 200):
        c.drawLine(VANISH[0] + (x - VANISH[0]) * 0.42, FLOOR_TOP, x, H, stroke("#2E3036", 2.5, 0.65))
    y, step = FLOOR_TOP, 34
    while y < H:
        c.drawLine(0, y, W, y, stroke("#2E3036", 2.5, 0.65))
        y += step
        step *= 1.32
    c.drawLine(0, FLOOR_TOP, W, FLOOR_TOP, stroke(INK, 5))
    text(c, "HALDEN INNOVATION BUILDING", 620, 132, font("display", 44), fill(INK, 0.9), align="center", tracking=4)


def rena_leaving(c, feet, s):
    def at(x, y):
        return feet[0] + (x - 200) * s, feet[1] + (y - 520) * s

    shadow = skia.Path()
    shadow.addOval(skia.Rect.MakeLTRB(*at(84, 490), *at(330, 540)))
    c.drawPath(shadow, fill("#000000", 0.32))
    cast_member(c, RENA, feet, s)
    coat = skia.Path()
    coat.moveTo(*at(114, 286))
    coat.quadTo(*at(200, 268), *at(286, 286))
    coat.lineTo(*at(312, 480))
    coat.quadTo(*at(200, 498), *at(88, 480))
    coat.close()
    c.drawPath(coat, fill("#34363E"))
    weave(c, coat, "linen", 0.7)
    c.drawPath(coat, stroke(INK, LINE))
    c.drawPath(poly([at(166, 282), at(200, 340), at(234, 282)]), fill("#1E2026"))
    c.drawPath(poly([at(166, 282), at(200, 340), at(234, 282)], close=False), stroke(INK, 4))
    tote = skia.Path()
    tote.moveTo(*at(122, 326))
    tote.lineTo(*at(266, 326))
    tote.lineTo(*at(278, 462))
    tote.quadTo(*at(194, 478), *at(110, 462))
    tote.close()
    soft_shadow(c, tote, 4, 8, 6, 0.4)
    c.drawPath(tote, fill("#BDBDB6"))
    weave(c, tote, "linen", 0.8)
    c.drawPath(tote, stroke(INK, LINE))
    edge = poly([at(136, 372), at(246, 372), at(254, 448), at(130, 450)])
    c.drawPath(edge, stroke("#7F7F78", 5))
    c.drawPath(poly([at(136, 372), at(152, 354), at(258, 354), at(246, 372)], close=False), stroke("#7F7F78", 4))
    c.drawLine(*at(258, 354), *at(254, 448), stroke("#8F8F88", 3))
    sleeves = rrect(*at(98, 316), *at(300, 356), 20 * s)
    c.drawPath(sleeves, fill("#4A4C55"))
    weave(c, sleeves, "linen", 0.7)
    c.drawPath(sleeves, stroke(INK, LINE))
    strap = curve_path(at(214, 288), at(300, 296), at(344, 386))
    c.drawPath(strap, stroke("#08080C", 9))
    x, y = at(344, 444)
    c.save()
    c.rotate(-8, x, y - 50)
    card = rrect(x - 48, y - 58, x + 48, y + 54, 7)
    c.drawPath(card, fill("#101014"))
    c.drawPath(card, stroke("#E0E2E6", 2.5))
    c.drawPath(rrect(x - 12, y - 52, x + 12, y - 45, 2), fill("#6A6D76"))
    kestrel_mark(c, x, y - 12, 2.3, "#F4F4F0")
    bold = font("body", 16)
    bold.setEmbolden(True)
    text(c, "KESTREL", x, y + 36, bold, fill("#F4F4F0"), align="center", tracking=1.5)
    c.restore()


def cctv_overlay(c, cam_label: str, stamp: str, seed: int):
    c.drawRect(skia.Rect.MakeLTRB(26, 24, 168, 80), fill("#000000", 0.72))
    c.drawRect(skia.Rect.MakeLTRB(W - 256, 24, W - 26, 80), fill("#000000", 0.72))
    text(c, cam_label, 40, 66, font("type", 40), fill("#FFFFFF"))
    text(c, stamp, W - 40, 66, font("type", 40), fill("#FFFFFF"), align="right")
    rng = random.Random(seed)
    for _ in range(9):
        y = rng.uniform(0, H)
        c.drawRect(skia.Rect.MakeLTRB(0, y, W, y + rng.uniform(1, 4)), fill("#FFFFFF", rng.uniform(0.02, 0.07)))


def paint_c001_lobby(c):
    lobby_room(c)
    security_desk(c)
    lobby_furniture(c)
    exit_doors(c)
    wet_floor_cone(c)
    rena_leaving(c, (640, 1040), 1.28)
    c.drawRect(skia.Rect.MakeWH(W, H), radial((800, 600), 1040, [(0, "#000000", 0), (0.6, "#000000", 0), (1, "#000000", 0.4)]))
    cctv_overlay(c, "CAM2", "21:19:40", 30)


# ===========================================================================
# CASE 002 — case002-corridor, case002-carpark
# ===========================================================================

VINCE_FLOOR = replace(VINCE, attitude="tired")


def framed_c002(c, x, y, w, h, colour, title, sub):
    frame = rrect(x, y, x + w, y + h, 3)
    soft_shadow(c, frame, 4, 7, 6, 0.4)
    c.drawPath(frame, fill(colour))
    c.drawPath(frame, stroke(INK, 4))
    text(c, title, x + w / 2, y + h * 0.42, font("display", 24), fill(CREAM), align="center")
    text(c, sub, x + w / 2, y + h * 0.42 + 28, font("type", 15), fill(CREAM, 0.85), align="center")


def paint_c002_corridor(c):
    wall = box(0, 60, W, 820)
    c.drawPath(wall, linear((0, 60), (0, 820), [(0, "#7C6E96", 1), (1, "#5F5278", 1)]))
    weave(c, wall, "paper", 1.3)
    c.drawRect(skia.Rect.MakeLTRB(0, 610, W, 820), fill("#3F3558"))
    c.drawLine(0, 610, W, 610, stroke(INK, 4))
    c.drawRect(skia.Rect.MakeLTRB(0, 0, W, 60), fill("#C8C2D0"))
    for x in (340, 1240):
        c.drawPath(rrect(x - 150, 14, x + 150, 42, 5), fill("#FFFDF2"))
        c.drawPath(rrect(x - 150, 14, x + 150, 42, 5), stroke("#6F6880", 3))
    floor = box(0, 820, W, H)
    c.drawPath(floor, fill("#3A2F4C"))
    weave(c, floor, "linen", 1.2)
    for y in (880, 960, 1060, 1180):
        c.drawLine(0, y, W, y, stroke("#2A2238", 3))
    c.drawRect(skia.Rect.MakeLTRB(0, 806, W, 820), fill("#2A2238"))

    # Fire door
    door = box(34, 196, 216, 806)
    outlined(c, door, surface("steel", 0.8), LINE)
    c.drawPath(door, fill("#6B5F80", 0.35))
    c.drawLine(52, 500, 198, 500, stroke("#AEB6D0", 12))
    c.drawLine(52, 500, 198, 500, stroke(INK, 2, 0.6))
    sign = rrect(60, 118, 192, 176, 4)
    outlined(c, sign, fill("#2E9B6A"), 3.5)
    text(c, "EXIT", 126, 160, font("display", 34), fill(CREAM), align="center", tracking=3)
    glow(c, (126, 146), 90, "#5CE0A0", 0.2)

    # Wall of fame
    framed_c002(c, 268, 130, 190, 254, "#3C2F6B", "NIGHT OWLS", "with Vince Valentine")
    framed_c002(c, 486, 130, 190, 254, "#2E5F76", "DARLA", "at midnight")
    framed_c002(c, 268, 408, 190, 170, "#6B2F4F", "KNHT 99.1", "Summer roadshow")
    board = box(704, 170, 806, 560)
    outlined(c, board, surface("wood", 0.3), 4)
    for y, h, colour in ((186, 92, "#F2EFE6"), (290, 120, "#FFE98F"), (420, 120, "#F2EFE6")):
        c.drawRect(skia.Rect.MakeXYWH(716, y, 78, h), fill(colour))
        c.drawRect(skia.Rect.MakeXYWH(716, y, 78, h), stroke(INK, 2))
        for k in range(3):
            c.drawLine(724, y + 18 + k * 18, 786, y + 18 + k * 18, stroke(INK, 2.5, 0.5))
    frame = rrect(490, 408, 672, 578, 4)
    outlined(c, frame, fill("#0F0B20"), 4)
    c.drawCircle(581, 484, 58, fill("#C9A24A"))
    for r in (46, 34):
        c.drawCircle(581, 484, r, stroke("#8F6F28", 2.5))
    c.drawCircle(581, 484, 12, fill("#7A2A3A"))

    # Studio A door
    sdoor = box(832, 176, 1146, 808)
    outlined(c, sdoor, surface("wood", 1.0, angle=90), LINE)
    c.drawPath(sdoor, fill("#3C2F6B", 0.42))
    sframe = box(820, 164, 1158, 808)
    c.drawPath(sframe, stroke("#2A2238", 12))
    c.drawPath(sframe, stroke(INK, 3))
    port = rrect(904, 236, 1074, 420, 8)
    c.drawPath(port, fill("#1B1534"))
    for x in range(916, 1074, 22):
        c.drawLine(x, 236, x, 420, stroke("#3C3360", 1.5))
    for y in range(248, 420, 22):
        c.drawLine(904, y, 1074, y, stroke("#3C3360", 1.5))
    c.drawPath(poly([(918, 236), (980, 236), (928, 420), (904, 420), (904, 300)]), fill("#FFFFFF", 0.07))
    c.drawPath(port, stroke(INK, 4))
    plate = rrect(892, 456, 1086, 516, 4)
    outlined(c, plate, fill(CREAM), 3.5)
    text(c, "STUDIO A", 989, 500, font("display", 36), fill(INK), align="center", tracking=3)
    handle = rrect(856, 548, 878, 672, 8)
    outlined(c, handle, fill("#C4CAD8"), 3)
    lamp = rrect(902, 94, 1076, 152, 8)
    outlined(c, lamp, fill("#23060D"), 4)
    text(c, "ON AIR", 989, 138, font("display", 34), fill("#55202C"), align="center", tracking=3)

    # Keypad
    kplate = rrect(1178, 340, 1344, 620, 10)
    shadowed(c, kplate, linear((1178, 0), (1344, 0), [(0, "#50597F", 1), (1, "#333A5C", 1)]), 4)
    screen = rrect(1190, 354, 1332, 420, 4)
    c.drawPath(screen, fill("#0A2A24"))
    c.drawPath(screen, stroke(INK, 2.5))
    text(c, "LOCKED 23:59", 1261, 381, font("type", 16.5), fill("#7CF5C8"), align="center")
    text(c, "USER 0451", 1261, 407, font("type", 16.5), fill("#7CF5C8"), align="center")
    for r, row in enumerate(("123", "456", "789", "*0#")):
        for k, ch in enumerate(row):
            x, y = 1206 + k * 42, 432 + r * 42
            key = rrect(x, y, x + 34, y + 34, 5)
            c.drawPath(key, fill("#C9CEE8"))
            c.drawPath(key, stroke(INK, 2.5))
            text(c, ch, x + 17, y + 25, font("body", 20), fill(INK), align="center")
    c.drawCircle(1261, 608, 6, fill("#FF4B5C"))
    glow(c, (1261, 608), 26, "#FF4B5C", 0.4)

    # Water cooler & clutter
    jug = rrect(1416, 330, 1546, 500, 28)
    c.drawPath(jug, fill("#BFE3F2", 0.75))
    c.drawPath(jug, stroke(INK, 4))
    c.drawLine(1436, 356, 1436, 480, stroke("#FFFFFF", 6, 0.7))
    stand = rrect(1404, 498, 1558, 806, 8)
    shadowed(c, stand, linear((1404, 0), (1558, 0), [(0, "#E8E5EC", 1), (1, "#AEAAB8", 1)]), 4)
    c.drawPath(rrect(1456, 560, 1506, 596, 3), fill("#30354F"))
    c.drawCircle(1468, 578, 7, fill(CORAL))
    c.drawCircle(1494, 578, 7, fill("#2A4FB0"))

    rad = rrect(290, 640, 640, 780, 6)
    shadowed(c, rad, fill("#D7D3C8"), 3.5)
    for x in range(310, 636, 26):
        c.drawLine(x, 652, x, 768, stroke("#8D8AA8", 4))
    c.drawLine(640, 760, 670, 806, stroke("#8D8AA8", 8))
    bin_ = poly([(690, 700), (786, 700), (774, 806), (702, 806)])
    shadowed(c, bin_, fill("#54566A"), 3.5)
    for x, y, r in ((716, 696, 16), (748, 690, 18)):
        c.drawCircle(x, y, r, fill("#E4DFD0"))
        c.drawCircle(x, y, r, stroke(INK, 2.5))
    bottle = rrect(1218, 660, 1272, 800, 20)
    shadowed(c, bottle, linear((1218, 0), (1272, 0), [(0, "#C94545", 1), (0.4, "#EF5B5B", 1), (1, "#A63A3A", 1)]), 3.5)
    c.drawPath(rrect(1232, 636, 1258, 662, 4), fill("#30354F"))
    c.drawLine(1256, 644, 1286, 636, stroke("#30354F", 7))
    bsign = rrect(1178, 196, 1344, 262, 4)
    outlined(c, bsign, fill("#2A2238"), 3.5)
    text(c, "STUDIO B >", 1261, 238, font("display", 26), fill(CREAM), align="center")
    c.drawRect(skia.Rect.MakeLTRB(0, 60, W, 78), fill("#54566A"))
    c.drawPath(poly([(0, 1120), (W, 1120), (W, 1200), (0, 1200)]), fill("#2A2238", 0.6))

    # Vince on the floor (real character!)
    shadow = skia.Path()
    shadow.addOval(skia.Rect.MakeLTRB(230, 1096, 770, 1168))
    c.drawPath(shadow, fill("#000000", 0.4))
    c.save()
    c.translate(756, 1014)
    c.rotate(-90)
    cast_member(c, VINCE_FLOOR, (0, 0), 1.06)
    c.restore()

    c.drawRect(skia.Rect.MakeWH(W, H), radial((800, 560), 1060, [(0, "#10142E", 0), (0.6, "#10142E", 0), (1, "#10142E", 0.28)], blend=skia.BlendMode.kMultiply))


def paint_c002_carpark(c):
    sky = box(0, 0, W, 180)
    c.drawPath(sky, fill("#0C0C10"))
    for k in range(9):
        y = 174 - k * 22
        half = 44 - k * 4.4
        c.drawLine(1120 - half, y, 1120 + half, y - 22, stroke("#54565E", 3))
        c.drawLine(1120 + half, y, 1120 - half, y - 22, stroke("#54565E", 3))
    c.drawLine(1076, 174, 1116, 0, stroke("#6A6D76", 5))
    c.drawLine(1164, 174, 1124, 0, stroke("#6A6D76", 5))
    wall = box(0, 150, W, 520)
    c.drawPath(wall, fill("#54565E"))
    row = 0
    for y in range(150, 520, 26):
        c.drawLine(0, y, W, y, stroke("#2E3036", 2))
        for x in range((row % 2) * 34, W, 68):
            c.drawLine(x, y, x, y + 26, stroke("#2E3036", 2))
        row += 1
    sign = rrect(420, 196, 900, 300, 6)
    outlined(c, sign, fill("#D8D8D4"), 4)
    text(c, "KNHT 99.1 FM", 660, 270, font("display", 58), fill(INK), align="center", tracking=3)
    door = box(136, 240, 290, 520)
    outlined(c, door, fill("#3A3C44"), 4)
    c.drawLine(158, 380, 268, 380, stroke("#9CA0A8", 8))
    glow(c, (213, 222), 110, "#FFFFFF", 0.26)
    c.drawPath(rrect(190, 208, 236, 226, 3), fill("#F4F4F0"))
    pail = poly([(310, 468), (372, 468), (362, 520), (320, 520)])
    outlined(c, pail, fill("#9CA0A8"), 3)
    for x, tilt in ((326, 8), (340, -6), (354, 10)):
        c.drawLine(x, 470, x + tilt, 456, stroke("#F4F4F0", 3))
    for x in (1460, 1540):
        bin_ = rrect(x, 372, x + 70, 524, 6)
        outlined(c, bin_, fill("#3A3C44"), 3.5)

    # Tarmac
    ground = box(0, 520, W, H)
    c.drawPath(ground, linear((0, 520), (0, H), [(0, "#3C3E46", 1), (1, "#23252B", 1)]))
    rng = random.Random(44)
    for _ in range(900):
        x, y = rng.uniform(0, W), rng.uniform(524, H)
        c.drawCircle(x, y, rng.uniform(0.6, 1.8), fill("#8C9098", rng.uniform(0.08, 0.3)))
    c.drawLine(0, 520, W, 520, stroke(INK, 4))
    for x in range(-200, 2000, 330):
        c.drawLine(800 + (x - 800) * 0.62, 548, x, H, stroke("#C9CBD0", 7, 0.8))
    c.drawLine(40, 548, 1560, 548, stroke("#C9CBD0", 6, 0.8))

    # Distant car & lamp post
    dbody = rrect(44, 580, 300, 716, 30)
    outlined(c, dbody, fill("#3A3C44"), 4)
    c.drawPath(poly([(90, 586), (130, 536), (230, 536), (262, 586)]), fill("#2E3036"))
    c.drawPath(poly([(90, 586), (130, 536), (230, 536), (262, 586)]), stroke(INK, 4))
    for x in (96, 250):
        c.drawCircle(x, 716, 26, fill("#101014"))
    c.drawLine(1500, 700, 1500, 116, stroke("#16171C", 13))
    c.drawLine(1500, 120, 1400, 112, stroke("#16171C", 9))
    c.drawPath(rrect(1320, 104, 1410, 126, 5), fill("#E8E8E4"))
    glow(c, (1365, 130), 280, "#FFFFFF", 0.36)
    glow(c, (1060, 840), 620, "#FFFFFF", 0.14)

    # Vince's car
    glow(c, (1090, 960), 430, "#000000", 0.5, blend=skia.BlendMode.kSrcOver)
    for x in (806, 1304):
        c.drawPath(rrect(x, 820, x + 90, 976, 16), fill("#101014"))
    body = rrect(752, 620, 1448, 900, 46)
    c.drawPath(body, linear((0, 620), (0, 900), [(0, "#AEB0B6", 1), (1, "#6A6D76", 1)]))
    c.drawPath(body, stroke(INK, LINE))
    well = poly([(860, 586), (1340, 586), (1362, 764), (838, 764)])
    c.drawPath(well, fill("#141418"))
    c.drawPath(well, stroke(INK, 4))
    c.save()
    c.clipPath(well, doAntiAlias=True)
    glow(c, (1100, 600), 340, "#FFFFFF", 0.3)
    blanket = rrect(868, 674, 1080, 780, 20)
    c.drawPath(blanket, fill("#6A6D76"))
    weave(c, blanket, "linen", 0.8)
    crate = box(1130, 640, 1300, 770)
    c.drawPath(crate, fill("#8C9098"))
    c.drawPath(crate, stroke(INK, 3))
    text(c, "KNHT", 1215, 712, font("display", 26), fill(INK), align="center")
    c.restore()
    lid = poly([(884, 372), (1316, 372), (1340, 586), (860, 586)])
    c.drawPath(lid, linear((0, 372), (0, 586), [(0, "#C4C6CC", 1), (1, "#8C9098", 1)]))
    c.drawPath(lid, stroke(INK, LINE))
    c.drawPath(poly([(922, 402), (1278, 402), (1294, 540), (906, 540)]), fill("#22242B"))
    c.drawPath(poly([(922, 402), (1278, 402), (1294, 540), (906, 540)]), stroke(INK, 3))
    glow(c, (1100, 576), 80, "#FFFFFF", 0.4)
    for x in (766, 1372):
        c.drawPath(rrect(x, 660, x + 62, 736, 8), fill("#3A3C44"))
        c.drawPath(rrect(x, 660, x + 62, 736, 8), stroke(INK, 3))
    plate = rrect(994, 790, 1206, 846, 4)
    outlined(c, plate, fill("#E8E8E4"), 3.5)
    text(c, "VV51 OWL", 1100, 830, font("display", 32), fill(INK), align="center", tracking=2)
    bumper = rrect(730, 856, 1470, 918, 22)
    outlined(c, bumper, fill("#50535C"), 4)

    # Vince at the boot (real character!)
    feet, s = (470, 1020), 1.18

    def at(x, y):
        return feet[0] + (x - 200) * s, feet[1] + (y - 520) * s

    shadow = skia.Path()
    shadow.addOval(skia.Rect.MakeLTRB(*at(60, 490), *at(350, 546)))
    c.drawPath(shadow, fill("#000000", 0.42))
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(0, 0, at(318, 0)[0], H))
    cast_member(c, VINCE, feet, s)
    c.restore()
    c.drawPath(curve_path(at(312, 300), at(360, 300), (716, 660)), stroke(INK, 13))
    c.save()
    c.rotate(-9, 752, 650)
    envelope = rrect(700, 610, 836, 700, 3)
    soft_shadow(c, envelope, 4, 8, 6, 0.5)
    c.drawPath(envelope, fill("#8C8E94"))
    c.drawPath(envelope, stroke("#101014", 3))
    c.drawLine(700, 612, 768, 660, stroke("#3A3C44", 3))
    c.drawLine(836, 612, 768, 660, stroke("#3A3C44", 3))
    c.restore()

    c.drawRect(skia.Rect.MakeWH(W, H), radial((800, 640), 1040, [(0, "#000000", 0), (0.6, "#000000", 0), (1, "#000000", 0.42)]))
    cctv_overlay(c, "CAM4", "00:31:12", 31)


# ===========================================================================
# CASE 003 — case003-pass-2, case003-table9
# ===========================================================================

GOLD = "#E8B46A"
GOLD_LEAF = "#F6CE6B"
CHOCOLATE = "#3B2416"
GREEN_003 = "#17352C"
LINEN_003 = "#EFE5D0"
OLU_POINT = replace(OLU, arms="behind")


def dessert_c003(c, x, y, r, gold=True, bite=0.0, smudge=False):
    rim = skia.Path()
    rim.addOval(skia.Rect.MakeLTRB(x - r * 1.9, y - r * 0.42, x + r * 1.9, y + r * 0.46))
    soft_shadow(c, rim, 0, r * 0.1, r * 0.12, 0.6)
    c.drawPath(rim, linear((x - r * 1.9, 0), (x + r * 1.9, 0), [(0, "#EFE6D4", 1), (1, "#BDB19B", 1)]))
    c.drawOval(skia.Rect.MakeLTRB(x - r * 1.82, y - r * 0.37, x + r * 1.82, y + r * 0.4), stroke(GOLD, max(2, r * 0.018), 0.85))
    c.drawOval(skia.Rect.MakeLTRB(x - r * 1.3, y - r * 0.24, x + r * 1.3, y + r * 0.3), fill("#CBBFA9"))
    swipe = skia.Path()
    swipe.moveTo(x - r * 1.4, y + r * 0.2)
    swipe.quadTo(x, y + r * 0.42, x + r * 1.2, y + r * 0.14)
    c.drawPath(swipe, stroke("#4A2415", r * 0.1, 0.9))
    for k in range(9):
        c.drawCircle(x - r * 1.1 + k * r * 0.2, y + r * 0.3 - abs(k - 4) * r * 0.025, r * (0.018 + (k % 3) * 0.01), fill("#6B4326"))
    if smudge:
        c.drawOval(skia.Rect.MakeLTRB(x + r * 1.28, y + r * 0.1, x + r * 1.66, y + r * 0.26), fill(CHOCOLATE, 0.92))
    shape = skia.Path()
    shape.addOval(skia.Rect.MakeLTRB(x - r, y - r * 1.02, x + r, y + r * 0.2))
    c.drawPath(shape, linear((x - r, y - r), (x + r, y + r * 0.2), [(0, "#6E4629", 1), (0.45, CHOCOLATE, 1), (1, "#1C0F08", 1)]))
    c.save()
    c.clipPath(shape, doAntiAlias=True)
    c.drawOval(skia.Rect.MakeLTRB(x - r * 0.76, y - r * 0.94, x - r * 0.04, y - r * 0.46), fill("#A9754C", 0.5))
    c.drawOval(skia.Rect.MakeLTRB(x - r * 0.6, y - r * 0.86, x - r * 0.26, y - r * 0.68), fill("#F6DDB8", 0.55))
    c.drawOval(skia.Rect.MakeLTRB(x - r, y - r * 0.1, x + r, y + r * 0.4), fill("#000000", 0.28))
    if bite > 0:
        c.drawCircle(x + r * 0.78, y - r * 0.32, r * 0.72 * bite, fill("#7A4A2C"))
        c.drawCircle(x + r * 0.92, y - r * 0.26, r * 0.5 * bite, fill("#A06C45"))
    c.restore()
    for k in range(7):
        a = k * 2.4
        c.drawRect(skia.Rect.MakeXYWH(x + math.cos(a) * r * 0.55 - 2, y - r * 0.5 + math.sin(a) * r * 0.26, max(2, r * 0.03), max(2, r * 0.03)), fill("#FFF8EA", 0.85))
    if gold:
        c.drawPath(poly([(x - r * 0.3, y - r * 0.94), (x - r * 0.02, y - r * 1.1), (x + r * 0.2, y - r * 0.92), (x - r * 0.04, y - r * 0.78)]), fill(GOLD_LEAF))
        c.drawLine(x - r * 0.18, y - r * 0.93, x + r * 0.08, y - r * 0.95, stroke("#FFF3C4", max(1.5, r * 0.018)))


def ticket_c003(c, x, label, owner):
    c.save()
    c.rotate(1.5, x, 330)
    slip = box(x - 66, 334, x + 66, 500)
    soft_shadow(c, slip, 3, 6, 4, 0.4)
    c.drawPath(slip, fill("#F4F4F0"))
    c.drawPath(slip, stroke(INK, 2.5))
    text(c, label, x, 370, font("display", 25), fill(INK), align="center")
    if owner:
        text(c, "OWNER", x, 398, font("display", 21), fill(INK), align="center")
    text(c, "CRS 7", x, 430, font("type", 19), fill(INK), align="center")
    for y in (450, 468, 484):
        c.drawLine(x - 50, y, x + 50, y, stroke(INK, 2, 0.45))
    c.restore()


def paint_c003_pass2(c):
    wall = box(0, 0, W, 620)
    c.drawPath(wall, surface("tile", 0.6))
    c.drawPath(wall, fill("#6A6D76", 0.45))
    hood = poly([(120, 0), (1480, 0), (1400, 96), (200, 96)])
    outlined(c, hood, surface("steel", 1.0), 4)
    c.drawPath(rrect(60, 200, 700, 222, 2), surface("steel", 0.6))
    c.drawPath(rrect(60, 200, 700, 222, 2), stroke(INK, 3))
    for x, r in ((120, 60), (252, 52), (380, 46), (500, 40), (604, 34)):
        c.drawCircle(x, 268, r, fill("#3A3C44"))
        c.drawCircle(x, 268, r, stroke(INK, 3))
        c.drawLine(x, 208, x, 222, stroke(INK, 4))
    for x, w, h in ((820, 110, 150), (950, 140, 110), (1110, 100, 170), (1230, 150, 90)):
        pot = rrect(x, 380 - h, x + w, 380, 8)
        outlined(c, pot, surface("steel", 0.7), 3.5)
    c.drawPath(rrect(780, 380, 1420, 400, 2), surface("steel", 0.6))
    c.drawPath(rrect(780, 380, 1420, 400, 2), stroke(INK, 3))

    for x in (400, 1040):
        c.drawLine(x, 90, x, 190, stroke("#20242C", 10))
        shade = poly([(x - 110, 268), (x - 46, 188), (x + 46, 188), (x + 110, 268)])
        outlined(c, shade, fill("#54565E"), 4)
        c.drawOval(skia.Rect.MakeLTRB(x - 92, 254, x + 92, 284), fill("#F4F4F0"))
        glow(c, (x, 300), 240, "#FFFFFF", 0.32)

    cast_member(c, OLU_POINT, (1236, 800), 1.08)

    c.drawPath(rrect(120, 312, 1380, 340, 6), surface("steel", 0.8))
    c.drawPath(rrect(120, 312, 1380, 340, 6), stroke(INK, 4))
    ticket_c003(c, 400, "TABLE 9", True)
    ticket_c003(c, 1040, "TABLE 1", False)

    top = poly([(-40, 610), (W + 40, 610), (W + 40, 910), (-40, 910)])
    c.drawPath(top, surface("steel", 1.2))
    c.drawPath(top, fill("#3A3C44", 0.2))
    c.drawPath(top, stroke(INK, LINE))
    rng = random.Random(8)
    for _ in range(46):
        x, y = rng.uniform(0, W), rng.uniform(620, 900)
        c.drawLine(x, y, x + rng.uniform(40, 150), y + rng.uniform(-6, 6), stroke("#E0E2E6", 1.5, rng.uniform(0.1, 0.3)))
    front = box(-40, 910, W + 40, H + 40)
    c.drawPath(front, fill("#2E3036"))
    c.drawPath(front, stroke(INK, 4))
    c.drawRect(skia.Rect.MakeLTRB(-40, 1060, W + 40, 1076), fill("#54565E"))
    for x in (120, 320, 1190, 1360):
        for k in range(7):
            c.drawOval(skia.Rect.MakeLTRB(x, 1040 - k * 13, x + 150, 1066 - k * 13), fill("#C9CBD0"))
            c.drawOval(skia.Rect.MakeLTRB(x, 1040 - k * 13, x + 150, 1066 - k * 13), stroke(INK, 2))
    for x in (640, 790, 940):
        c.drawPath(rrect(x, 980, x + 130, 1060, 6), fill("#8C9098"))
        c.drawPath(rrect(x, 980, x + 130, 1060, 6), stroke(INK, 2.5))

    dessert_c003(c, 400, 760, 96, gold=True)
    dessert_c003(c, 1040, 760, 96, gold=False, smudge=True)
    c.drawOval(skia.Rect.MakeLTRB(1150, 776, 1200, 802), fill("#141418"))
    c.drawPath(curve_path((1098, 556), (800, 520), (530, 668)), stroke(INK, 13))

    nrng = random.Random(2)
    for _ in range(8):
        y = nrng.uniform(0, H)
        c.drawRect(skia.Rect.MakeLTRB(0, y, W, y + nrng.uniform(1, 4)), fill("#FFFFFF", nrng.uniform(0.02, 0.07)))
    c.drawRect(skia.Rect.MakeWH(W, H), radial((800, 600), 1040, [(0, "#000000", 0), (0.6, "#000000", 0), (1, "#000000", 0.42)]))


def crescent_c003(c, x, y, r, colour):
    moon = skia.Path()
    moon.addCircle(x, y, r)
    bite = skia.Path()
    bite.addCircle(x + r * 0.42, y - r * 0.1, r * 0.82)
    c.drawPath(skia.Op(moon, bite, skia.PathOp.kDifference_PathOp), fill(colour))


def candle_c003(c, x, y, s=1.0):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.drawOval(skia.Rect.MakeLTRB(-46, -10, 46, 20), fill("#C9A24A"))
    c.drawOval(skia.Rect.MakeLTRB(-46, -10, 46, 20), stroke(INK, 3))
    c.drawPath(rrect(-16, -96, 16, 2, 6), linear((-16, 0), (16, 0), [(0, "#F7EFD9", 1), (1, "#CFC2A5", 1)]))
    c.drawPath(rrect(-16, -96, 16, 2, 6), stroke(INK, 3))
    c.drawLine(0, -96, 0, -108, stroke(INK, 3))
    flame = skia.Path()
    flame.moveTo(0, -146)
    flame.quadTo(16, -118, 0, -104)
    flame.quadTo(-16, -118, 0, -146)
    c.drawPath(flame, fill("#FFE2A0"))
    glow(c, (0, -120), 120, "#FFD98A", 0.5)
    c.restore()


def glass_of_pinot(c, x, y, s, level):
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.drawOval(skia.Rect.MakeLTRB(-72, -12, 72, 18), fill("#000000", 0.1))
    c.drawOval(skia.Rect.MakeLTRB(-62, -14, 62, 12), fill("#FFFFFF", 0.5))
    c.drawOval(skia.Rect.MakeLTRB(-62, -14, 62, 12), stroke(INK, 3.5))
    c.drawLine(0, -2, 0, -176, stroke(INK, 3.5))
    bowl = skia.Path()
    bowl.moveTo(-90, -372)
    bowl.cubicTo(-108, -250, -54, -180, 0, -176)
    bowl.cubicTo(54, -180, 108, -250, 90, -372)
    bowl.close()
    c.drawPath(bowl, fill("#FFFFFF", 0.28))
    top = -186 - 170 * level
    c.save()
    c.clipPath(bowl, doAntiAlias=True)
    c.drawRect(skia.Rect.MakeLTRB(-120, top, 120, -170), fill("#6E1F2C", 0.92))
    c.drawOval(skia.Rect.MakeLTRB(-110, top - 10, 110, top + 10), fill("#9A3244"))
    c.restore()
    c.drawPath(bowl, stroke(INK, 3.5))
    c.drawLine(-60, -350, -70, -262, stroke("#FFFFFF", 7, 0.5))
    c.restore()


def table_fork(c, x, y, angle, s):
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(s, s)
    soft_shadow(c, rrect(-14, -220, 14, 230, 8), 5, 7, 5, 0.3)
    c.drawPath(rrect(-13, -60, 13, 230, 8), linear((-13, 0), (13, 0), [(0, "#E9EDF4", 1), (0.5, "#9EA3B0", 1), (1, "#D4D8E1", 1)]))
    c.drawPath(rrect(-13, -60, 13, 230, 8), stroke(INK, 3.5))
    c.drawPath(rrect(-46, -130, 46, -44, 20), fill("#C4CAD8"))
    c.drawPath(rrect(-46, -130, 46, -44, 20), stroke(INK, 3.5))
    for k in range(4):
        c.drawPath(rrect(-44 + k * 26, -226, -30 + k * 26, -110, 7), fill("#D4D8E1"))
        c.drawPath(rrect(-44 + k * 26, -226, -30 + k * 26, -110, 7), stroke(INK, 3))
    c.restore()


def paint_c003_table9(c):
    c.saveLayer(None, skia.Paint(ImageFilter=skia.ImageFilters.Blur(7, 7)))
    seed = 5
    c.drawRect(skia.Rect.MakeLTRB(-60, -60, W + 60, 760), linear((0, 0), (0, 760), [(0, "#C98A45", 1), (1, "#8A5526", 1)]))
    wain = box(-60, 380, W + 60, 760)
    c.drawPath(wain, fill(GREEN_003))
    for x in range(-40, W + 60, 230):
        c.drawPath(rrect(x, 410, x + 196, 740, 6), stroke("#0D211B", 8))
    c.drawLine(-60, 380, W + 60, 380, stroke(GOLD, 6, 0.7))
    rng = random.Random(seed)
    for x in (seed * 3 % 300 + 180, seed * 3 % 300 + 740, seed * 3 % 300 + 1300):
        c.drawLine(x, -10, x, 130, stroke("#20140C", 6))
        c.drawCircle(x, 176, 58, fill("#FFF0C8"))
        glow(c, (x, 176), 240, "#FFD98A", 0.5)
    for x in (seed * 5 % 400 + 40, seed * 5 % 400 + 620, seed * 5 % 400 + 1160):
        c.drawPath(rrect(x, 470, x + 320, 760, 10), fill("#EFE5D0"))
        c.drawCircle(x + rng.uniform(120, 200), 452, 12, fill("#FFD98A"))
        glow(c, (x + 160, 452), 110, "#FFD98A", 0.5)
        c.drawPath(rrect(x - 90, 400, x - 10, 760, 18), fill("#4A1E22"))
    fx = seed * 7 % 500 + 300
    c.drawPath(rrect(fx, 200, fx + 170, 340, 4), fill(GREEN_003))
    c.drawPath(rrect(fx, 200, fx + 170, 340, 4), stroke(GOLD, 6))
    crescent_c003(c, fx + 85, 270, 44, GOLD_LEAF)
    c.restore()

    # Bertrand behind Table 9 (real character!)
    feet, s = (760, 772), 1.1
    cast_member(c, BERTRAND, feet, s)

    # Linen table
    top_y = 660
    cloth = box(-60, top_y, W + 60, H + 60)
    soft_shadow(c, box(-60, top_y, W + 60, top_y + 20), 0, -8, 12, 0.4)
    c.drawPath(cloth, fill(LINEN_003))
    weave(c, cloth, "linen", 0.55)
    for x in (540, 1090):
        c.drawRect(skia.Rect.MakeLTRB(x - 2, top_y, x + 2, H), fill("#000000", 0.05))
        c.drawRect(skia.Rect.MakeLTRB(x + 2, top_y, x + 9, H), fill("#FFFFFF", 0.1))
    c.drawLine(-60, top_y, W + 60, top_y, stroke("#B9AB91", 4))

    # Clean plate
    px, py, pr = 360, 880, 150
    rim = skia.Path()
    rim.addOval(skia.Rect.MakeLTRB(px - pr * 1.9, py - pr * 0.42, px + pr * 1.9, py + pr * 0.46))
    soft_shadow(c, rim, 0, pr * 0.1, pr * 0.12, 0.5)
    c.drawPath(rim, linear((px - pr * 1.9, 0), (px + pr * 1.9, 0), [(0, "#EFE6D4", 1), (1, "#BDB19B", 1)]))
    c.drawOval(skia.Rect.MakeLTRB(px - pr * 1.82, py - pr * 0.37, px + pr * 1.82, py + pr * 0.4), stroke(GOLD, 2.5, 0.85))
    c.drawOval(skia.Rect.MakeLTRB(px - pr * 1.3, py - pr * 0.24, px + pr * 1.3, py + pr * 0.3), fill("#D6CBB6"))
    c.drawPath(curve_path((px - pr * 0.8, py + pr * 0.08), (px, py + pr * 0.2), (px + pr * 0.7, py - pr * 0.02)), stroke("#4A2415", 5, 0.6))
    c.save()
    c.rotate(8, px, py)
    c.drawPath(rrect(px - pr * 0.9, py - 10, px + pr * 1.1, py - 2, 4), fill("#C4CAD8"))
    c.drawPath(rrect(px - pr * 0.9, py - 10, px + pr * 1.1, py - 2, 4), stroke(INK, 2))
    c.restore()

    table_fork(c, 720, 1010, 78, 0.74)

    shoulder = feet[0] + 112 * s, feet[1] - 240 * s
    c.drawPath(curve_path(shoulder, (980, 560), (1050, 716)), stroke(INK, 13))
    c.save()
    c.rotate(-7, 1040, 742)
    c.drawLine(1034, 712, 1048, 704, stroke("#8D9AB8", 9))
    tag = rrect(946, 716, 1136, 780, 10)
    soft_shadow(c, tag, 3, 6, 4, 0.4)
    c.drawPath(tag, fill("#D4D8E1"))
    c.drawPath(tag, stroke(INK, 3))
    c.drawPath(rrect(956, 734, 980, 762, 3), fill(CORAL))
    c.drawLine(968, 738, 968, 758, stroke(CREAM, 4))
    c.drawLine(958, 748, 978, 748, stroke(CREAM, 4))
    text(c, "PEANUT ALLERGY", 1058, 746, font("display", 18), fill(INK), align="center")
    text(c, "CARRIES EPIPEN", 1058, 769, font("display", 16), fill(CORAL_DK), align="center")
    c.restore()
    plaque = rrect(120, 700, 330, 754, 4)
    shadowed(c, plaque, linear((120, 0), (330, 0), [(0, "#E8C66A", 1), (0.5, "#C9A24A", 1), (1, "#E8C66A", 1)]), 3, 3, 6, 4, 0.35)
    text(c, "TABLE 9 · OWNER", 225, 734, font("display", 19), fill(INK), align="center")
    corners = [(1130, 930), (1466, 916), (1520, 1120), (1120, 1140)]
    folder = poly(corners)
    soft_shadow(c, folder, 3, 8, 7, 0.35)
    c.drawPath(folder, fill("#2E4A62"))
    c.drawPath(folder, stroke(INK, 4))
    with onto(c, (380, 200), corners):
        c.drawRect(skia.Rect.MakeXYWH(70, 60, 240, 70), fill(CREAM))
        text(c, "GASTRO GROUP", 190, 106, font("display", 28), fill(INK), align="center")
    candle_c003(c, 690, 800, 0.8)
    glass_of_pinot(c, 1340, 840, 0.7, 0.14)
    c.drawRect(skia.Rect.MakeWH(W, H), radial((760, 620), 1080, [(0, "#2A1208", 0), (0.62, "#2A1208", 0), (1, "#2A1208", 0.42)], blend=skia.BlendMode.kMultiply))


# ===========================================================================
# CASE 004 — case004-countdown, case004-video-1, case004-video-2, case004-video-4
# ===========================================================================

ICE = "#9FD8FF"
SNOW = "#E4EEFB"
SNOW_DK = "#7E97C4"
WARM = "#FFC27A"
AMBER = "#FF9B3D"
HOT = "#FFF3D2"
BRASS = "#C99A4A"
BRASS_LT = "#F2D38E"
PINE_004 = "#0C2530"
RED_004 = "#C23A3A"
VELVET = "#121C44"
STEEL_004 = "#C7CCD6"
GREEN_GLASS = "#12301F"
BIG_004 = skia.Rect.MakeLTRB(-1000, -1000, 5000, 3200)
FLOOR_004 = 1500
VIEW_X, VIEW_Y = 340, -60
VIEW_SCALE = W / 3460

_rng4 = np.random.default_rng(404)
# Advance rng identically to case004_film.py so STONES has the exact same layout.
for _ in range(9):
    pass
_ = list(zip(_rng4.uniform(-400, 1500, 240), _rng4.uniform(-300, 1000, 240), _rng4.uniform(1.2, 3.6, 240), _rng4.uniform(0, 6.3, 240)))
_ = list(zip(_rng4.uniform(-300, 1400, 130), _rng4.uniform(1380, 2000, 130), _rng4.uniform(0, 6.3, 130)))
for _ in np.arange(-620, 1760, 58.0):
    _rng4.uniform(1120, 1190); _rng4.uniform(170, 300); _rng4.integers(0, 5)
for _ in (-470, -330, -190, -90, 1170, 1270, 1400, 1520):
    _rng4.uniform(1300, 1350); _rng4.uniform(420, 640); _rng4.integers(0, 5)
_ = list(zip(_rng4.uniform(-300, 1400, 34), _rng4.uniform(-100, 1900, 34), _rng4.uniform(30, 92, 34), _rng4.choice([WARM, AMBER, HOT, ICE, WARM], 34), _rng4.uniform(0, 6.3, 34)))
_ = list(zip(_rng4.uniform(0, math.tau, 110), _rng4.uniform(160, 560, 110), _rng4.uniform(0.45, 1.0, 110), _rng4.uniform(0, 1, 110), _rng4.uniform(0, 1, 110)))
_ = list(zip(_rng4.uniform(-40, 1120, 170), _rng4.uniform(0, 2000, 170), _rng4.uniform(190, 460, 170), _rng4.uniform(0, 360, 170), _rng4.choice([ICE, SNOW, "#F2D38E", "#E86A8A", "#7CE0B8"], 170), _rng4.uniform(9, 24, 170)))
_ = list(zip(np.arange(-40, 1180, 150.0) + _rng4.uniform(-30, 30, 9), _rng4.uniform(66, 92, 9), _rng4.uniform(0, 1, 9), _rng4.uniform(0, 6.3, 9)))
STONES = [(x, y, w, h, c) for x, y, w, h, c in zip(_rng4.uniform(0, 1, 90), _rng4.uniform(0, 1, 90), _rng4.uniform(70, 130, 90), _rng4.uniform(44, 74, 90), _rng4.choice(["#5C5A5E", "#6E6A68", "#4C4A52", "#7A736C", "#57524F"], 90))]

OTTO_WINDED = replace(OTTO, attitude="tired")
_pine_cache: dict = {}


def _curve4(x0, y0, cx, cy, x1, y1):
    p = skia.Path()
    p.moveTo(x0, y0)
    p.quadTo(cx, cy, x1, y1)
    return p


def _pine4(c, x, y, h, variant, white=SNOW, dark=PINE_004):
    if variant not in _pine_cache:
        rng = np.random.default_rng(90 + variant)
        d, s = skia.Path(), skia.Path()
        tiers = 7
        for i in range(tiers):
            k = (i + 1) / tiers
            top = -1 + i / tiers * 0.9
            w = 0.05 + 0.27 * k
            hh = 0.17 + 0.1 * k
            lean = rng.uniform(-0.012, 0.012)
            left, right = -w * rng.uniform(0.9, 1.08), w * rng.uniform(0.9, 1.08)
            edge = [(lerp(right, left, j / 6), top + hh + (0.022 if j % 2 else -0.02)) for j in range(7)]
            d.addPath(poly([(lean, top)] + edge))
            lower = [(lerp(right * 0.8, left * 0.8, j / 6), top + hh * 0.56 + (0.03 if j % 2 else -0.02)) for j in range(7)]
            s.addPath(poly([(lean, top - 0.012)] + lower))
        d.addRect(skia.Rect.MakeLTRB(-0.018, -0.1, 0.018, 0))
        _pine_cache[variant] = (d, s)
    d, s = _pine_cache[variant]
    c.save()
    c.translate(x, y)
    c.scale(h, h)
    c.drawPath(d, fill(dark))
    c.drawPath(s, fill(white))
    c.restore()


def _logs4(c, shape):
    bounds = shape.getBounds()
    c.drawPath(shape, surface("wood", 1.0))
    c.drawPath(shape, fill("#2A1508", 0.52))
    c.save()
    c.clipPath(shape, doAntiAlias=True)
    y = bounds.top()
    while y < bounds.bottom():
        c.drawLine(bounds.left(), y, bounds.right(), y, stroke("#0F0705", 6, 0.9))
        c.drawLine(bounds.left(), y + 7, bounds.right(), y + 7, stroke("#B5803F", 3, 0.3))
        y += 40
    c.restore()


def _garland4(c, x0, x1, y, u, droop=78):
    pts = []
    for i in range(int((x1 - x0) / 300)):
        a = x0 + i * 300
        for k in range(9):
            q = k / 8
            pts.append((a + q * 300, y + droop * 4 * q * (1 - q)))
    for j, (x, yy) in enumerate(pts):
        for k in range(6):
            n = (j * 7 + k * 13) % 11
            c.drawLine(x, yy, x + math.cos(k * 1.05 + j) * 38, yy + math.sin(k * 1.05 + j) * 28 + 8, stroke("#16402C" if n % 2 else "#0F2E20", 11))
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        c.drawLine(ax, ay, bx, by, stroke("#1A0C07", 3, 0.8))
        n = int(math.hypot(bx - ax, by - ay) / 34)
        for i in range(n):
            x, yy = lerp(ax, bx, i / n), lerp(ay, by, i / n) + 8
            on = 0.72 + 0.28 * math.sin(u * 3 + i * 1.3 + x * 0.02)
            c.drawCircle(x, yy, 5, fill(HOT, on))
            glow(c, (x, yy), 35, WARM, 0.5 * on)


def _fire4(c, x, y, w, h, t):
    glow(c, (x, y - h * 0.4), w * 2.2, AMBER, 0.5 + 0.12 * math.sin(t * 9))

    def tongue(px, tall, width, sway):
        p = skia.Path()
        p.moveTo(px - width, y)
        p.cubicTo(px - width * 1.3, y - tall * 0.42, px - width * 0.2 + sway * 0.5, y - tall * 0.62, px + sway, y - tall)
        p.cubicTo(px + width * 0.5 + sway * 0.4, y - tall * 0.66, px + width * 1.3, y - tall * 0.36, px + width, y)
        p.close()
        return p

    for grow, thin, col, a in ((1.0, 1.0, "#D8481C", 0.9), (0.74, 0.72, AMBER, 0.95), (0.46, 0.46, "#FFD76E", 0.95), (0.22, 0.26, "#FFF3D2", 1.0)):
        for k in range(6):
            px = x - w * 0.42 + k * w * 0.168
            tall = h * grow * (0.66 + 0.34 * math.sin(t * (7.3 + k) + k * 2.1)) * (1 - abs(k - 2.5) * 0.11)
            c.drawPath(tongue(px, tall, w * 0.11 * thin, 22 * math.sin(t * 6.1 + k * 3)), fill(col, a))
    for k in range(9):
        q = (t * 1.3 + k * 0.17) % 1.0
        c.drawCircle(x - w * 0.3 + (k * 37) % int(w * 0.6) + math.sin(q * 9 + k) * 16, y - q * h * 1.3, 4 * (1 - q) + 1, fill("#FFD76E", 1 - q))
    for dx, angle in ((-0.24, 6), (0.2, -8), (0.0, 2)):
        c.save()
        c.rotate(angle, x + dx * w, y)
        c.drawPath(rrect(x + dx * w - w * 0.28, y - 26, x + dx * w + w * 0.28, y + 24, 22), surface("wood", 0.5))
        c.drawPath(rrect(x + dx * w - w * 0.28, y - 26, x + dx * w + w * 0.28, y + 24, 22), fill("#120704", 0.55))
        c.drawPath(rrect(x + dx * w - w * 0.27, y - 26, x + dx * w + w * 0.27, y - 12, 7), fill(AMBER, 0.5))
        c.restore()


def _wall_clock4(c, cx, cy, r, seconds, hour=11.97, minute=59.0):
    disc = skia.Path()
    disc.addCircle(cx, cy, r)
    soft_shadow(c, disc, r * 0.03, r * 0.05, r * 0.06, 0.65)
    c.drawPath(disc, linear((cx - r, cy - r), (cx + r, cy + r), [(0, BRASS_LT, 1), (0.5, BRASS, 1), (1, "#6E4A18", 1)]))
    c.drawCircle(cx, cy, r * 0.91, fill("#EFE6D2"))
    c.drawCircle(cx, cy, r * 0.91, stroke("#5A3C14", r * 0.012))
    numerals = ("XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI")
    f = font("serif", r * 0.17)
    f.setEmbolden(True)
    for i, n in enumerate(numerals):
        a = i * math.tau / 12 - math.pi / 2
        text(c, n, cx + math.cos(a) * r * 0.72, cy + math.sin(a) * r * 0.72 + r * 0.06, f, fill("#20180E"), align="center")
    for i in range(60):
        a = i * math.tau / 60
        long_ = i % 5 == 0
        c.drawLine(cx + math.cos(a) * r * (0.81 if long_ else 0.84), cy + math.sin(a) * r * (0.81 if long_ else 0.84), cx + math.cos(a) * r * 0.88, cy + math.sin(a) * r * 0.88,
                   stroke("#20180E", r * (0.012 if long_ else 0.005)))
    text(c, "PINECREST", cx, cy + r * 0.3, font("type", r * 0.08), fill("#20180E", 0.7), align="center", tracking=r * 0.012)

    def hand(angle, length, width, colour, tail=0.14):
        a = angle - math.pi / 2
        c.drawLine(cx - math.cos(a) * r * tail, cy - math.sin(a) * r * tail, cx + math.cos(a) * r * length, cy + math.sin(a) * r * length, stroke(colour, r * width))

    hand(hour / 12 * math.tau, 0.48, 0.03, "#14100A")
    hand(minute / 60 * math.tau, 0.72, 0.02, "#14100A")
    hand(seconds / 60 * math.tau, 0.8, 0.008, RED_004, 0.2)
    c.drawCircle(cx, cy, r * 0.03, fill(BRASS_LT))
    c.drawCircle(cx, cy, r * 0.03, stroke("#14100A", r * 0.006))
    c.drawOval(skia.Rect.MakeLTRB(cx - r * 0.74, cy - r * 0.78, cx + r * 0.1, cy - r * 0.2), fill("#FFFFFF", 0.06))


def _mini_aurora(c, x, y, s, t):
    for i in range(17):
        p = i / 16 * 2 - 1
        px, py = x + 62 * s * p, y + 118 * s * (1 - abs(p) ** 1.8)
        c.drawCircle(px, py, (5 + 3 * (1 - abs(p))) * s, fill("#F2F8FF"))
        if math.sin(t * 7 + i * 2.3) > 0.7:
            glow(c, (px, py), 42 * s, "#FFFFFF", 0.8)
    c.drawPath(poly([(x, y + 126 * s), (x + 14 * s, y + 156 * s), (x, y + 186 * s), (x - 14 * s, y + 156 * s)]), fill("#FFFFFF"))
    glow(c, (x, y + 150 * s), 80 * s, ICE, 0.7)


def _case_on_plinth(c, x, floor, full, t=0.4):
    plinth = rrect(x - 150, floor - 520, x + 150, floor, 6)
    c.drawPath(plinth, surface("wood", 0.8))
    c.drawPath(plinth, fill("#1A0A06", 0.5))
    c.drawPath(plinth, stroke(BRASS, 4, 0.7))
    c.drawPath(rrect(x - 96, floor - 300, x + 96, floor - 236, 4), linear((0, floor - 300), (0, floor - 236), [(0, BRASS_LT, 1), (1, BRASS, 1)]))
    text(c, "THE AURORA", x, floor - 258, font("type", 26), fill("#20180E"), align="center", tracking=2)
    pane = skia.Rect.MakeLTRB(x - 170, floor - 960, x + 170, floor - 520)
    c.drawRect(pane, linear((0, pane.top()), (0, pane.bottom()), [(0, "#26315E", 1), (1, VELVET, 1)]))
    c.drawPath(poly([(x - 96, floor - 520), (x - 60, floor - 830), (x + 60, floor - 830), (x + 96, floor - 520)]), fill("#0C1330"))
    if full:
        _mini_aurora(c, x, floor - 800, 1.2, t)
    else:
        c.drawPath(_curve4(x - 74, floor - 800, x, floor - 650, x + 74, floor - 800), stroke("#05081A", 9))
    glow(c, (x, floor - 900), 330, ICE, 0.3)
    c.drawRect(pane, stroke(BRASS, 9))
    c.drawPath(rrect(x - 186, floor - 990, x + 186, floor - 952, 6), linear((0, floor - 990), (0, floor - 952), [(0, BRASS_LT, 1), (1, "#7A5A24", 1)]))
    if full:
        c.drawPath(poly([(x - 150, floor - 960), (x - 60, floor - 960), (x - 160, floor - 520), (x - 170, floor - 520)]), fill("#FFFFFF", 0.09))
        c.drawCircle(x + 150, floor - 740, 12, fill(BRASS))
        c.drawCircle(x + 150, floor - 740, 12, stroke("#3A2510", 4))
    else:
        door = poly([(x + 170, floor - 960), (x + 330, floor - 900), (x + 330, floor - 580), (x + 170, floor - 520)])
        c.drawPath(door, fill("#BFD8FF", 0.16))
        c.drawPath(door, stroke(BRASS, 9))
        c.drawPath(poly([(x + 200, floor - 930), (x + 240, floor - 916), (x + 220, floor - 560), (x + 190, floor - 550)]), fill("#FFFFFF", 0.14))
        c.drawCircle(x + 316, floor - 740, 12, fill(BRASS))
        c.drawCircle(x + 316, floor - 740, 12, stroke("#3A2510", 4))


def _lounge4(c, clock_hms, otto, full, t=0.4):
    c.drawRect(BIG_004, fill("#120804"))
    wall = box(-500, -400, 4400, FLOOR_004)
    _logs4(c, wall)
    c.drawPath(wall, linear((0, -100), (0, FLOOR_004), [(0, "#180C06", 0.72), (0.5, "#4A2410", 0.05), (1, "#120804", 0.5)]))
    for x in (540, 1480, 2400, 3380):
        glow(c, (x, 780), 720, WARM, 0.24)
    for x in range(-300, 4400, 760):
        c.drawPath(rrect(x, -40, x + 92, FLOOR_004, 6), surface("wood", 0.7))
        c.drawPath(rrect(x, -40, x + 92, FLOOR_004, 6), fill("#150A05", 0.68))
    c.drawRect(skia.Rect.MakeLTRB(-500, -400, 4400, 170), fill("#120804"))
    c.drawRect(skia.Rect.MakeLTRB(-500, 160, 4400, 182), fill("#3A2214"))
    _garland4(c, -300, 4400, 210, t)
    for i, ch in enumerate("HAPPY NEW YEAR"):
        x = 1120 + i * 56
        drop = 28 * math.sin(i / 13 * math.pi)
        if ch == " ":
            continue
        c.drawPath(poly([(x - 25, 386 + drop), (x + 25, 386 + drop), (x, 470 + drop)]), fill(ICE if i % 2 else SNOW))
        text(c, ch, x, 428 + drop, font("display", 34), fill("#14204A"), align="center")

    # Moon window
    r = skia.Rect.MakeLTRB(860, 520, 1180, 1120)
    c.drawRect(r, linear((0, 520), (0, 1120), [(0, "#0B1A44", 1), (0.7, "#2B4A8A", 1), (1, "#A8BEE0", 1)]))
    c.save()
    c.clipRect(r)
    for x, h in ((890, 270), (980, 340), (1120, 300)):
        _pine4(c, x, 1110, h, int(x) % 5, white="#CFDDF2")
    c.drawCircle(1090, 630, 34, fill("#F3F7FF"))
    glow(c, (1090, 630), 150, ICE, 0.4)
    glow(c, (860, 520), 220, "#DCEEFF", 0.34, blend=skia.BlendMode.kSrcOver)
    glow(c, (1180, 1120), 200, "#DCEEFF", 0.34, blend=skia.BlendMode.kSrcOver)
    c.restore()
    c.drawLine(1020, 520, 1020, 1120, stroke("#23110A", 14))
    c.drawLine(860, 820, 1180, 820, stroke("#23110A", 11))
    c.drawRect(r, stroke("#1A0C07", 20))

    # Skis
    for angle in (-16, 16):
        c.save()
        c.rotate(angle, 1960, 800)
        c.drawPath(rrect(1941, 390, 1979, 1120, 19), linear((1941, 0), (1979, 0), [(0, "#7A2424", 1), (1, "#C24A3A", 1)]))
        c.drawPath(rrect(1941, 390, 1979, 1120, 19), stroke("#1A0C07", 5))
        c.drawRect(skia.Rect.MakeLTRB(1936, 790, 1984, 828), fill("#1A1A20"))
        c.restore()

    ground = box(-500, FLOOR_004, 4400, 2800)
    c.drawPath(ground, surface("wood", 1.5))
    c.drawPath(ground, linear((0, FLOOR_004), (0, 2400), [(0, "#1A0C06", 0.45), (1, "#050303", 0.85)]))
    c.drawPath(rrect(1180, FLOOR_004 + 40, 2000, FLOOR_004 + 240, 12), fill("#5A1F2B", 0.9))
    c.drawPath(rrect(1200, FLOOR_004 + 52, 1980, FLOOR_004 + 228, 8), stroke(BRASS, 4, 0.6))
    _case_on_plinth(c, 540, FLOOR_004 + 30, full, t)

    # Greta at the microphone stand (real character!)
    c.drawPath(rrect(1270, FLOOR_004 - 24, 1730, FLOOR_004 + 60, 8), surface("wood", 0.8))
    c.drawPath(rrect(1270, FLOOR_004 - 24, 1730, FLOOR_004 + 60, 8), fill("#150A05", 0.3))
    cast_member(c, GRETA, (1480, FLOOR_004 - 12), 1.25)
    c.drawLine(1660, FLOOR_004 - 16, 1660, 1010, stroke("#14141C", 13))
    c.drawLine(1660, 1010, 1572, 960, stroke("#14141C", 10))
    c.drawPath(rrect(1540, 910, 1600, 980, 26), linear((1540, 0), (1600, 0), [(0, STEEL_004, 1), (1, "#5A5E6A", 1)]))

    # Sir Reginald at the champagne table (real character!)
    cast_member(c, REGINALD, (2400, FLOOR_004 + 10), 1.25)
    table = rrect(2570, 1210, 2850, 1236, 10)
    c.drawLine(2710, 1236, 2710, FLOOR_004 + 10, stroke("#1E0F08", 22))
    c.drawPath(table, fill("#E6DCC6"))
    c.drawPath(table, stroke("#1E0F08", 4))
    c.drawPath(rrect(2590, 1236, 2830, 1300, 12), fill("#D9CCB2"))
    c.drawPath(rrect(2660, 1080, 2760, 1210, 12), linear((2660, 0), (2760, 0), [(0, "#D4D8E1", 1), (0.5, "#878C9A", 1), (1, "#C4C8D1", 1)]))
    c.drawPath(rrect(2690, 930, 2732, 1100, 12), fill(GREEN_GLASS))

    # Stone chimney, fire, station clock and Otto's armchair
    c.drawPath(box(3120, 180, 3880, FLOOR_004), fill("#3A3638"))
    cw, ch_h = 760, FLOOR_004 - 180
    for sx, sy, sw, sh, col in STONES:
        px, py = 3120 + sx * (cw - 60), 180 + sy * (ch_h - 40)
        c.drawPath(rrect(px, py, px + sw, py + sh, 12), fill(col))
        c.drawPath(rrect(px, py, px + sw, py + sh, 12), stroke("#1C1A20", 4, 0.7))
        c.drawLine(px + 10, py + 6, px + sw - 12, py + 6, stroke("#FFFFFF", 3, 0.09))
    opening = rrect(3280, 1080, 3730, FLOOR_004, 24)
    c.drawPath(opening, fill("#0A0504"))
    _fire4(c, 3505, FLOOR_004 - 50, 330, 300, t)
    mantel = rrect(3180, 1020, 3830, 1082, 8)
    c.drawPath(mantel, surface("wood", 0.8))
    c.drawPath(mantel, fill("#120804", 0.35))
    c.drawPath(mantel, stroke("#120804", 5))
    hour, minute, seconds = clock_hms
    _wall_clock4(c, 3505, 880, 132, seconds, hour=hour, minute=minute)

    ax, afloor = 2990, FLOOR_004 + 20
    aback = rrect(ax - 190, afloor - 660, ax + 190, afloor - 40, 70)
    c.drawPath(aback, linear((ax - 190, 0), (ax + 190, 0), [(0, "#3A1A14", 1), (0.6, "#6E2F22", 1), (1, "#451E17", 1)]))
    weave(c, aback, "linen", 1.3)
    for i in range(3):
        for j in range(4):
            c.drawCircle(ax - 100 + i * 100, afloor - 560 + j * 130, 8, fill("#1E0C08", 0.8))
    if otto != "gone":
        cast_member(c, OTTO_WINDED if otto == "back" else OTTO, (2990, FLOOR_004 - 40), 1.2)
    aseat = rrect(ax - 200, afloor - 230, ax + 200, afloor - 20, 34)
    c.drawPath(aseat, linear((0, afloor - 230), (0, afloor - 20), [(0, "#7A382A", 1), (1, "#3A1A14", 1)]))
    for side in (-1, 1):
        arm = rrect(ax + side * 214 - 62, afloor - 330, ax + side * 214 + 62, afloor - 10, 46)
        c.drawPath(arm, linear((ax + side * 214 - 62, 0), (ax + side * 214 + 62, 0), [(0, "#55261C", 1), (1, "#88412F", 1)]))
        c.drawPath(arm, stroke("#1E0C08", 5, 0.8))
    c.drawPath(aseat, stroke("#1E0C08", 5, 0.8))

    if otto != "gone":
        cx, cf = 3220, FLOOR_004 - 300
        c.drawLine(cx + 70, cf + 10, cx, cf - 330, stroke("#1A0C07", 22))
        c.drawLine(cx + 70, cf + 10, cx, cf - 330, stroke("#7A4A28", 14))
        c.drawPath(_curve4(cx, cf - 330, cx - 30, cf - 400, cx - 74, cf - 352), stroke("#1A0C07", 22))
        c.drawPath(_curve4(cx, cf - 330, cx - 30, cf - 400, cx - 74, cf - 352), stroke("#7A4A28", 14))
        c.drawCircle(cx + 70, cf + 10, 12, fill("#14141C"))
    if otto == "back":
        for dx in (-44, 44):
            c.drawLine(ax + dx, afloor - 60, ax + dx * 1.2, afloor + 34, stroke(INK, 11))
            slipper = rrect(ax + dx * 1.2 - 54, afloor + 20, ax + dx * 1.2 + 54, afloor + 66, 22)
            c.drawPath(slipper, fill("#8A2A2A"))
            c.save()
            c.clipPath(slipper, doAntiAlias=True)
            for k in range(-60, 70, 22):
                c.drawLine(ax + dx * 1.2 + k, afloor + 20, ax + dx * 1.2 + k, afloor + 66, stroke("#1A3A2A", 5))
            c.restore()
            c.drawPath(slipper, stroke(INK, 5))
            for sx, sy, rr in ((-30, 18, 15), (-4, 12, 19), (24, 18, 14), (40, 30, 10)):
                c.drawCircle(ax + dx * 1.2 + sx, afloor + sy, rr, fill("#F2F7FF"))
                c.drawCircle(ax + dx * 1.2 + sx, afloor + sy, rr, stroke(SNOW_DK, 2.5))
        puddle = skia.Path()
        puddle.addOval(skia.Rect.MakeLTRB(ax - 150, afloor + 56, ax + 150, afloor + 96))
        c.drawPath(puddle, fill("#BFD8FF", 0.3))
        bx, by = 2990, FLOOR_004 - 500
        for dx, dy, ss in ((-150, -40, 1.0), (-180, 20, 0.8), (150, -30, 0.9)):
            drop = skia.Path()
            drop.moveTo(bx + dx, by + dy - 26 * ss)
            drop.quadTo(bx + dx + 16 * ss, by + dy, bx + dx, by + dy + 12 * ss)
            drop.quadTo(bx + dx - 16 * ss, by + dy, bx + dx, by + dy - 26 * ss)
            c.drawPath(drop, fill(SWEAT))
            c.drawPath(drop, stroke(INK, 4))
        for k, rr in enumerate((26, 34, 22)):
            c.drawCircle(bx + 210 + k * 46, by + 90 - k * 18, rr, fill("#FFFFFF", 0.45))
    glow(c, (3240, 1300), 620, AMBER, 0.26)

    # Foreground
    c.saveLayer(None, skia.Paint(ImageFilter=skia.ImageFilters.Blur(10, 10)))
    top = rrect(1240, 1900, 2240, 1960, 14)
    c.drawPath(top, surface("wood", 0.8))
    c.drawPath(top, fill("#120804", 0.4))
    for x in (1320, 2160):
        c.drawPath(box(x, 1960, x + 40, 2200), fill("#1E0F08"))
    for x, h in ((1400, 180), (1520, 200), (1700, 170), (1880, 190), (2040, 180)):
        c.drawLine(x, 1900, x, 1900 - h * 0.5, stroke("#DCE6F4", 6, 0.7))
        c.drawPath(rrect(x - 26, 1900 - h, x + 26, 1900 - h * 0.5, 18), fill("#F2D38E", 0.55))
        c.drawPath(rrect(x - 26, 1900 - h, x + 26, 1900 - h * 0.5, 18), stroke("#DCE6F4", 4, 0.8))
    c.drawPath(poly([(1600, 1890), (1660, 1760), (1720, 1890)]), fill("#C23A3A"))
    for x, rr in ((180, 230), (720, 260), (2780, 250), (3420, 240)):
        c.drawCircle(x, 2420, rr, fill("#0B0604"))
        c.drawPath(rrect(x - rr * 1.7, 2560, x + rr * 1.7, 3000, rr), fill("#0B0604"))
        c.drawCircle(x - rr * 0.3, 2340, rr * 0.5, fill(WARM, 0.08))
    c.restore()


def _through_phone(c, draw):
    c.save()
    c.scale(VIEW_SCALE, VIEW_SCALE)
    c.translate(-VIEW_X, -VIEW_Y)
    draw(c)
    c.restore()


def paint_c004_countdown(c):
    _through_phone(c, lambda lc: _lounge4(lc, (11.97, 58.0, 4), "seated", True, 0.4))


def paint_c004_video1(c):
    _through_phone(c, lambda lc: _lounge4(lc, (11.98, 58.67, 40), "seated", True, 1.1))


def paint_c004_video2(c):
    _through_phone(c, lambda lc: _lounge4(lc, (11.999, 59.9, 55), "gone", True, 2.3))


def paint_c004_video4(c):
    _through_phone(c, lambda lc: _lounge4(lc, (0.04, 2.17, 10), "back", False, 3.7))


# ===========================================================================
# Catalog & Parallel Renderer (2400x1800 + 4800x3600 HD)
# ===========================================================================

PHOTOS = {
    "case001-linkedin": (paint_c001_linkedin, PHOTO_LOOK, 1.08),
    "case001-lobby": (paint_c001_lobby, CCTV_LOOK, 1.04),
    "case002-corridor": (paint_c002_corridor, PHOTO_LOOK, 1.08),
    "case002-carpark": (paint_c002_carpark, CCTV_LOOK, 1.08),
    "case003-pass-2": (paint_c003_pass2, CCTV_LOOK, 1.12),
    "case003-table9": (paint_c003_table9, WARM_LOOK, 1.1),
    "case004-countdown": (paint_c004_countdown, PHONE_LOOK, 1.08),
    "case004-video-1": (paint_c004_video1, PHONE_LOOK, 1.08),
    "case004-video-2": (paint_c004_video2, PHONE_LOOK, 1.08),
    "case004-video-4": (paint_c004_video4, PHONE_LOOK, 1.08),
}

AREAS = {
    "case001-linkedin": {"halo": (9, 30, 15, 12), "clock": (66, 5, 11, 15), "laptop": (44, 51, 20, 30), "rena": (64, 28, 15, 37), "coat": (86, 49, 14, 26)},
    "case001-lobby": {"rena": (32, 36, 16, 30), "bag": (33, 66, 13, 15), "lanyard": (47, 71, 8, 13)},
    "case002-corridor": {"keypad": (73, 28, 11, 24), "vince": (22, 68, 26, 28)},
    "case002-carpark": {"vince": (17, 44, 22, 42), "envelope": (43, 49, 10, 10), "boot": (53, 31, 33, 33)},
    "case003-pass-2": {"olu": (34, 26, 56, 28)},
    "case003-table9": {"bracelet": (57, 56, 16, 12), "plate": (9, 65, 33, 18)},
    "case004-countdown": {"clock": (84, 26, 13, 16), "case": (0, 12, 13, 48), "greta": (27, 24, 15, 37)},
    "case004-video-1": {"seated": (67, 30, 16, 34)},
    "case004-video-2": {"greta": (27, 24, 15, 37), "chair": (67, 38, 19, 26)},
    "case004-video-4": {"empty-case": (0, 12, 19, 48), "back": (65, 24, 22, 46)},
}


def render_photo(paint, look, exposure, scale: float) -> Image.Image:
    size = round(W * scale), round(H * scale)
    surf = skia.Surface(*size)
    c = surf.getCanvas()
    c.clear(skia.ColorBLACK)
    c.scale(scale, scale)
    paint(c)
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    done = finish(rgba[..., :3].astype(np.float32) / 255.0, 1, look, exposure=exposure)
    return Image.fromarray((done * 255).astype(np.uint8))


def check_sheet(name: str, img: Image.Image) -> None:
    from PIL import ImageDraw

    areas = AREAS[name]
    pw, ph = 360, 270
    rows = (len(areas) + 4) // 3
    sheet = Image.new("RGB", (pw * 3 + 32, (ph + 8) * rows + 8), "#0b0d1a")
    sheet.paste(img.resize((pw, ph), Image.LANCZOS), (8, 8))
    marked = img.resize((pw, ph), Image.LANCZOS)
    draw = ImageDraw.Draw(marked)
    for x, y, w, h in areas.values():
        draw.rectangle([x * pw / 100, y * ph / 100, (x + w) * pw / 100, (y + h) * ph / 100], outline="#ff3b3b", width=2)
    sheet.paste(marked, (pw + 16, 8))
    for i, (x, y, w, h) in enumerate(areas.values(), start=2):
        cx, cy = (x + w / 2) / 100 * img.width, (y + h / 2) / 100 * img.height
        half_w = max(w * 0.62 / 100 * img.width, h * 0.62 / 100 * img.height * 4 / 3)
        half_h = half_w * 3 / 4
        cx = min(max(cx, half_w), img.width - half_w)
        cy = min(max(cy, half_h), img.height - half_h)
        crop = img.crop((round(cx - half_w), round(cy - half_h), round(cx + half_w), round(cy + half_h))).resize((pw, ph), Image.LANCZOS)
        sheet.paste(crop, (8 + (i % 3) * (pw + 8), 8 + (i // 3) * (ph + 8)))
    sheet.save(OUT / f"{name}-check.png")


def _worker(args: tuple[str, bool]) -> str:
    name, check = args
    paint, look, exposure = PHOTOS[name]
    std = render_photo(paint, look, exposure, 1.5)
    std.save(EVIDENCE / f"{name}.webp", quality=90, method=6)
    if check and name in AREAS:
        check_sheet(name, std)
    hd = render_photo(paint, look, exposure, 3.0)
    hd.save(EVIDENCE_HD / f"{name}.webp", quality=88, method=6)
    return f"painted {name}: {std.width}x{std.height} + hd {hd.width}x{hd.height}"


def main(check=False):
    OUT.mkdir(parents=True, exist_ok=True)
    EVIDENCE.mkdir(parents=True, exist_ok=True)
    EVIDENCE_HD.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=4) as pool:
        for line in pool.map(_worker, [(name, check) for name in PHOTOS]):
            print(line, flush=True)


if __name__ == "__main__":
    main("check" in sys.argv[1:])
