"""Case 001, The Last Message: the 24.8-second opening film (tall 9:16 + wide 16:9 + landing trailer).

    python -m world.cinema.case001_film stills        # tall contact sheet
    python -m world.cinema.case001_film wide stills   # wide contact sheet
    python -m world.cinema.case001_film posters       # case-001.jpg and case-001-wide.jpg
    python -m world.cinema.case001_film all           # renders tall (720x1280), wide (1920x1080) & landing (540x960)

Updated for Step 4:
- Shot A removes drawn gloved hands completely; keys depress on their own as the message rewrites at 9:12.
- Shot C2 and Shot D draw Case 001's real characters (Priya, Prof. Squires, Ozzy, Rena) from omc_art.cast.case001.
- Reuses the 2026-11-11 voice-ducked soundtrack already present in public/cinematics/case-001-wide.mp4.
"""
from __future__ import annotations

import math
import subprocess
import sys

import numpy as np
import skia
from omc_art.cast.case001 import OZZY, PRIYA, RENA, SQUIRES
from omc_art.palette import CORAL, CREAM, INK, MUSTARD
from PIL import Image

from .case001 import (
    bench,
    big_screen,
    bokeh,
    campus_view,
    chat_lines,
    chyron,
    closeup_camera,
    dust,
    keyboard,
    rain_streaks,
    screen_spill,
    wall,
)
from .film import (
    DRAFT,
    FPS,
    GAME,
    H,
    LANDING,
    MASTER,
    OUT,
    ROOT,
    W,
    Camera,
    ease_in_out,
    ease_out,
    fill,
    font,
    full,
    glow,
    layer,
    lerp,
    linear,
    noise1,
    overlay,
    poly,
    render_frame,
    render_video_with_audio,
    rrect,
    set_frame,
    smooth,
    span,
    stroke,
    text,
    view,
    wide,
    window,
)
from .kit import box, caption, cast_member, contact_sheet, darkness, risky_moments, soft_shadow
from .look import Look, finish
from .textures import surface, weave

DURATION = 24.8
A, B, C1, C2, D, E = 0.0, 3.3, 11.4, 14.2, 16.0, 21.4
WHIP = C1 - B - 0.55

LOOK = Look(bloom=0.28, bloom_threshold=0.84, halation=0.3, contrast=1.16, saturation=1.0, vignette=0.7, grain=0.04)

LINES = [
    ("Someone rewrote the last message.", "bm_george", 1.0, 0.2, None),
    ("Nine seventeen.", "bm_george", 0.95, 3.75, None),
    ("Lab four! Cabinet B is wide open. HALO's gone!", "qwen:ozzy", 1.3, 5.3, "OZZY · RADIO"),
    ("Three years of work. Gone.", "bm_george", 0.96, 8.95, None),
    ("The last message says Priya took it.", "bm_george", 1.0, 11.55, None),
    ("I didn't write that!", "chatterbox:priya", 1.0, 14.35, "PRIYA"),
    ("Four people were in the building.", "bm_george", 0.98, 16.3, None),
    ("One of them is lying.", "bm_george", 0.9, 19.25, None),
]
LINE_LENGTHS = [2.37, 1.51, 3.64, 2.15, 2.52, 1.31, 2.12, 1.9]

CAST = [
    (PRIYA, "PRIYA TRAN", "PhD researcher"),
    (SQUIRES, "PROF. SQUIRES", "Lab director"),
    (OZZY, "OZZY REYES", "Night security"),
    (RENA, "RENA VOSS", "Visiting engineer"),
]
REVEALS = [0.3, 1.2, 2.1, 3.0]


def to_screen(cam: Camera, depth: float, x: float, y: float):
    s = cam.zoom ** depth
    return (W / 2 + s * (x - W / 2 - (cam.x - W / 2) * depth), H / 2 + s * (y - H / 2 - (cam.y - H / 2) * depth))


def wash(c, colour, alpha):
    if alpha > 0:
        c.drawRect(full(), fill(colour, alpha))


def caption_for(c, t, index):
    words, _, _, at, speaker = LINES[index]
    until = LINES[index + 1][3] - 0.05 if index + 1 < len(LINES) else None
    caption(c, t, words, at, at + LINE_LENGTHS[index] - 0.1, speaker, until)


# ---------------------------------------------------------------------------
# A: the edit (no drawn hands — keys depress on their own)

def shot_a(c, t):
    cam = closeup_camera(t)
    with layer(c, cam, 0.45, extra_blur=16) as lc:
        bokeh(lc, t)
    with layer(c, cam, 1.0) as lc:
        big_screen(lc, t)
    with layer(c, cam, 1.08) as lc:
        if wide():
            desk_a(lc)
        keyboard(lc, t)
        screen_spill(lc, t)
    with layer(c, cam, 1.16) as lc:
        lc.translate(0, -70)
        dust(lc, t, seed=4, count=30, size=4, alpha=0.4)
    chyron(c, t, "LAB 4  ·  TONIGHT")
    caption_for(c, t, 0)


def desk_a(c):
    top = skia.Rect.MakeLTRB(-2300, 1150, 3400, 2600)
    c.drawRect(top, surface("steel", 1.4))
    c.drawRect(top, linear((0, 1150), (0, 1900), [(0, "#1A1F42", 0.72), (1, "#090B1A", 0.9)]))
    c.drawLine(-2300, 1150, 3400, 1150, stroke("#5A63A8", 4, 0.7))
    c.save()
    c.translate(190, 0)
    mug = rrect(-470, 1085, -300, 1290, 22)
    soft_shadow(c, mug, 16, 14, 16, 0.6)
    c.drawPath(mug, linear((-470, 0), (-300, 0), [(0, "#2B325C", 1), (0.7, "#3A4378", 1), (1, "#7C9BD8", 1)]))
    c.drawPath(mug, stroke(INK, 9))
    handle = skia.Path()
    handle.addArc(skia.Rect.MakeLTRB(-545, 1130, -435, 1250), 90, 180)
    c.drawPath(handle, stroke(INK, 26))
    c.drawPath(handle, stroke("#2B325C", 10))
    c.drawOval(skia.Rect.MakeLTRB(-462, 1072, -308, 1108), fill("#0C0E1E"))
    c.drawOval(skia.Rect.MakeLTRB(-462, 1072, -308, 1108), stroke(INK, 8))
    c.restore()
    c.translate(-130, 0)
    book = poly([(1330, 1240), (1700, 1215), (1760, 1420), (1370, 1455)])
    soft_shadow(c, book, 10, 14, 14, 0.6)
    c.drawPath(book, fill("#3B2D4E"))
    weave(c, book, "linen", 1.4)
    c.drawPath(book, stroke(INK, 8))
    c.drawPath(poly([(1420, 1290), (1640, 1275), (1648, 1325), (1428, 1342)]), fill(CREAM, 0.75))
    c.drawLine(1500, 1500, 1790, 1452, stroke(INK, 22))
    c.drawLine(1500, 1500, 1790, 1452, stroke(MUSTARD, 11))
    c.drawLine(1500, 1500, 1528, 1495, stroke("#C9C2B0", 11))


def tv_off(c, t, draw, start, end):
    k = span(t, start, end)
    if k <= 0:
        draw(c, t)
        return
    c.drawRect(full(), fill("#000000"))
    sy = max(0.003, 1 - ease_in_out(span(k, 0, 0.55)))
    sx = 1 - ease_in_out(span(k, 0.55, 1.0)) * 0.995
    mx, my = view().centerX(), view().centerY()
    if k < 1:
        c.save()
        c.translate(mx, my)
        c.scale(sx, sy)
        c.translate(-mx, -my)
        draw(c, t)
        c.restore()
        glow(c, (mx, my), 260 * sx + 40, "#CFE3FF", 0.6 * (1 - span(k, 0.8, 1.0)))


# ---------------------------------------------------------------------------
# B: 9:17, by torchlight

def camera_b(u):
    zoom_in = ease_out(span(u, 1.7, 2.05), 4)
    whip = ease_in_out(span(u, WHIP, WHIP + 0.55))
    return Camera(
        x=lerp(560, 150, zoom_in) + noise1(u * 2.2, 7) * 14 + whip * 520,
        y=lerp(1000, 1290, zoom_in) + noise1(u * 1.9, 8) * 12 - whip * 300,
        zoom=lerp(0.9, 1.38, zoom_in) + noise1(u * 1.1, 9) * 0.01,
        roll=noise1(u * 1.3, 10) * 1.2 + whip * 6,
        focus=0.78,
        aperture=14,
    )


def torch_target(u):
    if u < 1.3:
        return 850 + noise1(u * 3, 1) * 30, 430 + noise1(u * 2.7, 2) * 24
    k = ease_in_out(span(u, 1.3, 1.75))
    return lerp(850, 150, k) + noise1(u * 3, 1) * 20, lerp(430, 1290, k) + noise1(u * 2.7, 2) * 18


def shot_b(c, u):
    cam = camera_b(u)
    with layer(c, cam, 0.55, extra_blur=4) as lc:
        campus_view(lc, u + 5)
        rain_streaks(lc, u + 5)
    with layer(c, cam, 0.78) as lc:
        wall(lc, u, clock_time=(17, 2), cabinet_open=True)
    with layer(c, cam, 1.0) as lc:
        bench(lc, u)
        locked_laptop(lc)
    on = 0.0 if u < 0.12 else (0.35 if u < 0.2 else (0.0 if u < 0.25 else 1.0))
    tx, ty = to_screen(cam, 0.78, *torch_target(u))
    radius = 440 * cam.zoom ** 0.78
    whip = span(u, WHIP + 0.15, WHIP + 0.55)
    darkness(c, (tx + whip * 400, ty - whip * 600), radius * (1 + whip * 3), amount=(0.8 if wide() else 0.86) if on else 0.97)
    if on:
        glow(c, (tx, ty), radius * 0.95, "#FFE2A0", 0.3)
    if whip:
        wash(c, "#FFF6DD", ease_in_out(span(u, WHIP + 0.25, WHIP + 0.55)))
    tag = "9:17 PM"
    shown = tag[: round(len(tag) * span(u, 0.45, 0.8))]
    a = smooth(span(u, 0.45, 0.6)) * (1 - span(u, WHIP - 0.2, WHIP + 0.1))
    with overlay(c):
        text(c, shown, *((96, 132) if wide() else (72, 150)), font("type", 64), fill(CREAM, a), tracking=4)
    for i in (1, 2, 3):
        caption_for(c, u + B, i)


def locked_laptop(c):
    lid = rrect(318, 1028, 872, 1438, 18)
    c.drawPath(lid, surface("steel", 0.9))
    c.drawPath(lid, fill("#14183A", 0.6))
    c.drawPath(lid, stroke(INK, 10))
    c.drawRect(skia.Rect.MakeLTRB(340, 1050, 850, 1420), fill("#0E1430"))
    c.drawPath(rrect(568, 1220, 622, 1268, 6), fill("#3B4A7A"))
    arc = skia.Path()
    arc.addArc(skia.Rect.MakeLTRB(574, 1186, 616, 1236), 180, 180)
    c.drawPath(arc, stroke("#3B4A7A", 7))


def BACKDROP():
    return skia.Rect.MakeLTRB(-2300, -600, 3400, 2600) if wide() else skia.Rect.MakeLTRB(-600, -600, 1700, 2600)


# ---------------------------------------------------------------------------
# C1: the message on the phone

PHONE = skia.Rect.MakeLTRB(250, 330, 830, 1530)

NOTES = (
    (0.18, "Priya", "Taking HALO home tonight to fix the battery, don't panic", "edited"),
    (1.15, "Ozzy", "Cabinet B is open and EMPTY. Who has HALO??", ""),
    (1.75, "Prof. Squires", "Priya?! The demo is in twelve hours.", ""),
)


def shot_c1(c, v):
    k = ease_in_out(span(v, 0, C2 - C1))
    cam = Camera(x=540, y=930, zoom=lerp(1.0, 1.1, k), roll=lerp(-5, 2, k), focus=1.0, aperture=18)
    with layer(c, cam, 0.5, extra_blur=14) as lc:
        lc.drawRect(BACKDROP(), surface("wood", 1.5))
        lc.drawRect(BACKDROP(), fill("#08091A", 0.62))
        glow(lc, (250, 380), 560, MUSTARD, 0.22)
        if wide():
            glow(lc, (-380, 700), 700, MUSTARD, 0.16)
            lc.drawPath(rrect(1380, 520, 1900, 760, 30), fill("#12142A"))
            glow(lc, (1640, 640), 300, CORAL, 0.3)
    buzz = 0.0
    for at, _, _, _ in NOTES:
        if at <= v < at + 0.4:
            buzz = math.sin(v * 190) * 5
    with layer(c, cam, 1.0) as lc:
        lc.translate(buzz, 0)
        body = rrect(PHONE.left(), PHONE.top(), PHONE.right(), PHONE.bottom(), 70)
        soft_shadow(lc, body, 14, 24, 30, 0.7)
        phone(lc, v)
    glow(c, to_screen(cam, 1.0, 540, 900), 900, "#B9A6FF", 0.14)
    wash(c, "#FFF6DD", 1 - smooth(span(v, 0, 0.35)))
    caption_for(c, v + C1, 4)


def phone(c, v):
    p = PHONE
    body = rrect(p.left(), p.top(), p.right(), p.bottom(), 70)
    c.drawPath(body, surface("steel", 0.8))
    c.drawPath(body, fill("#0B0C18", 0.76))
    c.drawPath(body, stroke(INK, 12))
    screen = rrect(p.left() + 22, p.top() + 22, p.right() - 22, p.bottom() - 22, 52)
    c.drawPath(screen, linear((0, p.top()), (0, p.bottom()), [(0, "#3B2D6B", 1), (0.6, "#1D1E46", 1), (1, "#101229", 1)]))
    c.save()
    c.clipPath(screen, doAntiAlias=True)
    for x in (p.centerX() - 120, p.centerX() + 120):
        c.drawCircle(x, p.top() + 880, 96, stroke(CREAM, 5, 0.1))
    c.drawLine(p.centerX() - 24, p.top() + 870, p.centerX() + 24, p.top() + 870, stroke(CREAM, 5, 0.1))
    c.drawPath(rrect(p.centerX() - 74, p.top() + 40, p.centerX() + 74, p.top() + 78, 18), fill("#05060E"))
    text(c, "9:25", p.left() + 66, p.top() + 70, font("body", 28), fill(CREAM, 0.9))
    c.drawPath(rrect(p.right() - 106, p.top() + 48, p.right() - 62, p.top() + 70, 5), stroke(CREAM, 3, 0.8))
    c.drawRect(skia.Rect.MakeLTRB(p.right() - 102, p.top() + 52, p.right() - 92, p.top() + 66), fill(CORAL))
    text(c, "9:25", p.centerX(), p.top() + 262, font("display", 150), fill(CREAM, 0.95), align="center")
    text(c, "Tuesday, 14 November", p.centerX(), p.top() + 318, font("body", 32), fill(CREAM, 0.7), align="center")
    y_top = p.top() + 360
    offset = 0.0
    for at, sender, words, tag in reversed(NOTES):
        if v < at:
            continue
        k = ease_out(span(v, at, at + 0.3), 3)
        h = 196 if tag else 150
        y = lerp(y_top - h - 60, y_top + offset, k)
        card = rrect(p.left() + 44, y, p.right() - 44, y + h, 30)
        soft_shadow(c, card, 0, 8, 12, 0.4)
        c.drawPath(card, fill(CREAM, 0.96))
        c.drawPath(rrect(p.left() + 66, y + 22, p.left() + 110, y + 66, 11), fill(MUSTARD))
        text(c, "4", p.left() + 88, y + 58, font("display", 34), fill(INK), align="center")
        text(c, f"Lab 4 crew · {sender}", p.left() + 124, y + 52, font("display", 28), fill(INK))
        body_font = font("body", 31)
        body_font.setEmbolden(True)
        for i, row in enumerate(chat_lines(words, body_font, p.width() - 140)[:3]):
            text(c, row, p.left() + 66, y + 100 + i * 38, body_font, fill(INK, 0.9))
        if tag:
            italic = font("body", 24)
            italic.setSkewX(-0.2)
            text(c, tag, p.right() - 72, y + h - 16, italic, fill("#B23A3A"), align="right")
        offset += k * (h + 14)
    for x in (p.left() + 94, p.right() - 94):
        c.drawCircle(x, p.bottom() - 104, 42, fill("#FFFFFF", 0.14))
    c.drawPath(rrect(p.centerX() - 96, p.bottom() - 42, p.centerX() + 96, p.bottom() - 34, 4), fill(CREAM, 0.7))
    c.restore()


# ---------------------------------------------------------------------------
# C2: Priya (real Case 001 character!)

def shot_c2(c, w):
    snap = ease_out(span(w, 0, 0.22), 4)
    cam = Camera(
        x=540 + noise1(w * 6, 3) * 6 * span(w, 0.1, 0.6),
        y=lerp(1040, 900, snap),
        zoom=lerp(1.0, 1.22, snap) + w * 0.02,
        roll=noise1(w, 5) * 0.6,
        focus=1.0,
        aperture=18,
    )
    with layer(c, cam, 0.4, extra_blur=24) as lc:
        lc.drawRect(BACKDROP(), surface("wood", 1.8))
        lc.drawRect(BACKDROP(), fill("#0A0A1E", 0.72))
        if wide():
            glow(lc, (-560, 900), 620, MUSTARD, 0.2)
            for i in range(7):
                lc.drawRect(
                    skia.Rect.MakeXYWH(1330 + i * 86, 300 + (i * 53) % 90, 64, 520 - (i * 53) % 90),
                    fill(("#6E5236", "#3B4A7A", "#7A3B4A", "#4A6E52")[i % 4], 0.8),
                )
            lc.drawRect(skia.Rect.MakeLTRB(1290, 820, 1990, 850), fill("#3A2A1C"))
        lc.drawRect(skia.Rect.MakeLTRB(620, 180, 1040, 800), linear((0, 180), (0, 800), [(0, "#121A3E", 1), (1, "#232C5C", 1)]))
        rain_streaks(lc, w + 8)
        lc.drawRect(skia.Rect.MakeLTRB(600, 160, 1060, 820), stroke("#2A2F5C", 26))
        lc.drawRect(skia.Rect.MakeLTRB(40, 220, 500, 720), fill("#6E5236"))
        for x, y, col in ((90, 270, "#E8CF7A"), (250, 250, CREAM), (360, 330, "#F0A8A8"), (120, 460, CREAM), (300, 500, "#E8CF7A")):
            lc.drawRect(skia.Rect.MakeXYWH(x, y, 130, 150), fill(col, 0.9))
        glow(lc, (250, 1000), 560, MUSTARD, 0.3)
    with layer(c, cam, 1.0) as lc:
        cast_member(lc, PRIYA, (540, 1480), 1.85, mood="shocked")
        glow(lc, (540, 1420), 650, "#9CC7FF", 0.38)
    caption_for(c, w + C2, 5)
    wash(c, "#FFFFFF", ease_in_out(span(w, 1.65, 1.8)))


# ---------------------------------------------------------------------------
# D: the lineup (real Case 001 cast!)

FEET_Y = 1500


def lineup_x():
    return [-60, 340, 740, 1140] if wide() else [150, 410, 670, 930]


def camera_d(d):
    x, y, zoom = 540, 1080, 1.0
    for i, at in enumerate(REVEALS):
        k = ease_out(span(d, at - 0.05, at + 0.15), 4)
        x, y, zoom = lerp(x, lineup_x()[i], k), lerp(y, 1250, k), lerp(zoom, 1.7, k)
    back = ease_in_out(span(d, 3.85, 4.5))
    x, y, zoom = lerp(x, 540, back), lerp(y, 1150, back), lerp(zoom, 1.02, back)
    return Camera(x=x + noise1(d * 1.4, 11) * 4, y=y + noise1(d * 1.2, 12) * 4, zoom=zoom, roll=noise1(d, 13) * 0.3, focus=1.0, aperture=16)


def height_chart(c):
    x0, x1 = (-2300, 3400) if wide() else (-600, 1700)
    wall_box = box(x0, -600, x1, 2600)
    c.drawPath(wall_box, linear((0, 0), (0, 1900), [(0, "#20243E", 1), (1, "#2E3350", 1)]))
    weave(c, wall_box, "paper", 3.2)
    weave(c, wall_box, "linen", 2.2)
    for i, h in enumerate(range(200, 130, -10)):
        y = 650 + i * 125
        c.drawLine(x0, y, x1, y, stroke(CREAM, 4 if i % 2 == 0 else 2, 0.24))
        for x in ((-330, 140, 540, 940, 1410) if wide() else (30, 1050)):
            text(c, str(h), x, y - 12, font("type", 30), fill(CREAM, 0.42), align="center")
    c.save()
    c.translate(0, 400 if wide() else 0)
    sign = rrect(170, 380, 910, 520, 8)
    c.drawPath(sign, fill("#E2D8C5"))
    c.drawPath(sign, stroke(INK, 7))
    text(c, "HALDEN UNIVERSITY SECURITY", 540, 438, font("display", 44), fill(INK), align="center", tracking=2)
    text(c, "INCIDENT 21:17  ·  LAB 4", 540, 494, font("type", 36), fill("#B23A3A"), align="center", tracking=2)
    for x, y in ((190, 400), (890, 400), (190, 500), (890, 500)):
        c.drawCircle(x, y, 6, fill("#6C6A7A"))
    c.restore()
    floor = box(x0, FEET_Y, x1, 2600)
    c.drawPath(floor, surface("tile", 2.0))
    c.drawPath(floor, fill("#090B1C", 0.82))
    c.drawLine(x0, FEET_Y, x1, FEET_Y, stroke("#000000", 10, 0.7))
    for x in lineup_x():
        c.drawLine(x - 42, FEET_Y + 26, x + 42, FEET_Y + 62, stroke(MUSTARD, 8, 0.7))
        c.drawLine(x + 42, FEET_Y + 26, x - 42, FEET_Y + 62, stroke(MUSTARD, 8, 0.7))


def shot_d(c, d):
    cam = camera_d(d)
    xs = lineup_x()
    blackout = span(d, 5.0, 5.35)
    with layer(c, cam, 0.85) as lc:
        height_chart(lc)
    with layer(c, cam, 1.0) as lc:
        for i, (ch, name, role) in enumerate(CAST):
            revealed = d >= REVEALS[i]
            spotlight = smooth(span(d, REVEALS[i], REVEALS[i] + 0.1))
            current = revealed and (i == 3 or d < REVEALS[i + 1]) and d < 3.85
            lit = spotlight * (1.0 if current or d >= 3.85 else 0.55)
            if revealed:
                glow(lc, (xs[i], FEET_Y - 280), 420, "#FFF1C9", 0.2 * lit, blend=skia.BlendMode.kSrcOver)
                shade = skia.Paint()
                shade.setAlphaf(0.45 * lit)
                lc.saveLayer(None, shade)
                cast_member(lc, ch, (xs[i] + 44, FEET_Y - 26), 0.84, lit=0)
                lc.restore()
            cast_member(lc, ch, (xs[i], FEET_Y), 0.8, lit=lit)
            if revealed:
                plate(lc, xs[i], FEET_Y + 40, name, role, smooth(span(d, REVEALS[i] + 0.05, REVEALS[i] + 0.3)))
    for at in REVEALS:
        f = max(0.0, 1 - abs(d - at) / 0.09) if d >= at - 0.03 else 0.0
        if f:
            wash(c, "#FFFFFF", 0.85 * f)
    wash(c, "#FFFFFF", 1 - smooth(span(d, 0, 0.2)))
    caption_for(c, d + D, 6)
    caption_for(c, d + D, 7)
    if blackout:
        stutter = 0.0 if blackout > 0.75 else (1.0 if int(blackout * 9) % 2 else 0.4)
        wash(c, "#000000", 1 - stutter if blackout < 0.75 else 1.0)


def plate(c, x, y, name, role, a):
    if a <= 0:
        return
    f = font("display", 27)
    w = 236
    tag = rrect(x - w / 2, y, x + w / 2, y + 84, 12)
    soft_shadow(c, tag, 3, 6, 5, 0.45 * a)
    c.drawPath(tag, fill("#E2D8C5", 0.97 * a))
    c.drawPath(tag, stroke(INK, 5, a))
    c.drawCircle(x - w / 2 + 16, y + 16, 7, fill(INK, a))
    text(c, name, x, y + 36, f, fill(INK, a), align="center")
    text(c, role, x, y + 70, font("body", 23), fill(INK, 0.65 * a), align="center")


# ---------------------------------------------------------------------------
# E: the title

TITLE_1, TITLE_2 = "THE LAST", "MESSAGE"


def shot_e(c, e):
    lamp = 0.0 if e < 0.12 else (0.5 if e < 0.2 else (0.1 if e < 0.26 else 1.0))
    c.drawRect(full(), surface("wood", 1.6))
    cam = Camera(x=540, y=960, zoom=1.0 + e * 0.012, roll=-1.5, focus=1.0, aperture=10)
    hit = ease_out(span(e, 1.55, 1.75), 3)
    shake = (1 - span(e, 1.55, 2.0)) * 10 * math.sin(e * 80) if e >= 1.55 else 0.0
    with layer(c, cam, 1.0) as lc:
        lc.translate(shake, 0)
        if wide():
            desk_e(lc)
        folder = rrect(90, 420, 990, 1520, 14)
        tab = rrect(90, 340, 430, 470, 18)
        soft_shadow(lc, folder, 14, 22, 26, 0.7)
        lc.drawPath(tab, fill("#B8975C"))
        lc.drawPath(folder, fill("#C9A86A"))
        weave(lc, folder, "paper", 1.2)
        weave(lc, tab, "paper", 1.2)
        lc.drawPath(folder, stroke("#6E5632", 4))
        text(lc, "CASE 001", 260, 412, font("type", 44), fill(INK, 0.9), align="center", tracking=6)
        lc.save()
        lc.rotate(-9, 770, 540)
        lc.drawPath(rrect(590, 500, 950, 590, 8), stroke("#B23A3A", 7, 0.7))
        text(lc, "CONFIDENTIAL", 770, 562, font("type", 42), fill("#B23A3A", 0.7), align="center", tracking=3)
        lc.restore()
        lc.save()
        lc.rotate(5, 250, 1300)
        photo = box(140, 1180, 390, 1440)
        soft_shadow(lc, photo, 6, 10, 8, 0.5)
        lc.drawPath(photo, fill(CREAM))
        lc.drawRect(skia.Rect.MakeLTRB(158, 1198, 372, 1380), fill("#0E1226"))
        lc.drawRect(skia.Rect.MakeLTRB(190, 1218, 340, 1360), stroke("#6C7798", 7))
        lc.drawCircle(238, 1290, 22, stroke("#6C7798", 5))
        lc.drawCircle(292, 1290, 22, stroke("#6C7798", 5))
        lc.drawPath(rrect(236, 1160, 268, 1236, 14), stroke("#AEB2BE", 6))
        lc.restore()
        big = font("type", 142)
        t1 = TITLE_1[: round(len(TITLE_1) * span(e, 0.3, 0.8))]
        t2 = TITLE_2[: round(len(TITLE_2) * span(e, 0.88, 1.45))]
        lc.drawLine(170, 700, 910, 700, stroke(INK, 4, 0.35))
        text(lc, t1, W / 2, 840, big, fill("#1B1A22", 0.94), align="center", tracking=6)
        text(lc, t2, W / 2, 1000, big, fill("#1B1A22", 0.94), align="center", tracking=6)
        if hit:
            lc.drawLine(W / 2 - 330 * hit, 1046, W / 2 + 330 * hit, 1046, stroke("#B23A3A", 11))
        tag = font("type", 42)
        text(lc, "The message is lying.", 660, 1320, tag, fill("#1B1A22", 0.85 * smooth(span(e, 2.0, 2.5))), align="center")
    darkness(c, (560, 860), 1100, amount=lerp(0.98, 0.5, lamp))
    v = view()
    for i in range(34 if wide() else 16):
        x = v.left() + (i * 151) % v.width()
        y = (i * 233 + e * 240) % 2200 - 200
        c.drawLine(x, y, x + 3, y + 150, stroke("#000000", 6, 0.05 * lamp))


def desk_e(c):
    under = rrect(-520, 620, 420, 1660, 14)
    c.save()
    c.rotate(-7, -50, 1100)
    soft_shadow(c, under, 12, 18, 22, 0.6)
    c.drawPath(under, fill("#A98F5E"))
    weave(c, under, "paper", 1.2)
    c.drawPath(under, stroke("#6E5632", 4))
    text(c, "INCIDENT 21:17", -330, 720, font("type", 40), fill(INK, 0.7), tracking=4)
    c.restore()
    c.drawCircle(1420, 640, 118, stroke("#2A1A0E", 12, 0.28))
    c.drawCircle(1420, 640, 104, stroke("#2A1A0E", 3, 0.2))
    c.save()
    c.rotate(24, 1380, 1180)
    pen = rrect(1350, 900, 1392, 1420, 16)
    soft_shadow(c, pen, 10, 12, 10, 0.55)
    c.drawPath(pen, fill("#1D2246"))
    c.drawPath(pen, stroke(INK, 6))
    c.drawPath(rrect(1350, 900, 1392, 1000, 16), fill(MUSTARD))
    c.drawPath(poly([(1354, 1420), (1388, 1420), (1371, 1476)]), fill("#C9C2B0"))
    c.restore()


# ---------------------------------------------------------------------------
# The cut

def window_d(d):
    back = ease_in_out(span(d, 3.85, 4.5))
    return 540, lerp(1215, 1105, back), lerp(1160, 1040, back)


WINDOWS = {
    "a": lambda t: (540, 870, 1260),
    "b": lambda u: (540, 910, 1250),
    "c1": lambda v: (540, 900, 1300),
    "c2": lambda w: (540, 1000, 1100),
    "d": window_d,
    "e": lambda e: (540, 935, 1300),
}


def film_draw(c, t):
    if t < B:
        with window(c, *WINDOWS["a"](t)):
            tv_off(c, t, shot_a, 2.95, 3.25)
    elif t < C1:
        with window(c, *WINDOWS["b"](t - B)):
            shot_b(c, t - B)
    elif t < C2:
        with window(c, *WINDOWS["c1"](t - C1)):
            shot_c1(c, t - C1)
    elif t < D:
        with window(c, *WINDOWS["c2"](t - C2)):
            shot_c2(c, t - C2)
    elif t < E:
        with window(c, *WINDOWS["d"](t - D)):
            shot_d(c, t - D)
    else:
        with window(c, *WINDOWS["e"](t - E)):
            shot_e(c, t - E)


def exposure(t):
    return smooth(span(t, 0, 0.3)) * (1 - smooth(span(t, DURATION - 0.45, DURATION)))


def film_frame(i: int) -> np.ndarray:
    t = i / FPS
    out = finish(render_frame(film_draw, t), i, LOOK, exposure=exposure(t))
    return (out * 255 + 0.5).astype(np.uint8)


CUTS = (2.95, 3.3, C1, C2, D, E)


def stills():
    moments = risky_moments([(at, length) for (_, _, _, at, _), length in zip(LINES, LINE_LENGTHS)], CUTS, extra=(1.2, 2.0, 2.7, 5.6, 8.6, 11.0, 12.4, 15.0, 16.4, 17.3, 18.2, 19.1, 20.6, 23.4))
    print(contact_sheet(film_frame, moments, f"case001-film{'-wide' if wide() else ''}-stills.png"))


def extract_mastered_audio():
    """Extracts the 2026-11-11 voice-ducked audio track from case-001-wide.mp4 (or case-001.mp4)."""
    OUT.mkdir(parents=True, exist_ok=True)
    audio_out = OUT / "case001-audio.m4a"
    if audio_out.exists():
        return audio_out
    cinematics = ROOT.parent / "public" / "cinematics"
    src = cinematics / "case-001-wide.mp4"
    if not src.exists():
        src = cinematics / "case-001.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vn", "-acodec", "copy", str(audio_out)], check=True)
    return audio_out


def save_posters():
    """Saves crisp poster frames at t=2.7s (EDITED stamped, 9:12 visible, no hands) for tall and wide cuts."""
    import world.cinema.film as film_mod

    cinematics = ROOT.parent / "public" / "cinematics"
    frame_idx = round(2.7 * FPS)
    for kind, scale, filename in (("tall", GAME, "case-001.jpg"), ("wide", GAME, "case-001-wide.jpg")):
        set_frame(kind)
        film_mod.SCALE = scale
        img = Image.fromarray(film_frame(frame_idx))
        out = cinematics / filename
        img.save(out, quality=88, optimize=True)
        print(f"saved poster {out.name}: {img.width}x{img.height}")


def render_all():
    """Renders tall game copy (720x1280), landing copy (540x960), wide game copy (1280x720 -> or 1920x1080), and posters."""
    audio = extract_mastered_audio()
    public = ROOT.parent / "public"
    save_posters()

    set_frame("tall")
    tall_path = public / "cinematics" / "case-001.mp4"
    render_video_with_audio(tall_path, "world.cinema.case001_film:film_frame", DURATION, audio, scale=GAME, crf=24, preset="medium")

    # Downscale the tall 720x1280 render directly via ffmpeg into the lightweight 540x960 landing trailer.
    landing_path = public / "landing" / "case-001-film.mp4"
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error", "-i", str(tall_path),
        "-vf", "scale=540:960:flags=lanczos", "-c:v", "libx264", "-preset", "slow", "-crf", "25",
        "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", str(landing_path),
    ], check=True)
    print(f"encoded landing trailer -> {landing_path}")

    set_frame("wide")
    wide_path = public / "cinematics" / "case-001-wide.mp4"
    render_video_with_audio(wide_path, "world.cinema.case001_film:film_frame", DURATION, audio, scale=GAME, crf=23, preset="medium")


if __name__ == "__main__":
    if "wide" in sys.argv[1:]:
        sys.argv.remove("wide")
        set_frame("wide")
    cmd = sys.argv[1] if len(sys.argv) > 1 else "stills"
    {
        "stills": stills,
        "posters": save_posters,
        "draft": lambda: render_video_with_audio(OUT / f"case001-film{'-wide' if wide() else ''}-draft.mp4", "world.cinema.case001_film:film_frame", DURATION, extract_mastered_audio(), scale=DRAFT, crf=27, preset="veryfast"),
        "film": lambda: render_video_with_audio(ROOT.parent / "public" / "cinematics" / f"case-001{'-wide' if wide() else ''}.mp4", "world.cinema.case001_film:film_frame", DURATION, extract_mastered_audio(), scale=GAME, crf=24, preset="medium"),
        "landing": lambda: render_video_with_audio(ROOT.parent / "public" / "landing" / "case-001-film.mp4", "world.cinema.case001_film:film_frame", DURATION, extract_mastered_audio(), scale=LANDING, crf=25, preset="medium"),
        "master": lambda: render_video_with_audio(ROOT.parent / "public" / "cinematics" / f"case-001{'-wide' if wide() else ''}.mp4", "world.cinema.case001_film:film_frame", DURATION, extract_mastered_audio(), scale=MASTER, crf=22, preset="medium"),
        "all": render_all,
    }[cmd]()
