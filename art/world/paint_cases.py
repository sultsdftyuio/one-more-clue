"""Paint rich, lived-in 2D cutaway building plates for Cases 002, 003 and 004 at 2 px/cm.

    $env:PYTHONPATH = "art"
    python art/world/paint_cases.py            # paints all three
    python art/world/paint_cases.py case-002   # paints one

Outputs under src/assets/world/<caseId>/:
    plate-0.webp, plate-1.webp   (each <= 4096 px wide, cut cleanly on a wall)
    plate-map.webp               (4096 x 1024 overview for the full-building zoom-out)

Everything keeps exact room boxes, extents, tile cuts and spot coordinates so all geometry
and overlap tests stay green. NO falling snow in Case 004 (snow stopped falling at 11:30 PM).
"""
from __future__ import annotations

import math
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, "art"))
sys.path.insert(0, HERE)

import numpy as np  # noqa: E402
import skia  # noqa: E402
from PIL import Image  # noqa: E402

from cinema.film import font, text  # noqa: E402
from cinema.look import Look, finish  # noqa: E402
from cinema.textures import surface  # noqa: E402

OUT_ROOT = os.path.join(ROOT, "src", "assets", "world")
P = 2.0
ZMIN, ZMAX = -70.0, 780.0
FB, CEIL = 18.0, 12.0


def c_hex(h: str, a: int = 255) -> int:
    h = h.lstrip("#")
    return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def fill(h: str, a: int = 255) -> skia.Paint:
    return skia.Paint(Color=c_hex(h, a), AntiAlias=True, Style=skia.Paint.kFill_Style)


def pen(h: str, w: float = 2.0, a: int = 255) -> skia.Paint:
    return skia.Paint(Color=c_hex(h, a), AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=w)


def rrect(x: float, y: float, w: float, h: float, r: float) -> skia.Path:
    p = skia.Path()
    p.addRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r))
    return p


class Painter:
    """Coordinate wrapper: world cm (x right, z up) -> plate pixels."""

    def __init__(self, x0: float, x1: float, cut_x: float):
        self.x0, self.x1, self.cut_x = x0, x1, cut_x
        self.w = round((x1 - x0) * P)
        self.h = round((ZMAX - ZMIN) * P)
        self.surface = skia.Surface(self.w, self.h)
        self.c = self.surface.getCanvas()

    def sx(self, x: float) -> float:
        return (x - self.x0) * P

    def sy(self, z: float) -> float:
        return (ZMAX - z) * P

    def rect(self, x0: float, z0: float, x1: float, z1: float) -> skia.Rect:
        return skia.Rect.MakeLTRB(self.sx(x0), self.sy(z1), self.sx(x1), self.sy(z0))

    def box(self, x0: float, z0: float, x1: float, z1: float, col: str, a: int = 255):
        self.c.drawRect(self.rect(x0, z0, x1, z1), fill(col, a))

    def rbox(self, x0: float, z0: float, x1: float, z1: float, r: float, col: str, a: int = 255):
        self.c.drawPath(rrect(self.sx(x0), self.sy(z1), (x1 - x0) * P, (z1 - z0) * P, r * P), fill(col, a))

    def outline_box(self, x0: float, z0: float, x1: float, z1: float, col: str, w: float = 1.5, a: int = 255):
        self.c.drawRect(self.rect(x0, z0, x1, z1), pen(col, w * P, a))

    def line(self, x0: float, z0: float, x1: float, z1: float, col: str, w: float = 1.5, a: int = 255):
        self.c.drawLine(self.sx(x0), self.sy(z0), self.sx(x1), self.sy(z1), pen(col, w * P, a))

    def poly(self, pts: list[tuple[float, float]], col: str, a: int = 255):
        p = skia.Path()
        p.moveTo(self.sx(pts[0][0]), self.sy(pts[0][1]))
        for x, z in pts[1:]:
            p.lineTo(self.sx(x), self.sy(z))
        p.close()
        self.c.drawPath(p, fill(col, a))

    def circle(self, x: float, z: float, r: float, col: str, a: int = 255):
        self.c.drawCircle(self.sx(x), self.sy(z), r * P, fill(col, a))

    def ring(self, x: float, z: float, r: float, col: str, w: float = 1.5, a: int = 255):
        self.c.drawCircle(self.sx(x), self.sy(z), r * P, pen(col, w * P, a))

    def shadow(self, x0: float, z0: float, x1: float, h: float = 8.0, a: int = 85):
        self.grad_rect(x0, z0, x1, z0 + h, "#000000", "#000000", 0)
        self.box(x0 + 2, z0, x1 + 4, z0 + 4.5, "#000000", a)

    def glow(self, x: float, z: float, r: float, col: str, alpha: float = 0.30):
        cx, cy, rr = self.sx(x), self.sy(z), r * P
        p = skia.Paint(
            AntiAlias=True,
            Shader=skia.GradientShader.MakeRadial(
                center=(cx, cy),
                radius=rr,
                colors=[c_hex(col, round(255 * alpha)), c_hex(col, 0)],
                positions=[0.0, 1.0],
            ),
            BlendMode=skia.BlendMode.kScreen,
        )
        self.c.drawCircle(cx, cy, rr, p)

    def lamp_cone(self, x: float, z_top: float, z_bot: float, w_top: float, w_bot: float, col: str, alpha: float = 0.14):
        pts = [(x - w_top / 2, z_top), (x + w_top / 2, z_top), (x + w_bot / 2, z_bot), (x - w_bot / 2, z_bot)]
        path = skia.Path()
        path.moveTo(self.sx(pts[0][0]), self.sy(pts[0][1]))
        for px, pz in pts[1:]:
            path.lineTo(self.sx(px), self.sy(pz))
        path.close()
        p = skia.Paint(
            AntiAlias=True,
            Shader=skia.GradientShader.MakeLinear(
                points=[(self.sx(x), self.sy(z_top)), (self.sx(x), self.sy(z_bot))],
                colors=[c_hex(col, round(255 * alpha)), c_hex(col, 0)],
            ),
            BlendMode=skia.BlendMode.kScreen,
        )
        self.c.drawPath(path, p)

    def grad_rect(self, x0: float, z0: float, x1: float, z1: float, top_col: str, bot_col: str, a: int = 255):
        r = self.rect(x0, z0, x1, z1)
        p = skia.Paint(
            Shader=skia.GradientShader.MakeLinear(
                points=[(r.left(), r.top()), (r.left(), r.bottom())],
                colors=[c_hex(top_col, a), c_hex(bot_col, a)],
            )
        )
        self.c.drawRect(r, p)

    def tex_rect(self, x0: float, z0: float, x1: float, z1: float, name: str, scale: float = 0.65, alpha: float = 0.22, blend=skia.BlendMode.kMultiply):
        self.c.drawRect(self.rect(x0, z0, x1, z1), surface(name, scale=scale, alpha=alpha, blend=blend))

    def sign(self, x: float, z: float, label: str, size_cm: float, col: str, align: str = "center", bold: bool = True):
        text(self.c, label, self.sx(x), self.sy(z), font("display" if bold else "body", size_cm * P), fill(col), align=align)

    def room_shell(self, x0: float, x1: float, z0: float, z1: float, wall_top: str, wall_bot: str, floor_col: str, tex: str = "paper", floor_tex: str = "wood", wainscot: str | None = None, baseboard: str = "#1C1A22", trim: str | None = None):
        self.grad_rect(x0, z0 + FB, x1, z1 - CEIL, wall_top, wall_bot)
        self.tex_rect(x0, z0 + FB, x1, z1 - CEIL, tex, scale=0.72, alpha=0.16)
        if wainscot:
            self.box(x0, z0 + FB, x1, z0 + FB + 84, wainscot)
            self.tex_rect(x0, z0 + FB, x1, z0 + FB + 84, "wood", scale=0.55, alpha=0.22)
            self.box(x0, z0 + FB + 82, x1, z0 + FB + 88, trim or "#000000", 255 if trim else 65)
            px = x0 + 48
            while px < x1 - 24:
                self.line(px, z0 + FB + 8, px, z0 + FB + 76, "#000000", 1.1, 42)
                px += 58
        self.box(x0, z0 + FB, x1, z0 + FB + 8, baseboard)
        self.box(x0, z1 - CEIL, x1, z1, "#181A24")
        self.box(x0, z0, x1, z0 + FB, floor_col)
        self.tex_rect(x0, z0, x1, z0 + FB, floor_tex, scale=0.48, alpha=0.30)
        # Plank/tile highlight along top edge of floor
        self.box(x0, z0 + FB - 2.5, x1, z0 + FB, "#000000", 78)
        # Soft corner AO along left/right walls & ceiling
        self.box(x0, z1 - CEIL - 12, x1, z1 - CEIL, "#000000", 60)
        self.box(x0, z0 + FB, x1, z0 + FB + 8, "#000000", 48)
        self.box(x0, z0 + FB, x0 + 10, z1 - CEIL, "#000000", 38)
        self.box(x1 - 10, z0 + FB, x1, z1 - CEIL, "#000000", 38)

    # --- Reusable lived-in furniture & prop helpers ---
    def rug(self, x0: float, x1: float, z: float, base: str, stripe: str):
        self.box(x0, z - 1.5, x1, z + 6.5, base)
        self.box(x0 + 6, z + 0.5, x1 - 6, z + 4.5, stripe, 180)
        for fx in range(int(x0), int(x1), 18):
            self.box(fx, z + 1.5, fx + 8, z + 3.5, "#F2E6CE", 120)

    def potted_plant(self, x: float, z: float, pot_col: str = "#8C5238", leaf_col: str = "#386B4A", scale: float = 1.0):
        self.shadow(x - 16 * scale, z, x + 16 * scale, 5)
        self.poly([(x - 11 * scale, z), (x + 11 * scale, z), (x + 15 * scale, z + 26 * scale), (x - 15 * scale, z + 26 * scale)], pot_col)
        self.box(x - 16 * scale, z + 22 * scale, x + 16 * scale, z + 28 * scale, pot_col)
        for dx, dz, r in [(-12, 42, 13), (12, 40, 12), (0, 56, 15), (-8, 52, 11), (9, 51, 11), (0, 42, 14)]:
            self.circle(x + dx * scale, z + dz * scale, r * scale, leaf_col)
        self.circle(x + 3 * scale, z + 58 * scale, 8 * scale, "#4E8D62", 180)

    def swivel_chair(self, x: float, z: float, col: str = "#2A303E"):
        self.shadow(x - 18, z, x + 18, 5)
        # Wheels & base
        self.line(x - 16, z + 3, x + 16, z + 3, "#1C202B", 2.2)
        self.box(x - 2.5, z + 3, x + 2.5, z + 42, "#323846")
        self.circle(x - 15, z + 2, 2.5, "#151820")
        self.circle(x + 15, z + 2, 2.5, "#151820")
        # Seat & backrest
        self.rbox(x - 20, z + 40, x + 20, z + 52, 4, col)
        self.rbox(x - 17, z + 52, x + 17, z + 104, 6, col)
        self.outline_box(x - 14, z + 58, x + 14, z + 98, "#000000", 1.0, 55)

    def bentwood_chair(self, x: float, z: float, facing: int = 1, col: str = "#4D2F22"):
        self.shadow(x - 14, z, x + 14, 4)
        self.line(x - 11, z, x - 11, z + 44, col, 2.2)
        self.line(x + 11, z, x + 11, z + 44, col, 2.2)
        self.box(x - 13, z + 42, x + 13, z + 48, "#6A4230")
        bx = x - 11 * facing
        self.line(bx, z + 46, bx - 3 * facing, z + 88, col, 2.4)
        self.rbox(bx - 5 * facing - 2, z + 72, bx - 5 * facing + 8, z + 88, 3, col)

    def framed_art(self, x0: float, z0: float, x1: float, z1: float, frame: str, bg: str, accent: str | None = None, light: bool = False):
        self.box(x0 + 3, z0 - 3, x1 + 4, z1 - 2, "#000000", 65)
        self.box(x0, z0, x1, z1, frame)
        self.box(x0 + 5, z0 + 5, x1 - 5, z1 - 5, bg)
        if accent:
            mx = (x0 + x1) / 2
            mz = (z0 + z1) / 2
            self.circle(mx, mz + 2, min(x1 - x0, z1 - z0) * 0.24, accent, 175)
            self.box(x0 + 10, z0 + 10, x1 - 10, mz - 6, "#1E222E", 95)
        if light:
            mx = (x0 + x1) / 2
            self.box(mx - 16, z1 + 3, mx + 16, z1 + 8, "#C9A258")
            self.lamp_cone(mx, z1 + 3, z0 + 10, 28, x1 - x0 + 24, "#FFD68A", 0.16)

    def bookshelf(self, x0: float, x1: float, z0: float, z1: float, wood: str = "#3E2A20", seed: int = 1):
        rng = random.Random(seed)
        self.shadow(x0, z0, x1, 6)
        self.box(x0, z0, x1, z1, wood)
        self.outline_box(x0, z0, x1, z1, "#1C130E", 1.8)
        palette = ["#8C3B3B", "#3B5E6E", "#6E5B3B", "#4A6E4E", "#8A6B4A", "#4B4263", "#C4B494"]
        rows = max(2, int((z1 - z0) / 42))
        rh = (z1 - z0 - 12) / rows
        for r in range(rows):
            sz = z0 + 8 + r * rh
            self.box(x0 + 4, sz, x1 - 4, sz + rh - 6, "#1E140E", 140)
            bx = x0 + 8
            while bx < x1 - 16:
                if rng.random() < 0.16:
                    bx += rng.uniform(10, 22)
                    continue
                bw = rng.uniform(6, 12)
                bh = rng.uniform(rh * 0.56, rh * 0.80)
                self.box(bx, sz, bx + bw, sz + bh, rng.choice(palette))
                bx += bw + 1.5
            self.box(x0 + 2, sz - 3, x1 - 2, sz + 2, "#634535")

    def mug(self, x: float, z: float, col: str = "#EAE3D2"):
        self.rbox(x - 4.5, z, x + 4.5, z + 11, 2, col)
        self.ring(x + 5, z + 5.5, 3, col, 1.2)

    def trash_bin(self, x: float, z: float, col: str = "#2F3442"):
        self.poly([(x - 10, z), (x + 10, z), (x + 13, z + 28), (x - 13, z + 28)], col)
        self.box(x - 14, z + 26, x + 14, z + 30, "#464C5E")

    def fire_extinguisher(self, x: float, z: float):
        self.rbox(x - 7, z, x + 7, z + 34, 4, "#C2332F")
        self.box(x - 3, z + 34, x + 3, z + 42, "#22252E")
        self.line(x + 2, z + 39, x + 10, z + 24, "#1A1D24", 1.8)
        self.box(x - 5, z + 14, x + 5, z + 22, "#F2E6CE")

    def water_cooler(self, x: float, z: float):
        self.shadow(x - 16, z, x + 16, 5)
        self.box(x - 14, z, x + 14, z + 72, "#DCDFE6")
        self.box(x - 14, z + 48, x + 14, z + 54, "#B8BEC9")
        self.box(x - 6, z + 58, x - 1, z + 64, "#3A78C9")
        self.box(x + 1, z + 58, x + 6, z + 64, "#C94A3A")
        self.rbox(x - 12, z + 72, x + 12, z + 116, 6, "#8CC5F0", 190)
        self.box(x - 12, z + 92, x + 12, z + 116, "#CBE6FA", 120)

    def cutaway_frame(self, bx0: float, bx1: float, bz0: float, bz1: float, walls_x: list[float], mid_z: float = 280.0, slab_col: str = "#12131A", edge_col: str = "#2A2E3D"):
        self.box(bx0 - 12, bz0 - 16, bx1 + 12, bz0, slab_col)
        self.box(bx0 - 12, mid_z, bx1 + 12, mid_z + 20, slab_col)
        self.box(bx0 - 12, bz1, bx1 + 12, bz1 + 18, slab_col)
        self.box(bx0 - 12, bz0, bx0, bz1, slab_col)
        self.box(bx1, bz0, bx1 + 12, bz1, slab_col)
        for wx in walls_x:
            self.box(wx - 8, bz0, wx + 8, mid_z, slab_col)
            self.line(wx - 8, bz0, wx - 8, mid_z, edge_col, 1.0)
            self.line(wx + 8, bz0, wx + 8, mid_z, edge_col, 1.0)
        self.line(bx0 - 12, bz1 + 18, bx1 + 12, bz1 + 18, edge_col, 1.2)
        self.line(bx0 - 12, mid_z + 20, bx1 + 12, mid_z + 20, edge_col, 0.9)

    def divider(self, x: float, z0: float, z1: float, slab_col: str = "#12131A", edge_col: str = "#2A2E3D"):
        self.box(x - 8, z0, x + 8, z1, slab_col)
        self.line(x - 8, z0, x - 8, z1, edge_col, 1.0)
        self.line(x + 8, z0, x + 8, z1, edge_col, 1.0)

    def door_opening(self, x: float, z0: float, h: float = 205.0, frame_col: str = "#2E2520", open_col: str = "#0B0D14"):
        self.box(x - 10, z0, x + 10, z0 + h, open_col)
        self.box(x - 12, z0, x - 8, z0 + h + 6, frame_col)
        self.box(x + 8, z0, x + 12, z0 + h + 6, frame_col)
        self.box(x - 12, z0 + h, x + 12, z0 + h + 8, frame_col)

    def switchback_stairs(self, x0: float, z0: float = 6.0, step_col: str = "#313440", top_col: str = "#707484", rail: str = "#5A5562"):
        # Solid angled stringer beams behind steps
        self.line(x0, z0 + 6, x0 + 96, 154, "#232530", 6.0)
        self.line(x0 + 96, 160, x0, 304, "#232530", 6.0)
        for i in range(9):
            t = i / 9.0
            sx_ = x0 + t * 88
            sz_ = z0 + t * 144
            self.box(sx_ - 4, sz_, sx_ + 24, sz_ + 15, step_col)
            self.box(sx_ - 4, sz_ + 13, sx_ + 24, sz_ + 16, top_col)
            if i % 2 == 0:
                self.line(sx_ + 4, sz_ + 15, sx_ + 4, sz_ + 68, rail, 1.2, 180)
        self.box(x0 + 76, 146, x0 + 134, 162, "#2A2C38")
        self.box(x0 + 76, 158, x0 + 134, 163, top_col)
        for i in range(9):
            t = i / 9.0
            sx_ = x0 + 88 - t * 88
            sz_ = 160 + t * 140
            self.box(sx_ - 4, sz_, sx_ + 24, sz_ + 14, step_col)
            self.box(sx_ - 4, sz_ + 12, sx_ + 24, sz_ + 15, top_col)
            if i % 2 == 0:
                self.line(sx_ + 4, sz_ + 14, sx_ + 4, sz_ + 66, rail, 1.2, 180)
        self.line(x0, z0 + 68, x0 + 96, 156 + 68, rail, 2.8)
        self.line(x0 + 96, 156 + 68, x0, 306 + 68, rail, 2.8)
        self.box(x0 - 3, 306, x0 + 3, 376, rail)
        self.circle(x0, 378, 4.0, top_col)

    def stairwell_cutout(self, x0: float):
        self.box(x0 - 8, 280, x0 + 44, 300, "#0D0F16")
        self.line(x0 - 8, 280, x0 - 8, 300, "#464C60", 1.1)
        self.line(x0 + 44, 280, x0 + 44, 300, "#464C60", 1.1)

    def window(self, x0: float, z0: float, x1: float, z1: float, sky_top: str, sky_bot: str, frame: str = "#222633", mullions: int = 2, curtains: str | None = None, blinds: bool = False):
        self.box(x0 - 6, z0 - 6, x1 + 6, z1 + 6, frame)
        self.grad_rect(x0, z0, x1, z1, sky_top, sky_bot)
        # Diagonal glass glint
        self.poly([(x0 + 12, z1), (x0 + 36, z1), (x0 + 12, z0), (x0, z0)], "#DCE8FF", 26)
        self.poly([(x0 + 46, z1), (x0 + 58, z1), (x0 + 34, z0), (x0 + 22, z0)], "#DCE8FF", 16)
        if blinds:
            bz = z1 - 10
            while bz > z0 + 62:
                self.line(x0 + 2, bz, x1 - 2, bz, "#C9D0DE", 1.1, 90)
                bz -= 9
        for i in range(1, mullions):
            mx = x0 + (x1 - x0) * i / mullions
            self.box(mx - 2.5, z0, mx + 2.5, z1, frame)
        self.box(x0, (z0 + z1) / 2 - 2, x1, (z0 + z1) / 2 + 2, frame)
        self.box(x0 - 10, z0 - 10, x1 + 10, z0 - 4, "#3A3634")
        if curtains:
            self.line(x0 - 18, z1 + 12, x1 + 18, z1 + 12, "#8C7046", 2.2)
            self.poly([(x0 - 16, z1 + 10), (x0 + 24, z1 + 10), (x0 + 16, z0 - 14), (x0 - 20, z0 - 14)], curtains)
            self.poly([(x1 - 24, z1 + 10), (x1 + 16, z1 + 10), (x1 + 20, z0 - 14), (x1 - 16, z0 - 14)], curtains)
            # Curtain fold lines
            self.line(x0 - 4, z1 + 6, x0 - 4, z0 - 10, "#000000", 1.4, 55)
            self.line(x1 + 4, z1 + 6, x1 + 4, z0 - 10, "#000000", 1.4, 55)

    def clock(self, x: float, z: float, r: float, hh: int, mm: int, face: str = "#ECE6D8", rim: str = "#2A2420"):
        self.circle(x + 2, z - 2, r + 2, "#000000", 70)
        self.circle(x, z, r + 2.4, rim)
        self.circle(x, z, r, face)
        for i in range(12):
            ang = i * math.pi / 6
            self.line(x + math.sin(ang) * r * 0.78, z + math.cos(ang) * r * 0.78, x + math.sin(ang) * r * 0.9, z + math.cos(ang) * r * 0.9, "#222026", 0.9)
        ha = ((hh % 12) + mm / 60.0) * math.pi / 6
        ma = mm * math.pi / 30
        self.line(x, z, x + math.sin(ha) * r * 0.5, z + math.cos(ha) * r * 0.5, "#1E1C22", 1.8)
        self.line(x, z, x + math.sin(ma) * r * 0.72, z + math.cos(ma) * r * 0.72, "#1E1C22", 1.2)
        self.circle(x, z, 1.5, "#C93D3D")

    def strip_light(self, x0: float, x1: float, z: float, col: str = "#FFF4DE"):
        self.box(x0 - 4, z - 2, x1 + 4, z + 5, "#232530")
        self.box(x0, z - 4, x1, z, col)
        self.glow((x0 + x1) / 2, z - 18, (x1 - x0) * 0.95 + 130, col, 0.28)
        self.lamp_cone((x0 + x1) / 2, z - 4, z - 190, x1 - x0, (x1 - x0) * 1.55, col, 0.08)

    def pendant(self, x: float, z_ceil: float, drop: float, shade: str = "#2B2622", bulb: str = "#FFCF80", r: float = 175.0):
        z = z_ceil - drop
        self.line(x, z_ceil, x, z + 10, "#1A1816", 1.5)
        self.poly([(x - 18, z), (x + 18, z), (x + 6, z + 15), (x - 6, z + 15)], shade)
        self.circle(x, z - 1, 6.0, bulb)
        self.glow(x, z - 20, r, bulb, 0.36)
        self.lamp_cone(x, z - 2, z - 180, 26, 210, bulb, 0.11)

    def save(self, case_id: str, look: Look):
        img_rgba = self.surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
        rgb = img_rgba[..., :3].astype(np.float32) / 255.0
        rgb = finish(rgb, frame=7, look=look, exposure=1.0)
        full = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")

        out = os.path.join(OUT_ROOT, case_id)
        os.makedirs(out, exist_ok=True)
        cut_px = round((self.cut_x - self.x0) * P)
        assert cut_px <= 4096 and (self.w - cut_px) <= 4096, f"{case_id} tile exceeds 4096 px: {cut_px}, {self.w - cut_px}"

        full.crop((0, 0, cut_px, self.h)).save(os.path.join(out, "plate-0.webp"), "WEBP", quality=86, method=4)
        full.crop((cut_px, 0, self.w, self.h)).save(os.path.join(out, "plate-1.webp"), "WEBP", quality=86, method=4)
        full.resize((4096, 1024), Image.LANCZOS).save(os.path.join(out, "plate-map.webp"), "WEBP", quality=82, method=4)

        p0 = os.path.getsize(os.path.join(out, "plate-0.webp")) // 1024
        p1 = os.path.getsize(os.path.join(out, "plate-1.webp")) // 1024
        pm = os.path.getsize(os.path.join(out, "plate-map.webp")) // 1024
        print(f"{case_id}: {self.w}x{self.h} cut@{cut_px} -> plate-0 ({p0} KB), plate-1 ({p1} KB), plate-map ({pm} KB)")


def draw_sky_and_ground(p: Painter, sky_top: str, sky_mid: str, sky_bot: str, ground_col: str, ground_line: str, moon_x: float, moon_z: float, stars_seed: int, city_col: str | None = None, mountains: bool = False):
    p.grad_rect(p.x0, 0, p.x1, ZMAX, sky_top, sky_bot)
    p.grad_rect(p.x0, 320, p.x1, ZMAX, sky_top, sky_mid, 140)
    rng = random.Random(stars_seed)
    for _ in range(110):
        p.circle(rng.uniform(p.x0 + 20, p.x1 - 20), rng.uniform(410, 765), rng.uniform(0.7, 1.9), "#EBF2FF", rng.randint(65, 190))
    p.glow(moon_x, moon_z, 195, "#C9D8FF", 0.28)
    p.circle(moon_x, moon_z, 26, "#EEF2FF", 230)
    if mountains:
        p.poly([(p.x0, 0), (p.x0, 440), (p.x0 + 460, 560), (p.x0 + 960, 430), (p.x0 + 1500, 620), (p.x0 + 1950, 505), (p.x0 + 2360, 650), (p.x1, 490), (p.x1, 0)], "#18243A", 235)
        p.poly([(p.x0 + 1500, 620), (p.x0 + 1400, 558), (p.x0 + 1575, 564)], "#CFDCEE", 145)
        p.poly([(p.x0 + 2360, 650), (p.x0 + 2255, 582), (p.x0 + 2435, 578)], "#D8E4F4", 165)
        # Distant nearer ridge
        p.poly([(p.x0, 0), (p.x0, 290), (p.x0 + 1880, 340), (p.x0 + 2220, 445), (p.x0 + 2600, 355), (p.x1, 390), (p.x1, 0)], "#111A2C", 220)
    elif city_col:
        bx = p.x0
        while bx < p.x1:
            bw = rng.uniform(70, 150)
            bh = rng.uniform(140, 360)
            p.box(bx, 0, bx + bw, bh, city_col, 225)
            for _ in range(rng.randint(3, 9)):
                wx = rng.uniform(bx + 10, bx + bw - 18)
                wz = rng.uniform(36, bh - 24)
                p.box(wx, wz, wx + 8, wz + 12, "#F2C98A", rng.randint(45, 135))
            bx += bw + rng.uniform(6, 26)
    p.box(p.x0, ZMIN, p.x1, 0, ground_col)
    p.line(p.x0, 0, p.x1, 0, ground_line, 2.2)


def paint_case_002():
    """KNHT 99.1 FM — rich midnight radio station packed with broadcast gear, vinyl, cables & warm glow."""
    p = Painter(-60.0, 2740.0, 1808.0)
    draw_sky_and_ground(p, "#0B1022", "#141E38", "#1F2A45", "#141720", "#3E4760", 2440, 665, 202, city_col="#0E1426")

    # Roof radio tower + rooftop AC unit + dish
    tx = 420
    p.line(tx - 48, 598, tx, 766, "#4E5772", 3.4)
    p.line(tx + 48, 598, tx, 766, "#4E5772", 3.4)
    for hz in [628, 666, 704, 738]:
        t = (hz - 598) / (766 - 598)
        hw = 48 * (1 - t)
        p.line(tx - hw, hz, tx + hw, hz, "#3D4660", 1.8)
    p.circle(tx, 768, 5.5, "#FF3E45")
    p.glow(tx, 768, 105, "#FF3E45", 0.50)
    # Rooftop HVAC unit & satellite dish
    p.box(1390, 598, 1495, 650, "#353C4E")
    p.outline_box(1390, 598, 1495, 650, "#505A72", 1.5)
    for gz in range(608, 644, 9):
        p.line(1402, gz, 1482, gz, "#1E222E", 1.8)
    p.box(1600, 598, 1612, 628, "#4A5268")
    p.poly([(1585, 628), (1642, 648), (1618, 616)], "#9AA2B8")
    # Rooftop KNHT illuminated sign
    p.box(855, 598, 1145, 646, "#1E161C")
    p.outline_box(855, 598, 1145, 646, "#E04A4F", 2.0)
    p.sign(1000, 613, "KNHT 99.1 FM", 16, "#FFD3B0")
    p.glow(1000, 622, 160, "#FF525A", 0.24)

    # Exterior east brick wall & drainpipe
    p.box(1800, 0, 1816, 598, "#2C232C")
    p.box(1816, 0, 1824, 598, "#464D60")  # drainpipe

    # Back yard & car park
    p.box(1816, 0, 2260, 18, "#2C303D")
    p.tex_rect(1816, 0, 2260, 18, "stone", scale=0.6, alpha=0.35)
    p.box(2260, 0, 2740, 18, "#1F222C")
    p.tex_rect(2260, 0, 2740, 18, "slate", scale=0.5, alpha=0.38)
    # Chain-link fence + top rail
    for fx in range(1840, 2260, 42):
        p.line(fx, 18, fx, 170, "#4E576E", 1.7)
    p.line(1816, 170, 2260, 170, "#646E88", 2.2)
    p.line(1816, 94, 2260, 94, "#4A5268", 1.2, 140)
    # Green dumpster + black bin bags + pallet + wooden crates
    p.shadow(1965, 18, 2120, 6)
    p.box(1972, 18, 2112, 108, "#2B5248")
    p.box(1966, 102, 2118, 120, "#1D3832")
    p.box(1978, 30, 2106, 40, "#23433B")
    p.box(1978, 70, 2106, 80, "#23433B")
    p.circle(2132, 32, 16, "#1C2029")
    p.circle(2154, 28, 13, "#232834")
    p.box(2170, 18, 2248, 30, "#664B32")
    p.box(2176, 30, 2240, 74, "#7A593B")
    p.outline_box(2176, 30, 2240, 74, "#46311E", 1.6)
    p.line(2176, 30, 2240, 74, "#46311E", 1.2)
    # Yellow wall sconce over back fire door
    p.rbox(1816, 212, 1832, 232, 4, "#FFE1A0")
    p.glow(1836, 220, 130, "#FFCA72", 0.42)
    p.lamp_cone(1854, 212, 18, 34, 175, "#FFCA72", 0.14)
    # Car park sodium lamp post & wet pool reflection
    p.box(2290, 18, 2300, 280, "#464E64")
    p.box(2290, 274, 2370, 282, "#464E64")
    p.circle(2364, 270, 8.5, "#FFF3D6")
    p.glow(2364, 265, 290, "#FFE0A3", 0.36)
    p.lamp_cone(2364, 264, 18, 28, 320, "#FFE0A3", 0.12)
    # Detailed sedan parked in car park
    p.shadow(2338, 18, 2566, 6, 120)
    p.rbox(2346, 28, 2558, 86, 14, "#2F3D5A")
    p.rbox(2388, 74, 2514, 122, 18, "#344464")
    p.rbox(2400, 80, 2452, 112, 6, "#182438")
    p.rbox(2458, 80, 2502, 112, 6, "#182438")
    p.box(2346, 52, 2360, 66, "#FFE6A8")  # headlight
    p.box(2546, 54, 2558, 68, "#E04848")  # taillight
    p.circle(2394, 28, 20, "#14161D")
    p.circle(2512, 28, 20, "#14161D")
    p.circle(2394, 28, 9.5, "#80899E")
    p.circle(2512, 28, 9.5, "#80899E")
    # Pole CCTV camera (cctv-carpark spot at 2560, 245)
    p.box(2588, 18, 2598, 270, "#464E64")
    p.box(2544, 240, 2592, 260, "#222634")
    p.circle(2544, 250, 4.5, "#FF3E45")
    p.glow(2544, 250, 36, "#FF3E45", 0.55)
    p.box(2320, 4, 2328, 18, "#D4BC6E", 190)
    p.box(2620, 4, 2628, 18, "#D4BC6E", 190)

    # Interior room shells
    p.room_shell(8, 720, 300, 580, "#2D3448", "#222638", "#46372F", tex="linen", floor_tex="wood", wainscot="#1D2230", trim="#383F54")
    p.room_shell(736, 1260, 300, 580, "#252C3E", "#1B2030", "#303544", tex="paper", floor_tex="rubber", wainscot="#1B1F2C", trim="#31384A")
    p.room_shell(1276, 1800, 300, 580, "#332E42", "#262332", "#40342D", tex="linen", floor_tex="wood", wainscot="#211F2D", trim="#44394E")
    p.room_shell(8, 720, 0, 280, "#483B36", "#352B28", "#553E30", tex="paper", floor_tex="wood", wainscot="#2B211E", trim="#644A3C")
    p.room_shell(736, 1800, 0, 280, "#384050", "#2A303E", "#4E5360", tex="paper", floor_tex="tile", trim="#5A6378")

    # === STUDIO A (upstairs left) ===
    p.rug(320, 595, 318, "#4A2E34", "#2E1C20")
    for ax in range(36, 690, 58):
        for az in [450, 496]:
            p.box(ax, az, ax + 44, az + 34, "#1C2030")
            p.outline_box(ax, az, ax + 44, az + 34, "#30374C", 1.2)
    # Framed gold records left wall
    for rx in [62, 108]:
        p.box(rx - 18, 412, rx + 18, 448, "#1A1816")
        p.circle(rx, 430, 13, "#D9B052")
        p.circle(rx, 430, 4, "#C2363A")
    p.window(150, 405, 315, 515, "#15233E", "#1F2D4A", frame="#1A1D28", mullions=2, blinds=True)
    # ON AIR lightbox
    p.rbox(310, 520, 425, 558, 6, "#36161B")
    p.outline_box(310, 520, 425, 558, "#C2363A", 2.0)
    p.sign(367, 531, "ON AIR", 15, "#FF525A")
    p.glow(367, 539, 115, "#FF4A52", 0.42)
    p.clock(470, 526, 18, 12, 15)
    # Plant & trash bin
    p.potted_plant(60, 318, "#7D4832", "#3A6E4D", 1.05)
    p.trash_bin(312, 318)
    # Broadcast desk + faders + twin glowing screens + boom mic + mug + scripts
    p.shadow(332, 318, 574, 7)
    p.box(340, 318, 565, 398, "#2C2629")
    p.box(334, 394, 572, 408, "#6A4C38")
    p.box(378, 408, 522, 444, "#191E29")
    for fx in range(390, 514, 13):
        p.line(fx, 414, fx, 436, "#7B859C", 1.8)
        p.box(fx - 3, 418 + (fx % 11), fx + 3, 425 + (fx % 11), "#F2BE63")
    # Glowing waveform monitor + scripts + mug
    p.box(518, 408, 562, 442, "#1A1E2A")
    p.box(522, 413, 558, 437, "#2E5E6E")
    p.line(525, 425, 555, 425, "#6CF0C8", 1.4)
    p.box(346, 408, 372, 416, "#EDE6D6")
    p.mug(358, 416, "#E05A4A")
    # Boom mic arm
    p.line(360, 406, 395, 478, "#222630", 3.2)
    p.line(395, 478, 448, 464, "#222630", 2.4)
    p.rbox(442, 456, 460, 472, 5, "#4A5264")
    # Swivel chair at desk
    p.swivel_chair(452, 318, "#30384A")
    # Jackpot side table (615, 410) with yellow envelope + badge reader (690, 430)
    p.shadow(580, 318, 672, 6)
    p.box(582, 318, 668, 392, "#46362A")
    p.box(578, 388, 672, 398, "#755842")
    p.box(596, 398, 636, 414, "#F2C963")
    p.rbox(682, 414, 700, 446, 3, "#1C202B")
    p.circle(691, 438, 3.2, "#3DD68C")
    p.glow(691, 438, 24, "#3DD68C", 0.55)
    # Coiled floor cable
    p.line(564, 326, 610, 320, "#1A1E28", 1.8)
    p.strip_light(155, 315, 566, "#D8E4FF")
    p.strip_light(470, 630, 566, "#FFE6BA")

    # === CONTROL ROOM (upstairs middle) ===
    p.window(768, 405, 895, 515, "#1E2B46", "#162036", frame="#1A1D28", mullions=1)
    # Wall binder shelf above console
    p.bookshelf(968, 1002, 448, 520, "#2A2E3A", seed=22)
    # Reel-to-reel safety tape deck (920, 490)
    p.box(900, 418, 962, 514, "#313748")
    p.circle(918, 480, 14.5, "#1A1C24")
    p.circle(918, 480, 5, "#B6BDCC")
    p.circle(944, 480, 14.5, "#1A1C24")
    p.circle(944, 480, 5, "#B6BDCC")
    p.line(918, 466, 944, 466, "#3A2D24", 1.5)
    p.box(908, 434, 954, 454, "#151B28")
    p.box(914, 440, 932, 448, "#3DD68C", 180)
    # Control desk + dual waveform screens + chair + mug
    p.shadow(844, 318, 1090, 7)
    p.box(850, 318, 1085, 396, "#262C3A")
    p.box(846, 392, 1090, 405, "#464F66")
    for mx in [874, 934]:
        p.box(mx, 405, mx + 48, 436, "#141A26")
        p.line(mx + 6, 420, mx + 42, 420, "#5CC8FF", 1.6)
    p.mug(996, 405, "#E0B44A")
    p.swivel_chair(918, 318, "#293142")
    # Tall transmitter & rack monitors (1055,495 and 1210,470)
    p.box(1010, 318, 1105, 522, "#1D212E")
    p.outline_box(1010, 318, 1105, 522, "#40485E", 1.8)
    for rz in range(345, 505, 26):
        p.box(1018, rz, 1097, rz + 19, "#11151E")
        p.circle(1028, rz + 9, 2.5, "#3DD68C" if rz % 52 else "#F5B841")
        p.circle(1040, rz + 9, 2.5, "#5A8DFF")
        p.line(1054, rz + 9, 1088, rz + 9, "#34445E", 1.8)
    p.box(1168, 318, 1246, 520, "#1A1E2A")
    for rz in range(345, 505, 26):
        p.box(1176, rz, 1238, rz + 18, "#111622")
        p.box(1184, rz + 6, 1220, rz + 12, "#2E5E6E")
        p.circle(1230, rz + 9, 2.5, "#FF525A" if rz == 449 else "#3DD68C")
    p.strip_light(820, 1020, 566, "#CBE0FF")
    p.strip_light(1090, 1230, 566, "#CBE0FF")

    # === STUDIO B (upstairs right) ===
    p.rug(1425, 1715, 318, "#2F3A4A", "#222A38")
    # Packed vinyl shelf
    p.bookshelf(1306, 1422, 398, 526, "#2E252D", seed=9)
    # Framed gig posters
    p.framed_art(1456, 466, 1510, 528, "#1E1918", "#9E3B3E", "#F2C97D")
    p.framed_art(1526, 474, 1574, 528, "#1E1918", "#2E5A68", "#E6B87A")
    # Backup desk + glowing laptop + terminal + chair + headphones
    p.shadow(1434, 318, 1696, 7)
    p.box(1440, 318, 1690, 396, "#2B242F")
    p.box(1434, 392, 1696, 405, "#6E523E")
    p.box(1465, 405, 1522, 444, "#1C212E")
    p.box(1470, 410, 1517, 439, "#609CE0", 175)
    p.box(1612, 405, 1668, 443, "#1C212E")
    p.box(1617, 410, 1663, 438, "#E8A85A", 160)
    p.mug(1576, 405, "#C94A3A")
    p.swivel_chair(1560, 318, "#383042")
    p.potted_plant(1748, 318, "#6E4A36", "#3D704F", 1.0)
    p.rbox(1720, 444, 1776, 496, 4, "#242B3C")
    p.outline_box(1720, 444, 1776, 496, "#4A5268", 1.5)
    p.sign(1748, 463, "99.1", 12, "#F2C97D")
    p.pendant(1560, 568, 52, "#241F26", "#FFCA7D", 250)

    # === GREEN ROOM (downstairs left) ===
    p.rug(70, 340, 18, "#6E3B3E", "#4D262A")
    p.shadow(82, 18, 304, 7)
    p.rbox(95, 18, 290, 92, 12, "#6B383B")
    p.rbox(95, 62, 290, 128, 10, "#542B2E")
    p.rbox(82, 40, 108, 105, 8, "#542B2E")
    p.rbox(276, 40, 302, 105, 8, "#542B2E")
    # Cushions/throw pillows
    p.rbox(112, 74, 152, 106, 6, "#C99A4E")
    p.rbox(236, 74, 272, 106, 6, "#3C6E66")
    # Side table with Darla's glowing phone
    p.box(118, 18, 182, 74, "#4A3528")
    p.box(114, 72, 186, 80, "#755640")
    p.rbox(140, 80, 158, 92, 2, "#222634")
    p.box(142, 82, 156, 90, "#75B8FF", 210)
    # Vintage KNHT poster + gold vinyl frame
    p.framed_art(195, 178, 305, 250, "#1E1918", "#A84E3E")
    p.sign(250, 206, "KNHT", 13, "#F5E4C3")
    p.framed_art(332, 184, 392, 244, "#1E1918", "#2B3244", "#E6B85A")
    # Coat rack & potted plant
    p.potted_plant(44, 18, "#7D4832", "#3A6E4D", 1.1)
    p.box(462, 18, 468, 170, "#463125")
    p.rbox(450, 118, 480, 162, 6, "#3A4E6E")
    # Sideboard counter with kettle, mugs & snack bowls
    p.shadow(500, 18, 696, 6)
    p.box(508, 18, 690, 98, "#423026")
    p.box(502, 94, 694, 105, "#755640")
    p.rbox(540, 105, 578, 138, 6, "#D4D7DF")
    p.mug(592, 105, "#E05A4A")
    p.mug(605, 105, "#F2C963")
    p.box(620, 105, 660, 148, "#2A2426")
    p.pendant(220, 268, 52, "#2A1F1D", "#FFCB7A", 255)
    p.pendant(585, 268, 52, "#2A1F1D", "#FFCB7A", 225)

    # === CORRIDOR (downstairs right) ===
    p.switchback_stairs(820, 6)
    # Staff lockers left of noticeboard
    for lx in [1048, 1082]:
        p.box(lx, 18, lx + 30, 198, "#3B4A5E")
        p.outline_box(lx, 18, lx + 30, 198, "#232C38", 1.5)
        p.box(lx + 6, 170, lx + 24, 174, "#1C2430")
        p.box(lx + 22, 108, lx + 25, 120, "#C9CED8")
    # Crowded cork noticeboard
    p.box(1145, 152, 1284, 248, "#2A2420")
    p.box(1152, 159, 1277, 241, "#85664B")
    p.box(1166, 186, 1200, 224, "#F2E9D5")
    p.box(1210, 176, 1246, 216, "#D6E2EE")
    p.box(1248, 204, 1268, 232, "#F2C963")
    # Radio charger shelf (1410, 185)
    p.box(1372, 120, 1448, 132, "#323644")
    for rx in [1386, 1410, 1434]:
        p.rbox(rx - 7, 132, rx + 7, 162, 2, "#1A1E28")
        p.line(rx, 162, rx, 184, "#1A1E28", 1.8)
        p.circle(rx, 138, 2.2, "#3DD68C")
    # Waiting bench + water cooler + fire extinguisher
    p.shadow(1476, 18, 1624, 5)
    p.box(1480, 18, 1620, 62, "#523E30")
    p.box(1476, 56, 1624, 66, "#85644C")
    p.water_cooler(1656, 18)
    p.fire_extinguisher(1714, 18)
    # Fire exit reader & EXIT sign
    p.rbox(1748, 118, 1774, 150, 3, "#1C202B")
    p.circle(1761, 140, 3.2, "#FF525A")
    p.box(1736, 224, 1796, 248, "#246B4C")
    p.sign(1766, 232, "EXIT", 10, "#E9F8EE")
    p.glow(1766, 236, 80, "#4BE396", 0.36)
    p.strip_light(1080, 1260, 266, "#FFE8C4")
    p.strip_light(1440, 1620, 266, "#FFE8C4")

    p.cutaway_frame(8, 1800, 0, 580, walls_x=[728, 1268], mid_z=280)
    p.divider(728, 300, 580)
    p.divider(1268, 300, 580)
    p.door_opening(728, 300, 200)
    p.door_opening(1268, 300, 200)
    p.door_opening(728, 0, 200)
    p.door_opening(1808, 0, 210, frame_col="#394452")
    p.stairwell_cutout(820)
    p.save("case-002", Look(bloom=0.40, halation=0.22, contrast=1.08, saturation=0.98, vignette=0.36, grain=0.024, fringe=0.9))


def paint_case_003():
    """Maison Lune — rich Parisian bistro packed with copper pans, velvet drapes, candles, cloches & cellar bottles."""
    p = Painter(-60.0, 2540.0, 1668.0)
    draw_sky_and_ground(p, "#101325", "#1C213B", "#2A2B48", "#17161C", "#423B40", 2320, 675, 303, city_col="#121426")

    # Mansard roof trim, chimneys & glowing Maison Lune fascia
    p.box(8, 598, 2480, 650, "#242838")
    for cx in [320, 2180]:
        p.box(cx, 650, cx + 68, 698, "#38343E")
        p.box(cx - 6, 692, cx + 74, 704, "#4C4752")
    p.box(1060, 608, 1440, 652, "#1E1418")
    p.outline_box(1060, 608, 1440, 652, "#D4AE5E", 2.2)
    p.sign(1250, 621, "MAISON LUNE", 17, "#F5DC9F")
    p.glow(1250, 632, 205, "#F2C478", 0.30)

    p.room_shell(8, 840, 300, 580, "#DDD6C8", "#C8BFAF", "#C9C2B4", tex="tile", floor_tex="tile", wainscot="#9AA3A8", baseboard="#3E4348", trim="#6E757C")
    p.room_shell(856, 1660, 300, 580, "#CFCBC4", "#B6B2AC", "#A4A9B0", tex="tile", floor_tex="slate", wainscot="#7A8088", baseboard="#2D3238", trim="#5A6068")
    p.room_shell(1676, 2480, 300, 580, "#504A45", "#3E3936", "#544D48", tex="stone", floor_tex="stone", wainscot="#35312E")
    p.room_shell(8, 1220, 0, 280, "#55232C", "#3A1820", "#64422D", tex="linen", floor_tex="oak", wainscot="#2C1A1C", baseboard="#1D1214", trim="#B8934A")
    p.room_shell(1236, 2480, 0, 280, "#55232C", "#3A1820", "#64422D", tex="linen", floor_tex="oak", wainscot="#2C1A1C", baseboard="#1D1214", trim="#B8934A")

    # === PASTRY (upstairs left) ===
    p.shadow(42, 318, 224, 7)
    p.box(46, 318, 220, 518, "#8E949E")
    p.outline_box(46, 318, 220, 518, "#4A4F58", 2.0)
    p.box(64, 415, 202, 482, "#1F222A")
    p.box(74, 425, 192, 470, "#FF9A48", 135)
    p.box(64, 342, 202, 396, "#1F222A")
    p.box(74, 352, 192, 386, "#FF8A38", 95)
    p.glow(133, 448, 135, "#FF9E52", 0.36)
    # Chalkboard menu + hanging copper pans rack
    p.box(262, 478, 354, 536, "#1F2422")
    p.outline_box(262, 478, 354, 536, "#6E4E34", 2.0)
    p.line(276, 516, 336, 516, "#E8E2D4", 1.4, 180)
    p.line(276, 502, 326, 502, "#E8E2D4", 1.4, 160)
    p.line(276, 488, 340, 488, "#F2C97D", 1.4, 180)
    p.line(388, 520, 560, 520, "#3A3632", 2.5)
    for hx in [412, 456, 500, 540]:
        p.line(hx, 520, hx, 496, "#5C544E", 1.5)
        p.circle(hx, 488, 11 if hx % 2 == 0 else 8, "#C47D4B")
        p.circle(hx, 488, 5 if hx % 2 == 0 else 3, "#A36236")
    # Veined marble pastry island + mixer + cloche + ingredient jars
    p.shadow(252, 318, 638, 7)
    p.box(260, 318, 630, 398, "#5A5552")
    p.box(252, 394, 638, 412, "#F0ECE4")
    p.rbox(460, 412, 506, 458, 8, "#C93D3D")
    p.box(448, 412, 464, 442, "#C4C9D4")
    # Glass cloche with chocolate tart
    p.box(340, 412, 386, 422, "#3E261E")
    p.circle(363, 422, 22, "#DCEEFF", 85)
    p.ring(363, 422, 22, "#FFFFFF", 1.2, 130)
    # Flour/sugar jars
    for jx, jc in [(550, "#F5EFE2"), (576, "#D8BA88"), (602, "#7A4C38")]:
        p.rbox(jx, 412, jx + 18, 438, 3, jc)
        p.box(jx - 1, 436, jx + 19, 442, "#5C4028")
    # Tall pantry shelf holding Ruth's letter (720,435) + stainless bin
    p.bookshelf(668, 796, 318, 518, "#5C402E", seed=33)
    p.box(700, 418, 744, 448, "#F5EAD2")
    p.outline_box(700, 418, 744, 448, "#C9B08A", 1.0)
    p.trash_bin(814, 318, "#9AA0AA")
    p.strip_light(180, 410, 566, "#FFF2DA")
    p.strip_light(520, 740, 566, "#FFF2DA")

    # === THE PASS (upstairs middle) ===
    p.box(920, 458, 974, 516, "#F5ECD6")
    p.box(934, 510, 960, 520, "#3A3F48")
    p.clock(1018, 526, 16, 9, 45)
    # Knife magnetic strip + spice rack
    p.box(900, 416, 982, 424, "#2B2E36")
    for kx in range(910, 974, 14):
        p.box(kx, 400, kx + 4, 428, "#C8CED8")
        p.box(kx - 1, 426, kx + 6, 442, "#22242A")
    # Stainless steel pass counter + stacked plates + cloches + heat lamps
    p.shadow(1054, 318, 1502, 7)
    p.box(1060, 318, 1495, 405, "#8E949E")
    p.box(1054, 400, 1502, 414, "#D6DAE2")
    for px_ in [1095, 1126, 1435]:
        p.box(px_, 414, px_ + 28, 434, "#F5F2EA")
    for cx_ in [1220, 1340]:
        p.circle(cx_, 414, 16, "#CFD4DC")
    p.box(1160, 482, 1400, 496, "#4A4F5A")
    for lx in [1200, 1280, 1360]:
        p.pendant(lx, 568, 72, "#7A6238", "#FFBC64", 160)
    for tx in range(1180, 1385, 28):
        p.box(tx, 460, tx + 16, 484, "#FAF5E8")
    p.box(1505, 502, 1554, 526, "#1E222B")
    p.circle(1506, 514, 4, "#FF4A52")
    p.framed_art(1568, 396, 1626, 456, "#2A241E", "#F0E6CE")
    p.strip_light(960, 1180, 566, "#FFF2DF")
    p.strip_light(1360, 1560, 566, "#FFF2DF")

    # === STOREROOM (upstairs right) ===
    p.switchback_stairs(1760, 6, step_col="#3E3A38", top_col="#7C756E", rail="#635D58")
    p.rbox(1955, 452, 2005, 508, 4, "#C93D3D")
    p.box(1975, 466, 1985, 494, "#FFFFFF")
    p.box(1966, 475, 1994, 485, "#FFFFFF")
    # Hanging dried herbs
    for hx in [1906, 1926]:
        p.line(hx, 566, hx, 536, "#4A3A2E", 1.2)
        p.poly([(hx - 8, 510), (hx + 8, 510), (hx, 538)], "#4B6144")
    # Industrial shelving packed with oil tins, wine crates & copper pots
    for sx_ in [2090, 2248]:
        p.shadow(sx_, 318, sx_ + 140, 6)
        p.box(sx_, 318, sx_ + 136, 522, "#383330")
        for sz in [366, 416, 466]:
            p.line(sx_, sz, sx_ + 136, sz, "#706862", 2.5)
            for cx in range(sx_ + 12, sx_ + 124, 28):
                p.box(cx, sz + 2, cx + 20, sz + 36, "#D8B872" if (cx + sz) % 3 else "#637850")
                p.box(cx + 3, sz + 14, cx + 17, sz + 22, "#F2E6CE", 150)
    # Floor flour sacks & wooden crates
    p.rbox(2050, 318, 2088, 362, 10, "#DCD0B8")
    p.box(2396, 318, 2454, 368, "#75553A")
    p.outline_box(2396, 318, 2454, 368, "#46311E", 1.5)
    p.strip_light(2060, 2320, 566, "#FFE6BA")

    # === TABLE 1 (downstairs left) ===
    p.rug(110, 1140, 18, "#6E232E", "#4A1620")
    p.window(110, 128, 340, 242, "#141D35", "#242A48", frame="#261B1A", mullions=2, curtains="#3E1822")
    p.framed_art(445, 186, 535, 248, "#C9A258", "#2A3548", "#D8C288", light=True)
    p.framed_art(720, 178, 822, 244, "#C9A258", "#3B282A", "#E8B068", light=True)
    p.framed_art(916, 186, 996, 246, "#C9A258", "#2A3A36", "#E8C882", light=True)
    # Wine rack cabinet
    p.box(68, 18, 168, 112, "#321D1A")
    p.outline_box(68, 18, 168, 112, "#7A5B36", 1.5)
    # Table 1 + two bentwood chairs + candle + wine glasses
    p.bentwood_chair(402, 18, 1)
    p.bentwood_chair(638, 18, -1)
    p.shadow(418, 18, 622, 6)
    p.box(430, 18, 610, 108, "#3E2620")
    p.box(418, 92, 622, 114, "#F5EFE2")
    p.box(430, 18, 450, 92, "#F5EFE2")
    p.box(590, 18, 610, 92, "#F5EFE2")
    p.box(516, 114, 524, 134, "#FAF6EE")
    p.glow(520, 144, 72, "#FFCB78", 0.45)
    p.circle(520, 139, 3.8, "#FFE8A8")
    p.line(482, 114, 482, 128, "#E8F0F8", 1.3)
    p.line(558, 114, 558, 128, "#E8F0F8", 1.3)
    # Host lectern (1100, 130)
    p.shadow(1062, 18, 1138, 5)
    p.box(1070, 18, 1130, 118, "#3A221E")
    p.box(1060, 114, 1140, 126, "#6A3E30")
    p.box(1080, 126, 1120, 138, "#EFE4CE")
    p.pendant(620, 268, 48, "#B8934A", "#FFD48A", 240)
    p.pendant(920, 268, 48, "#B8934A", "#FFD48A", 220)

    # === TABLE 9 (downstairs right) ===
    p.rug(1290, 1940, 18, "#6E232E", "#4A1620")
    p.bentwood_chair(1312, 18, 1)
    p.bentwood_chair(1552, 18, -1)
    p.shadow(1328, 18, 1538, 6)
    p.box(1340, 18, 1525, 108, "#3E2620")
    p.box(1328, 92, 1537, 114, "#F5EFE2")
    p.box(1425, 114, 1433, 134, "#FAF6EE")
    p.glow(1429, 144, 72, "#FFCB78", 0.45)
    p.circle(1429, 139, 3.8, "#FFE8A8")
    p.box(1375, 114, 1405, 120, "#D4AE5E")  # gold-leaf plate
    # Framed night scene + potted palm
    p.framed_art(1598, 178, 1700, 244, "#C9A258", "#222B42", "#D8C288", light=True)
    p.potted_plant(1940, 18, "#7D4832", "#3A6E4D", 1.1)
    # Full mahogany & brass cellar bar + glowing bottles + bar stools + espresso machine + laptop
    p.shadow(1984, 18, 2426, 7)
    p.box(1990, 18, 2420, 118, "#321D1A")
    p.box(1984, 114, 2426, 126, "#D4AE5E")
    p.box(2015, 145, 2395, 248, "#221314")
    p.outline_box(2015, 145, 2395, 248, "#7A5B36", 1.8)
    for bz in [176, 212]:
        p.line(2020, bz, 2390, bz, "#8A6D42", 2.0)
        for bx in range(2032, 2378, 18):
            p.box(bx, bz + 2, bx + 10, bz + 28, "#3B6E4C" if (bx // 18) % 2 else "#7A2E3A")
            p.box(bx + 2, bz + 14, bx + 8, bz + 20, "#E8DEC8", 140)
    # Bar stools in front
    for sx_ in [2095, 2215, 2335]:
        p.line(sx_, 18, sx_, 78, "#26201E", 3.2)
        p.rbox(sx_ - 16, 76, sx_ + 16, 86, 4, "#6B2B34")
    # Espresso machine + laptop (2040, 135)
    p.rbox(2210, 126, 2266, 174, 4, "#B8BEC8")
    p.box(2220, 134, 2256, 152, "#1A1E28")
    p.box(2014, 126, 2068, 156, "#1E222E")
    p.box(2019, 131, 2063, 151, "#79B2F2", 190)
    p.pendant(1430, 268, 48, "#B8934A", "#FFD48A", 250)
    p.pendant(1910, 268, 48, "#B8934A", "#FFD48A", 240)

    p.cutaway_frame(8, 2480, 0, 580, walls_x=[1228], mid_z=280, slab_col="#181216", edge_col="#3D2E32")
    p.divider(848, 300, 580, slab_col="#181216", edge_col="#3D2E32")
    p.divider(1668, 300, 580, slab_col="#181216", edge_col="#3D2E32")
    p.door_opening(848, 300, 200, frame_col="#4E3828")
    p.door_opening(1668, 300, 200, frame_col="#4E3828")
    p.door_opening(1228, 0, 220, frame_col="#6E4E30")
    p.stairwell_cutout(1760)
    p.save("case-003", Look(bloom=0.45, halation=0.25, contrast=1.06, saturation=1.02, vignette=0.34, grain=0.022, fringe=0.9))


def paint_case_004():
    """Pinecrest Lodge — rich alpine cedar lodge & calm snowy garden. ZERO falling snow!"""
    p = Painter(-60.0, 2740.0, 1828.0)
    draw_sky_and_ground(p, "#0D162C", "#182848", "#2B3D60", "#CBD7E8", "#E6EFFA", 2460, 680, 404, mountains=True)

    # Pitched alpine gable roof with thick settled snow cap + stone chimney
    p.box(565, 650, 655, 760, "#50525C")
    p.tex_rect(565, 650, 655, 760, "stone", scale=0.6, alpha=0.38)
    p.poly([(-20, 598), (918, 738), (1856, 598)], "#241C1A")
    p.poly([(-28, 598), (918, 748), (1864, 598), (1830, 592), (918, 722), (6, 592)], "#E0EAF7")

    # Back garden: settled snow drifts, wooden fence, porch, varied pines, bench, snowman, weather station
    p.box(1836, 0, 2740, 24, "#D7E3F2")
    p.tex_rect(1836, 0, 2740, 24, "paper", scale=0.6, alpha=0.14)
    # Soft low settled snow banks along the back fence (never poking below ground)
    p.c.save()
    p.c.clipRect(p.rect(1836, 20, 2740, 120))
    p.circle(2090, -48, 108, "#DDE8F6")
    p.circle(2540, -56, 122, "#DDE8F6")
    p.c.restore()
    # Timber porch steps & warm lantern
    p.box(1828, 22, 1882, 42, "#4B3526")
    p.glow(1856, 224, 165, "#FFCA78", 0.42)
    p.circle(1856, 224, 8.5, "#FFE6A8")
    p.lamp_cone(1856, 214, 24, 26, 220, "#FFCA78", 0.14)
    # Rustic wooden fence along back edge
    for fx in range(1910, 2710, 64):
        p.box(fx, 22, fx + 8, 86, "#4A3A30")
    p.box(1900, 64, 2720, 72, "#5E4B3E")
    p.box(1900, 42, 2720, 50, "#5E4B3E")
    # Snow-laden pine trees (varied heights)
    for px, ph in [(1990, 275), (2190, 235), (2290, 325), (2515, 290)]:
        p.box(px - 10, 22, px + 10, 80, "#3D2B22")
        for tier in range(3):
            bw = (72 - tier * 17) * (ph / 290.0)
            bz = 65 + tier * (ph * 0.23)
            bh = ph * 0.34
            p.poly([(px - bw, bz), (px, bz + bh), (px + bw, bz)], "#1B3336")
            p.poly([(px - bw * 0.56, bz + bh * 0.44), (px, bz + bh), (px + bw * 0.56, bz + bh * 0.44)], "#D8E5F4", 200)
    # Snow-dusted wooden garden bench
    p.box(2050, 24, 2150, 56, "#4B3A30")
    p.box(2044, 54, 2156, 62, "#DCE7F5")
    # Detailed finished snowman (hat, scarf, carrot nose, coal buttons)
    p.circle(2380, 58, 37, "#E3ECF7")
    p.circle(2380, 110, 26, "#EBF2FA")
    p.circle(2380, 148, 18.5, "#F2F7FC")
    for bz in [98, 110, 122]:
        p.circle(2380, bz, 2.5, "#1E222E")
    p.box(2362, 126, 2398, 134, "#B83530")  # scarf
    p.box(2388, 102, 2396, 128, "#B83530")
    p.circle(2373, 152, 2.4, "#1A1D26")
    p.circle(2386, 152, 2.4, "#1A1D26")
    p.box(2363, 162, 2397, 168, "#2A2426")
    p.box(2369, 168, 2391, 188, "#2A2426")
    p.poly([(2379, 147), (2399, 144), (2379, 142)], "#DE6B2C")
    # Weather station pole (2610, 210)
    p.box(2606, 22, 2614, 232, "#8A94A8")
    p.line(2580, 212, 2640, 212, "#8A94A8", 2.4)
    p.circle(2580, 220, 6.5, "#D2DCEA")
    p.circle(2640, 220, 6.5, "#D2DCEA")
    p.rbox(2595, 155, 2625, 184, 3, "#1E2634")

    # Interior room shells
    p.room_shell(8, 1340, 300, 580, "#63422D", "#4A3122", "#4F3424", tex="wood", floor_tex="oak", wainscot="#352318", trim="#75523A")
    p.room_shell(1356, 1820, 300, 580, "#503F35", "#3C2E27", "#4D515E", tex="wood", floor_tex="slate", wainscot="#2F2622", trim="#644E40")
    p.room_shell(8, 880, 0, 280, "#424450", "#2F313C", "#42444C", tex="stone", floor_tex="stone")
    p.room_shell(896, 1820, 0, 280, "#38404F", "#2B303C", "#3F434F", tex="paper", floor_tex="slate")

    # === LOUNGE (upstairs left) ===
    # Heavy exposed ceiling beams
    for bx in [180, 460, 740, 1020, 1280]:
        p.box(bx - 12, 548, bx + 12, 568, "#2C1D14")
    p.rug(340, 880, 318, "#6E302C", "#4D201E")
    p.window(155, 425, 365, 535, "#192C4E", "#2C456E", frame="#2F2118", mullions=2, curtains="#6E2E2B")
    p.window(965, 425, 1135, 535, "#192C4E", "#2C456E", frame="#2F2118", mullions=2, curtains="#6E2E2B")
    # Packed bookcase left of hearth
    p.bookshelf(412, 496, 318, 496, "#3D2618", seed=44)
    # Massive stone fireplace centered at x=610
    p.shadow(512, 318, 708, 7)
    p.box(516, 318, 704, 568, "#5F626C")
    p.tex_rect(516, 318, 704, 568, "stone", scale=0.6, alpha=0.40)
    p.box(548, 318, 672, 412, "#1A1716")
    p.glow(610, 355, 255, "#FF9442", 0.46)
    p.circle(602, 348, 22, "#FF8A38", 190)
    p.circle(618, 356, 16, "#FFCC66", 210)
    p.box(508, 412, 712, 428, "#3D2618")
    # Framed Alpine oil painting over mantel + mantel clock
    p.framed_art(554, 456, 666, 526, "#C9A258", "#2B3F5E", "#DCE7F5", light=True)
    p.clock(610, 444, 12, 12, 20, rim="#3D2618")
    # Firewood basket + brass pokers
    p.rbox(502, 318, 538, 348, 6, "#5A3D28")
    p.circle(512, 346, 5.5, "#7A5236")
    p.circle(524, 348, 5.5, "#6E482E")
    # Cozy plaid armchair left & right
    p.rbox(228, 318, 304, 388, 12, "#6E302C")
    p.rbox(228, 360, 304, 408, 8, "#542220")
    p.rbox(856, 318, 932, 388, 12, "#35544A")
    p.rbox(856, 360, 932, 408, 8, "#284038")
    # Display case for tiara (780, 435)
    p.shadow(744, 318, 820, 6)
    p.box(748, 318, 816, 405, "#3E261A")
    p.box(752, 405, 812, 468, "#CBE0F5", 62)
    p.outline_box(752, 405, 812, 468, "#DCEBFA", 1.8)
    p.box(764, 410, 800, 420, "#6E2332")
    # Front-desk guestbook podium (120, 430) with brass bell
    p.shadow(84, 318, 156, 6)
    p.box(88, 318, 152, 418, "#4A3022")
    p.box(82, 414, 158, 425, "#7A5238")
    p.box(98, 425, 134, 435, "#F2E6CE")
    p.circle(144, 428, 5.5, "#D9B25A")
    # Coffee table & valuation folder (445, 400) + mugs
    p.shadow(396, 318, 504, 6)
    p.box(402, 318, 498, 376, "#4A2E1E")
    p.box(396, 372, 504, 382, "#754C32")
    p.box(428, 382, 464, 392, "#EFE4CE")
    p.mug(476, 382, "#EAE3D2")
    # Tripod phone (1180, 465) + floor lamp
    p.line(1180, 452, 1158, 318, "#222630", 2.2)
    p.line(1180, 452, 1202, 318, "#222630", 2.2)
    p.rbox(1170, 452, 1190, 476, 3, "#1A1E28")
    p.box(1172, 454, 1188, 474, "#6EA8E8", 185)
    p.line(1292, 318, 1292, 446, "#2E241C", 2.4)
    p.poly([(1274, 442), (1310, 442), (1302, 468), (1282, 468)], "#C9A874")
    p.glow(1292, 446, 120, "#FFD68A", 0.30)
    p.pendant(445, 568, 52, "#2A1F18", "#FFCA78", 250)
    p.pendant(835, 568, 52, "#2A1F18", "#FFCA78", 240)

    # === BOOT ROOM (upstairs right) ===
    p.switchback_stairs(1440, 6, step_col="#463A32", top_col="#826D5E", rail="#634F40")
    p.rbox(1396, 426, 1422, 456, 3, "#1E222B")
    p.circle(1409, 446, 3.2, "#3DD68C")
    # Keycard pegboard (1550, 465)
    p.box(1512, 432, 1588, 496, "#3C2B22")
    p.outline_box(1512, 432, 1588, 496, "#664C3A", 1.5)
    for kx in range(1522, 1580, 14):
        p.box(kx, 458, kx + 8, 480, "#C9A258")
    # Hanging winter parkas & ski rack
    for cx_, cc in [(1634, "#2F4E66"), (1668, "#7D2E2C"), (1702, "#3E5942")]:
        p.rbox(cx_ - 12, 396, cx_ + 12, 466, 6, cc)
        p.circle(cx_, 474, 3, "#C9A258")
    for sx_, sc in [(1750, "#D9523E"), (1766, "#3D7FC9")]:
        p.box(sx_, 318, sx_ + 8, 488, sc)
        p.line(sx_ + 4, 318, sx_ + 4, 466, "#22252E", 1.4)
    # Boot rack & bench with damp boots
    p.shadow(1604, 318, 1789, 5)
    p.box(1608, 318, 1785, 366, "#4A3528")
    p.box(1604, 362, 1789, 372, "#75543B")
    for bx in [1626, 1656, 1700, 1726]:
        p.rbox(bx, 318, bx + 16, 344, 3, "#2A2422")
    p.pendant(1620, 568, 54, "#2A2420", "#FFE1A3", 225)

    # === BOILER ROOM (downstairs left) ===
    # Tool pegboard + copper pipe network with red wheel valves
    p.box(46, 118, 168, 212, "#2E323C")
    p.box(140, 195, 220, 210, "#7E7062")
    p.box(440, 140, 566, 156, "#7E7062")
    p.box(550, 140, 566, 268, "#7E7062")
    p.box(440, 88, 610, 102, "#7E7062")
    for vx, vz in [(492, 148), (528, 95)]:
        p.ring(vx, vz, 11, "#C93D3D", 2.8)
    # Heavy furnace boiler + glowing pilot + pressure gauge (340, 180)
    p.shadow(212, 18, 448, 8)
    p.rbox(220, 18, 440, 214, 20, "#545964")
    p.outline_box(220, 18, 440, 214, "#2E323A", 2.4)
    p.circle(340, 175, 23, "#ECE6D8")
    p.ring(340, 175, 23, "#2E323A", 2.0)
    p.line(340, 175, 353, 187, "#C93D3D", 2.2)
    p.rbox(296, 48, 368, 92, 6, "#1E1B1A")
    p.circle(332, 68, 9, "#FF8A38", 210)
    p.glow(332, 68, 65, "#FF8A38", 0.30)
    # Coal sacks & wooden crates
    p.rbox(68, 18, 128, 72, 14, "#3A3634")
    p.rbox(134, 18, 188, 64, 14, "#2F2C2A")
    # Tin desk with Alpine Bank letter (690, 120)
    p.shadow(634, 18, 752, 6)
    p.box(642, 18, 745, 102, "#38424F")
    p.box(636, 98, 750, 108, "#5A6678")
    p.box(672, 108, 712, 120, "#F2E6CE")
    p.pendant(460, 268, 48, "#22242C", "#FFD68A", 240)

    # === BREAKER ROOM (downstairs right) ===
    p.box(980, 108, 1084, 228, "#2D3340")
    p.outline_box(980, 108, 1084, 228, "#4D5668", 2.2)
    for bz in [138, 168, 198]:
        for bx in [998, 1022, 1046]:
            p.box(bx, bz, bx + 14, bz + 18, "#181C26")
            p.box(bx + 3, bz + 5, bx + 11, bz + 9, "#D9C358" if bx == 1022 and bz == 168 else "#6E768A")
    # Steel fuse shelf & spare lanterns
    p.bookshelf(1118, 1204, 18, 146, "#384050", seed=55)
    # Conduit pipes across wall
    p.line(1084, 198, 1230, 198, "#586278", 2.2)
    p.line(1084, 168, 1230, 168, "#586278", 2.2)
    # Alpine Power outage grid map (1290, 185)
    p.box(1230, 138, 1356, 228, "#1A202E")
    p.outline_box(1230, 138, 1356, 228, "#4A566E", 2.0)
    p.line(1246, 158, 1338, 206, "#5A9EFF", 2.4)
    p.circle(1306, 189, 5.5, "#FF525A")
    p.glow(1306, 189, 32, "#FF525A", 0.35)
    # Subtle wet boot prints by back garden door
    for fx in [1720, 1756, 1790]:
        p.circle(fx, 22, 5.5, "#262B38", 150)
    p.strip_light(1080, 1340, 266, "#CBE0FF")

    p.cutaway_frame(8, 1820, 0, 580, walls_x=[888], mid_z=280, slab_col="#16141A", edge_col="#363038")
    p.divider(1348, 300, 580, slab_col="#16141A", edge_col="#363038")
    p.door_opening(1348, 300, 200, frame_col="#4E3828")
    p.door_opening(888, 0, 200, frame_col="#383E4A")
    p.door_opening(1828, 0, 210, frame_col="#4E3828")
    p.stairwell_cutout(1440)
    p.save("case-004", Look(bloom=0.42, halation=0.22, contrast=1.06, saturation=0.95, vignette=0.34, grain=0.022, fringe=0.9))


PAINTERS = {
    "case-002": paint_case_002,
    "case-003": paint_case_003,
    "case-004": paint_case_004,
}


def main():
    wanted = sys.argv[1:] or list(PAINTERS)
    for cid in wanted:
        PAINTERS[cid]()


if __name__ == "__main__":
    main()
