"""True native 16:9 widescreen (1920x1080 -> 1280x720) opening films for Cases 002, 003, and 004.

Every shot is composed edge-to-edge for laptop/desktop screens (zero pillarbox bars),
keeps the exact original voiceover/soundtrack from public/cinematics/case-00{2,3,4}.mp4,
draws zero human hands, and keeps Case 004 free of falling snow (blizzard stopped at 11:30 PM).

Usage (with PYTHONPATH=art):
    python art/world/cinema/cases_wide_films.py --sheets
    python art/world/cinema/cases_wide_films.py --render
    python art/world/cinema/cases_wide_films.py --render --case 3
"""
from __future__ import annotations

import argparse
import math
import os
import random
import subprocess
from pathlib import Path

os.environ["OMC_FRAME"] = "wide"

import numpy as np
import skia
from PIL import Image

from omc_art.cast import CASTS
from omc_art.palette import CREAM, INK, MUSTARD

from .film import (
    FPS,
    GAME,
    OUT,
    clamp,
    ease_in_out,
    ease_out,
    fill,
    font,
    glow,
    lerp,
    linear,
    noise1,
    poly,
    radial,
    render_frame,
    render_video_with_audio,
    rgb,
    rrect,
    set_frame,
    smooth,
    span,
    stroke,
    text,
)
from .kit import box, cast_member, contact_sheet, soft_shadow
from .look import Look, finish

set_frame("wide")

W, H = 1920, 1080
REPO = Path(__file__).resolve().parent.parent.parent.parent
CINEMATICS = REPO / "public" / "cinematics"

DURATIONS = {
    2: 22.2,
    3: 27.4,
    4: 27.0,
}

CAST_002 = CASTS["c002"]  # [VINCE, TESS, GUS, DARLA]
CAST_003 = CASTS["c003"]  # [AMELIE, BERTRAND, OLU, RUTH]
CAST_004 = CASTS["c004"]  # [OTTO, LILY, REGINALD, GRETA]

LOOK_002 = Look(
    bloom=0.62,
    bloom_threshold=0.58,
    halation=0.40,
    shadow_tint=(0.04, 0.01, 0.07),
    highlight_tint=(1.04, 0.94, 1.02),
    contrast=1.14,
    saturation=1.06,
    fringe=2.4,
    vignette=0.52,
    grain=0.042,
    flicker=0.014,
)

LOOK_003 = Look(
    bloom=0.34,
    bloom_threshold=0.72,
    halation=0.24,
    shadow_tint=(0.04, 0.015, 0.01),
    highlight_tint=(1.06, 0.97, 0.85),
    contrast=1.12,
    saturation=1.04,
    fringe=1.6,
    vignette=0.52,
    grain=0.036,
    flicker=0.012,
)

LOOK_004 = Look(
    bloom=0.32,
    bloom_threshold=0.74,
    halation=0.16,
    shadow_tint=(0.01, 0.04, 0.09),
    highlight_tint=(0.96, 1.02, 1.06),
    contrast=1.12,
    saturation=1.05,
    fringe=1.6,
    vignette=0.46,
    grain=0.034,
    flicker=0.008,
)


def _wide_caption(c: skia.Canvas, t: float, words: str, start: float, end: float, speaker: str | None = None,
                  until: float | None = None, y: float = 955, color: str = CREAM, speaker_color: str = MUSTARD,
                  size: float = 42, typeface: str = "body") -> None:
    gone = min(end + 0.55, until if until is not None else 1e9)
    if t < start - 0.06 or t > gone:
        return
    a = smooth(span(t, start - 0.06, start + 0.14)) * (1 - smooth(span(t, gone - 0.24, gone)))
    f = font(typeface, size)
    if typeface == "body":
        f.setEmbolden(True)
    parts = words.split(" ")
    shown = parts[: max(1, math.ceil(len(parts) * span(t, start, end)))]
    # Strong bottom scrim so speaker tags and captions always pop.
    c.drawRect(
        skia.Rect.MakeLTRB(0, y - 190, W, H),
        linear((0, y - 190), (0, H), [(0, "#000000", 0.0), (0.42, "#000000", 0.62 * a), (1, "#000000", 0.88 * a)]),
    )
    rows = [parts]
    if f.measureText(words) > 1360:
        cut = min(range(1, len(parts)), key=lambda k: abs(f.measureText(" ".join(parts[:k])) - f.measureText(" ".join(parts[k:]))))
        rows = [parts[:cut], parts[cut:]]
    row_h = size * 1.24
    top = y - row_h * (len(rows) - 1)
    shadow = fill("#000000", 0.65 * a)
    shadow.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 7))
    shown_count = len(shown)
    for i, row in enumerate(rows):
        vis = row[: max(0, shown_count - sum(len(r) for r in rows[:i]))]
        if not vis:
            continue
        yy = top + row_h * i
        line = " ".join(vis)
        text(c, line, W / 2, yy + 3, f, shadow, align="center")
        text(c, line, W / 2, yy, f, fill(color, a), align="center")
    if speaker:
        sf = font("type", 25)
        text(c, speaker, W / 2, top - 48, sf, fill(speaker_color, a), align="center", tracking=4)


def _corner_tag(c: skia.Canvas, line1: str, line2: str | None = None, x: float = 64, y: float = 64,
                alpha: float = 0.9, c1: str = "#EAE0D0", c2: str = "#B9A8C9") -> None:
    text(c, line1, x, y, font("type", 26), fill(c1, alpha), tracking=3)
    if line2:
        text(c, line2, x, y + 32, font("type", 20), fill(c2, alpha * 0.85), tracking=2.5)


def _subtle_vignette(c: skia.Canvas, strength: float = 0.45) -> None:
    c.drawRect(
        skia.Rect.MakeWH(W, H),
        radial((W / 2, H / 2), 1180, [(0.45, "#000000", 0.0), (1.0, "#000000", strength)]),
    )


def _fade_dip(c: skia.Canvas, t: float, cut: float, half: float = 0.14) -> None:
    d = abs(t - cut)
    if d < half:
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#050308", (1 - d / half) * 0.82))


def _nameplate(c: skia.Canvas, name: str, x: float, y: float, bg: str = "#1A1220", fg: str = CREAM, border: str = "#E0B96A") -> None:
    f = font("type", 19)
    pw = max(168, f.measureText(name) + 34)
    c.drawPath(rrect(x - pw / 2, y - 16, x + pw / 2, y + 18, 6), fill(bg, 0.92))
    c.drawPath(rrect(x - pw / 2, y - 16, x + pw / 2, y + 18, 6), stroke(border, 2.2, 0.88))
    text(c, name, x, y + 7, f, fill(fg, 0.96), align="center", tracking=1.6)


# ===========================================================================
# CASE 002 — DEAD AIR (22.2s)
# ===========================================================================

def _draw_acoustic_wall(c: skia.Canvas, rect: tuple[float, float, float, float], tile: float = 72) -> None:
    x0, y0, x1, y1 = rect
    c.drawRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), linear((x0, y0), (x0, y1), [(0, "#1D1030", 1), (1, "#12091E", 1)]))
    row = 0
    y = y0
    while y < y1:
        x = x0
        col = 0
        while x < x1:
            if (row + col) % 2 == 0:
                c.drawPath(poly([(x + 6, y + tile - 6), (x + tile / 2, y + 8), (x + tile - 6, y + tile - 6)]), fill("#2B1744", 0.85))
                c.drawPath(poly([(x + tile / 2, y + 8), (x + tile - 6, y + tile - 6), (x + tile / 2, y + tile - 14)]), fill("#3A1F5A", 0.6))
            else:
                c.drawPath(poly([(x + 6, y + 8), (x + tile - 6, y + 8), (x + tile / 2, y + tile - 6)]), fill("#25133B", 0.85))
            x += tile
            col += 1
        y += tile
        row += 1


def _draw_on_air_box(c: skia.Canvas, cx: float, cy: float, w: float, h: float, lit: float = 1.0) -> None:
    # Chrome frame + glowing red glass.
    soft_shadow(c, rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, 22), 0, 14, 24, 0.65)
    c.drawPath(rrect(cx - w / 2 - 12, cy - h / 2 - 12, cx + w / 2 + 12, cy + h / 2 + 12, 26), fill("#3B3348"))
    c.drawPath(rrect(cx - w / 2 - 12, cy - h / 2 - 12, cx + w / 2 + 12, cy + h / 2 + 12, 26), stroke("#C4B9D2", 4, 0.65))
    body_col = "#A41F32" if lit > 0.2 else "#2E1520"
    c.drawPath(
        rrect(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, 16),
        linear((cx, cy - h / 2), (cx, cy + h / 2), [(0, "#D62D42" if lit > 0.5 else "#4E1E2B", 1), (1, body_col, 1)]),
    )
    if lit > 0.05:
        glow(c, (cx, cy), w * 0.85, "#FF2E54", 0.42 * lit)
    f = font("display", h * 0.58)
    text(c, "ON AIR", cx, cy + h * 0.20, f, fill("#FFF4F4" if lit > 0.3 else "#6E4D57", 0.96), align="center", tracking=8)


def _draw_broadcast_mic(c: skia.Canvas, base: tuple[float, float], head: tuple[float, float]) -> None:
    bx, by = base
    hx, hy = head
    mx = lerp(bx, hx, 0.38)
    my = lerp(by, hy, 0.85) - 90
    c.drawLine(bx, by, mx, my, stroke("#100B16", 18))
    c.drawLine(bx, by, mx, my, stroke("#524863", 8))
    c.drawLine(mx, my, hx, hy, stroke("#100B16", 16))
    c.drawLine(mx, my, hx, hy, stroke("#685B7B", 7))
    c.drawCircle(mx, my, 12, fill("#2B2336"))
    c.drawCircle(mx, my, 12, stroke("#9D90B2", 3))
    # Condenser mic body + pop filter.
    c.save()
    c.translate(hx, hy)
    c.rotate(-22)
    c.drawPath(rrect(-22, -46, 22, 46, 18), fill("#2B2635"))
    c.drawPath(rrect(-22, -46, 22, 46, 18), stroke("#A69BC0", 3.5))
    for yy in range(-32, 34, 9):
        c.drawLine(-16, yy, 16, yy, stroke("#6B6180", 2.4))
    c.restore()
    c.drawCircle(hx - 48, hy - 6, 36, fill("#140E1C", 0.72))
    c.drawCircle(hx - 48, hy - 6, 36, stroke("#7D7196", 3))


def _draw_mixing_console(c: skia.Canvas, y_top: float, t: float, silent: bool, clock_text: str, silence_sec: int = 0) -> None:
    # Dark brushed deck spanning full 1920 width.
    c.drawRect(
        skia.Rect.MakeLTRB(0, y_top, W, H),
        linear((0, y_top), (0, H), [(0, "#1B1626", 1), (0.14, "#120E1A", 1), (1, "#0B0810", 1)]),
    )
    c.drawLine(0, y_top, W, y_top, stroke("#5B4C73", 4, 0.75))

    # Left and right glowing analog VU meters.
    for mx in (220, 1700):
        c.drawPath(rrect(mx - 125, y_top + 28, mx + 125, y_top + 150, 12), fill("#271F33"))
        c.drawPath(rrect(mx - 125, y_top + 28, mx + 125, y_top + 150, 12), stroke("#7E6F96", 3))
        c.drawPath(
            rrect(mx - 108, y_top + 42, mx + 108, y_top + 136, 8),
            linear((mx, y_top + 42), (mx, y_top + 136), [(0, "#FFF4CE", 1), (1, "#E8C384", 1)]),
        )
        glow(c, (mx, y_top + 90), 170, "#FFCC6E", 0.34 if not silent else 0.16)
        # Scale arc & needle.
        c.drawArc(skia.Rect.MakeLTRB(mx - 88, y_top + 60, mx + 88, y_top + 210), 210, 120, False, stroke("#32221D", 3))
        c.drawArc(skia.Rect.MakeLTRB(mx - 88, y_top + 60, mx + 88, y_top + 210), 298, 32, False, stroke("#C92E3B", 5))
        ang = -0.92 if silent else (-0.15 + noise1(t * 7.5, mx) * 0.55)
        nx = mx + math.sin(ang) * 76
        ny = y_top + 136 - math.cos(ang) * 72
        c.drawLine(mx, y_top + 136, nx, ny, stroke("#1A1012", 4.5))
        text(c, "VU", mx, y_top + 124, font("type", 18), fill("#5C3D28", 0.8), align="center")

    # Center wide oscilloscope monitor.
    sx0, sy0, sx1, sy1 = 410, y_top + 26, 1510, y_top + 226
    c.drawPath(rrect(sx0, sy0, sx1, sy1, 14), fill("#080B14"))
    c.drawPath(rrect(sx0, sy0, sx1, sy1, 14), stroke("#4C5F7D", 3.5))
    # Subtle grid
    for gx in range(sx0 + 50, sx1, 55):
        c.drawLine(gx, sy0 + 16, gx, sy1 - 16, stroke("#1B2840", 1.5, 0.7))
    for gy in range(sy0 + 40, sy1, 40):
        c.drawLine(sx0 + 16, gy, sx1 - 16, gy, stroke("#1B2840", 1.5, 0.7))

    text(c, "PROGRAMME", sx0 + 28, sy0 + 36, font("type", 20), fill("#6CE7DC" if not silent else "#FF5E73", 0.88), tracking=2.5)
    text(c, clock_text, sx1 - 28, sy0 + 36, font("type", 24), fill("#FF556C", 0.95), align="right", tracking=2.5)

    wy = (sy0 + sy1) / 2 + 16
    if silent:
        c.drawLine(sx0 + 28, wy, sx1 - 28, wy, stroke("#FF3355", 4.5, 0.95))
        glow(c, ((sx0 + sx1) / 2, wy), 280, "#FF2649", 0.25)
        pulse = 0.68 + 0.32 * math.sin(t * 7.5)
        text(c, f"SILENCE  00:0{silence_sec}", (sx0 + sx1) / 2, sy0 + 82, font("type", 38), fill("#FF4560", pulse), align="center", tracking=6)
    else:
        path = skia.Path()
        pts = 110
        for i in range(pts + 1):
            px = lerp(sx0 + 28, sx1 - 28, i / pts)
            env = math.sin((i / pts) * math.pi)
            amp = (math.sin(i * 0.42 + t * 13) * 18 + math.sin(i * 1.13 - t * 21) * 11 + noise1(t * 9 + i * 0.4) * 14) * env
            if i == 0:
                path.moveTo(px, wy + amp)
            else:
                path.lineTo(px, wy + amp)
        c.drawPath(path, stroke("#4EF2DF", 9, 0.22))
        c.drawPath(path, stroke("#68FFF0", 3.4, 0.95))

    # 16 wide fader channels across the lower desk.
    labels = ["MIC 1", "MIC 2", "LINE A", "LINE B", "TAPE", "PHONE", "JINGLE", "FX", "NEWS", "OB", "AUX 1", "AUX 2", "MON", "CUE", "ROOM", "MAIN"]
    fy0, fy1 = y_top + 278, y_top + 412
    for i, lbl in enumerate(labels):
        fx = lerp(120, W - 120, i / (len(labels) - 1))
        c.drawCircle(fx, y_top + 244, 15, fill("#241D30"))
        c.drawCircle(fx, y_top + 244, 15, stroke("#8D7EA8", 2.4))
        ang = -0.8 + (i * 0.37 % 1.9)
        c.drawLine(fx, y_top + 244, fx + math.sin(ang) * 11, y_top + 244 - math.cos(ang) * 11, stroke("#E8DCF5", 2.5))
        text(c, lbl, fx, y_top + 270, font("type", 13), fill("#9B8FB0", 0.78), align="center", tracking=0.8)
        c.drawLine(fx, fy0, fx, fy1, stroke("#060508", 10))
        c.drawLine(fx, fy0, fx, fy1, stroke("#3C314E", 2))
        knob_pos = 0.22 + 0.56 * (0.5 + 0.5 * math.sin(i * 1.45 + (0 if silent else t * 0.35)))
        ky = lerp(fy1 - 18, fy0 + 18, knob_pos if not (silent and i in (0, 15)) else 0.94)
        c.drawPath(rrect(fx - 17, ky - 11, fx + 17, ky + 11, 4), fill("#D4CBE0" if i not in (0, 15) else "#E0485A"))
        c.drawLine(fx - 15, ky, fx + 15, ky, stroke("#1F1926", 3))


def _draw_case002_scene(c: skia.Canvas, t: float) -> None:
    vince, tess, gus, darla = CAST_002

    # Shot 1: Studio A wide broadcast (0.0 - 5.2s)
    if t < 5.2:
        p = ease_in_out(t / 5.2)
        c.save()
        c.translate(W / 2, H / 2)
        sc = lerp(1.0, 1.07, p)
        c.scale(sc, sc)
        c.translate(-W / 2 + lerp(16, -24, p), -H / 2 + lerp(0, 10, p))

        _draw_acoustic_wall(c, (-80, -80, W + 80, H + 80), tile=84)
        glow(c, (1320, 420), 680, "#9E2E8A", 0.28)
        glow(c, (470, 390), 540, "#FF2649", 0.28)

        # NIGHT OWLS neon sign right wall.
        nf = font("neon", 84)
        text(c, "NIGHT", 1250, 220, nf, fill("#FF7AC8", 0.92), align="center", tracking=6)
        text(c, "OWLS", 1250, 312, nf, fill("#5BF2E4", 0.92), align="center", tracking=8)
        glow(c, (1250, 240), 340, "#FF4DB8", 0.26)

        # Left side hero ON AIR lightbox + station placard.
        _draw_on_air_box(c, 470, 385, 560, 195, lit=0.92 + 0.08 * math.sin(t * 2.2))
        c.drawPath(rrect(210, 540, 730, 625, 10), fill("#160E24", 0.9))
        c.drawPath(rrect(210, 540, 730, 625, 10), stroke("#594278", 3))
        text(c, "KNHT 99.1 FM  ·  LIVE STUDIO A", 470, 592, font("type", 24), fill("#D8C7EE", 0.88), align="center", tracking=3)

        # Vince standing behind studio desk.
        cast_member(c, vince, (1250, 965), 1.38, mood="smug")

        # Studio desk across the foreground.
        c.drawRect(skia.Rect.MakeLTRB(-60, 755, W + 60, H + 80), linear((0, 755), (0, H), [(0, "#38243E", 1), (0.08, "#22152A", 1), (1, "#0E0914", 1)]))
        c.drawLine(-60, 755, W + 60, 755, stroke("#8A5D8F", 4, 0.72))

        # Red £5,000 jackpot envelope on desk (no hands!).
        c.save()
        c.translate(1030, 742)
        c.rotate(-7)
        soft_shadow(c, rrect(-95, -52, 95, 52, 6), 4, 10, 12, 0.55)
        c.drawPath(rrect(-95, -52, 95, 52, 6), fill("#C62A3E"))
        c.drawPath(poly([(-95, -52), (0, 8), (95, -52)], False), stroke("#7A1523", 4))
        c.drawCircle(0, 6, 15, fill(MUSTARD))
        text(c, "£5,000", 0, 38, font("type", 18), fill("#FFE8BE", 0.9), align="center", tracking=2)
        c.restore()

        _draw_broadcast_mic(c, (1710, 795), (1440, 540))
        c.restore()

        _corner_tag(c, "KNHT 99.1 FM", "NIGHT OWLS · 11:57 PM")
        _wide_caption(c, t, "You're up late with Vince Valentine, and tonight, someone wins five grand.", 0.45, 4.4, "VINCE · ON AIR", until=5.1)

    # Shot 2: Control Room glass + mixing console + blind drops (5.2 - 8.8s)
    elif t < 8.8:
        blind = ease_in_out(span(t, 6.7, 7.9))
        # Dark control room upper wall.
        c.drawRect(skia.Rect.MakeWH(W, 560), linear((0, 0), (0, 560), [(0, "#1A0E29", 1), (1, "#0E0818", 1)]))
        _draw_on_air_box(c, 960, 88, 340, 96, lit=1.0)
        # Wide studio window.
        wx0, wy0, wx1, wy1 = 170, 168, 1750, 542
        c.save()
        c.clipRect(skia.Rect.MakeLTRB(wx0, wy0, wx1, wy1))
        _draw_acoustic_wall(c, (wx0, wy0, wx1, wy1), tile=64)
        glow(c, (960, 355), 520, "#9E2E8A", 0.30)
        text(c, "NIGHT OWLS", 420, 300, font("neon", 56), fill("#FF6FC3", 0.88), align="center", tracking=5)
        cast_member(c, vince, (1010, 690), 1.04, mood="smug")
        _draw_broadcast_mic(c, (1450, 565), (1190, 375))
        # Glass reflection streak.
        c.drawPath(poly([(320, wy0), (490, wy0), (260, wy1), (120, wy1)]), fill("#FFFFFF", 0.05))
        # Venetian blind pulling down.
        if blind > 0.01:
            by_end = lerp(wy0, wy1 + 4, blind)
            c.drawRect(skia.Rect.MakeLTRB(wx0, wy0, wx1, by_end), fill("#2B1B3E"))
            yy = wy0 + 14
            while yy < by_end:
                c.drawRect(skia.Rect.MakeLTRB(wx0, yy - 6, wx1, yy + 3), fill("#4B3368"))
                c.drawLine(wx0, yy + 4, wx1, yy + 4, stroke("#160D21", 3))
                yy += 22
        c.restore()
        c.drawPath(rrect(wx0, wy0, wx1, wy1, 8), stroke("#6E588A", 10))
        # Quiet please card taped to glass corner.
        c.drawPath(rrect(1555, 488, 1735, 530, 5), fill("#EFE6D5"))
        text(c, "QUIET PLEASE", 1645, 515, font("type", 17), fill("#241928"), align="center", tracking=1.5)

        sec = int(lerp(57, 60, span(t, 5.2, 8.8)))
        clk = "23:58:00" if sec >= 60 else f"23:57:{sec:02d}"
        _draw_mixing_console(c, 558, t, silent=False, clock_text=clk)
        _wide_caption(c, t, "And the Night Owl jackpot winner is... right after", 5.3, 8.2, "VINCE · ON AIR", until=8.75, y=988)

    # Shot 3: Silence alarm + Tess talkback (8.8 - 14.2s)
    elif t < 14.2:
        c.drawRect(skia.Rect.MakeWH(W, 560), linear((0, 0), (0, 560), [(0, "#140A1F", 1), (1, "#0B0612", 1)]))
        flash = 0.55 + 0.45 * math.sin(t * 7.2)
        _draw_on_air_box(c, 960, 88, 340, 96, lit=0.25 + 0.2 * flash)
        # Red alarm beacon top right.
        glow(c, (1765, 92), 200, "#FF2649", 0.45 * flash)
        c.drawCircle(1765, 92, 34, fill("#52111D"))
        c.drawCircle(1765, 92, 24, fill("#FF2E54", 0.75 + 0.25 * flash))

        # Closed blind window.
        wx0, wy0, wx1, wy1 = 170, 168, 1750, 542
        c.drawRect(skia.Rect.MakeLTRB(wx0, wy0, wx1, wy1), fill("#261738"))
        for yy in range(wy0 + 18, wy1, 22):
            c.drawRect(skia.Rect.MakeLTRB(wx0, yy - 6, wx1, yy + 3), fill("#422B5E"))
            c.drawLine(wx0, yy + 4, wx1, yy + 4, stroke("#130A1D", 3))
        c.drawPath(rrect(wx0, wy0, wx1, wy1, 8), stroke("#6E588A", 10))
        c.drawPath(rrect(1555, 488, 1735, 530, 5), fill("#EFE6D5"))
        text(c, "QUIET PLEASE", 1645, 515, font("type", 17), fill("#241928"), align="center", tracking=1.5)

        silent = t >= 9.35
        s_sec = min(9, max(0, int(t - 9.25)))
        c_sec = min(9, max(1, int(t - 8.5)))
        _draw_mixing_console(c, 558, t, silent=silent, clock_text=f"23:58:0{c_sec}", silence_sec=s_sec)
        # Subtle red tension wash.
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#FF1E42", 0.05 * flash if silent else 0.0))
        _wide_caption(c, t, "Vince? You're off air! Why's the blind down?", 10.6, 13.7, "TESS · TALKBACK", until=14.15, y=988)

    # Shot 4: Corridor panic + 4 suspects dramatic reveal (14.2 - 17.8s)
    elif t < 17.8:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#15091E", 1), (0.6, "#1E0F2C", 1), (1, "#0B0610", 1)]))
        flash = 0.55 + 0.45 * math.sin(t * 8.0)
        glow(c, (960, 420), 680, "#C92452", 0.25 + 0.14 * flash)
        _draw_on_air_box(c, 960, 92, 340, 96, lit=0.22)

        # Wide studio glass showing the 4 suspects in shocked spotlight!
        wx0, wy0, wx1, wy1 = 160, 180, 1760, 740
        c.drawRect(skia.Rect.MakeLTRB(wx0, wy0, wx1, wy1), linear((0, wy0), (0, wy1), [(0, "#241438", 1), (1, "#120A1E", 1)]))
        # Four vertical spotlights
        xs = [410, 775, 1145, 1510]
        names = ["VINCE VALENTINE", "TESS HOLLOWAY", "GUS MARLEY", "DARLA KINGSLEY"]
        for ch, sx, nm in zip([vince, tess, gus, darla], xs, names):
            glow(c, (sx, 480), 270, "#FF6C9A", 0.24)
            cast_member(c, ch, (sx, 690), 0.90, mood="shocked", lit=0.92)
            _nameplate(c, nm, sx, 722, bg="#1C0F29", fg="#FFF2F6", border="#FF648C")
        c.drawPath(rrect(wx0, wy0, wx1, wy1, 10), stroke("#7A588E", 8))

        # Silence readout bar below glass.
        text(c, "SILENCE  00:08", W / 2, 818, font("type", 38), fill("#FF4560", 0.72 + 0.28 * flash), align="center", tracking=6)
        _wide_caption(c, t, "Help! A man in a balaclava! He took the jackpot!", 14.4, 17.3, "VINCE · FROM THE CORRIDOR", until=17.75)

    # Shot 5: Neon Title Card (17.8 - 22.2s)
    else:
        p = smooth(span(t, 17.8, 19.0))
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#0F071A", 1), (0.5, "#1E0D2E", 1), (1, "#0B0512", 1)]))
        glow(c, (W / 2, 470), 620, "#FF3A9E", 0.26 * p)
        glow(c, (W / 2, 470), 420, "#4FF2E0", 0.14 * p)

        # Symmetrical radio-wave arcs framing the title across 16:9.
        for side in (-1, 1):
            for r in (360, 460, 560, 660):
                wave_a = (0.14 + 0.08 * math.sin(t * 2.8 - r * 0.01)) * p
                start = -32 if side == 1 else 148
                c.drawArc(
                    skia.Rect.MakeLTRB(W / 2 - r, 470 - r * 0.52, W / 2 + r, 470 + r * 0.52),
                    start, 64, False, stroke("#FF6EC7", 4.5, wave_a),
                )

        text(c, "CASE  002", W / 2, 295, font("type", 34), fill("#6CE7DC", p), align="center", tracking=10)
        flick = 0.88 + 0.12 * math.sin(t * 23) * (1 if math.sin(t * 3.1) > -0.6 else 0.4)
        nf = font("neon", 172)
        text(c, "DEAD AIR", W / 2, 535, nf, fill("#FF64C0", 0.28 * p * flick), align="center", tracking=14)
        text(c, "DEAD AIR", W / 2, 535, nf, fill("#FFF0FA", p * flick), align="center", tracking=14)
        sub_a = smooth(span(t, 18.6, 19.6))
        text(c, "Nine minutes of silence. £5,000 gone. Four people in the building.", W / 2, 668,
             font("body", 32), fill("#E4D8F0", sub_a * 0.92), align="center")

    _subtle_vignette(c, 0.42)
    for cut in (5.2, 8.8, 14.2, 17.8):
        _fade_dip(c, t, cut, 0.12)


# ===========================================================================
# CASE 003 — THE LAST COURSE (27.4s)
# ===========================================================================

def _draw_chocolate_dome(c: skia.Canvas, cx: float, cy: float, scale: float = 1.0, bitten: bool = False,
                         gold_leaf: bool = True, steam_t: float = 0.0) -> None:
    c.save()
    c.translate(cx, cy)
    c.scale(scale, scale)
    # Porcelain plate.
    soft_shadow(c, skia.Path.Oval(skia.Rect.MakeLTRB(-220, -45, 220, 68)), 0, 14, 16, 0.45)
    c.drawOval(skia.Rect.MakeLTRB(-220, -45, 220, 68), fill("#E8DFCF"))
    c.drawOval(skia.Rect.MakeLTRB(-190, -34, 190, 52), stroke("#C4B79E", 2.5, 0.7))
    # Chocolate smear underneath.
    c.drawPath(poly([(-130, 14), (-30, 32), (118, 22), (140, 10), (15, 16)], False), stroke("#3B1C12", 14, 0.9))
    # Glossy dome.
    dome = skia.Path()
    dome.moveTo(-118, 12)
    dome.cubicTo(-120, -108, 120, -108, 118, 12)
    dome.close()
    c.drawPath(dome, linear((-118, -96), (118, 16), [(0, "#6E3A24", 1), (0.5, "#3E1D11", 1), (1, "#210E08", 1)]))
    c.drawOval(skia.Rect.MakeLTRB(-68, -68, -14, -40), fill("#FFFFFF", 0.16))
    if bitten:
        # Scoop showing lighter mousse interior (no hands!).
        bite = skia.Path()
        bite.addOval(skia.Rect.MakeLTRB(26, -66, 118, 14))
        c.save()
        c.clipPath(dome)
        c.drawPath(bite, fill("#9D6A46"))
        c.drawOval(skia.Rect.MakeLTRB(44, -48, 112, 8), fill("#7A4D30"))
        c.restore()
    if gold_leaf:
        gl = poly([(-24, -76), (0, -96), (24, -76), (0, -56)])
        c.drawPath(gl, fill("#F5C954"))
        c.drawPath(gl, stroke("#FFF2B8", 2.2, 0.9))
        glow(c, (0, -76), 70, "#FFD86B", 0.35)
    # Soft steam wisps.
    for i in (-1, 0, 1):
        sw = skia.Path()
        sx = i * 44
        phase = steam_t * 1.4 + i
        sw.moveTo(sx, -102)
        sw.cubicTo(sx + math.sin(phase) * 16, -150, sx - math.sin(phase) * 16, -190, sx + math.sin(phase + 1) * 12, -238)
        c.drawPath(sw, stroke("#FFF3DF", 5, 0.10))
    c.restore()


def _draw_fountain_pen(c: skia.Canvas, x: float, y: float, angle_deg: float, length: float = 290) -> None:
    c.save()
    c.translate(x, y)
    c.rotate(angle_deg)
    # Gold nib pointing at (0, 0).
    c.drawPath(poly([(0, 0), (26, -11), (36, 0), (26, 11)]), fill("#EAB949"))
    c.drawLine(0, 0, 24, 0, stroke("#3A240E", 2))
    # Black & gold lacquer barrel.
    c.drawPath(rrect(32, -11, length, 11, 8), fill("#161116"))
    c.drawRect(skia.Rect.MakeLTRB(56, -11, 68, 11), fill("#EAB949"))
    c.drawRect(skia.Rect.MakeLTRB(length - 54, -11, length - 42, 11), fill("#EAB949"))
    c.drawLine(46, -5, length - 18, -5, stroke("#FFFFFF", 2.2, 0.22))
    c.restore()


def _draw_case003_scene(c: skia.Canvas, t: float) -> None:
    amelie, bertrand, olu, ruth = CAST_003

    # Shot 1: Maison Lune Exterior (0.0 - 3.8s)
    if t < 3.8:
        p = ease_in_out(t / 3.8)
        c.save()
        c.translate(W / 2, H / 2)
        c.scale(lerp(1.0, 1.05, p), lerp(1.0, 1.05, p))
        c.translate(-W / 2, -H / 2)

        # Evening Parisian exterior walls (dark emerald wood panelling).
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#12211C", 1), (0.7, "#0E1A16", 1), (1, "#0B0C0E", 1)]))
        # Fascia signboard.
        c.drawRect(skia.Rect.MakeLTRB(0, 0, W, 245), fill("#182B24"))
        c.drawLine(0, 245, W, 245, stroke("#D9AF5B", 6, 0.85))
        c.drawCircle(575, 132, 42, fill("#F3CA6D"))
        c.drawCircle(593, 124, 36, fill("#182B24"))
        text(c, "Maison Lune", 1015, 168, font("serif", 132), fill("#F3CA6D"), align="center", tracking=2)

        # Full-width burgundy/cream striped awning.
        ay0, ay1 = 248, 372
        stripe_w = 88
        for i, sx in enumerate(range(-40, W + 88, stripe_w)):
            c.drawRect(skia.Rect.MakeLTRB(sx, ay0, sx + stripe_w, ay1), fill("#8A2432" if i % 2 == 0 else "#EFE4CF"))
            c.drawCircle(sx + stripe_w / 2, ay1, stripe_w / 2, fill("#8A2432" if i % 2 == 0 else "#EFE4CF"))
        c.drawRect(skia.Rect.MakeLTRB(0, ay0, W, ay1 + 48), linear((0, ay0), (0, ay1 + 48), [(0, "#000000", 0.35), (1, "#000000", 0.0)]))

        # Three glowing arched dining windows.
        for wx in (360, 960, 1560):
            win = rrect(wx - 220, 445, wx + 220, 955, 18)
            c.drawPath(win, linear((wx, 445), (wx, 955), [(0, "#FFCC70", 1), (0.65, "#E0913D", 1), (1, "#7B3A18", 1)]))
            glow(c, (wx, 610), 330, "#FFB84F", 0.28)
            # Pendant globe lamp.
            c.drawLine(wx, 445, wx, 520, stroke("#26150E", 4))
            c.drawCircle(wx, 540, 34, fill("#FFF7DE"))
            glow(c, (wx, 540), 115, "#FFE5A3", 0.55)
            # Silhouette diners & candle.
            for dx in (-110, 110):
                c.drawCircle(wx + dx, 705, 36, fill("#24120B", 0.92))
                c.drawPath(rrect(wx + dx - 54, 742, wx + dx + 54, 920, 26), fill("#24120B", 0.92))
            c.drawRect(skia.Rect.MakeLTRB(wx - 150, 828, wx + 150, 955), fill("#F6ECDA"))
            c.drawRect(skia.Rect.MakeLTRB(wx - 5, 770, wx + 5, 828), fill("#FFF6D6"))
            glow(c, (wx, 758), 58, "#FFD166", 0.65)
            c.drawPath(win, stroke("#101D18", 16))
            c.drawLine(wx, 445, wx, 955, stroke("#101D18", 8))

        text(c, "Cuisine  ·  Vins", W / 2, 725, font("serif", 42), fill("#4A210D", 0.78), align="center", tracking=4)
        c.restore()

        _corner_tag(c, "8:00 PM", "MAISON LUNE", c1="#F3CA6D", c2="#D8C8AE")
        _wide_caption(c, t, "Maison Lune. Seven courses. The most feared critic in the country.", 0.4, 3.3, "CELESTE HART · FOOD CRITIC", until=3.75)

    # Shot 2: Course I — Oysters overhead (3.8 - 7.2s)
    elif t < 7.2:
        c.drawRect(skia.Rect.MakeWH(W, H), radial((760, 520), 1100, [(0, "#6E5D47", 1), (0.6, "#3C3228", 1), (1, "#1D1712", 1)]))
        glow(c, (720, 520), 500, "#FFE4B0", 0.16)
        # Wide white linen setting.
        ox, oy = 700, 535
        c.drawCircle(ox, oy, 330, fill("#C9D1D9", 0.92))
        c.drawCircle(ox, oy, 310, stroke("#90A0B2", 4))
        for i in range(6):
            ang = i * (math.pi / 3) - 0.3
            px, py = ox + math.cos(ang) * 182, oy + math.sin(ang) * 182
            c.save()
            c.translate(px, py)
            c.rotate(math.degrees(ang) + 90)
            c.drawOval(skia.Rect.MakeLTRB(-68, -92, 68, 92), fill("#4A5168"))
            c.drawOval(skia.Rect.MakeLTRB(-48, -68, 48, 68), fill("#E8DFD2"))
            c.drawOval(skia.Rect.MakeLTRB(-30, -40, 30, 44), fill("#B9B0A4"))
            c.restore()
        # Lemon wheel center.
        c.drawCircle(ox, oy, 68, fill("#F7D44D"))
        c.drawCircle(ox, oy, 54, fill("#FFF099"))
        for i in range(8):
            a = i * math.pi / 4
            c.drawLine(ox, oy, ox + math.cos(a) * 52, oy + math.sin(a) * 52, stroke("#E0B834", 3))
        # Wine glass & cutlery right side.
        c.drawCircle(1180, 290, 96, fill("#E8C884", 0.14))
        c.drawCircle(1180, 290, 96, stroke("#F5EAD6", 3, 0.45))
        text(c, "I", 1420, 470, font("serif", 168), fill("#F3CA6D", 0.95), align="center")
        text(c, "Oysters", 1420, 565, font("serif", 58), fill("#F4E8D2", 0.9), align="center")
        c.drawLine(1290, 608, 1550, 608, stroke("#D9AF5B", 2.5, 0.7))
        _wide_caption(c, t, "Course one. Oysters. Competent.", 4.0, 6.7, until=7.15)

    # Shot 3: Course II Soup (7.2 - 8.8s)
    elif t < 8.8:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#1A0F0A", 1), (0.65, "#2D180F", 1), (1, "#160B07", 1)]))
        glow(c, (960, 560), 540, "#FFA947", 0.25)
        # Marble counter.
        c.drawRect(skia.Rect.MakeLTRB(0, 740, W, H), linear((0, 740), (0, H), [(0, "#6E655D", 1), (1, "#3A342E", 1)]))
        # Copper ladle pouring golden soup.
        c.drawLine(250, 260, 930, 340, stroke("#C7834B", 18))
        c.drawPath(rrect(890, 315, 1030, 385, 28), fill("#B66E36"))
        c.drawRect(skia.Rect.MakeLTRB(948, 380, 972, 650), fill("#E89F38"))
        # Porcelain tureen.
        c.drawPath(rrect(700, 600, 1220, 815, 86), fill("#C9BFA9"))
        c.drawPath(rrect(700, 600, 1220, 815, 86), stroke("#8F826C", 4))
        c.drawOval(skia.Rect.MakeLTRB(716, 565, 1204, 645), fill("#D98526"))
        c.drawOval(skia.Rect.MakeLTRB(740, 578, 1180, 632), stroke("#F8CE6C", 4, 0.72))
        for i in range(-2, 3):
            sx = 960 + i * 74
            p = skia.Path()
            p.moveTo(sx, 535)
            p.cubicTo(sx + math.sin(t * 2 + i) * 28, 435, sx - math.sin(t * 2 + i) * 28, 355, sx + 10, 265)
            c.drawPath(p, stroke("#FFF2DA", 12, 0.14))
        text(c, "II", 1500, 420, font("serif", 156), fill("#F3CA6D"), align="center")
        text(c, "A soup", 1500, 505, font("serif", 54), fill("#F4E8D2"), align="center")
        _wide_caption(c, t, "Two. A soup with ambitions.", 7.25, 8.65, until=8.8)

    # Shot 4: Course III Kitchen ticket rail (8.8 - 10.2s)
    elif t < 10.2:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#1E120C", 1), (1, "#0E0805", 1)]))
        glow(c, (W / 2, 180), 680, "#FFB75A", 0.22)
        c.drawRect(skia.Rect.MakeLTRB(0, 175, W, 225), fill("#8C929C"))
        tickets = [
            ("TABLE 9", "OWNER", "1x TASTING", "Amélie", 300),
            ("TABLE 6", "COURSE 4", "3x TASTING", "A.D.", 740),
            ("TABLE 1", "CRITIC", "1x TASTING", "C. Hart", 1180),
            ("TABLE 4", "COURSE 5", "2x TASTING", "Ruth", 1620),
        ]
        for idx, (tbl, sub, body, sig, tx) in enumerate(tickets):
            c.save()
            c.translate(tx, 210)
            c.rotate(math.sin(t * 2.2 + idx * 1.1) * 1.4)
            soft_shadow(c, rrect(-155, 0, 155, 495, 4), 10, 16, 18, 0.5)
            c.drawPath(rrect(-155, 0, 155, 495, 4), fill("#D1C3A6"))
            text(c, "MAISON LUNE", 0, 56, font("type", 20), fill("#6B5B46"), align="center", tracking=2)
            c.drawLine(-122, 82, 122, 82, stroke("#4A3C2D", 2))
            text(c, tbl, 0, 168, font("display", 46), fill("#1D1612"), align="center")
            text(c, sub, 0, 224, font("display", 32), fill("#8C2D36" if idx == 0 else "#2E241C"), align="center")
            text(c, body, 0, 304, font("type", 24), fill("#3E3228"), align="center")
            c.drawLine(-112, 376, 112, 376, stroke("#7D6B55", 1.8))
            text(c, sig, 0, 440, font("serif", 44), fill("#2B2118"), align="center")
            c.restore()
        _wide_caption(c, t, "Three. I have had worse.", 8.85, 10.1, until=10.2)

    # Shot 5: Course IV Flambé fish (10.2 - 11.8s)
    elif t < 11.8:
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#23150E"))
        # Tiled backsplash.
        for gx in range(0, W, 120):
            c.drawLine(gx, 0, gx, 740, stroke("#3A2418", 2.5))
        for gy in range(0, 740, 120):
            c.drawLine(0, gy, W, gy, stroke("#3A2418", 2.5))
        # Range top.
        c.drawRect(skia.Rect.MakeLTRB(0, 735, W, H), fill("#171315"))
        for bx in (320, 640, 960, 1280, 1600):
            c.drawCircle(bx, 860, 48, stroke("#686168", 5))
            c.drawLine(bx, 860, bx + 28, 830, stroke("#A8A0A8", 5))
        # Leaping flames + copper pan + tossing fish.
        glow(c, (960, 560), 480, "#FF8A2B", 0.38)
        for i in range(-4, 5):
            fx = 960 + i * 76
            fh = 135 + 45 * math.sin(t * 14 + i * 1.4)
            c.drawPath(poly([(fx - 52, 680), (fx, 680 - fh), (fx + 52, 680)]), fill("#FF9636", 0.78))
            c.drawPath(poly([(fx - 26, 680), (fx, 680 - fh * 0.65), (fx + 26, 680)]), fill("#FFE278", 0.78))
        c.drawPath(rrect(580, 675, 1340, 725, 22), fill("#B66E36"))
        c.drawLine(1335, 695, 1620, 640, stroke("#3A3434", 22))
        # Fish arcing through air.
        arc_p = span(t, 10.2, 11.8)
        fy = 420 - math.sin(arc_p * math.pi) * 145
        c.save()
        c.translate(960, fy)
        c.rotate(lerp(-38, 22, arc_p))
        c.drawOval(skia.Rect.MakeLTRB(-135, -52, 135, 52), fill("#C9B48C"))
        c.drawPath(poly([(118, 0), (195, -58), (195, 58)]), fill("#A88C5D"))
        for sx in range(-80, 80, 28):
            c.drawLine(sx, -38, sx - 12, 38, stroke("#5C3D22", 6))
        c.drawCircle(-88, -12, 8, fill("#1D1612"))
        c.restore()
        text(c, "IV", 320, 340, font("serif", 156), fill("#F3CA6D"), align="center")
        _wide_caption(c, t, "Four. The fish is brave.", 10.25, 11.7, until=11.8)

    # Shot 6: Course V + HALF-SECOND GOLD-LEAF TWO-PLATES CLUE (11.8 - 13.4s)
    elif t < 13.4:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#1E110B", 1), (1, "#3A2115", 1)]))
        # Wood grain lines.
        for gy in range(80, H, 78):
            c.drawLine(0, gy, W, gy + 8, stroke("#140A06", 3, 0.35))
        if 12.45 <= t <= 13.05:
            # HIDDEN CLUE: Half a second of TWO dessert plates on the pass, one with gold leaf!
            glow(c, (W / 2, 500), 620, "#FFD86B", 0.22)
            _draw_chocolate_dome(c, 640, 560, scale=1.22, bitten=False, gold_leaf=True, steam_t=t)
            _draw_chocolate_dome(c, 1280, 560, scale=1.22, bitten=False, gold_leaf=False, steam_t=t + 1)
            text(c, "SERVICE PASS", W / 2, 160, font("type", 28), fill("#E8C478", 0.72), align="center", tracking=6)
        else:
            # Course V duck plate + silver service bell.
            c.drawCircle(900, 540, 265, fill("#EDE3D1"))
            c.drawCircle(900, 540, 215, stroke("#C7B596", 3))
            for i in range(5):
                c.drawOval(skia.Rect.MakeLTRB(750 + i * 42, 470, 818 + i * 42, 600), fill("#9E3D42"))
            c.drawOval(skia.Rect.MakeLTRB(975, 480, 1085, 595), fill("#EBC454"))
            # Service bell right.
            c.drawPath(rrect(1335, 360, 1515, 455, 78), fill("#C6CCD4"))
            c.drawRect(skia.Rect.MakeLTRB(1320, 445, 1530, 468), fill("#7C838C"))
            c.drawCircle(1425, 348, 16, fill("#E8ECF2"))
            text(c, "V", 360, 480, font("serif", 168), fill("#F3CA6D"), align="center")
        _wide_caption(c, t, "Course five. Fine.", 11.85, 13.25, until=13.4)

    # Shot 7: Course VI notebook strike (13.4 - 15.0s)
    elif t < 15.0:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#1D100A", 1), (1, "#0E0704", 1)]))
        glow(c, (960, 520), 620, "#FFD78E", 0.16)
        # Wide critic notepad centered.
        c.save()
        c.translate(960, 520)
        c.rotate(-2.2)
        soft_shadow(c, rrect(-520, -330, 520, 330, 8), 16, 24, 24, 0.55)
        c.drawPath(rrect(-520, -330, 520, 330, 8), fill("#E6DAC2"))
        for ly in range(-210, 290, 74):
            c.drawLine(-450, ly, 450, ly, stroke("#B8A98E", 2.2))
        lines = ["I.   Oysters. Competent.", "II.  A soup with ambitions.", "III. I have had worse.", "IV.  The fish is brave.", "V.   Fine."]
        for i, ln in enumerate(lines):
            text(c, ln, -420, -225 + i * 74, font("serif", 44), fill("#2A211B"), tracking=0.5)
        strike = span(t, 13.9, 14.5)
        if strike > 0:
            c.drawLine(-315, 58, lerp(-315, -195, strike), 58, stroke("#9A222E", 6))
        _draw_fountain_pen(c, lerp(-280, -140, strike), 58, -42)
        c.restore()
        text(c, "VI", 250, 340, font("serif", 156), fill("#F3CA6D"), align="center")
        _wide_caption(c, t, "Six.", 13.45, 14.6, until=14.95)

    # Shot 8: Course VII Chocolate Dome & Dropping Pen (15.0 - 19.8s)
    elif t < 19.8:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#4B131E", 1), (0.6, "#6A1B2A", 1), (1, "#3A0D16", 1)]))
        glow(c, (540, 480), 480, "#FFD884", 0.22)
        # Left side: glossy chocolate dome with gold leaf (bite taken at t>=17.0).
        _draw_chocolate_dome(c, 540, 545, scale=1.55, bitten=(t >= 17.0), gold_leaf=True, steam_t=t)
        # Silver fork beside plate (NO hands!).
        c.save()
        c.translate(820, 460)
        c.rotate(26)
        c.drawPath(rrect(-14, -140, 14, 150, 10), fill("#C6CCD4"))
        for tx in (-12, 0, 12):
            c.drawLine(tx, -140, tx, -196, stroke("#C6CCD4", 6))
        c.restore()
        # Right side: critic's notebook + trail-off ink line.
        nx0, ny0, nx1, ny1 = 1010, 210, 1810, 795
        soft_shadow(c, rrect(nx0, ny0, nx1, ny1, 8), 10, 18, 22, 0.5)
        c.drawPath(rrect(nx0, ny0, nx1, ny1, 8), fill("#D2C3A6"))
        for ly in range(ny0 + 95, ny1 - 40, 74):
            c.drawLine(nx0 + 50, ly, nx1 - 50, ly, stroke("#B8A98E", 2))
        c.drawCircle(1690, 355, 82, stroke("#7A2B26", 4, 0.22))  # wine ring stain
        if t >= 15.6:
            text(c, "VII. Chocolate, salt", nx0 + 68, 390, font("serif", 50), fill("#211914"))
        if t >= 16.5:
            text(c, "and smoke. Finally,", nx0 + 68, 464, font("serif", 50), fill("#211914"))
        if t >= 17.4:
            text(c, "a reason to", nx0 + 68, 538, font("serif", 50), fill("#211914"))
        trail = span(t, 17.9, 19.2)
        if trail > 0:
            tp = skia.Path()
            tp.moveTo(1320, 534)
            tp.cubicTo(1430, 538, 1520, 625, lerp(1320, 1790, trail), lerp(534, 710, trail))
            c.drawPath(tp, stroke("#1D1614", 5))
        pen_x = lerp(1320, 1765, trail)
        pen_y = lerp(534, 700, trail)
        _draw_fountain_pen(c, pen_x, pen_y, lerp(-52, 24, trail))

    # Shot 9: 9:52 PM Collapse + 4 shocked suspects behind pass window (19.8 - 23.6s)
    elif t < 23.6:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#240B10", 1), (0.6, "#3C131C", 1), (1, "#18060A", 1)]))
        glow(c, (960, 440), 580, "#FFD180", 0.34)
        # Warm glowing kitchen pass window centered.
        px0, py0, px1, py1 = 290, 195, 1630, 690
        c.drawPath(rrect(px0, py0, px1, py1, 14), linear((0, py0), (0, py1), [(0, "#E0B46C", 1), (1, "#8A5E2B", 1)]))
        for hx in range(px0 + 95, px1, 165):
            c.drawCircle(hx, py0 + 44, 24, fill("#54381A"))
        xs = [495, 805, 1115, 1425]
        names = ["AMÉLIE DURET", "BERTRAND CARRÉ", "OLU BELLO", "RUTH VALE"]
        for ch, sx, nm in zip([amelie, bertrand, olu, ruth], xs, names):
            cast_member(c, ch, (sx, 628), 0.88, mood="shocked")
            _nameplate(c, nm, sx, 658, bg="#26140D", fg="#FFF2D6", border="#E8BE6E")
        c.drawPath(rrect(px0, py0, px1, py1, 14), stroke("#4C2B14", 12))

        # Foreground candlelit table with half-eaten chocolate dome & wine glass.
        c.drawRect(skia.Rect.MakeLTRB(0, 765, W, H), linear((0, 765), (0, H), [(0, "#5C1624", 1), (1, "#2A0810", 1)]))
        _draw_chocolate_dome(c, 960, 825, scale=0.78, bitten=True, gold_leaf=True, steam_t=t)
        c.drawRect(skia.Rect.MakeLTRB(335, 620, 365, 825), fill("#F6E9CE"))
        glow(c, (350, 595), 110, "#FFCF68", 0.52)
        c.drawOval(skia.Rect.MakeLTRB(338, 565, 362, 616), fill("#FFE58F"))

        _corner_tag(c, "9:52 PM", "Celeste Hart collapses at Table 1. She will recover.", c1="#F3CA6D", c2="#EEDEC2")
        _wide_caption(c, t, "Not in my kitchen! Not tonight!", 20.1, 23.1, "AMÉLIE DURET · HEAD CHEF", until=23.55)

    # Shot 10: Title Card (23.6 - 27.4s)
    else:
        p = smooth(span(t, 23.6, 24.8))
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#0E0706", 1), (0.5, "#1C0E0B", 1), (1, "#090403", 1)]))
        glow(c, (W / 2, 480), 620, "#D9A441", 0.18 * p)
        # Subtle warm golden dust motes.
        rnd = random.Random(303)
        for _ in range(55):
            mx = rnd.uniform(140, W - 140)
            my = (rnd.uniform(0, H) - t * rnd.uniform(14, 34)) % H
            mr = rnd.uniform(2, 5.5)
            c.drawCircle(mx, my, mr, fill("#F7D47A", rnd.uniform(0.15, 0.45) * p))
        text(c, "CASE  003", W / 2, 315, font("type", 34), fill("#D9B266", p), align="center", tracking=10)
        text(c, "The Last Course", W / 2, 515, font("serif", 168), fill("#F7D488", p), align="center", tracking=2)
        sub_a = smooth(span(t, 24.4, 25.5))
        text(c, "Seven courses. Four people touched that dinner.", W / 2, 635, font("serif", 36), fill("#E8D9C2", sub_a * 0.9), align="center")

    _subtle_vignette(c, 0.46)
    for cut in (3.8, 7.2, 8.8, 10.2, 11.8, 13.4, 15.0, 19.8, 23.6):
        _fade_dip(c, t, cut, 0.11)


# ===========================================================================
# CASE 004 — SNOWED IN (27.0s) — ZERO FALLING SNOW!
# ===========================================================================

def _draw_pinecrest_exterior(c: skia.Canvas, t: float, road_closed: float = 0.0, frosty: float = 0.0) -> None:
    # Deep alpine night sky + emerald-teal aurora ribbons (NO falling snow!).
    c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, 680), [(0, "#041226", 1), (0.55, "#0B2446", 1), (1, "#183B66", 1)]))
    # Crisp static stars.
    rnd = random.Random(404)
    for _ in range(95):
        sx, sy = rnd.uniform(0, W), rnd.uniform(0, 480)
        sr = rnd.uniform(1.2, 3.0)
        c.drawCircle(sx, sy, sr, fill("#E8F3FF", 0.35 + 0.5 * abs(math.sin(t * 1.4 + sx))))
    # Full moon right sky.
    glow(c, (1520, 165), 280, "#9ED4FF", 0.24)
    c.drawCircle(1520, 165, 72, fill("#EEF6FF"))
    c.drawCircle(1502, 155, 62, fill("#DCEBFF", 0.35))
    # Aurora ribbons sweeping across the sky.
    for band, col, yoff in ((0, "#2CF2C4", 190), (1, "#4AE8FF", 250)):
        ap = skia.Path()
        ap.moveTo(-40, yoff + 90)
        for x in range(-40, W + 80, 90):
            yy = yoff + math.sin(x * 0.004 + t * 0.35 + band) * 58 + math.cos(x * 0.009 - t * 0.2) * 26
            ap.lineTo(x, yy)
        ap.lineTo(W + 40, yoff + 220)
        ap.lineTo(-40, yoff + 220)
        ap.close()
        c.drawPath(ap, linear((0, yoff - 50), (0, yoff + 220), [(0, col, 0.0), (0.4, col, 0.22), (1, col, 0.0)]))

    # Distant snowy mountain peaks.
    c.drawPath(poly([(-40, 740), (240, 410), (560, 620), (940, 340), (1320, 590), (1680, 385), (W + 40, 700), (W + 40, 960), (-40, 960)]),
               fill("#1D3960"))
    c.drawPath(poly([(-40, 760), (420, 480), (740, 640), (1180, 435), (1560, 650), (W + 40, 540), (W + 40, 960), (-40, 960)]),
               fill("#2C4F7A"))
    # Settled snow ground.
    c.drawRect(skia.Rect.MakeLTRB(0, 745, W, H), linear((0, 745), (0, H), [(0, "#C9DDF0", 1), (0.4, "#9EBAD4", 1), (1, "#5F7C9E", 1)]))

    # Pine tree silhouettes framing left and right.
    for px, sc in ((120, 1.05), (255, 0.92), (390, 0.8), (1530, 0.84), (1675, 0.96), (1815, 1.1)):
        for tier in range(3):
            tw = (88 - tier * 18) * sc
            ty = 785 - tier * 88 * sc
            c.drawPath(poly([(px - tw, ty), (px, ty - 115 * sc), (px + tw, ty)]), fill("#16314A"))
            c.drawPath(poly([(px - tw * 0.65, ty - 42 * sc), (px, ty - 115 * sc), (px + tw * 0.65, ty - 42 * sc)]), fill("#DCEAF7", 0.72))

    # Centered warm timber Pinecrest Lodge.
    lx0, lx1, ly0, ly1 = 590, 1330, 520, 815
    # Snow-covered driveway path.
    c.drawPath(poly([(860, 815), (1060, 815), (1240, H), (680, H)]), fill("#8BA6C4", 0.7))
    # Lodge walls.
    c.drawRect(skia.Rect.MakeLTRB(lx0, ly0, lx1, ly1), fill("#4B2C1B"))
    for log_y in range(ly0 + 18, ly1, 24):
        c.drawLine(lx0, log_y, lx1, log_y, stroke("#331D11", 3.5))
    # Warm glowing attic A-frame gable + main roof with thick settled snow.
    c.drawPath(poly([(lx0 - 65, ly0 + 10), (960, 295), (lx1 + 65, ly0 + 10)]), fill("#4B2C1B"))
    c.drawPath(poly([(815, 488), (960, 348), (1105, 488)]), fill("#FFE291"))
    glow(c, (960, 440), 220, "#FFBC57", 0.42)
    c.drawPath(poly([(815, 488), (960, 348), (1105, 488)]), stroke("#3A2013", 9))
    c.drawLine(960, 348, 960, 488, stroke("#3A2013", 7))
    # Thick settled snow roof cap.
    c.drawPath(poly([(lx0 - 95, ly0 + 20), (960, 270), (lx1 + 95, ly0 + 20), (lx1 + 60, ly0 + 42), (960, 312), (lx0 - 60, ly0 + 42)]),
               fill("#F2F7FC"))
    # Chimney.
    c.drawRect(skia.Rect.MakeLTRB(1125, 318, 1205, 435), fill("#5B616E"))
    # Warm glowing ground windows + front door + wreath.
    for wx in (695, 1100):
        c.drawRect(skia.Rect.MakeLTRB(wx, 635, wx + 130, 745), fill("#FFD578"))
        glow(c, (wx + 65, 690), 175, "#FFB94D", 0.36)
        c.drawRect(skia.Rect.MakeLTRB(wx, 635, wx + 130, 745), stroke("#361E11", 8))
        c.drawLine(wx + 65, 635, wx + 65, 745, stroke("#361E11", 6))
        c.drawLine(wx, 690, wx + 130, 690, stroke("#361E11", 6))
    c.drawPath(rrect(910, 625, 1010, 815, 10), fill("#331B10"))
    c.drawCircle(960, 690, 24, stroke("#2F7D4C", 11))
    c.drawCircle(960, 668, 7, fill("#C92E3B"))
    # Signboard.
    c.drawPath(rrect(835, 558, 1085, 608, 6), fill("#2B190F"))
    c.drawPath(rrect(835, 558, 1085, 608, 6), stroke("#C9A063", 3))
    text(c, "Pinecrest Lodge", 960, 592, font("serif", 28), fill("#F7D896"), align="center")

    # Optional ROAD CLOSED barricade (opening shot).
    if road_closed > 0.01:
        by = lerp(1180, 770, road_closed)
        soft_shadow(c, rrect(620, by - 80, 1300, by + 40, 12), 0, 12, 18, 0.45)
        c.drawPath(rrect(640, by - 78, 1280, by + 18, 10), fill("#F4F6F9"))
        c.drawPath(rrect(640, by - 78, 1280, by + 18, 10), stroke("#B62E32", 6))
        text(c, "ROAD CLOSED", 960, by - 10, font("display", 78), fill("#C62C33"), align="center", tracking=4)
        for sx in range(650, 1260, 80):
            c.drawPath(poly([(sx, by + 35), (sx + 40, by + 35), (sx + 18, by + 76), (sx - 22, by + 76)]), fill("#C62C33"))
            c.drawPath(poly([(sx + 40, by + 35), (sx + 80, by + 35), (sx + 58, by + 76), (sx + 18, by + 76)]), fill("#F2F4F8"))

    # Optional frosty crystal frame corners on title card (NO falling snow!).
    if frosty > 0.01:
        for cx, cy, sx, sy in ((0, 0, 1, 1), (W, 0, -1, 1)):
            c.save()
            c.translate(cx, cy)
            c.scale(sx, sy)
            for ang in (14, 28, 42, 58, 72):
                rad = math.radians(ang)
                length = 280 * frosty
                c.drawLine(0, 0, math.cos(rad) * length, math.sin(rad) * length, stroke("#DDF0FF", 3.5, 0.36 * frosty))
                c.drawLine(math.cos(rad) * length * 0.6, math.sin(rad) * length * 0.6,
                           math.cos(rad) * length * 0.6 + 34, math.sin(rad) * length * 0.6 - 16, stroke("#DDF0FF", 2.2, 0.3 * frosty))
            c.restore()


def _draw_camcorder_hud(c: skia.Canvas, clock_str: str, t: float, alpha: float = 0.88) -> None:
    blink = 1.0 if math.sin(t * 5.0) > -0.2 else 0.25
    c.drawCircle(92, 82, 12, fill("#FF334B", blink * alpha))
    text(c, "REC", 118, 92, font("type", 28), fill("#EEF4FA", alpha), tracking=3)
    text(c, clock_str, W - 76, 92, font("type", 28), fill("#EEF4FA", alpha), align="right", tracking=3)
    # Four subtle corner viewfinders.
    m, ln = 52, 44
    for x, y, dx, dy in ((m, m, ln, ln), (W - m, m, -ln, ln), (m, H - m, ln, -ln), (W - m, H - m, -ln, -ln)):
        c.drawLine(x, y, x + dx, y, stroke("#DCE8F5", 3, alpha * 0.45))
        c.drawLine(x, y, x, y + dy, stroke("#DCE8F5", 3, alpha * 0.45))


def _draw_clock(c: skia.Canvas, cx: float, cy: float, r: float, sec_pos: float) -> None:
    soft_shadow(c, skia.Path.Circle(cx, cy, r), 0, 14, 22, 0.55)
    c.drawCircle(cx, cy, r + 14, fill("#B5893C"))
    c.drawCircle(cx, cy, r, fill("#E3D4B3"))
    c.drawCircle(cx, cy, r, stroke("#C79E4C", 8))
    numerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
    for i, n in enumerate(numerals):
        a = i * math.pi / 6 - math.pi / 2
        text(c, n, cx + math.cos(a) * (r * 0.78), cy + math.sin(a) * (r * 0.78) + 12, font("serif", r * 0.14), fill("#2B2118"), align="center")
    text(c, "PINECREST", cx, cy + r * 0.34, font("type", r * 0.08), fill("#7A6546"), align="center", tracking=2)
    # Hour & minute hands nearly at XII, sweeping red second hand.
    c.drawLine(cx, cy, cx, cy - r * 0.56, stroke("#1F1814", 8))
    c.drawLine(cx, cy, cx - 10, cy - r * 0.44, stroke("#1F1814", 10))
    sa = sec_pos * math.pi * 2 - math.pi / 2
    c.drawLine(cx, cy, cx + math.cos(sa) * r * 0.7, cy + math.sin(sa) * r * 0.7, stroke("#B82B35", 4))
    c.drawCircle(cx, cy, 10, fill("#1F1814"))


def _draw_aurora_necklace(c: skia.Canvas, cx: float, cy: float, scale: float = 1.0, present: bool = True, t: float = 0.0) -> None:
    c.save()
    c.translate(cx, cy)
    c.scale(scale, scale)
    # Display chain arc or empty brass hooks.
    if present:
        arc = skia.Path()
        arc.moveTo(-140, -160)
        arc.cubicTo(-95, 50, 95, 50, 140, -160)
        c.drawPath(arc, stroke("#9FD8FF", 10, 0.9))
        for i in range(9):
            u = i / 8
            px = lerp(-128, 128, u)
            py = lerp(-115, -115, u) + math.sin(u * math.pi) * 142
            c.drawCircle(px, py, 14, fill("#DCEEFF"))
            c.drawCircle(px, py, 14, stroke("#68A8E0", 3))
        # Center pendant diamond.
        c.drawPath(poly([(0, 12), (42, 72), (0, 134), (-42, 72)]), fill("#EAF6FF"))
        c.drawPath(poly([(0, 12), (42, 72), (0, 100), (-42, 72)]), fill("#8FD2FF", 0.65))
        spark = 0.65 + 0.35 * math.sin(t * 7.5)
        glow(c, (0, 62), 140, "#B8E8FF", 0.55 * spark)
    else:
        # Empty brass neck-hooks!
        for hx in (-72, 72):
            c.drawCircle(hx, -96, 8, fill("#C9A04F"))
    c.restore()


def _draw_case004_scene(c: skia.Canvas, t: float) -> None:
    otto, lily, reginald, greta = CAST_004

    # Shot 1: Pinecrest Lodge Exterior + ROAD CLOSED (0.0 - 4.2s)
    if t < 4.2:
        p = ease_in_out(t / 4.2)
        c.save()
        c.translate(W / 2, H / 2)
        c.scale(lerp(1.0, 1.06, p), lerp(1.0, 1.06, p))
        c.translate(-W / 2, -H / 2)
        rc = 1.0 - ease_in_out(span(t, 1.8, 3.0))
        _draw_pinecrest_exterior(c, t, road_closed=rc)
        c.restore()
        _corner_tag(c, "NEW YEAR'S EVE", "11:58 PM", c1="#E8F3FF", c2="#A6D0F5")
        _wide_caption(c, t, "The road closed at six. Nobody in. Nobody out.", 0.45, 3.7, until=4.15)

    # Shot 2: Lodge Lounge & The Aurora Vitrine (4.2 - 7.6s)
    elif t < 7.6:
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#3E2416"))
        for ly in range(0, H, 62):
            c.drawLine(0, ly, W, ly, stroke("#29170D", 4))
        # Left: stone fireplace + Otto in leather armchair.
        c.drawRect(skia.Rect.MakeLTRB(120, 420, 580, 910), fill("#545A63"))
        for row_i, sy in enumerate(range(436, 900, 42)):
            off = 28 if row_i % 2 else 0
            for sx in range(124 + off, 565, 76):
                c.drawPath(rrect(sx, sy, min(sx + 68, 574), sy + 34, 4), fill("#646B76" if (sx + row_i) % 3 else "#4A505A"))
        c.drawPath(rrect(104, 405, 596, 434, 6), fill("#3E2414"))
        c.drawRect(skia.Rect.MakeLTRB(195, 560, 505, 860), fill("#1D1412"))
        glow(c, (350, 740), 340, "#FF8A38", 0.45 + 0.08 * math.sin(t * 11))
        for i in range(-1, 2):
            c.drawPath(poly([(350 + i * 52 - 38, 860), (350 + i * 52, 680 - (i == 0) * 55), (350 + i * 52 + 38, 860)]), fill("#FF9938"))
        # Armchair & Otto.
        c.drawPath(rrect(620, 520, 930, 860, 38), fill("#6B2E22"))
        cast_member(c, otto, (775, 920), 0.92, mood="nervous")
        _draw_clock(c, 580, 290, 128, lerp(0.84, 0.94, span(t, 4.2, 7.6)))

        # Right: illuminated THE AURORA pedestal.
        c.drawRect(skia.Rect.MakeLTRB(1180, 215, 1620, 690), fill("#102145"))
        c.drawRect(skia.Rect.MakeLTRB(1180, 215, 1620, 690), stroke("#C9A04F", 10))
        _draw_aurora_necklace(c, 1400, 435, scale=0.88, present=True, t=t)
        c.drawPath(rrect(1260, 718, 1540, 770, 6), fill("#C9A04F"))
        text(c, "THE AURORA", 1400, 752, font("type", 24), fill("#241908"), align="center", tracking=2)
        c.drawPath(rrect(1180, 150, 1465, 206, 8), fill("#0E1A30", 0.9))
        text(c, "THE AURORA · £180,000", 1322, 186, font("type", 18), fill("#BFE2FF"), align="center", tracking=1.5)

        _draw_camcorder_hud(c, "23:58", t)
        _wide_caption(c, t, "Four people. One diamond necklace.", 4.4, 7.2, until=7.55)

    # Shot 3: Quick-cut New Year's countdown 10 -> 1 (7.6 - 14.8s)
    elif t < 14.8:
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#2B1910"))
        for ly in range(0, H, 68):
            c.drawLine(0, ly, W, ly, stroke("#1B0F09", 4))
        if t < 8.8:
            # 10 — Brass clock close-up.
            glow(c, (720, 500), 480, "#FFD78E", 0.25)
            _draw_clock(c, 720, 520, 310, lerp(0.9, 0.98, span(t, 7.6, 8.8)))
            text(c, "10", 1370, 595, font("frost", 240), fill("#F7FCFF"), align="center")
        elif t < 10.0:
            # 9 — Frosted New Year's cake on silver stand with sparkler.
            glow(c, (960, 290), 340, "#FFD97A", 0.48)
            # Silver pedestal stand.
            c.drawRect(skia.Rect.MakeLTRB(944, 795, 976, 915), fill("#8A96A6"))
            c.drawOval(skia.Rect.MakeLTRB(815, 895, 1105, 945), fill("#A4B0C0"))
            c.drawOval(skia.Rect.MakeLTRB(680, 775, 1240, 830), fill("#BCC6D4"))
            # Warm cream cake tiers & holly icing drips.
            c.drawPath(rrect(735, 595, 1185, 795, 22), fill("#C7CED6"))
            c.drawPath(rrect(735, 595, 1185, 795, 22), stroke("#98A4B3", 4))
            c.drawOval(skia.Rect.MakeLTRB(735, 565, 1185, 628), fill("#E3E7EC"))
            for dx in range(765, 1165, 52):
                drip_h = 34 + (dx % 3) * 14
                c.drawPath(rrect(dx - 16, 595, dx + 16, 595 + drip_h, 14), fill("#E3E7EC"))
            # Holly leaves & red berries around top edge.
            for hx in range(785, 1155, 68):
                c.drawPath(poly([(hx - 20, 600), (hx, 586), (hx + 20, 600), (hx, 612)]), fill("#2E7D4C"))
                c.drawCircle(hx - 6, 598, 6, fill("#C92E3B"))
                c.drawCircle(hx + 6, 600, 6, fill("#C92E3B"))
            c.drawLine(960, 300, 960, 588, stroke("#9BA6B5", 8))
            for i in range(18):
                a = i * (math.pi * 2 / 18) + t * 5
                ln = 46 + 26 * (i % 3)
                c.drawLine(960, 295, 960 + math.cos(a) * ln, 295 + math.sin(a) * ln, stroke("#FFE99B", 4))
            text(c, "9", 430, 560, font("frost", 240), fill("#F7FCFF"), align="center")
        elif t < 11.2:
            # 7 — Aurora diamond close-up.
            c.drawRect(skia.Rect.MakeWH(W, H), fill("#0F2147"))
            _draw_aurora_necklace(c, 960, 495, scale=1.55, present=True, t=t)
            c.drawPath(rrect(800, 815, 1120, 882, 8), fill("#D1A955"))
            text(c, "THE AURORA", 960, 858, font("type", 28), fill("#241908"), align="center", tracking=2)
            text(c, "7", 360, 510, font("frost", 220), fill("#F7FCFF"), align="center")
        elif t < 12.6:
            # 6 / 5 — Reginald at microphone with warm stage bokeh.
            glow(c, (960, 480), 620, "#FFB85E", 0.25)
            for bx, by, br in ((280, 240, 75), (1640, 260, 92), (1490, 680, 60), (360, 720, 68)):
                c.drawCircle(bx, by, br, fill("#FFD791", 0.14))
            cast_member(c, reginald, (960, 865), 1.32, mood="smug")
            c.drawLine(1165, 515, 1165, 960, stroke("#181210", 12))
            c.drawOval(skia.Rect.MakeLTRB(1135, 455, 1195, 535), fill("#8A93A0"))
            num = "6" if t < 11.9 else "5"
            text(c, num, 1510, 540, font("frost", 230), fill("#F7FCFF"), align="center")
        else:
            # 3 -> 2 -> 1 — Confetti celebration (NOT snow!).
            glow(c, (960, 420), 680, "#FFD788", 0.30)
            # Bunting across full width.
            c.drawLine(0, 120, W, 120, stroke("#F5EAD2", 4, 0.7))
            for i, ch in enumerate("HAPPY NEW YEAR"):
                bx = lerp(180, W - 180, i / 13)
                c.drawPath(poly([(bx - 42, 120), (bx + 42, 120), (bx, 220)]), fill("#C93A48" if i % 2 == 0 else "#2E7E78"))
                text(c, ch, bx, 178, font("display", 38), fill("#FFF6E4"), align="center")
            cast_member(c, reginald, (1240, 870), 1.15, mood="idle")
            # Colorful festive confetti rectangles (clearly NOT snow).
            rnd = random.Random(12)
            cols = ("#FF6B8A", "#FFD166", "#58E8C4", "#7BB8FF", "#F59E42")
            for i in range(65):
                cx = rnd.uniform(60, W - 60)
                cy = (rnd.uniform(0, H) + t * rnd.uniform(110, 210)) % H
                c.save()
                c.translate(cx, cy)
                c.rotate(t * 140 + i * 33)
                c.drawRect(skia.Rect.MakeLTRB(-10, -5, 10, 5), fill(cols[i % len(cols)], 0.9))
                c.restore()
            num = "3" if t < 13.35 else ("2" if t < 14.05 else "1")
            text(c, num, 640, 595, font("frost", 300), fill("#FFFFFF"), align="center")
            # Foreground party-hat crowd silhouettes.
            for idx, gx in enumerate(range(140, W - 80, 175)):
                c.drawCircle(gx, 1025, 48, fill("#0A0606"))
                c.drawPath(rrect(gx - 68, 1055, gx + 68, 1140, 28), fill("#0A0606"))
                c.drawPath(poly([(gx - 28, 985), (gx, 912), (gx + 28, 985)]), fill("#C93A48" if idx % 2 else "#2E7E78"))

    # Shot 4: Midnight blackout — camcorder audio captions (14.8 - 19.8s)
    elif t < 19.8:
        c.drawRect(skia.Rect.MakeWH(W, H), fill("#020408"))
        # Subtle blue night-vision scanlines.
        for sy in range(0, H, 12):
            c.drawLine(0, sy, W, sy, stroke("#26446B", 1.5, 0.14))
        sec = int(lerp(19, 110, span(t, 14.8, 19.8)))
        _draw_camcorder_hud(c, f"00:{sec // 60:02d}:{sec % 60:02d}", t, alpha=0.65)
        if t < 16.5:
            label = "[ screams ]"
        elif t < 18.0:
            label = "[ a door ]"
        else:
            label = "[ footsteps, in the snow ]"
        text(c, label, W / 2, H / 2 + 12, font("type", 52), fill("#E4EDF7", 0.92), align="center", tracking=4)

    # Shot 5: Lights back on — empty vitrine + 4 shocked suspects (19.8 - 23.2s)
    elif t < 23.2:
        c.drawRect(skia.Rect.MakeWH(W, H), linear((0, 0), (0, H), [(0, "#0C1B3B", 1), (0.55, "#152B5C", 1), (1, "#0B1630", 1)]))
        # Brass vitrine frame across full widescreen.
        vx0, vy0, vx1, vy1 = 190, 120, 1730, 810
        c.drawPath(rrect(vx0, vy0, vx1, vy1, 14), linear((0, vy0), (0, vy1), [(0, "#102247", 1), (1, "#19356E", 1)]))
        # Empty necklace hooks at top center.
        _draw_aurora_necklace(c, W / 2, 330, scale=1.05, present=False, t=t)
        # Reflected shocked cast lineup inside glass.
        xs = [440, 785, 1135, 1480]
        names = ["SIR REGINALD", "OTTO BRENNAN", "LILY CHEN", "GRETA HOLM"]
        for ch, sx, nm in zip([reginald, otto, lily, greta], xs, names):
            cast_member(c, ch, (sx, 670), 0.88, mood="shocked", lit=0.88)
            _nameplate(c, nm, sx, 704, bg="#0F1F3E", fg="#EBF4FF", border="#D1A955")
        c.drawPath(rrect(vx0, vy0, vx1, vy1, 14), stroke("#C9A04F", 10))
        # Empty gold plaque (clear of caption speaker label).
        c.drawPath(rrect(W / 2 - 190, 758, W / 2 + 190, 828, 8), fill("#D1A955"))
        text(c, "THE AURORA · Lot 1", W / 2, 802, font("type", 28), fill("#241908"), align="center", tracking=2)

        _draw_camcorder_hud(c, "00:02:05", t)
        _wide_caption(c, t, "Nobody leaves this room. Not that anyone could.", 20.0, 22.8, "DAME AGATHA ASHFORD", until=23.15, y=975)

    # Shot 6: Frosty Title Card (23.2 - 27.0s) — ZERO falling snow!
    else:
        p = smooth(span(t, 23.2, 24.4))
        _draw_pinecrest_exterior(c, t, road_closed=0.0, frosty=p)
        text(c, "CASE  004", W / 2, 168, font("type", 34), fill("#B6DAFA", p), align="center", tracking=10)
        glow(c, (W / 2, 290), 500, "#7CE8D8", 0.24 * p)
        text(c, "Snowed In", W / 2, 330, font("frost", 184), fill("#F7FCFF", p), align="center", tracking=4)
        _wide_caption(c, t, "It's still in this lodge. So is the person who took it.", 23.8, 26.5, until=27.0)

    _subtle_vignette(c, 0.36)
    for cut in (4.2, 7.6, 14.8, 19.8, 23.2):
        _fade_dip(c, t, cut, 0.11)


# ===========================================================================
# Frame entrypoints (safe for ProcessPoolExecutor workers)
# ===========================================================================

def _render_case_frame(case_num: int, frame_idx: int) -> np.ndarray:
    set_frame("wide")
    t = frame_idx / FPS
    if case_num == 2:
        draw, look = _draw_case002_scene, LOOK_002
    elif case_num == 3:
        draw, look = _draw_case003_scene, LOOK_003
    else:
        draw, look = _draw_case004_scene, LOOK_004
    raw = render_frame(draw, t)
    graded = finish(raw, frame_idx, look)
    return (np.clip(graded, 0, 1) * 255 + 0.5).astype(np.uint8)


def frame_c002(frame_idx: int) -> np.ndarray:
    return _render_case_frame(2, frame_idx)


def frame_c003(frame_idx: int) -> np.ndarray:
    return _render_case_frame(3, frame_idx)


def frame_c004(frame_idx: int) -> np.ndarray:
    return _render_case_frame(4, frame_idx)


SHEET_TIMES = {
    2: [2.2, 6.0, 7.8, 10.6, 12.6, 15.8, 18.8, 20.4],
    3: [2.0, 5.2, 7.9, 9.5, 11.0, 12.75, 17.8, 21.8],
    4: [1.5, 3.4, 5.8, 9.4, 13.8, 17.2, 21.6, 25.2],
}

POSTER_TIMES = {
    2: 20.0,
    3: 25.8,
    4: 25.6,
}


def extract_audio(case_num: int) -> Path:
    src = CINEMATICS / f"case-00{case_num}.mp4"
    dst = OUT / f"case-00{case_num}-audio.m4a"
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vn", "-c:a", "copy", str(dst)],
        check=True,
    )
    return dst


def save_poster(case_num: int) -> Path:
    t = POSTER_TIMES[case_num]
    arr = _render_case_frame(case_num, round(t * FPS))
    poster = CINEMATICS / f"case-00{case_num}-wide.jpg"
    Image.fromarray(arr).save(poster, quality=90)
    print(f"poster -> {poster} ({arr.shape[1]}x{arr.shape[0]})")
    return poster


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--sheets", action="store_true", help="Render 4x2 contact sheets and posters only")
    parser.add_argument("--render", action="store_true", help="Render full 1280x720 MP4s and posters")
    parser.add_argument("--case", type=int, choices=[2, 3, 4], help="Limit to one case")
    args = parser.parse_args()

    cases = [args.case] if args.case else [2, 3, 4]
    fn_map = {2: frame_c002, 3: frame_c003, 4: frame_c004}
    ref_map = {
        2: "world.cinema.cases_wide_films:frame_c002",
        3: "world.cinema.cases_wide_films:frame_c003",
        4: "world.cinema.cases_wide_films:frame_c004",
    }

    if args.sheets:
        for n in cases:
            sheet_path = contact_sheet(fn_map[n], SHEET_TIMES[n], f"case-00{n}-wide-sheet.png", cols=8)
            print(f"sheet -> {sheet_path}")
            save_poster(n)
    if args.render or not args.sheets:
        for n in cases:
            audio = extract_audio(n)
            out_mp4 = CINEMATICS / f"case-00{n}-wide.mp4"
            print(f"=== Rendering Case 00{n} wide ({DURATIONS[n]}s -> {out_mp4}) ===")
            render_video_with_audio(out_mp4, ref_map[n], DURATIONS[n], audio, scale=GAME, crf=23, preset="medium")
            save_poster(n)


if __name__ == "__main__":
    main()
