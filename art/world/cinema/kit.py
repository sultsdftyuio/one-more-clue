"""Shared helpers for films, photos and building painters: cast figures, captions, shadows and contact sheets."""
from __future__ import annotations

import math

import skia
from omc_art.cast.base import Character, draw_character
from omc_art.palette import CREAM, MUSTARD

from .film import FPS, OUT, fill, font, full, glow, linear, overlay, smooth, span, text, wide

SILHOUETTE = skia.ColorFilters.Matrix([0, 0, 0, 0, 0.03, 0, 0, 0, 0, 0.035, 0, 0, 0, 0, 0.07, 0, 0, 0, 1, 0])


def cast_member(c, ch: Character, feet, scale, mood="idle", lit=1.0):
    """Draws a case Character standing at `feet` (x, y). `lit` 0 is a silhouette, 1 full colour."""
    fx, fy = feet
    if lit >= 1.0:
        c.save()
        c.translate(fx - 200 * scale, fy - 520 * scale)
        c.scale(scale, scale)
        draw_character(c, ch, mood)
        c.restore()
        return
    for is_sil, alpha in ((True, 1.0), (False, lit)):
        if not is_sil and lit <= 0:
            continue
        paint = skia.Paint(ColorFilter=SILHOUETTE) if is_sil else skia.Paint()
        paint.setAlphaf(alpha)
        c.saveLayer(None, paint)
        c.translate(fx - 200 * scale, fy - 520 * scale)
        c.scale(scale, scale)
        draw_character(c, ch, mood)
        c.restore()


def caption(c, t, words, start, end, speaker=None, until=None, y=None):
    """Burned-in subtitles, word by word, for rooms where the volume is down."""
    gone = min(end + 0.6, until if until is not None else 1e9)
    if t < start - 0.05 or t > gone:
        return
    with overlay(c) as (w, h):
        if wide():
            _caption(c, t, words, start, end, speaker, gone, None, w, h, size=46, lift=118, band=300, row=58, margin=520)
        else:
            _caption(c, t, words, start, end, speaker, gone, y, w, h, size=54, lift=260, band=520, row=66, margin=140)


def _caption(c, t, words, start, end, speaker, gone, y, W, H, size, lift, band, row, margin):
    f = font("body", size)
    f.setEmbolden(True)
    parts = words.split(" ")
    shown = parts[: max(1, math.ceil(len(parts) * span(t, start, end)))]
    a = smooth(span(t, start - 0.05, start + 0.15)) * (1 - smooth(span(t, gone - 0.25, gone)))
    if y is None:
        c.drawRect(skia.Rect.MakeLTRB(0, H - band, W, H), linear((0, H - band), (0, H - band * 120 / 520), [(0, "#000000", 0), (1, "#000000", 0.5 * a)]))
    else:
        c.drawRect(skia.Rect.MakeLTRB(0, y - 190, W, y + 130), linear((0, y - 190), (0, y + 130), [(0, "#000000", 0), (0.5, "#000000", 0.5 * a), (1, "#000000", 0)]))
    rows = [parts]
    if f.measureText(words) > W - margin:
        cut = min(range(1, len(parts)), key=lambda k: abs(f.measureText(" ".join(parts[:k])) - f.measureText(" ".join(parts[k:]))))
        rows = [parts[:cut], parts[cut:]]
    shadow = fill("#000000", 0.55 * a)
    shadow.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 8))
    top = (H - lift if y is None else y) - row * (len(rows) - 1)
    shown_count = len(shown)
    for i, words_ in enumerate(rows):
        visible = words_[: max(0, shown_count - sum(len(r) for r in rows[:i]))]
        if not visible:
            continue
        yy = top + row * i
        text(c, " ".join(visible), W / 2, yy + 3, f, shadow, align="center")
        text(c, " ".join(visible), W / 2, yy, f, fill(CREAM, a), align="center")
    if speaker:
        text(c, speaker, W / 2, top - 80 * row / 66, font("type", 34 * size / 54), fill(MUSTARD, a), align="center", tracking=4)


def darkness(c, hole, radius, amount=0.94):
    """Everything black except a soft round hole: what a torch shows in a dark room."""
    c.saveLayer(None, None)
    c.drawRect(full(), fill("#020308", amount))
    glow(c, hole, radius, "#FFFFFF", 1.0, blend=skia.BlendMode.kDstOut, falloff=((0, 1.0), (0.55, 0.85), (1, 0.0)))
    c.restore()


def soft_shadow(c, path, dx, dy, blur, alpha=0.5):
    """A blurred copy of a shape behind it, so things sit on surfaces instead of floating."""
    paint = fill("#000000", alpha)
    paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    c.save()
    c.translate(dx, dy)
    c.drawPath(path, paint)
    c.restore()


def box(x0, y0, x1, y1):
    p = skia.Path()
    p.addRect(skia.Rect.MakeLTRB(x0, y0, x1, y1))
    return p


def risky_moments(lines, cuts, extra=()):
    """Where films go wrong: the last moment of each line (long captions) and both sides of each cut."""
    times = set(extra)
    for at, length in lines:
        times.add(round(at + length - 0.15, 2))
    for cut in cuts:
        times.update((round(cut - 0.1, 2), round(cut + 0.1, 2)))
    return sorted(times)


def contact_sheet(frame, times, name, cols=8):
    """Renders the given moments in parallel into one image, before committing to a full render."""
    from concurrent.futures import ProcessPoolExecutor

    from PIL import Image

    with ProcessPoolExecutor(6) as pool:
        frames = list(pool.map(frame, [round(t * FPS) for t in times]))
    tw, th = (427, 240) if wide() else (240, 427)
    cols = max(1, cols // 2) if wide() else cols
    sheet = Image.new("RGB", (cols * (tw + 8), ((len(frames) + cols - 1) // cols) * (th + 8)), "black")
    for i, shot in enumerate(frames):
        sheet.paste(Image.fromarray(shot).resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 8), (i // cols) * (th + 8)))
    OUT.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT / name)
    return OUT / name
