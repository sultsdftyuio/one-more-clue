"""Night-in-the-Woods-inspired Coastal Animal Cast for One More Clue (Direction 1: Rainy Harbor Cinema).

Draws all 8 characters (4 playable detectives + 4 building locals) in crisp flat-graphic angular
vectors with organic curved silhouettes, huge soulful expressive NITW eyes, 5 distinct moods
(idle, nervous, smug, shocked, cracked), and a real bouncy 3-frame articulated walk cycle
(swinging arms, coat hem, bouncing tails/scarves/ears, articulated knees & chunky boots).

Rendered at 600 x 840 (matching cast_sprites.py SCALE=1.5 on 400 x 560) with feet planted cleanly
near GROUND (y=536) so contact shadows and Phaser scene scaling align to the pixel.
"""
from __future__ import annotations

import math
import skia
from PIL import Image

INK = "#121524"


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


def poly(pts: list[tuple[float, float]]) -> skia.Path:
    p = skia.Path()
    p.moveTo(pts[0][0], pts[0][1])
    for x, y in pts[1:]:
        p.lineTo(x, y)
    p.close()
    return p


def dpoly(
    c: skia.Canvas,
    pts: list[tuple[float, float]],
    fill_hex: str,
    corner: float = 0.0,
    rim: str | None = None,
    outline: tuple[str, float] | None = (INK, 3.6),
):
    path = poly(pts)
    p = fill(fill_hex)
    if corner > 0:
        p.setPathEffect(skia.CornerPathEffect.Make(corner))
    c.drawPath(path, p)
    if rim:
        c.save()
        c.clipPath(path)
        rp = stroke(rim, 6.0, 0.55)
        if corner > 0:
            rp.setPathEffect(skia.CornerPathEffect.Make(corner))
        c.translate(3.0, 2.0)
        c.drawPath(path, rp)
        c.restore()
    if outline:
        sp = stroke(outline[0], outline[1])
        if corner > 0:
            sp.setPathEffect(skia.CornerPathEffect.Make(corner))
        c.drawPath(path, sp)


def nitw_eye(
    c: skia.Canvas,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    iris_hex: str,
    mood: str = "idle",
    side: int = 1,
    look_x: float = 0.14,
    winged: bool = False,
):
    """Expressive Night-in-the-Woods almond eye with full mood, blink, and emote reactions."""
    # Closed eyes for natural blink
    if mood == "blink":
        arc = skia.Path()
        arc.moveTo(cx - rx * 0.92, cy + ry * 0.08)
        arc.quadTo(cx, cy + ry * 0.42, cx + rx * 0.92, cy + ry * 0.04)
        c.drawPath(arc, stroke(INK, 4.4))
        if winged:
            c.drawLine(cx + side * rx * 0.85, cy + ry * 0.06, cx + side * (rx * 0.85 + 8), cy - 3, stroke(INK, 3.4))
        return

    # Joyful squeezed happy ^ ^ arcs for cheer / celebratory emotes
    if mood == "cheer":
        arc = skia.Path()
        arc.moveTo(cx - rx * 0.88, cy + ry * 0.22)
        arc.quadTo(cx, cy - ry * 0.58, cx + rx * 0.88, cy + ry * 0.22)
        c.drawPath(arc, stroke(INK, 5.0))
        if winged:
            c.drawLine(cx + side * rx * 0.84, cy + ry * 0.14, cx + side * (rx * 0.84 + 7), cy - 2, stroke(INK, 3.2))
        return

    # Mood-driven lid & pupil geometry
    lid_top = 0.24
    lid_bot = 0.0
    tilt = 0.0
    pupil_scale = 0.45
    lx, ly = look_x, 0.0

    if mood == "nervous":
        lid_top = 0.12
        tilt = -0.35 * side
        pupil_scale = 0.34
        lx = -0.32
        ly = -0.10
    elif mood == "smug":
        lid_top = 0.42
        lid_bot = 0.14
        tilt = 0.28 * side
        lx = 0.24
    elif mood in ("shocked", "gasp"):
        lid_top = 0.0
        pupil_scale = 0.24
        rx *= 1.14
        ry *= 1.18
        lx = 0.0
    elif mood == "cracked":
        lid_top = 0.44
        tilt = -0.45 * side
        ly = 0.22
        lx = 0.0
    elif mood == "sus":
        # Classic narrow side-eye squint
        lid_top = 0.46
        lid_bot = 0.22
        tilt = 0.22 if side == 1 else -0.08
        pupil_scale = 0.36
        lx = 0.46
    elif mood == "inspect":
        # Focused detective squint leaning in
        lid_top = 0.32 if side == -1 else 0.14
        lid_bot = 0.12 if side == -1 else 0.0
        pupil_scale = 0.40
        lx = 0.34
        ly = 0.10
    elif mood in ("wave", "idea", "point", "talk"):
        lid_top = 0.12
        pupil_scale = 0.48
        lx = 0.24
        ly = -0.06
    elif mood == "coffee":
        lid_top = 0.36
        lid_bot = 0.12
        tilt = -0.25 * side
        pupil_scale = 0.42
        lx = 0.18
        ly = 0.08

    eye_rect = skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)
    ep = skia.Path()
    ep.addOval(eye_rect)

    # Sclera
    c.drawPath(ep, fill("#FAF4E6"))

    c.save()
    c.clipPath(ep)
    # Huge soulful colored iris (the NITW signature!)
    ix = cx + lx * rx * 0.34
    iy = cy + ly * ry * 0.28
    ir = min(rx, ry) * 0.80
    c.drawCircle(ix, iy, ir, fill(iris_hex))
    # Subtle lower glow crescent in iris
    c.drawCircle(ix, iy + ir * 0.26, ir * 0.56, fill("#FFF9E6", 0.22))
    # Big crisp dark pupil
    c.drawCircle(ix, iy, min(rx, ry) * pupil_scale, fill(INK))
    # Crisp studio eye catchlight
    c.drawCircle(ix - rx * 0.20, iy - ry * 0.22, min(rx, ry) * 0.17, fill("#FFFFFF", 0.94))

    # Expressive heavy upper eyelid
    if lid_top > 0.01:
        lid_y = cy - ry + (2 * ry * lid_top)
        t = tilt * 12.0
        c.drawPath(
            poly([(cx - rx - 8, cy - ry - 14), (cx + rx + 8, cy - ry - 14), (cx + rx + 8, lid_y + t), (cx - rx - 8, lid_y - t)]),
            fill(INK, 0.94),
        )
    if lid_bot > 0.01:
        by = cy + ry - (2 * ry * lid_bot)
        c.drawRect(skia.Rect.MakeLTRB(cx - rx - 6, by, cx + rx + 6, cy + ry + 8), fill(INK, 0.30))
    c.restore()

    c.drawPath(ep, stroke(INK, 3.2))
    # Signature NITW upper winged eyelash flick!
    if winged:
        wx = cx + side * rx * 0.88
        wy = cy - ry * 0.32
        c.drawLine(wx, wy, wx + side * 9, wy - 6, stroke(INK, 3.8))


def draw_walk_legs(c: skia.Canvas, step: str | None, hip_y: float, floor_y: float, leg_col: str, boot_col: str, stance: float = 24.0, thick: float = 11.0):
    """Articulated Night-in-the-Woods legs & boots (facing right on walks, crisp stance on idle)."""
    # Compute hip, knee, and ankle positions for back (left=0) and front (right=1) legs!
    if step is None:
        legs_spec = [
            (-stance * 0.72, hip_y, -stance * 0.88, (hip_y + floor_y) * 0.5, -stance, floor_y, -1),
            (stance * 0.72, hip_y, stance * 0.88, (hip_y + floor_y) * 0.5, stance, floor_y, 1),
        ]
    elif step == "a":
        # Wide jaunty passing stride (forward is right!)
        legs_spec = [
            (-stance * 0.5, hip_y, -stance * 1.15, (hip_y + floor_y) * 0.52, -stance * 1.65, floor_y - 4, 1),
            (stance * 0.5, hip_y, stance * 1.25, (hip_y + floor_y) * 0.48, stance * 1.65, floor_y, 1),
        ]
    elif step == "b":
        # Back leg lifted high with bent knee, front leg planted tall!
        legs_spec = [
            (-stance * 0.4, hip_y, stance * 0.25, hip_y + (floor_y - hip_y) * 0.44, -stance * 0.45, floor_y - 26, 1),
            (stance * 0.3, hip_y, stance * 0.45, (hip_y + floor_y) * 0.5, stance * 0.25, floor_y, 1),
        ]
    else:  # "c"
        # Front leg lifted high with bent knee, back leg planted tall!
        legs_spec = [
            (-stance * 0.3, hip_y, -stance * 0.25, (hip_y + floor_y) * 0.5, -stance * 0.35, floor_y, 1),
            (stance * 0.4, hip_y, stance * 1.15, hip_y + (floor_y - hip_y) * 0.42, stance * 0.75, floor_y - 26, 1),
        ]

    for idx, (hx, hy, kx, ky, fx, fy, toe_dir) in enumerate(legs_spec):
        # Tapered upper + lower leg polygon
        p = skia.Path()
        p.moveTo(hx, hy)
        p.lineTo(kx, ky)
        p.lineTo(fx, fy - 12)
        c.drawPath(p, stroke(INK, thick * 1.75))
        c.drawPath(p, stroke(leg_col, thick * 1.25))
        # Chunky pointed NITW boot!
        boot = [
            (fx - toe_dir * 12, fy - 16),
            (fx + toe_dir * 10, fy - 16),
            (fx + toe_dir * 26, fy - 5),
            (fx + toe_dir * 24, fy + 2),
            (fx - toe_dir * 13, fy + 2),
        ]
        dpoly(c, boot, boot_col, corner=3.5, outline=(INK, 3.0))


def draw_swing_arm(c: skia.Canvas, ax: float, ay: float, side: int, angle_deg: float, length: float, col_hex: str, thick: float = 18.0):
    """Clean tapered Night-in-the-Woods coat/jacket sleeve that swings during walks (zero human hands!)."""
    c.save()
    c.translate(ax, ay)
    c.rotate(angle_deg)
    sleeve = [
        (-thick * 0.45, 0),
        (thick * 0.45, 0),
        (thick * 0.56 * side + thick * 0.22, length),
        (thick * 0.56 * side - thick * 0.42, length),
    ]
    dpoly(c, sleeve, col_hex, corner=7.0, outline=(INK, 3.2))
    c.restore()


def arm_angles(step: str | None, mood: str = "idle") -> tuple[float, float]:
    """Return (left_arm_deg, right_arm_deg) for walks AND expressive emote/talk/mood poses."""
    if step is not None:
        if step == "a":
            return (-28.0, -32.0)
        if step == "b":
            return (26.0, 22.0)
        return (-22.0, -26.0)
    if mood == "wave":
        return (14.0, -142.0)
    if mood == "inspect":
        return (26.0, -76.0)
    if mood == "sus":
        return (-42.0, 42.0)
    if mood == "point":
        return (24.0, -90.0)
    if mood in ("gasp", "shocked"):
        return (134.0, -134.0)
    if mood == "idea":
        return (18.0, -154.0)
    if mood == "coffee":
        return (16.0, -68.0)
    if mood == "cheer":
        return (144.0, -144.0)
    if mood == "talk":
        return (14.0, -52.0)
    if mood == "nervous":
        return (-22.0, 24.0)
    if mood == "cracked":
        return (6.0, -6.0)
    if mood == "smug":
        return (-26.0, 26.0)
    return (10.0, -10.0)


def walk_motion(step: str | None, mood: str) -> tuple[float, float, float]:
    """Return (dy_bob, lean_deg, tail_bounce)."""
    if step == "a":
        return (5.0, 4.5, -10.0)
    if step == "b":
        return (-10.0, 3.0, 12.0)
    if step == "c":
        return (-9.0, 3.5, 10.0)
    if mood == "cracked":
        return (7.0, -2.0, -14.0)
    if mood in ("shocked", "gasp"):
        return (-10.0, -4.5, 22.0)
    if mood == "smug":
        return (-2.0, -3.5, 8.0)
    if mood == "wave":
        return (-4.0, -4.5, 12.0)
    if mood == "inspect":
        return (10.0, 8.5, -8.0)
    if mood == "sus":
        return (2.0, -6.0, -6.0)
    if mood == "point":
        return (-2.0, 7.0, 14.0)
    if mood == "idea":
        return (-8.0, -2.5, 18.0)
    if mood == "coffee":
        return (4.0, 3.0, -6.0)
    if mood == "cheer":
        return (-12.0, 0.0, 24.0)
    if mood == "talk":
        return (-3.0, 2.5, 8.0)
    return (0.0, 0.0, 0.0)


def draw_emote_prop(c: skia.Canvas, mood: str, rx: float, ry: float, ra_deg: float, length: float):
    """Draw stylized NITW emote props at the end of the front sleeve (zero human hands!)."""
    if mood not in ("inspect", "coffee", "idea", "wave", "cheer", "gasp"):
        return
    rad = math.radians(ra_deg)
    # Tip of front sleeve in torso coordinates
    tx = rx - math.sin(rad) * (length + 4.0)
    ty = ry + math.cos(rad) * (length + 4.0)

    if mood == "inspect":
        # Crisp brass magnifying glass with pale cyan lens + glint!
        c.save()
        c.translate(tx + 12, ty - 6)
        c.rotate(-18)
        c.drawLine(-10, 12, 2, 0, stroke("#5C3B22", 8.0))
        c.drawLine(-10, 12, 2, 0, stroke("#94623C", 4.0))
        c.drawCircle(18, -14, 20, fill("#9CEEFF", 0.55))
        c.drawCircle(18, -14, 20, stroke("#E8B84B", 6.5))
        c.drawCircle(18, -14, 23, stroke(INK, 2.8))
        c.drawLine(9, -22, 16, -26, stroke("#FFFFFF", 3.5, 0.9))
        c.restore()
    elif mood == "coffee":
        # Cozy steaming ceramic detective mug!
        c.save()
        c.translate(tx + 14, ty - 8)
        c.drawArc(skia.Rect.MakeLTRB(10, -8, 28, 12), -90, 180, False, stroke("#F5ECD8", 5.5))
        c.drawArc(skia.Rect.MakeLTRB(10, -8, 28, 12), -90, 180, False, stroke(INK, 2.2))
        dpoly(c, [(-14, -14), (16, -14), (14, 18), (-12, 18)], "#F5ECD8", corner=4, rim="#FFFFFF")
        dpoly(c, [(-12, -2), (14, -2), (13, 8), (-11, 8)], "#D64E42", corner=2, outline=None)
        # Rising warm steam curls
        for sx, sh in [(-5, 22), (4, 28), (11, 18)]:
            st = skia.Path()
            st.moveTo(sx, -18)
            st.quadTo(sx - 6, -18 - sh * 0.5, sx + 2, -18 - sh)
            c.drawPath(st, stroke("#FFFFFF", 3.2, 0.8))
        c.restore()
    elif mood == "idea":
        # Bright golden 4-point eureka starburst above the raised sleeve!
        sx, sy = tx + 6, ty - 24
        star = [
            (sx, sy - 24), (sx + 6, sy - 6), (sx + 24, sy), (sx + 6, sy + 6),
            (sx, sy + 24), (sx - 6, sy + 6), (sx - 24, sy), (sx - 6, sy - 6),
        ]
        dpoly(c, star, "#FFE066", corner=2, rim="#FFFFFF", outline=(INK, 2.6))
    elif mood == "wave":
        # Two crisp comic motion arcs beside the waving sleeve!
        for dr in (16, 28):
            arc = skia.Path()
            arc.addArc(skia.Rect.MakeLTRB(tx - dr, ty - dr, tx + dr, ty + dr), -105, 58)
            c.drawPath(arc, stroke("#FFF4D2", 3.2, 0.85))
    elif mood == "gasp":
        # Sharp comic shock lines above both sides!
        for lx1, ly1, lx2, ly2 in [(-88, -366, -112, -392), (88, -366, 112, -392), (0, -402, 0, -428)]:
            c.drawLine(lx1, ly1, lx2, ly2, stroke("#FFE066", 4.5, 0.95))
    elif mood == "cheer":
        # Festive mini sparkle stars beside both raised arms!
        for sx, sy, col_h in [(-108, -330, "#FFE066"), (108, -330, "#6FF2E8"), (0, -412, "#FF85A6")]:
            star = [
                (sx, sy - 13), (sx + 4, sy - 4), (sx + 13, sy), (sx + 4, sy + 4),
                (sx, sy + 13), (sx - 4, sy + 4), (sx - 13, sy), (sx - 4, sy - 4),
            ]
            dpoly(c, star, col_h, corner=1, outline=(INK, 2.0))


def draw_mouth(c: skia.Canvas, mood: str, mx: float, my: float):
    """Expressive mouth shapes for moods, talking, and emotes."""
    if mood in ("shocked", "gasp"):
        c.drawOval(skia.Rect.MakeLTRB(mx - 6.5, my - 7.5, mx + 6.5, my + 7.5), fill(INK))
    elif mood in ("talk", "point"):
        c.drawOval(skia.Rect.MakeLTRB(mx - 8.5, my - 5.5, mx + 8.5, my + 6.5), fill("#59232E"))
        c.drawOval(skia.Rect.MakeLTRB(mx - 8.5, my - 5.5, mx + 8.5, my + 6.5), stroke(INK, 2.6))
    elif mood in ("cheer", "wave", "idea"):
        smile = skia.Path()
        smile.moveTo(mx - 12, my - 2)
        smile.quadTo(mx, my + 11, mx + 12, my - 3)
        c.drawPath(smile, stroke(INK, 3.2))
    elif mood == "sus":
        c.drawLine(mx - 12, my + 1, mx + 11, my - 2, stroke(INK, 3.2))
    elif mood == "cracked":
        frown = skia.Path()
        frown.moveTo(mx - 11, my + 4)
        frown.quadTo(mx, my - 5, mx + 11, my + 3)
        c.drawPath(frown, stroke(INK, 2.8))
    elif mood == "nervous":
        zig = skia.Path()
        zig.moveTo(mx - 11, my)
        zig.lineTo(mx - 4, my - 3)
        zig.lineTo(mx + 4, my + 3)
        zig.lineTo(mx + 11, my - 1)
        c.drawPath(zig, stroke(INK, 2.8))
    else:
        c.drawLine(mx - 10, my, mx + 11, my - 3, stroke(INK, 2.8))


def draw_sweat_or_accent(c: skia.Canvas, mood: str, hx: float, hy: float):
    if mood in ("nervous", "coffee"):
        drop = poly([(hx + 66, hy - 44), (hx + 76, hy - 22), (hx + 66, hy - 14), (hx + 56, hy - 22)])
        c.drawPath(drop, fill("#80D4FF"))
        c.drawPath(drop, stroke(INK, 2.4))


# ==============================================================================
# 8 DISTINCT NIGHT-IN-THE-WOODS COASTAL ANIMAL CHARACTERS
# ==============================================================================

def _draw_sam(c: skia.Canvas, mood: str, step: str | None):
    """Sam — Midnight Cat Detective (Mae-inspired curved ears + bangs + curled tail + mustard trench + crimson scarf + fedora)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)

    # Curled animated cat tail peeking behind coat!
    tail = skia.Path()
    tail.moveTo(-36, -124 + dy)
    tail.cubicTo(-98, -110 + dy, -122, -166 + dy + tb, -90, -196 + dy + tb)
    c.drawPath(tail, stroke(INK, 20.0))
    c.drawPath(tail, stroke("#243150", 13.0))
    c.drawPath(tail, stroke("#4F699E", 3.5, 0.65))

    draw_walk_legs(c, step, -108 + dy, 0, "#1D243B", "#362420", stance=26, thick=11)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)

    # Back arm (left)
    draw_swing_arm(c, -42, -234, -1, la, 84, "#BA7E28", 20)

    # Slouchy oversized A-line mustard trench coat
    dpoly(c, [(-46, -244), (46, -244), (68, -98), (-66, -98)], "#DBA03E", corner=7, rim="#FFE699")
    dpoly(c, [(6, -244), (46, -244), (68, -98), (10, -98)], "#BE8228", corner=4, outline=None)
    dpoly(c, [(-38, -244), (-6, -184), (-50, -194)], "#B87A24", corner=3)
    dpoly(c, [(38, -244), (6, -184), (50, -194)], "#9E661C", corner=3)
    dpoly(c, [(-57, -162), (57, -162), (59, -146), (-59, -146)], "#754C1E", corner=2)
    dpoly(c, [(-11, -165), (11, -165), (11, -143), (-11, -143)], "#F5CB5C", corner=2)

    # Front arm (right)
    draw_swing_arm(c, 42, -234, 1, ra, 84, "#CC8F30", 20)
    draw_emote_prop(c, mood, 42, -234, ra, 84)

    # Fluttering crimson scarf (waves dynamically on walk!)
    dpoly(c, [(-46, -234), (-96 - abs(tb), -214 + tb * 0.5), (-114 - abs(tb), -180 + tb), (-56, -206)], "#A82A2F", corner=5)
    dpoly(c, [(-48, -254), (48, -254), (52, -222), (-52, -222)], "#D43F3F", corner=8, rim="#FF8F80")
    dpoly(c, [(16, -234), (44, -234), (48, -172), (18, -178)], "#BE3236", corner=4)

    # Mae-inspired Midnight Cat Head (slightly tilted, curved pointed ears, organic cheek fur tufts, bangs!)
    c.save()
    c.translate(0, -254)
    c.rotate(-3.0 if step is None else 2.5)
    ear_droop = 16.0 if mood == "cracked" else (-12.0 if mood in ("shocked", "gasp", "idea") else 0.0)
    # Left & Right curved triangular cat ears
    dpoly(c, [(-64, -72), (-82, -160 + ear_droop), (-16, -106)], "#243150", corner=6, rim="#708EC7")
    dpoly(c, [(-58, -84), (-68, -138 + ear_droop), (-28, -104)], "#694563", corner=4, outline=None)
    dpoly(c, [(64, -72), (82, -160 + ear_droop), (16, -106)], "#1C2740", corner=6)
    dpoly(c, [(58, -84), (68, -138 + ear_droop), (28, -104)], "#4F344C", corner=4, outline=None)
    # Cat face with delicate NITW cheek fur flicks!
    head = [
        (-66, -92), (-32, -118), (32, -118), (66, -92),
        (82, -52), (92, -38), (74, -30), (84, -18), (60, -10),
        (0, 6),
        (-60, -10), (-84, -18), (-74, -30), (-92, -38), (-82, -52),
    ]
    dpoly(c, head, "#263454", corner=7, rim="#7B99D1")
    # Diagonal forehead bangs swoop (classic Mae Borowski silhouette touch!)
    dpoly(c, [(-42, -116), (34, -116), (20, -90), (-4, -98), (-24, -84)], "#1B253D", corner=4, outline=None)
    # Subtle lighter muzzle + huge soulful golden eyes!
    dpoly(c, [(-22, -28), (22, -28), (14, -2), (-14, -2)], "#384A73", corner=8, outline=None)
    nitw_eye(c, -28, -54, 21, 23, "#F5B83D", mood=mood, side=-1, winged=True)
    nitw_eye(c, 28, -54, 21, 23, "#F5B83D", mood=mood, side=1, winged=True)
    # Tiny triangular plum-pink nose + expressive mouth
    dpoly(c, [(-7, -25), (7, -25), (0, -16)], "#E07B84", corner=2, outline=(INK, 2.2))
    draw_mouth(c, mood, 0, -8)
    # Tilted Detective Fedora!
    c.save()
    c.translate(3, -116)
    c.rotate(-7)
    dpoly(c, [(-78, 8), (78, 8), (68, -4), (-68, -4)], "#26222E", corner=4)
    dpoly(c, [(-46, -2), (-34, -46), (0, -38), (34, -46), (46, -2)], "#383245", corner=5, rim="#857EA1")
    dpoly(c, [(-44, -2), (44, -2), (42, -13), (-42, -13)], "#D43F3F", corner=2, outline=None)
    c.restore()
    draw_sweat_or_accent(c, mood, 0, -54)
    c.restore()
    c.restore()


def _draw_mei(c: skia.Canvas, mood: str, step: str | None):
    """Mei — Sharp-eyed Red Fox Photographer (tall dark-tipped fox ears, fluffy cream-tipped tail, teal rain parka & hanging camera!)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)

    # Fluffy orange-and-cream Fox Tail behind parka!
    tail = [(-38, -114 + dy), (-106, -124 + dy + tb), (-126, -172 + dy + tb), (-88, -184 + dy + tb), (-44, -140 + dy)]
    dpoly(c, tail, "#D96636", corner=14)
    dpoly(c, [(-104, -158 + dy + tb), (-126, -172 + dy + tb), (-88, -184 + dy + tb), (-82, -162 + dy + tb)], "#FAF2E1", corner=8, outline=None)

    draw_walk_legs(c, step, -108 + dy, 0, "#1E2638", "#C9483B", stance=25, thick=10.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -40, -234, -1, la, 82, "#245E69", 19)

    # Oversized slate-teal Rain Parka with hood & brass zipper!
    dpoly(c, [(-46, -244), (46, -244), (62, -100), (-60, -100)], "#2F7885", corner=9, rim="#85E0E6")
    dpoly(c, [(6, -244), (46, -244), (62, -100), (10, -100)], "#235E69", corner=5, outline=None)
    c.drawLine(0, -242, 0, -102, stroke(INK, 3.2))
    # Parka hood folded around neck
    dpoly(c, [(-46, -252), (46, -252), (40, -224), (-40, -224)], "#3B8D9C", corner=8)
    # Vintage camera slung across chest!
    c.drawLine(-28, -236, 16, -166, stroke("#26222E", 4.5))
    dpoly(c, [(-6, -182), (38, -182), (38, -150), (-6, -150)], "#2E3445", corner=5)
    c.drawCircle(16, -166, 11, fill("#70B8CC"))
    c.drawCircle(16, -166, 11, stroke(INK, 2.8))
    c.drawCircle(12, -170, 3.5, fill("#FFFFFF"))

    draw_swing_arm(c, 40, -234, 1, ra, 82, "#2B707D", 19)
    draw_emote_prop(c, mood, 40, -234, ra, 82)

    # Sleek Red Fox Head (Gregg-inspired sharp snout & tall black-tipped fox ears!)
    c.save()
    c.translate(0, -252)
    c.rotate(2.5 if step else -2.0)
    # Tall black-tipped fox ears
    dpoly(c, [(-56, -78), (-78, -172), (-14, -108)], "#D96636", corner=6, rim="#FFB480")
    dpoly(c, [(-64, -124), (-78, -172), (-38, -138)], "#241E26", corner=4, outline=None)
    dpoly(c, [(56, -78), (78, -172), (14, -108)], "#C4562B", corner=6)
    dpoly(c, [(64, -124), (78, -172), (38, -138)], "#241E26", corner=4, outline=None)
    # Angular diamond fox head + cream lower cheek fur!
    dpoly(c, [(-60, -90), (0, -118), (60, -90), (88, -36), (48, -4), (0, 10), (-48, -4), (-88, -36)], "#E06D3A", corner=8, rim="#FFB480")
    dpoly(c, [(-84, -36), (-36, -42), (0, -26), (36, -42), (84, -36), (48, -4), (0, 10), (-48, -4)], "#FAF2E1", corner=6, outline=None)
    nitw_eye(c, -26, -56, 19, 21, "#45D4C8", mood=mood, side=-1, winged=True)
    nitw_eye(c, 26, -56, 19, 21, "#45D4C8", mood=mood, side=1, winged=True)
    dpoly(c, [(-9, -22), (9, -22), (0, -11)], "#1F1B24", corner=3, outline=None)
    draw_mouth(c, mood, 0, -4)
    draw_sweat_or_accent(c, mood, 0, -56)
    c.restore()
    c.restore()


def _draw_ali(c: skia.Canvas, mood: str, step: str | None):
    """Ali — Coastal Otter Archivist (chestnut fur, rounded ears, cream whiskered cheeks, cozy olive knit cardigan & satchel notebook!)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)

    # Thick sleek otter tail behind cardigan
    dpoly(c, [(-34, -112 + dy), (-94, -92 + dy + tb * 0.6), (-98, -118 + dy + tb * 0.6), (-42, -138 + dy)], "#5E3F2E", corner=10)

    draw_walk_legs(c, step, -108 + dy, 0, "#2B2C3B", "#4A3224", stance=25, thick=10.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -42, -234, -1, la, 82, "#4B6142", 19)

    # Cozy oversized olive knit cardigan + cream shirt + leather satchel strap!
    dpoly(c, [(-46, -244), (46, -244), (60, -100), (-58, -100)], "#5F7A52", corner=9, rim="#B5D69E")
    dpoly(c, [(-18, -244), (18, -244), (16, -100), (-16, -100)], "#F2E9D5", corner=3, outline=None)
    c.drawLine(-30, -242, 36, -124, stroke("#7A492C", 6.5))
    dpoly(c, [(20, -148), (58, -148), (56, -106), (18, -106)], "#8C5432", corner=6)

    draw_swing_arm(c, 42, -234, 1, ra, 82, "#556E49", 19)
    draw_emote_prop(c, mood, 42, -234, ra, 82)

    # Otter Head (warm chestnut + cute side ears + cream whiskered muzzle!)
    c.save()
    c.translate(0, -252)
    for side in (-1, 1):
        c.drawCircle(side * 58, -88, 17, fill("#6E4A36"))
        c.drawCircle(side * 58, -88, 17, stroke(INK, 3.2))
        c.drawCircle(side * 58, -88, 8, fill("#A87E62"))
    dpoly(c, [(-60, -90), (-34, -114), (34, -114), (60, -90), (68, -36), (38, 4), (-38, 4), (-68, -36)], "#754E39", corner=16, rim="#BA8B6B")
    dpoly(c, [(-42, -40), (42, -40), (44, -2), (-44, -2)], "#EFE2C8", corner=16, outline=None)
    # Whiskers!
    for side in (-1, 1):
        c.drawLine(side * 30, -24, side * 66, -28, stroke(INK, 2.2))
        c.drawLine(side * 30, -16, side * 64, -12, stroke(INK, 2.2))
    nitw_eye(c, -24, -60, 18, 19, "#9B87F5", mood=mood, side=-1)
    nitw_eye(c, 24, -60, 18, 19, "#9B87F5", mood=mood, side=1)
    dpoly(c, [(-11, -30), (11, -30), (0, -18)], "#261A18", corner=4, outline=None)
    draw_mouth(c, mood, 0, -8)
    draw_sweat_or_accent(c, mood, 0, -60)
    c.restore()
    c.restore()


def _draw_jo(c: skia.Canvas, mood: str, step: str | None):
    """Jo — Harbor Raccoon Tech (charcoal fur, bandit eye-mask, fluffy ringed tail, plum/teal hoodie & glowing headset!)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)

    # Ringed fluffy raccoon tail!
    tail = [(-36, -114 + dy), (-106, -124 + dy + tb), (-124, -170 + dy + tb), (-84, -182 + dy + tb), (-44, -140 + dy)]
    dpoly(c, tail, "#6B7487", corner=14)
    for rx in (-68, -94, -112):
        c.drawLine(rx, -124 + dy + tb * 0.6, rx + 10, -166 + dy + tb * 0.9, stroke("#222636", 10.0))

    draw_walk_legs(c, step, -108 + dy, 0, "#1D2233", "#3FB8AF", stance=25, thick=10.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -40, -234, -1, la, 82, "#2A344D", 19)

    # Tech zip jacket (dark navy + bright teal panels!)
    dpoly(c, [(-46, -244), (46, -244), (60, -100), (-58, -100)], "#33415E", corner=9, rim="#6FF2E8")
    dpoly(c, [(-46, -244), (-16, -244), (-22, -100), (-58, -100)], "#3FB8AF", corner=5, outline=None)
    c.drawLine(0, -242, 0, -102, stroke("#85FFF4", 2.8))

    draw_swing_arm(c, 40, -234, 1, ra, 82, "#2F3B57", 19)
    draw_emote_prop(c, mood, 40, -234, ra, 82)

    # Raccoon Head (angular gray cheeks + iconic dark bandit eye-mask + pointed ears + radio headset!)
    c.save()
    c.translate(0, -252)
    dpoly(c, [(-56, -78), (-72, -148), (-16, -104)], "#636C80", corner=6)
    dpoly(c, [(56, -78), (72, -148), (16, -104)], "#535B6E", corner=6)
    dpoly(c, [(-60, -88), (0, -114), (60, -88), (84, -36), (44, 0), (0, 8), (-44, 0), (-84, -36)], "#757F94", corner=10, rim="#B8C4DB")
    # Dark bandit mask across eyes!
    dpoly(c, [(-76, -68), (76, -68), (68, -28), (18, -34), (0, -54), (-18, -34), (-68, -28)], "#1E2233", corner=8, outline=None)
    # Cream muzzle
    dpoly(c, [(-24, -32), (24, -32), (16, 4), (-16, 4)], "#EDE6D8", corner=8, outline=None)
    nitw_eye(c, -26, -50, 18, 19, "#52F0B5", mood=mood, side=-1)
    nitw_eye(c, 26, -50, 18, 19, "#52F0B5", mood=mood, side=1)
    dpoly(c, [(-8, -22), (8, -22), (0, -13)], INK, corner=3, outline=None)
    draw_mouth(c, mood, 0, -4)
    # Tech headset + tiny mic boom!
    c.drawArc(skia.Rect.MakeLTRB(-68, -124, 68, -20), 190, 160, False, stroke("#3FB8AF", 7.0))
    dpoly(c, [(56, -76), (72, -72), (72, -38), (56, -34)], "#3FB8AF", corner=5)
    c.drawLine(64, -44, 24, -18, stroke(INK, 3.0))
    c.drawCircle(22, -18, 4.5, fill("#6FF2E8"))
    draw_sweat_or_accent(c, mood, 0, -50)
    c.restore()
    c.restore()


def _draw_marco(c: skia.Canvas, mood: str, step: str | None):
    """Marco — Angus-inspired broad Bear Baker (pleated toque, bushy mustache, flour-dusted apron & red neckerchief)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)
    draw_walk_legs(c, step, -104 + dy, 0, "#3B2F33", "#261A18", stance=32, thick=14)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -72, -240, -1, la, 90, "#6E4735", 26)

    # Broad bear torso + cream apron + red neckerchief
    dpoly(c, [(-74, -252), (74, -252), (84, -98), (-84, -98)], "#3E2B2D", corner=14, rim="#946B59")
    dpoly(c, [(-54, -242), (54, -242), (68, -98), (-68, -98)], "#F7F1E3", corner=8, rim="#FFFFFF")
    dpoly(c, [(10, -242), (54, -242), (68, -98), (14, -98)], "#E3DAC6", corner=4, outline=None)
    dpoly(c, [(-32, -170), (32, -170), (32, -130), (-32, -130)], "#EBE3D2", corner=5, outline=("#C4B9A3", 2.4))
    dpoly(c, [(-42, -254), (42, -254), (24, -222), (-24, -222)], "#D6463C", corner=6)
    dpoly(c, [(-6, -228), (16, -228), (22, -202), (-10, -206)], "#B5312A", corner=4)

    draw_swing_arm(c, 72, -240, 1, ra, 90, "#5C392A", 26)
    draw_emote_prop(c, mood, 72, -240, ra, 90)

    c.save()
    c.translate(0, -252)
    for side in (-1, 1):
        c.drawCircle(side * 58, -102, 21, fill("#704735"))
        c.drawCircle(side * 58, -102, 21, stroke(INK, 3.4))
        c.drawCircle(side * 58, -102, 10, fill("#A37056"))
    dpoly(c, [(-64, -92), (-44, -120), (44, -120), (64, -92), (70, -28), (42, 4), (-42, 4), (-70, -28)], "#7D503B", corner=16, rim="#CC916C")
    dpoly(c, [(-36, -54), (36, -54), (42, -10), (-42, -10)], "#CC9C76", corner=14, outline=None)
    nitw_eye(c, -25, -70, 16, 17, "#65A66E", mood=mood, side=-1)
    nitw_eye(c, 25, -70, 16, 17, "#65A66E", mood=mood, side=1)
    dpoly(c, [(-13, -44), (13, -44), (0, -29)], "#241614", corner=4, outline=None)
    for side in (-1, 1):
        dpoly(c, [(0, -28), (side * 24, -36), (side * 46, -18), (side * 22, -14)], "#36201A", corner=5, outline=(INK, 2.2))
    if mood in ("talk", "shocked", "gasp", "cheer"):
        draw_mouth(c, mood, 0, -10)
    # Puffy Chef Toque!
    for px, py, pr in [(-32, -156, 27), (0, -170, 33), (32, -156, 27)]:
        c.drawCircle(px, py, pr, fill("#FAF6EC"))
        c.drawCircle(px, py, pr, stroke(INK, 3.2))
    dpoly(c, [(-44, -148), (44, -148), (40, -114), (-40, -114)], "#EDE6D8", corner=4)
    draw_sweat_or_accent(c, mood, 0, -70)
    c.restore()
    c.restore()


def _draw_arthur(c: skia.Canvas, mood: str, step: str | None):
    """Arthur — Barn Owl Antique Dealer (layered feather ear tufts, cream face disc, brass spectacles, emerald waistcoat & gold watch chain)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)
    draw_walk_legs(c, step, -106 + dy, 0, "#262B36", "#3D261C", stance=25, thick=10.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -46, -234, -1, la, 82, "#DDD4BE", 18)

    # Tailored Emerald Tweed Waistcoat + bow tie + gold pocket-watch chain
    dpoly(c, [(-48, -244), (48, -244), (56, -100), (-56, -100)], "#215C4B", corner=8, rim="#6EEBB8")
    dpoly(c, [(8, -244), (48, -244), (56, -100), (10, -100)], "#19473A", corner=4, outline=None)
    dpoly(c, [(-22, -244), (22, -244), (0, -214)], "#F5EFE0", corner=2, outline=None)
    dpoly(c, [(-20, -238), (0, -228), (-20, -218)], "#BA363C", corner=2, outline=(INK, 2.2))
    dpoly(c, [(20, -238), (0, -228), (20, -218)], "#BA363C", corner=2, outline=(INK, 2.2))
    c.drawCircle(0, -228, 5, fill("#E6555C"))
    chain = skia.Path()
    chain.moveTo(0, -162)
    chain.quadTo(22, -138, 42, -154)
    c.drawPath(chain, stroke("#EBC154", 3.4))

    draw_swing_arm(c, 46, -234, 1, ra, 82, "#EFE7D3", 18)
    draw_emote_prop(c, mood, 46, -234, ra, 82)

    c.save()
    c.translate(0, -252)
    ear_shift = 12 if mood == "cracked" else (-10 if mood == "shocked" else 0)
    dpoly(c, [(-60, -96), (-82, -144 + ear_shift), (-28, -116), (28, -116), (82, -144 + ear_shift), (60, -96), (68, -28), (40, 4), (-40, 4), (-68, -28)], "#806B58", corner=12, rim="#C9B79E")
    dpoly(c, [(-52, -88), (0, -98), (52, -88), (54, -32), (0, -6), (-54, -32)], "#F2E7D1", corner=16, outline=None)
    nitw_eye(c, -24, -56, 18, 19, "#48CFA0", mood=mood, side=-1)
    nitw_eye(c, 24, -56, 18, 19, "#48CFA0", mood=mood, side=1)
    # Round Brass Spectacles!
    c.drawCircle(-24, -56, 22, stroke("#E6B84C", 3.8))
    c.drawCircle(24, -56, 22, stroke("#E6B84C", 3.8))
    c.drawLine(-2, -56, 2, -56, stroke("#E6B84C", 3.8))
    dpoly(c, [(-8, -40), (8, -40), (0, -22)], "#D99F43", corner=2, outline=(INK, 2.2))
    if mood in ("talk", "shocked", "gasp", "cheer"):
        dpoly(c, [(-5, -24), (5, -24), (0, -13)], "#59232E", corner=2, outline=(INK, 2.0))
    draw_sweat_or_accent(c, mood, 0, -56)
    c.restore()
    c.restore()


def _draw_nora(c: skia.Canvas, mood: str, step: str | None):
    """Nora — Sleek Coastal Raven Radio DJ (feathered crest, graceful beak, winged liner, glowing pink headphones & equalizer hoodie)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)
    draw_walk_legs(c, step, -112 + dy, 0, "#191C2B", "#E0487F", stance=24, thick=9.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -42, -236, -1, la, 82, "#242E47", 18)

    # Slouchy dark-slate graphic hoodie + cyan equalizer + pink lanyard
    dpoly(c, [(-44, -248), (44, -248), (58, -104), (-56, -104)], "#2C3654", corner=10, rim="#FF78AB")
    dpoly(c, [(8, -248), (44, -248), (58, -104), (12, -104)], "#202840", corner=6, outline=None)
    for i, bh in enumerate((12, 22, 32, 18, 28, 14)):
        bx = -28 + i * 10
        c.drawRect(skia.Rect.MakeLTRB(bx, -160 - bh, bx + 6, -160), fill("#5CE8D6"))
    dpoly(c, [(-44, -252), (44, -252), (38, -228), (-38, -228)], "#3A476E", corner=8)
    c.drawLine(-14, -234, 4, -190, stroke("#FF6396", 3.2))
    c.drawLine(14, -234, 4, -190, stroke("#FF6396", 3.2))
    dpoly(c, [(-8, -196), (16, -196), (16, -172), (-8, -172)], "#FFF4DC", corner=3, outline=(INK, 2.2))

    draw_swing_arm(c, 42, -236, 1, ra, 82, "#26304A", 18)
    draw_emote_prop(c, mood, 42, -236, ra, 82)

    c.save()
    c.translate(0, -252)
    dpoly(c, [(-44, -114), (-18, -146), (4, -126), (22, -144), (48, -102), (56, -44), (30, 0), (-36, 0), (-56, -46)], "#1F2436", corner=10, rim="#FF78AB")
    nitw_eye(c, -21, -58, 18, 20, "#FF699B", mood=mood, side=-1, winged=True)
    nitw_eye(c, 21, -58, 18, 20, "#FF699B", mood=mood, side=1, winged=True)
    # Sleek raven beak (opens when talking / shocked / cheering!)
    dpoly(c, [(-10, -42), (10, -42), (26, -22), (0, -12), (-14, -24)], "#4E5773", corner=4, rim="#9AA6C4")
    if mood in ("talk", "shocked", "gasp", "cheer"):
        dpoly(c, [(-6, -21), (18, -21), (4, -9)], "#59232E", corner=2, outline=(INK, 2.0))
    # Glowing Pink Studio Headphones!
    c.drawArc(skia.Rect.MakeLTRB(-64, -146, 64, -20), 185, 170, False, stroke("#2D334A", 11.0))
    c.drawArc(skia.Rect.MakeLTRB(-64, -146, 64, -20), 190, 160, False, stroke("#FF6396", 4.2))
    for side in (-1, 1):
        dpoly(c, [(side * 52, -86), (side * 72, -82), (side * 72, -38), (side * 52, -34)], "#FF5288", corner=7, rim="#FFA8C6")
    draw_sweat_or_accent(c, mood, 0, -58)
    c.restore()
    c.restore()


def _draw_clara(c: skia.Canvas, mood: str, step: str | None):
    """Clara — Coastal Fawn / Deer Halden Robotics Engineer (delicate curved antlers, soft ears, white Halden lab coat over mustard turtleneck & ID badge!)."""
    dy, lean, tb = walk_motion(step, mood)
    la, ra = arm_angles(step, mood)
    draw_walk_legs(c, step, -110 + dy, 0, "#242B3D", "#3B2822", stance=25, thick=9.5)

    c.save()
    c.translate(0, dy)
    c.rotate(lean)
    draw_swing_arm(c, -42, -234, -1, la, 82, "#D6DCE6", 18)

    # Crisp White Halden Lab Coat over warm mustard turtleneck + glowing cyan badge!
    dpoly(c, [(-44, -244), (44, -244), (58, -100), (-56, -100)], "#EEF2F7", corner=8, rim="#9CE6FF")
    dpoly(c, [(-18, -244), (18, -244), (16, -112), (-16, -112)], "#DBA03E", corner=3, outline=None)
    dpoly(c, [(-22, -252), (22, -252), (20, -228), (-20, -228)], "#C78D2E", corner=5)
    # Cyan Halden Robotics ID badge clipped to lapel!
    dpoly(c, [(16, -216), (38, -216), (38, -188), (16, -188)], "#5CE1FF", corner=3, outline=(INK, 2.2))

    draw_swing_arm(c, 42, -234, 1, ra, 82, "#E4EAF2", 18)
    draw_emote_prop(c, mood, 42, -234, ra, 82)

    # Graceful Fawn / Deer Head (delicate branched antlers + wide soft deer ears + pale cheek spots!)
    c.save()
    c.translate(0, -252)
    # Delicate antlers
    for side in (-1, 1):
        p = skia.Path()
        p.moveTo(side * 22, -108)
        p.quadTo(side * 44, -142, side * 34, -172)
        c.drawPath(p, stroke(INK, 9.0))
        c.drawPath(p, stroke("#6E503D", 5.0))
        c.drawLine(side * 36, -144, side * 58, -158, stroke(INK, 7.0))
        c.drawLine(side * 36, -144, side * 58, -158, stroke("#6E503D", 3.6))
    # Soft wide deer ears
    for side in (-1, 1):
        dpoly(c, [(side * 48, -94), (side * 96, -112), (side * 84, -76), (side * 52, -70)], "#B87F56", corner=8)
        dpoly(c, [(side * 56, -88), (side * 86, -100), (side * 78, -80)], "#E8C3A5", corner=4, outline=None)
    # Warm fawn face
    dpoly(c, [(-52, -96), (0, -116), (52, -96), (58, -42), (30, 4), (-30, 4), (-58, -42)], "#C48B60", corner=14, rim="#F5CAA4")
    dpoly(c, [(-26, -34), (26, -34), (18, 4), (-18, 4)], "#F2DFC6", corner=10, outline=None)
    # Cute pale fawn cheek spots!
    for sx_pt, sy_pt in [(-42, -36), (-34, -24), (42, -36), (34, -24)]:
        c.drawCircle(sx_pt, sy_pt, 3.8, fill("#FAF0E0", 0.85))
    nitw_eye(c, -22, -60, 18, 20, "#F0B046", mood=mood, side=-1, winged=True)
    nitw_eye(c, 22, -60, 18, 20, "#F0B046", mood=mood, side=1, winged=True)
    dpoly(c, [(-8, -22), (8, -22), (0, -12)], "#2B1C1A", corner=3, outline=None)
    draw_mouth(c, mood, 0, -4)
    draw_sweat_or_accent(c, mood, 0, -60)
    c.restore()
    c.restore()


DRAWERS = {
    "sam": _draw_sam,
    "mei": _draw_mei,
    "ali": _draw_ali,
    "jo": _draw_jo,
    "marco": _draw_marco,
    "arthur": _draw_arthur,
    "nora": _draw_nora,
    "clara": _draw_clara,
}


def render_nitw_tile(char_id: str, mood: str = "idle", step: str | None = None) -> Image.Image:
    """Render one 600 x 840 RGBA tile ready for cast_sprites.py (feet grounded cleanly near bottom!)."""
    w, h = 600, 840
    surf = skia.Surface(w, h)
    c = surf.getCanvas()
    c.clear(skia.ColorTRANSPARENT)
    c.save()
    c.translate(w / 2, h - 52)
    c.scale(1.52, 1.52)
    DRAWERS[char_id](c, mood, step)
    c.restore()
    rgba = surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    return Image.fromarray(rgba, "RGBA")
