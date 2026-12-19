"""Case 001's set, laptop, self-pressing keyboard and rainy skyline (used by the opening film and evidence photos).

Ported from omc_cinema/case001.py with all drawn hands (`glove` / `hands`) removed per the no-hands rule:
Shot A shows the laptop keys depressing on their own in time with the keystrokes while the message rewrites at 9:12.
"""
from __future__ import annotations

import math

import skia
from omc_art.palette import CORAL, CREAM, INK, MUSTARD

from .film import Camera, H, W, ease_in_out, ease_out, fill, font, glow, lerp, linear, noise1, overlay, poly, radial, rrect, smooth, span, stroke, text, wide
from .kit import box, soft_shadow
from .textures import surface, weave

SCREEN = "#E8F0FF"
SCREEN_LIGHT = "#9CC7FF"
WALL_TOP, WALL_BOTTOM = "#0E1126", "#191D3D"
OUTLINE = 10

ORIGINAL = "Leaving HALO in Cabinet B, locked. Night all"
FORGED = "Taking HALO home tonight"


# ---------------------------------------------------------------------------
# The set

def campus_view(c, t):
    """Far layer: the campus at night through the rain, mostly glow and silhouettes."""
    c.drawRect(skia.Rect.MakeLTRB(-300, -300, 1400, 1500), linear((0, 100), (0, 1150), [(0, "#070A1F", 1), (0.7, "#1A1F4A", 1), (1, "#3A2C4E", 1)]))
    for row, (base, tone, seed) in enumerate(((930, "#0D1030", 3), (1010, "#090B22", 7))):
        x = -260
        k = seed
        while x < 1300:
            k = (k * 1103515245 + 12345) & 0x7FFFFFFF
            w = 90 + k % 120
            h = 160 + (k >> 8) % 260 - row * 60
            c.drawRect(skia.Rect.MakeLTRB(x, base - h, x + w, base + 600), fill(tone))
            for wy in range(int(base - h + 24), base - 20, 34):
                for wx in range(int(x + 14), int(x + w - 14), 26):
                    k = (k * 1103515245 + 12345) & 0x7FFFFFFF
                    if k % 7 == 0:
                        c.drawRect(skia.Rect.MakeXYWH(wx, wy, 12, 16), fill(MUSTARD if k % 3 else "#7FD3CB", 0.75))
            x += w + 18
    for i, (bx, by, r) in enumerate(((140, 990, 46), (420, 1010, 34), (760, 985, 52), (980, 1015, 30))):
        flick = 0.85 + 0.15 * noise1(t * 3, i)
        glow(c, (bx, by), r * 2.2, MUSTARD, 0.35 * flick, blend=skia.BlendMode.kSrcOver)
        c.drawCircle(bx, by, r * 0.5, fill("#FFE2A0", 0.9))


def rain_streaks(c, t):
    """Rain falling past the window: long thin streaks, fast."""
    paint = stroke("#A9BCFF", 2.2, 0.22)
    for i in range(140):
        x0 = (i * 97.3) % 1400 - 200
        speed = 1900 + (i * 37) % 900
        y0 = ((i * 151.7) + t * speed) % 1500 - 300
        c.drawLine(x0, y0, x0 - 22, y0 + 90, paint)


WINDOW = skia.Rect.MakeLTRB(110, 250, 690, 1010)


def wall(c, t, clock_time=(12, 41), cabinet_open=False):
    """The back wall: window (with the campus showing through), Cabinet B, the clock at 9:mm:ss."""
    outer = skia.Path()
    outer.addRect(skia.Rect.MakeLTRB(-1900, -500, 3000, 2500) if wide() else skia.Rect.MakeLTRB(-500, -500, 1600, 2500))
    hole = skia.Path()
    hole.addRect(WINDOW)
    shape = skia.Op(outer, hole, skia.PathOp.kDifference_PathOp)
    c.drawPath(shape, linear((0, 0), (0, 1700), [(0, WALL_TOP, 1), (1, WALL_BOTTOM, 1)]))
    weave(c, shape, "paper", 2.2)

    c.save()
    c.clipRect(WINDOW)
    for i in range(46):
        x = WINDOW.left() + (i * 73.1) % WINDOW.width()
        y = WINDOW.top() + ((i * 211.3) + t * (12 + (i % 5) * 9)) % WINDOW.height()
        r = 3 + (i % 4) * 2
        c.drawCircle(x, y, r, fill("#C9D6FF", 0.18))
        c.drawCircle(x - r * 0.3, y - r * 0.3, r * 0.35, fill("#FFFFFF", 0.45))
    c.restore()

    frame = "#232852"
    for r_ in (skia.Rect.MakeLTRB(WINDOW.left() - 26, WINDOW.top() - 26, WINDOW.right() + 26, WINDOW.top()),
               skia.Rect.MakeLTRB(WINDOW.left() - 26, WINDOW.bottom(), WINDOW.right() + 26, WINDOW.bottom() + 34),
               skia.Rect.MakeLTRB(WINDOW.left() - 26, WINDOW.top(), WINDOW.left(), WINDOW.bottom()),
               skia.Rect.MakeLTRB(WINDOW.right(), WINDOW.top(), WINDOW.right() + 26, WINDOW.bottom()),
               skia.Rect.MakeLTRB(WINDOW.centerX() - 9, WINDOW.top(), WINDOW.centerX() + 9, WINDOW.bottom()),
               skia.Rect.MakeLTRB(WINDOW.left(), WINDOW.centerY() - 9, WINDOW.right(), WINDOW.centerY() + 9)):
        c.drawRect(r_, fill(frame))
    c.drawRect(WINDOW.makeOutset(26, 26), stroke(INK, OUTLINE))
    c.drawRect(WINDOW, stroke(INK, OUTLINE * 0.7))

    clock(c, t, 850, 420, 118, *clock_time)
    plaque(c, 850, 620)
    demo_poster(c)
    if wide():
        side_shelves(c)
    cabinet(c, t, cabinet_open)


def side_shelves(c):
    """Wide frames see more of the wall: racks of labelled parts bins either side, and the lab's door."""
    for x0, x1, seed in ((-1240, -330, 5), (1700, 2500, 11)):
        for row, y in enumerate((520, 800, 1080, 1360)):
            c.drawRect(skia.Rect.MakeLTRB(x0, y, x1, y + 18), surface("steel", 0.8))
            c.drawRect(skia.Rect.MakeLTRB(x0, y, x1, y + 18), fill("#14183A", 0.55))
            x, k = x0 + 20, seed + row * 7
            while x < x1 - 120:
                k = (k * 1103515245 + 12345) & 0x7FFFFFFF
                w, h = 110 + k % 90, 110 + (k >> 8) % 110
                bin_ = rrect(x, y - h, x + w, y, 8)
                c.drawPath(bin_, fill(("#2A3156", "#343C68", "#232A4C", "#3A3358")[k % 4]))
                c.drawPath(bin_, stroke(INK, 6))
                c.drawRect(skia.Rect.MakeXYWH(x + 16, y - h + 20, w - 32, 30), fill(CREAM, 0.55))
                x += w + 22
        for x in (x0, x1):
            c.drawRect(skia.Rect.MakeLTRB(x - 9, 360, x + 9, 1500), fill("#1B2040"))
    door = rrect(1150, 560, 1560, 1500, 6)
    c.drawPath(door, fill("#1F2547"))
    c.drawPath(door, stroke(INK, OUTLINE))
    c.drawPath(rrect(1420, 660, 1500, 1000, 6), fill("#0B0E22"))
    c.drawPath(rrect(1420, 660, 1500, 1000, 6), stroke(INK, 6))
    c.drawPath(rrect(1190, 1040, 1212, 1130, 8), fill("#8D9AB8"))


def demo_poster(c):
    sheet = box(740, 720, 1010, 1010)
    soft_shadow(c, sheet, 6, 10, 8, 0.5)
    c.drawPath(sheet, fill("#D9CDB6"))
    weave(c, sheet, "paper", 1.1)
    text(c, "HALO", 875, 800, font("display", 62), fill(INK), align="center", tracking=4)
    for x in (830, 920):
        c.drawCircle(x, 860, 36, stroke(INK, 7))
    c.drawLine(866, 856, 884, 856, stroke(INK, 7))
    text(c, "INVESTOR DEMO", 875, 940, font("type", 26), fill(INK, 0.85), align="center")
    text(c, "TOMORROW 9 AM", 875, 976, font("type", 26), fill("#B23A3A"), align="center")
    c.drawCircle(875, 734, 7, fill(CORAL))


def clock(c, t, x, y, r, minute=12, second0=41):
    """The wall clock at 9:<minute>. The second hand ticks on every whole second."""
    c.drawCircle(x, y + 10, r + 8, fill("#000000", 0.35))
    c.drawCircle(x, y, r, fill(CREAM))
    c.drawCircle(x, y, r, stroke(INK, OUTLINE))
    for i in range(60):
        a = math.radians(i * 6)
        long_ = i % 5 == 0
        r0 = r - (26 if long_ else 14)
        c.drawLine(x + math.sin(a) * r0, y - math.cos(a) * r0, x + math.sin(a) * (r - 10), y - math.cos(a) * (r - 10),
                   stroke(INK, 7 if long_ else 3))

    def hand(angle_deg, length, width, colour):
        a = math.radians(angle_deg)
        c.drawLine(x - math.sin(a) * 16, y + math.cos(a) * 16, x + math.sin(a) * length, y - math.cos(a) * length, stroke(colour, width))

    seconds_ = second0 + math.floor(t)
    tick = ease_out(span(t - math.floor(t), 0, 0.12), 4)
    sec_angle = (seconds_ - 1 + tick) * 6
    hand((9 + minute / 60) * 30, r * 0.5, 13, INK)
    hand((minute + seconds_ / 60) * 6, r * 0.75, 9, INK)
    hand(sec_angle, r * 0.84, 4, CORAL)
    c.drawCircle(x, y, 9, fill(CORAL))


def plaque(c, x, y):
    c.drawPath(rrect(x - 110, y - 34, x + 110, y + 34, 10), fill("#2C3266"))
    c.drawPath(rrect(x - 110, y - 34, x + 110, y + 34, 10), stroke(INK, 6))
    text(c, "LAB 4", x, y + 15, font("display", 42), fill(CREAM, 0.85), align="center", tracking=6)


def cabinet(c, t, open_=False):
    if open_:
        return open_cabinet(c, t)
    body = rrect(40, 1040, 400, 1620, 14)
    c.drawPath(body, linear((40, 0), (400, 0), [(0, "#3C4860", 1), (0.6, "#4D5B76", 1), (1, "#2A3349", 1)]))
    c.drawLine(220, 1060, 220, 1600, stroke(INK, 6))
    c.drawPath(rrect(250, 1300, 268, 1380, 8), fill("#8D9AB8"))
    c.drawPath(rrect(100, 1090, 190, 1160, 8), fill(CREAM, 0.9))
    text(c, "B", 145, 1146, font("display", 56), fill(INK), align="center")
    c.drawPath(body, stroke(INK, OUTLINE))


def open_cabinet(c, t):
    body = rrect(40, 1040, 400, 1620, 14)
    c.drawPath(body, surface("steel", 1.0))
    c.drawPath(body, fill("#10162E", 0.4))
    interior = rrect(64, 1064, 376, 1596, 8)
    c.drawPath(interior, fill("#0A0C1A"))
    c.drawRect(skia.Rect.MakeLTRB(64, 1330, 376, 1350), surface("steel", 0.7))
    cradle = rrect(96, 1240, 344, 1332, 18)
    c.drawPath(cradle, fill("#2F3450"))
    weave(c, cradle, "linen", 0.8)
    c.drawPath(cradle, stroke(INK, 5))
    for x in (168, 272):
        c.drawCircle(x, 1286, 38, fill("#0F1224"))
        c.drawCircle(x, 1286, 38, stroke("#474D70", 4))
    c.drawRect(skia.Rect.MakeLTRB(204, 1280, 236, 1292), fill("#0F1224"))
    c.drawLine(96, 1270, 132, 1276, stroke("#0F1224", 10))
    c.drawLine(344, 1270, 308, 1276, stroke("#0F1224", 10))
    c.drawPath(rrect(160, 1352, 280, 1386, 6), fill(CREAM, 0.9))
    text(c, "HALO", 220, 1378, font("display", 28), fill(INK), align="center", tracking=3)
    arc = skia.Path()
    arc.addOval(skia.Rect.MakeLTRB(120, 1460, 230, 1520))
    c.drawPath(arc, stroke("#3A4066", 7))
    c.drawPath(rrect(250, 1440, 350, 1530, 12), fill("#1E2240"))
    door = poly([(40, 1040), (-170, 1000), (-170, 1660), (40, 1620)])
    c.drawPath(door, surface("steel", 1.2))
    c.drawPath(door, fill("#14183A", 0.55))
    c.drawPath(door, linear((-170, 0), (40, 0), [(0, "#FFFFFF", 0.06), (1, "#000000", 0.4)]))
    c.drawPath(door, stroke(INK, OUTLINE))
    c.drawPath(rrect(-120, 1080, -40, 1146, 8), fill(CREAM, 0.85))
    text(c, "B", -80, 1132, font("display", 50), fill(INK), align="center")
    note_ = poly([(-150, 1200), (-20, 1216), (-22, 1380), (-150, 1370)])
    c.drawPath(note_, fill("#E8CF7A"))
    text(c, "NOBODY", -86, 1262, font("type", 28), fill(INK), align="center")
    text(c, "TOUCHES", -86, 1296, font("type", 28), fill(INK), align="center")
    text(c, "HALO", -86, 1330, font("type", 28), fill(INK), align="center")
    c.drawCircle(400, 1330, 16, fill("#8D9AB8"))
    c.drawPath(rrect(392, 1300, 446, 1316, 6), fill(MUSTARD))
    c.drawCircle(452, 1308, 18, stroke(MUSTARD, 8))
    c.drawPath(body, stroke(INK, OUTLINE))


def bench(c, t):
    x0, x1 = (-1900, 3000) if wide() else (-400, 1500)
    c.drawRect(skia.Rect.MakeLTRB(x0, 1530, x1, 2600), fill("#11142C"))
    top = poly([(x0, 1490), (x1, 1490), (x1, 1540), (x0, 1540)])
    c.drawPath(top, surface("steel", 0.9))
    c.drawPath(top, fill("#14183A", 0.5))
    c.drawLine(x0, 1490, x1, 1490, stroke("#5A63A8", 4, 0.8))
    scope = rrect(884, 1340, 1076, 1492, 10)
    c.drawPath(scope, fill("#262B4A"))
    c.drawPath(scope, stroke(INK, 7))
    c.drawRect(skia.Rect.MakeLTRB(900, 1356, 1012, 1440), fill("#06201E"))
    trace = skia.Path()
    for i in range(24):
        x, y = 902 + i * 4.7, 1398 + math.sin(i * 0.9 + t * 3) * 26 * math.sin(i * 0.13)
        trace.moveTo(x, y) if i == 0 else trace.lineTo(x, y)
    c.drawPath(trace, stroke("#5CE0C8", 3))
    for k in range(3):
        c.drawCircle(1044, 1372 + k * 34, 12, fill("#8D9AB8"))
    c.drawPath(rrect(420, 1472, 700, 1492, 6), fill("#2C3358"))
    c.drawLine(900, 1484, 760, 1466, stroke("#14141C", 7))
    c.drawPath(poly([(1088, 1470), (1200, 1458), (1200, 1490), (1088, 1490)]), fill("#C9C2B0", 0.4))


def chat_lines(message: str, f: skia.Font, width: float) -> list[str]:
    words, lines_, cur = message.split(" "), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if f.measureText(trial) > width and cur:
            lines_.append(cur)
            cur = w
        else:
            cur = trial
    lines_.append(cur)
    return lines_


def message_at(t):
    """The words in Priya's message at time t: the original, deleted back, then the forgery typed in."""
    if t < 0.55:
        return ORIGINAL, False
    if t < 1.35:
        keep = round(len(ORIGINAL) * (1 - ease_in_out(span(t, 0.55, 1.35))))
        return ORIGINAL[:keep], True
    if t < 1.45:
        return "", True
    typed = round(len(FORGED) * span(t, 1.45, 2.4))
    return FORGED[:typed], True


def dust(c, t, seed=0, count=60, size=3.0, alpha=0.5):
    for i in range(count):
        k = i * 7.13 + seed
        x = 300 + (k * 131.7) % 700 + 30 * math.sin(t * 0.6 + k)
        y = 1000 + (k * 97.1) % 700 - t * (8 + i % 7) + 20 * math.cos(t * 0.4 + k)
        c.drawCircle(x, y, size * (0.6 + (i % 3) * 0.3), fill("#DCE8FF", alpha * (0.4 + 0.6 * ((i * 13) % 10) / 10), blend=skia.BlendMode.kPlus))


def chyron(c, t, full="LAB 4  ·  9:12 PM"):
    shown = full[: round(len(full) * span(t, 0.25, 0.85))]
    a = smooth(span(t, 0.25, 0.4)) * (1 - smooth(span(t, 2.75, 3.0)) * 0.6)
    with overlay(c):
        x, y = (96, 124) if wide() else (72, 150)
        text(c, shown, x, y, font("type", 46), fill(CREAM, a), tracking=3)
        c.drawLine(x, y + 22, x + 380 * smooth(span(t, 0.3, 0.9)), y + 22, stroke(MUSTARD, 4, a))


# ---------------------------------------------------------------------------
# Shot A close-up: message rewritten on screen, keys depressing on their own

SCREEN_UP = skia.Rect.MakeLTRB(96, 380, 984, 1150)
DECK_TOP, DECK_BOTTOM = 1236, 2050


def bokeh(c, t, with_clock=True):
    x0, x1, boxes = (-2300, 3400, 34) if wide() else (-600, 1700, 12)
    c.drawRect(skia.Rect.MakeLTRB(x0, -600, x1, 2600), linear((0, -200), (0, 1500), [(0, "#07091A", 1), (0.6, "#10142E", 1), (1, "#0A0C1E", 1)]))
    for y in (130, 370):
        c.drawRect(skia.Rect.MakeLTRB(x0 + 300, y, x1 - 300, y + 16), fill("#2C3358"))
        for i in range(boxes):
            x, h = x0 + 400 + i * 150, 60 + (i * 37) % 70
            c.drawRect(skia.Rect.MakeLTRB(x, y - h, x + 110, y), fill("#232A4C" if i % 2 else "#323A66"))
    for x, y, col in ((230, 470, "#3FB8AF"), (640, 440, "#7FD3CB")):
        c.drawRect(skia.Rect.MakeLTRB(x - 100, y - 62, x + 100, y + 62), fill(col, 0.32))
    for i in range(30):
        x, y = (i * 173) % 1200 - 60, 90 + (i * 97) % 430
        if math.sin(t * (1 + i % 4) + i) > -0.4:
            c.drawCircle(x, y, 10, fill("#5CE0A0" if i % 3 else CORAL, 0.8, blend=skia.BlendMode.kPlus))
    lights = ((140, 210, 95, MUSTARD, 0.55), (330, 120, 60, "#7FD3CB", 0.4), (560, 250, 120, MUSTARD, 0.35), (880, 150, 80, CORAL, 0.35),
              (990, 330, 55, MUSTARD, 0.5), (40, 520, 70, "#7FD3CB", 0.3), (760, 60, 45, "#FFE2A0", 0.6), (420, 470, 40, CORAL, 0.25))
    if wide():
        lights += ((-150, 190, 90, MUSTARD, 0.75), (-360, 520, 64, "#7FD3CB", 0.6), (-520, 800, 76, CORAL, 0.5), (-640, 300, 110, MUSTARD, 0.55),
                   (-240, 900, 52, "#FFE2A0", 0.55), (-900, 620, 80, MUSTARD, 0.4), (1230, 760, 84, MUSTARD, 0.6), (1700, 520, 75, MUSTARD, 0.6),
                   (1560, 900, 66, "#7FD3CB", 0.5), (1840, 240, 95, CORAL, 0.45), (2040, 760, 60, "#FFE2A0", 0.5), (1200, 120, 50, "#7FD3CB", 0.5))
    for i, (x, y, r, colour, a) in enumerate(lights):
        flick = 0.8 + 0.2 * noise1(t * 2.3, i * 1.7)
        c.drawCircle(x, y, r, fill(colour, a * 0.55 * flick, blend=skia.BlendMode.kPlus))
        c.drawCircle(x, y, r, stroke(colour, 6, a * 0.5 * flick))
    if with_clock:
        clock(c, t, *((1390, 590) if wide() else (870, 520)), 190)
    rain_streaks(c, t)


KEY_ROWS = ("1234567890-=⌫", "QWERTYUIOP[]\\", "ASDFGHJKL;'↵ ", "ZXCVBNM,./   ", "             ")
_KEY_LOOKUP: dict[str, tuple[int, int]] = {}
for _r, _row in enumerate(KEY_ROWS[:4]):
    for _k, _ch in enumerate(_row):
        if _ch.strip():
            _KEY_LOOKUP[_ch] = (_r, _k)


def keyboard(c, t):
    """The laptop's keyboard in perspective, lit from above by the screen, keys depressing on their own."""
    def at(u, v, dy=0.0):
        top_w, bottom_w = 980, 1700
        wv = lerp(top_w, bottom_w, v)
        return W / 2 + (u - 0.5) * wv, lerp(DECK_TOP, DECK_BOTTOM, v ** 1.15 if v > 0 else v) + dy

    deck = poly([at(0, -0.06), at(1, -0.06), at(1, 1), at(0, 1)])
    c.drawPath(deck, surface("steel", 1.2))
    c.drawPath(deck, linear((0, DECK_TOP), (0, DECK_BOTTOM), [(0, "#20244A", 0.55), (1, "#0A0C1C", 0.86)]))
    rows, cols = 5, 13
    pressed = pressed_key(t)
    for r_ in range(rows):
        size = lerp(19, 34, r_ / rows)
        if r_ == 4:
            # Spacebar row: left modifiers, wide spacebar, right modifiers.
            spans = ((0, 1), (1, 2), (2, 3), (3, 10), (10, 11), (11, 12), (12, 13))
        else:
            spans = tuple((k, k + 1) for k in range(cols))
        for k0, k1 in spans:
            u0, u1 = (k0 + 0.08) / cols, (k1 - 0.08) / cols
            v0, v1 = (r_ + 0.12) / rows * 0.82 + 0.04, (r_ + 0.88) / rows * 0.82 + 0.04
            is_space = r_ == 4 and k0 == 3
            down = (pressed == ("space", 0)) if is_space else (pressed == (r_, k0))
            dy = 5.5 if down else 0.0
            if down:
                well = poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)])
                c.drawPath(well, fill("#050713", 0.95))
            key = poly([at(u0, v0, dy), at(u1, v0, dy), at(u1, v1, dy), at(u0, v1, dy)])
            c.drawPath(
                key,
                linear(
                    at(0.5, v0, dy),
                    at(0.5, v1, dy),
                    [(0, "#35447C" if down else "#14172E", 1), (1, "#24305E" if down else "#0A0C1C", 1)],
                ),
            )
            c.drawLine(*at(u0, v0, dy), *at(u1, v0, dy), stroke(SCREEN_LIGHT, 3.2 if down else 2.5, 0.9 if down else (0.55 * (1 - r_ / rows) + 0.15)))
            if down:
                cx, cy = at((u0 + u1) / 2, (v0 + v1) / 2, dy)
                glow(c, (cx, cy), 84 if is_space else 52, SCREEN_LIGHT, 0.24)
            if not is_space and k1 - k0 == 1:
                ch = KEY_ROWS[r_][k0]
                if ch not in (" ", "⌫", "↵"):
                    x, y = at((u0 + u1) / 2, (v0 + v1) / 2, dy)
                    text(c, ch, x, y + size * 0.36, font("body", size), fill("#EEF4FF" if down else "#AEB8E0", 0.95 if down else 0.6), align="center")
                elif ch in ("⌫", "↵"):
                    x, y = at((u0 + u1) / 2, (v0 + v1) / 2, dy)
                    label = "DEL" if ch == "⌫" else "RET"
                    text(c, label, x, y + size * 0.3, font("body", size * 0.68), fill(CORAL if (down and ch == "⌫") else ("#EEF4FF" if down else "#AEB8E0"), 0.95 if down else 0.58), align="center")
    pad = poly([at(0.36, 0.885), at(0.64, 0.885), at(0.65, 0.99), at(0.35, 0.99)])
    c.drawPath(pad, fill("#1A1F3C", 0.8))
    c.drawPath(pad, stroke("#5A63A8", 2.5, 0.5))
    c.drawLine(*at(0, -0.06), *at(1, -0.06), stroke("#5A63A8", 5, 0.9))


DELETE_TIMES = [0.55 + 0.8 * i / len(ORIGINAL) for i in range(len(ORIGINAL))]
FORGED_TIMES = [(1.45 + 0.95 * i / len(FORGED), ch) for i, ch in enumerate(FORGED)]


def pressed_key(t):
    """Which key is depressing on its own right now: DEL while erasing, actual keys while forging, RET on commit."""
    for at_ in DELETE_TIMES:
        if at_ <= t < at_ + 0.05:
            return (0, 12)
    for at_, ch in FORGED_TIMES:
        if at_ <= t < at_ + 0.055:
            if ch == " ":
                return ("space", 0)
            return _KEY_LOOKUP.get(ch.upper(), (1, 5))
    if 2.43 <= t < 2.53:
        return (2, 11)  # Enter/Return commits the edit!
    return None


def big_screen(c, t):
    """The lab chat, filling the frame: big enough to read on a phone."""
    s = SCREEN_UP
    lid = rrect(s.left() - 34, s.top() - 34, s.right() + 34, s.bottom() + 70, 30)
    c.drawPath(lid, surface("steel", 0.9))
    c.drawPath(lid, fill("#14183A", 0.62))
    c.drawPath(lid, stroke(INK, 12))
    c.drawCircle(s.centerX(), s.top() - 17, 6, fill("#05060E"))
    c.drawCircle(s.centerX(), s.top() - 17, 2, fill("#3FB8AF"))
    c.drawRect(s, linear((0, s.top()), (0, s.bottom()), [(0, "#D6E1F8", 1), (1, "#C3D0EE", 1)]))
    c.save()
    c.clipRect(s)
    c.drawRect(skia.Rect.MakeLTRB(s.left(), s.top(), s.right(), s.top() + 104), fill("#232852"))
    c.drawCircle(s.left() + 48, s.top() + 52, 14, fill("#3FB8AF"))
    text(c, "Lab 4 crew", s.left() + 80, s.top() + 66, font("display", 46), fill(CREAM))
    # Hidden clue: the status-bar clock reads 9:12 while the message is rewritten.
    text(c, "9:12", s.right() - 40, s.top() + 64, font("body", 30), fill(CREAM, 0.7), align="right")
    c.drawPath(rrect(s.right() - 164, s.top() + 42, s.right() - 110, s.top() + 66, 5), stroke(CREAM, 3, 0.65))
    c.drawRect(skia.Rect.MakeLTRB(s.right() - 160, s.top() + 46, s.right() - 146, s.top() + 62), fill(CORAL, 0.9))
    for k in range(3):
        wifi = skia.Path()
        wifi.addArc(skia.Rect.MakeLTRB(s.right() - 214 - k * 9, s.top() + 42 - k * 7, s.right() - 188 + k * 9, s.top() + 68 + k * 7), 225, 90)
        c.drawPath(wifi, stroke(CREAM, 3, 0.65))

    y = s.top() + 136
    c.drawPath(rrect(s.left() + 30, y, s.right() - 170, y + 112, 26), fill("#AEBBDD"))
    text(c, "Prof. Squires  ·  6:05 PM", s.left() + 58, y + 40, font("body", 26), fill("#3B4170"))
    bold = font("body", 38)
    bold.setEmbolden(True)
    text(c, "NOBODY touches HALO.", s.left() + 58, y + 88, bold, fill(INK))

    words, editing = message_at(t)
    f = font("body", 60)
    f.setEmbolden(True)
    rows = chat_lines(words, f, s.width() - 150) if words else [""]
    y = s.top() + 290
    h = 92 + 70 * max(len(rows), 1)
    c.drawPath(rrect(s.left() + 30, y, s.right() - 30, y + h, 30), fill(MUSTARD))
    text(c, "Priya  ·  8:40 PM", s.left() + 62, y + 50, font("body", 30), fill(INK, 0.65))
    for i, row in enumerate(rows):
        text(c, row, s.left() + 62, y + 124 + i * 70, f, fill(INK))
    if t < 2.42 and (editing or math.sin(t * math.pi * 3.2) > 0):
        cx = s.left() + 66 + f.measureText(rows[-1])
        cy = y + 124 + (len(rows) - 1) * 70
        c.drawRect(skia.Rect.MakeLTRB(cx, cy - 52, cx + 6, cy + 10), fill(INK))
    if t >= 2.45:
        k = ease_out(span(t, 2.45, 2.6), 4)
        c.save()
        c.translate(s.right() - 190, y - 6)
        c.rotate(-9)
        c.scale(lerp(2.6, 1.0, k), lerp(2.6, 1.0, k))
        c.drawPath(rrect(-128, -44, 128, 44, 12), fill(CREAM, k))
        c.drawPath(rrect(-128, -44, 128, 44, 12), stroke(CORAL, 9, k))
        text(c, "EDITED", 0, 20, font("type", 58), fill(CORAL, k), align="center", tracking=4)
        c.restore()
    c.drawPath(rrect(s.left() + 30, s.bottom() - 112, s.right() - 30, s.bottom() - 30, 40), fill("#E9EEFA"))
    text(c, "Message", s.left() + 70, s.bottom() - 58, font("body", 32), fill(INK, 0.35))
    if editing and t < 2.42:
        dots = "." * (1 + int(t * 4) % 3)
        italic = font("body", 42)
        italic.setSkewX(-0.2)
        text(c, f"Priya is typing{dots}", s.left() + 44, s.bottom() - 140, italic, fill(INK, 0.8))
    for yy in range(int(s.top()), int(s.bottom()), 7):
        c.drawLine(s.left(), yy, s.right(), yy, stroke("#000000", 1, 0.018))
    c.drawPath(poly([(s.left(), s.top()), (s.left() + 380, s.top()), (s.left() + 80, s.bottom()), (s.left() - 300, s.bottom())]),
               fill("#FFFFFF", 0.05))
    flash = max(0.0, 1 - abs(t - 2.48) * 7)
    if flash:
        c.drawRect(s, fill("#FFFFFF", 0.35 * flash))
    c.restore()
    c.save()
    c.rotate(-6, s.left() + 90, s.bottom())
    sticky = box(s.left() - 18, s.bottom() - 110, s.left() + 190, s.bottom() + 40)
    soft_shadow(c, sticky, 5, 8, 6, 0.5)
    c.drawPath(sticky, fill("#E8CF7A"))
    text(c, "DEMO 9AM!", s.left() + 86, s.bottom() - 52, font("type", 30), fill(INK), align="center")
    text(c, "battery??", s.left() + 86, s.bottom() - 10, font("type", 30), fill("#B23A3A"), align="center")
    c.restore()


def screen_spill(c, t):
    """The screen's light pooling on the keyboard."""
    pulse = 0.92 + 0.08 * noise1(t * 6, 5) + 0.5 * max(0.0, 1 - abs(t - 2.48) * 6)
    cx, cy = W / 2, SCREEN_UP.bottom() + 40
    glow(c, (cx, cy), 900, SCREEN_LIGHT, 0.28 * pulse)


def closeup_camera(t):
    push = ease_in_out(span(t, 0.0, 2.7))
    hit = max(0.0, 1 - (t - 2.48) * 4) if t >= 2.48 else 0.0
    return Camera(
        x=lerp(540, 560, push) + noise1(t * 0.9, 1) * 5 + hit * 9 * math.sin(t * 95),
        y=lerp(1010, 930, push) + noise1(t * 0.8, 2) * 5 + hit * 7 * math.cos(t * 87),
        zoom=lerp(1.0, 1.13, push) + hit * 0.02,
        roll=noise1(t * 0.5, 4) * 0.35,
        focus=1.0,
        aperture=20,
    )
