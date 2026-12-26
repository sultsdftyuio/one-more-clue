"""Render smooth, expressive, multi-frame animated WebP loops for the 4 landing-page detectives
(Sam, Mei, Ali, Jo) using their EXACT geometry, outfits, hats, props, and house style from
art/world/detectives.py — zero change to how they look, now alive with real Skia facial
expressions, blinking eyes, darting pupils, expressive brows, talking mouths, squash-and-stretch,
breathing ground shadows, and animated role props.

Run:
    python art/world/animate_landing_detectives.py
"""
from __future__ import annotations

import math
from pathlib import Path

import skia
from PIL import Image

from detectives import CREAM, GROUND, HAT, HIPS, INK, P, body_path, leg_points, polyline, shade

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "landing" / "detectives"

DETECTIVES = {
    "sam": ("square", "#F2B33D", "scarf"),
    "mei": ("circle", "#EF5B5B", "camera"),
    "ali": ("triangle", "#9B87F5", "notebook"),
    "jo": ("rect", "#3FB8AF", "headset"),
}

FRAMES = 32
FRAME_MS = 85  # ~2.7s silky loop


def sparkle(c: skia.Canvas, cx: float, cy: float, r: float, color: str, a: float = 1.0):
    if r <= 1 or a <= 0.02:
        return
    q = r * 0.22
    p = skia.Path()
    p.moveTo(cx, cy - r)
    p.quadTo(cx + q, cy - q, cx + r, cy)
    p.quadTo(cx + q, cy + q, cx, cy + r)
    p.quadTo(cx - q, cy + q, cx - r, cy)
    p.quadTo(cx - q, cy - q, cx, cy - r)
    p.close()
    c.drawPath(p, P(color, a))
    c.drawPath(p, P(INK, a * 0.9, stroke=4))


def render_frame(pid: str, kind: str, colour: str, prop: str, t: float) -> Image.Image:
    """Render one supersampled 640x896 RGBA frame at loop phase t in [0, 1)."""
    surf = skia.Surface(640, 896)
    c = surf.getCanvas()
    c.clear(skia.ColorTRANSPARENT)

    tau = math.tau * t

    # Playful squash-and-stretch breathing + subtle hop on beat
    hop = max(0.0, math.sin(tau)) ** 2
    bob_y = -18.0 * hop - 5.0 * math.sin(tau * 2)
    tilt_deg = 2.6 * math.sin(tau)
    sx = 1.0 + 0.025 * math.cos(tau * 2)
    sy = 1.0 - 0.025 * math.cos(tau * 2)

    # Blink once cleanly around t in [0.44, 0.52]
    blink = 0.0
    if 0.44 <= t <= 0.52:
        blink = math.sin(((t - 0.44) / 0.08) * math.pi)

    # Expressive pupil look vector (darts naturally, looks at viewer, then sideways)
    if t < 0.28:
        look_x, look_y = 9.0, 2.0
    elif t < 0.56:
        look_x, look_y = -8.0, 1.0
    elif t < 0.80:
        look_x, look_y = 2.0, -5.0
    else:
        look_x, look_y = 4.0, 3.0

    # Role-specific expression & prop beats
    flash_alpha = 0.0
    if pid == "mei" and 0.62 <= t <= 0.80:
        flash_alpha = math.sin(((t - 0.62) / 0.18) * math.pi)

    talk_open = 0.0
    if pid == "sam":
        talk_open = max(0.0, math.sin(tau * 4)) * (0.85 if t < 0.72 else 0.15)
    elif pid == "jo":
        talk_open = max(0.0, math.sin(tau * 3)) * 0.45

    eureka = pid == "ali" and 0.60 <= t <= 0.88

    # 1. Soft breathing 2.5D ground contact shadow (shrinks as character hops!)
    sh_scale = 1.0 - 0.18 * hop
    sh_paint = skia.Paint(AntiAlias=True, Color=skia.Color(27, 31, 59, int(58 * sh_scale)))
    sh_paint.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 14))
    c.drawOval(
        skia.Rect.MakeLTRB(
            320 - 148 * sh_scale,
            GROUND + 8,
            320 + 148 * sh_scale,
            GROUND + 44,
        ),
        sh_paint,
    )

    corner = 44 if kind == "triangle" else None
    body = body_path(kind)
    hy, hw = HAT[kind]
    beanie = prop == "headset"

    def hat_path():
        h = skia.Path()
        if beanie:
            h.addOval(skia.Rect.MakeLTRB(320 - hw * 0.78, hy - 96, 320 + hw * 0.78, hy + 40))
        else:
            h.moveTo(320 - hw * 0.6, hy)
            h.lineTo(320 - hw * 0.52, hy - 92)
            h.quadTo(320, hy - 124, 320 + hw * 0.52, hy - 92)
            h.lineTo(320 + hw * 0.6, hy)
            h.close()
        return h

    brim = skia.Rect.MakeLTRB(320 - hw, hy - 22, 320 + hw, hy + 22)

    # Legs stay planted on the ground while body bobs slightly
    legs = [leg_points(None, i, x, HIPS + bob_y * 0.55, GROUND) for i, x in enumerate((270, 370))]

    def shoe(i, foot, outset=0.0):
        fx, fy = foot
        dx = -16 if i == 0 else 16
        return skia.Rect.MakeLTRB(fx + dx - 34 - outset, fy - 6 - outset, fx + dx + 34 + outset, fy + 22 + outset)

    # ---- STICKER RIM (Legs + Animated Body/Hat) ----
    for i, pts in enumerate(legs):
        polyline(c, pts, P(CREAM, stroke=36))
        c.drawOval(shoe(i, pts[-1], 10), P(CREAM))

    c.save()
    c.translate(320, HIPS + bob_y)
    c.rotate(tilt_deg)
    c.scale(sx, sy)
    c.translate(-320, -HIPS)

    c.drawPath(body, P(CREAM, stroke=34, corner=corner))
    c.drawPath(hat_path(), P(CREAM, stroke=30))
    if not beanie:
        c.drawOval(brim.makeOutset(13, 13), P(CREAM))
    c.restore()

    # ---- LEGS & SHOES ----
    for i, pts in enumerate(legs):
        polyline(c, pts, P(INK, stroke=15))
        c.drawOval(shoe(i, pts[-1]), P(INK))

    # ---- ANIMATED UPPER BODY + FACE + HAT + PROPS ----
    c.save()
    c.translate(320, HIPS + bob_y)
    c.rotate(tilt_deg)
    c.scale(sx, sy)
    c.translate(-320, -HIPS)

    # Body with subtle 2.5D shaded crescent + warm top highlight (exact house style!)
    c.drawPath(body, P(colour, corner=corner))
    c.save()
    c.clipPath(body, skia.ClipOp.kIntersect, True)
    c.drawRect(skia.Rect.MakeLTRB(452, 200, 560, 700), P(shade(colour, 0.8)))
    # Subtle 2.5D top-left sunlit rim
    c.drawCircle(210, 340, 155, P("#FFFFFF", 0.14))
    # Trench coat over lower half (exact detectives.py!)
    c.drawRect(skia.Rect.MakeLTRB(60, 566, 580, 700), P("#C9A877"))
    lap = skia.Path()
    lap.moveTo(250, 566)
    lap.lineTo(320, 652)
    lap.lineTo(390, 566)
    lap.close()
    c.drawPath(lap, P("#E9D7B2"))
    c.drawPath(lap, P(INK, stroke=6))
    c.drawLine(60, 566, 580, 566, P(INK, stroke=7))
    for y in (604, 638):
        c.drawCircle(300 if y < 620 else 340, y, 6, P("#5A4632"))
    c.drawRect(skia.Rect.MakeLTRB(60, 642, 580, 660), P("#9C7E52"))
    c.restore()
    c.drawPath(body, P(INK, stroke=12, corner=corner))

    hl = skia.Path()
    hl.addArc(skia.Rect.MakeLTRB(176, 330, 300, 470), 200, 60)
    c.drawPath(hl, P("#FFFFFF", 0.42, stroke=13))

    # ---- EXPRESSIVE ANIMATED FACE (BLINKING, DARTING PUPILS, BROWS, MOUTH!) ----
    for idx_e, x in enumerate((268, 372)):
        eye_oval = skia.Path()
        eye_oval.addCircle(x, 448, 37)
        c.drawPath(eye_oval, P("#FFFFFF"))

        c.save()
        c.clipPath(eye_oval, skia.ClipOp.kIntersect, True)
        # Darting pupil + specular glint
        c.drawCircle(x + look_x, 448 + look_y, 14, P(INK))
        c.drawCircle(x + look_x + 5, 448 + look_y - 6, 4.8, P("#FFFFFF"))

        # Blinking eyelid + subtle squint on Jo/Mei
        lid_amt = blink
        if pid == "jo" and 0.15 <= t <= 0.42:
            lid_amt = max(lid_amt, 0.28)
        if pid == "mei" and flash_alpha > 0.35:
            lid_amt = max(lid_amt, 0.32)
        if lid_amt > 0.02:
            lid_y = (448 - 37) + 74 * lid_amt
            c.drawRect(skia.Rect.MakeLTRB(x - 45, 448 - 45, x + 45, lid_y), P(colour))
            c.drawLine(x - 45, lid_y, x + 45, lid_y, P(INK, stroke=7))
        c.restore()

        c.drawPath(eye_oval, P("#3F425A", stroke=6))

    # Expressive Animated Eyebrows
    l_lift = -10.0 * max(0.0, math.sin(tau)) if pid == "sam" else (-8.0 * flash_alpha if pid == "mei" else (-6.0 if eureka else 0.0))
    r_lift = -4.0 * max(0.0, math.sin(tau)) if pid == "sam" else l_lift
    if pid == "jo" and 0.15 <= t <= 0.42:
        l_lift, r_lift = 6.0, 6.0

    lb = skia.Path()
    lb.moveTo(234, 398 + l_lift)
    lb.quadTo(267, 386 + l_lift * 1.4, 298, 402 + l_lift * 0.4)
    c.drawPath(lb, P(INK, stroke=12))

    rb = skia.Path()
    rb.moveTo(342, 402 + r_lift * 0.4)
    rb.quadTo(373, 386 + r_lift * 1.4, 406, 398 + r_lift)
    c.drawPath(rb, P(INK, stroke=12))

    # Soft rosy blush cheeks when happy / flashing / eureka
    if flash_alpha > 0.2 or eureka or talk_open > 0.4:
        c.drawOval(skia.Rect.MakeLTRB(218, 484, 250, 502), P("#EF5B5B", 0.28))
        c.drawOval(skia.Rect.MakeLTRB(390, 484, 422, 502), P("#EF5B5B", 0.28))

    # Expressive Animated Mouth
    if eureka:
        # Surprised / Eureka "O" mouth
        m = skia.Path()
        m.addOval(skia.Rect.MakeLTRB(304, 512, 336, 546))
        c.drawPath(m, P(INK))
        c.save()
        c.clipPath(m, skia.ClipOp.kIntersect, True)
        c.drawOval(skia.Rect.MakeLTRB(304, 530, 336, 554), P("#EF5B5B"))
        c.restore()
        c.drawPath(m, P(INK, stroke=6))
    elif talk_open > 0.22:
        # Expressive talking / laughing open mouth
        h_open = 10 + 18 * talk_open
        m = skia.Path()
        m.moveTo(290, 518)
        m.quadTo(320, 518 + h_open * 1.6, 350, 518)
        m.quadTo(320, 524, 290, 518)
        m.close()
        c.drawPath(m, P(INK))
        c.save()
        c.clipPath(m, skia.ClipOp.kIntersect, True)
        c.drawCircle(320, 536, 14, P("#EF5B5B"))
        c.restore()
        c.drawPath(m, P(INK, stroke=6))
    else:
        # Warm expressive smile (widens on Mei's flash!)
        dip_m = 20 + (12 * flash_alpha)
        smile = skia.Path()
        smile.moveTo(292, 520)
        smile.quadTo(320, 520 + dip_m, 348, 520)
        c.drawPath(smile, P(INK, stroke=10))

    # ---- HAT (with gentle secondary bob!) ----
    c.save()
    c.translate(0, -5.0 * hop)
    if beanie:
        c.drawPath(hat_path(), P(shade(colour, 0.55)))
        c.drawRect(skia.Rect.MakeLTRB(320 - hw * 0.8, hy - 6, 320 + hw * 0.8, hy + 24), P(shade(colour, 0.45)))
        c.drawPath(hat_path(), P(INK, stroke=9))
        c.drawCircle(320, hy - 100 - 4 * hop, 18, P(CREAM))
        c.drawCircle(320, hy - 100 - 4 * hop, 18, P(INK, stroke=6))
    else:
        c.drawPath(hat_path(), P("#2A2433"))
        c.drawRect(skia.Rect.MakeLTRB(320 - hw * 0.58, hy - 34, 320 + hw * 0.58, hy - 12), P(shade(colour, 0.7)))
        c.drawPath(hat_path(), P(INK, stroke=8))
        c.drawOval(brim, P("#2A2433"))
        c.drawOval(brim, P(INK, stroke=8))
        c.drawLine(320, hy - 112, 320, hy - 92, P("#4A4258", stroke=6))
    c.restore()

    # ---- EXACT ROLE PROPS (ANIMATED, ZERO HANDS!) ----
    if prop == "camera":
        cam_lift = -18.0 * flash_alpha
        c.save()
        c.translate(0, cam_lift)
        c.drawLine(196, 410 - cam_lift, 286, 590, P(INK, stroke=7))
        c.drawLine(444, 410 - cam_lift, 354, 590, P(INK, stroke=7))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(258, 570, 382, 644), 14, 14), P("#2A2E34"))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(258, 570, 382, 644), 14, 14), P(INK, stroke=8))
        c.drawCircle(320, 607, 25, P("#5E6A70"))
        c.drawCircle(320, 607, 25, P(INK, stroke=6))
        c.drawCircle(320, 607, 12, P("#9FC0FF"))
        c.drawRect(skia.Rect.MakeLTRB(352, 578, 372, 590), P(CREAM))
        if flash_alpha > 0.05:
            # Bright camera flash burst!
            glow = skia.Paint(AntiAlias=True, Color=skia.Color(255, 244, 190, int(230 * flash_alpha)))
            glow.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 22))
            c.drawCircle(362, 584, 58 * flash_alpha, glow)
            sparkle(c, 362, 584, 46 * flash_alpha, "#FFF4E0", flash_alpha)
        c.restore()

    elif prop == "scarf":
        for x in (268, 372):
            c.drawCircle(x, 448, 46, P(INK, stroke=7))
        c.drawLine(314, 444, 326, 444, P(INK, stroke=7))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(150, 548, 490, 584), 16, 16), P("#D6312F"))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(150, 548, 490, 584), 16, 16), P(INK, stroke=6))
        c.save()
        c.rotate(-6 + 9 * math.sin(tau), 410, 570)
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(394, 566, 432, 664), 12, 12), P("#D6312F"))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(394, 566, 432, 664), 12, 12), P(INK, stroke=6))
        c.restore()
        # Animated talk waves beside Sam when speaking
        if talk_open > 0.3:
            for r_i, rad in enumerate((26, 44)):
                arc = skia.Path()
                arc.addArc(skia.Rect.MakeLTRB(490 - rad, 450 - rad, 490 + rad, 450 + rad), -35, 70)
                c.drawPath(arc, P("#9B87F5", talk_open * (0.9 - r_i * 0.25), stroke=9))

    elif prop == "notebook":
        scribble = 8.0 * math.sin(tau * 4)
        c.save()
        c.translate(scribble * 0.6, -abs(scribble) * 0.5)
        c.drawLine(398, 584, 432, 560, P("#F2B33D", stroke=8))
        c.restore()
        c.drawRect(skia.Rect.MakeLTRB(356, 590, 412, 652), P(CREAM))
        c.drawRect(skia.Rect.MakeLTRB(356, 590, 412, 652), P(INK, stroke=5))
        for y in (606, 620, 634):
            c.drawLine(364, y, 404, y, P("#7E8AAE", stroke=3))
        if eureka:
            s_a = math.sin(((t - 0.60) / 0.28) * math.pi)
            sparkle(c, 458, 300, 34 * s_a, "#F2B33D", s_a)

    elif prop == "headset":
        for x in (166, 474):
            c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x - 20, 410, x + 20, 482), 14, 14), P("#2A2E34"))
            c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(x - 20, 410, x + 20, 482), 14, 14), P(INK, stroke=6))
        boom = skia.Path()
        boom.moveTo(166, 470)
        boom.quadTo(190, 548, 284, 540)
        c.drawPath(boom, P(INK, stroke=6))
        c.drawCircle(288, 540, 9, P("#2A2E34"))
        # Subtle glowing teal radio pulse at headset earcup
        pulse = (t * 2) % 1.0
        if pulse < 0.7:
            a_p = math.sin((pulse / 0.7) * math.pi)
            arc = skia.Path()
            arc.addArc(skia.Rect.MakeLTRB(482, 412, 522 + pulse * 26, 480), -45, 90)
            c.drawPath(arc, P("#3FB8AF", a_p * 0.9, stroke=8))

    c.restore()

    arr = surf.makeImageSnapshot().toarray(
        colorType=skia.kRGBA_8888_ColorType,
        alphaType=skia.kUnpremul_AlphaType,
    )
    im = Image.fromarray(arr, "RGBA")
    # Supersampled downscale to crisp 320x448
    return im.resize((320, 448), Image.Resampling.LANCZOS)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for pid, (kind, colour, prop) in DETECTIVES.items():
        frames = [render_frame(pid, kind, colour, prop, i / FRAMES) for i in range(FRAMES)]
        out = OUT_DIR / f"{pid}.webp"
        frames[0].save(
            out,
            format="WEBP",
            save_all=True,
            append_images=frames[1:],
            duration=FRAME_MS,
            loop=0,
            quality=86,
            method=4,
            lossless=False,
            minimize_size=True,
        )
        print(f"wrote {out.relative_to(ROOT)} ({out.stat().st_size // 1024} KB, {FRAMES} frames)")


if __name__ == "__main__":
    main()
