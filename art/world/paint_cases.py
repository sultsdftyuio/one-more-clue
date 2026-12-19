"""Paint 2D cutaway building plates for Cases 002, 003 and 004 at 2 px/cm.

    $env:PYTHONPATH = "art"
    python art/world/paint_cases.py            # paints all three
    python art/world/paint_cases.py case-002   # paints one

Outputs under src/assets/world/<caseId>/:
    plate-0.webp, plate-1.webp   (each <= 4096 px wide, cut cleanly on a wall)
    plate-map.webp               (4096 x 1024 overview for the full-building zoom-out)

Everything is flat 2D cutaway matching Case 001's world scale (2 px/cm, ground floor z=0..280,
first floor z=300..580, extent z=-70..780). No people, no text overlays beyond diegetic signage,
and NO falling snow in Case 004 (the snow stopped falling at 11:30 PM).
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

from cinema.film import font, stroke, text  # noqa: E402
from cinema.look import Look, finish  # noqa: E402
from cinema.textures import surface  # noqa: E402

OUT_ROOT = os.path.join(ROOT, "src", "assets", "world")
P = 2.0  # px per cm
ZMIN, ZMAX = -70.0, 780.0
FB, CEIL = 18.0, 12.0  # floor slab and ceiling strip thickness (cm)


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

    def circle(self, x: float, z: float, r: float, col: str, a: int = 255):
        self.c.drawCircle(self.sx(x), self.sy(z), r * P, fill(col, a))

    def glow(self, x: float, z: float, r: float, col: str, alpha: float = 0.32):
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

    def room_shell(self, x0: float, x1: float, z0: float, z1: float, wall_top: str, wall_bot: str, floor_col: str, tex: str = "paper", floor_tex: str = "wood", wainscot: str | None = None, baseboard: str = "#1C1A22"):
        # Back wall gradient + subtle texture
        self.grad_rect(x0, z0 + FB, x1, z1 - CEIL, wall_top, wall_bot)
        self.tex_rect(x0, z0 + FB, x1, z1 - CEIL, tex, scale=0.8, alpha=0.14)
        # Optional wainscoting
        if wainscot:
            self.box(x0, z0 + FB, x1, z0 + FB + 82, wainscot)
            self.tex_rect(x0, z0 + FB, x1, z0 + FB + 82, "wood", scale=0.55, alpha=0.18)
            self.box(x0, z0 + FB + 80, x1, z0 + FB + 86, "#000000", 55)
            # Subtle vertical panel lines
            px = x0 + 48
            while px < x1 - 24:
                self.line(px, z0 + FB + 6, px, z0 + FB + 76, "#000000", 1.2, 35)
                px += 58
        # Baseboard & ceiling strip
        self.box(x0, z0 + FB, x1, z0 + FB + 8, baseboard)
        self.box(x0, z1 - CEIL, x1, z1, "#181A24")
        # Floor surface
        self.box(x0, z0, x1, z0 + FB, floor_col)
        self.tex_rect(x0, z0, x1, z0 + FB, floor_tex, scale=0.5, alpha=0.28)
        self.box(x0, z0 + FB - 2.5, x1, z0 + FB, "#000000", 70)
        # Ambient occlusion under ceiling and floor edges
        self.grad_rect(x0, z1 - CEIL - 28, x1, z1 - CEIL, "#000000", "#000000", 0)
        self.box(x0, z1 - CEIL - 10, x1, z1 - CEIL, "#000000", 55)
        self.box(x0, z0 + FB, x1, z0 + FB + 7, "#000000", 40)

    def cutaway_frame(self, bx0: float, bx1: float, bz0: float, bz1: float, walls_x: list[float], mid_z: float = 280.0, slab_col: str = "#12131A", edge_col: str = "#2A2E3D"):
        # Outer dark cutaway slab
        self.box(bx0 - 12, bz0 - 16, bx1 + 12, bz0, slab_col)
        self.box(bx0 - 12, mid_z, bx1 + 12, mid_z + 20, slab_col)
        self.box(bx0 - 12, bz1, bx1 + 12, bz1 + 18, slab_col)
        self.box(bx0 - 12, bz0, bx0, bz1, slab_col)
        self.box(bx1, bz0, bx1 + 12, bz1, slab_col)
        # Cut edges highlight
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

    def switchback_stairs(self, x0: float, z0: float = 6.0):
        """Stairs from (x0, 6) via landing (x0+92, 156) to (x0, 306)."""
        rail = "#4C4752"
        step_col = "#2E303B"
        top_col = "#686B78"
        # Lower flight: (x0, 6) -> (x0+92, 156)
        for i in range(9):
            t = i / 9.0
            sx_ = x0 + t * 88
            sz_ = z0 + t * 144
            self.box(sx_ - 4, sz_, sx_ + 22, sz_ + 16, step_col)
            self.box(sx_ - 4, sz_ + 14, sx_ + 22, sz_ + 17, top_col)
        # Landing
        self.box(x0 + 78, 146, x0 + 132, 162, "#282A34")
        self.box(x0 + 78, 158, x0 + 132, 163, top_col)
        # Upper flight: (x0+92, 156) -> (x0, 306)
        for i in range(9):
            t = i / 9.0
            sx_ = x0 + 88 - t * 88
            sz_ = 160 + t * 140
            self.box(sx_ - 4, sz_, sx_ + 22, sz_ + 15, step_col)
            self.box(sx_ - 4, sz_ + 13, sx_ + 22, sz_ + 16, top_col)
        # Handrails
        self.line(x0, z0 + 68, x0 + 96, 156 + 68, rail, 2.5)
        self.line(x0 + 96, 156 + 68, x0, 306 + 68, rail, 2.5)
        # Top newel post on upper floor so handrail terminates cleanly
        self.box(x0 - 2.5, 306, x0 + 2.5, 376, rail)

    def stairwell_cutout(self, x0: float):
        """Dark opening cut through the mid-floor slab where the stairs emerge."""
        self.box(x0 - 8, 280, x0 + 42, 300, "#0D0F16")
        self.line(x0 - 8, 280, x0 - 8, 300, "#383C4C", 1.0)
        self.line(x0 + 42, 280, x0 + 42, 300, "#383C4C", 1.0)

    def window(self, x0: float, z0: float, x1: float, z1: float, sky_top: str, sky_bot: str, frame: str = "#222633", mullions: int = 2):
        self.box(x0 - 5, z0 - 5, x1 + 5, z1 + 5, frame)
        self.grad_rect(x0, z0, x1, z1, sky_top, sky_bot)
        # Diagonal glass glint
        p = skia.Path()
        p.moveTo(self.sx(x0 + 12), self.sy(z1))
        p.lineTo(self.sx(x0 + 34), self.sy(z1))
        p.lineTo(self.sx(x0 + 10), self.sy(z0))
        p.lineTo(self.sx(x0), self.sy(z0))
        p.close()
        self.c.drawPath(p, fill("#DCE8FF", 24))
        for i in range(1, mullions):
            mx = x0 + (x1 - x0) * i / mullions
            self.box(mx - 2.5, z0, mx + 2.5, z1, frame)
        self.box(x0, (z0 + z1) / 2 - 2, x1, (z0 + z1) / 2 + 2, frame)

    def clock(self, x: float, z: float, r: float, hh: int, mm: int, face: str = "#ECE6D8", rim: str = "#2A2420"):
        self.circle(x, z, r + 2.2, rim)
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
        self.glow((x0 + x1) / 2, z - 16, (x1 - x0) * 0.95 + 120, col, 0.25)

    def pendant(self, x: float, z_ceil: float, drop: float, shade: str = "#2B2622", bulb: str = "#FFCF80", r: float = 160.0):
        z = z_ceil - drop
        self.line(x, z_ceil, x, z + 10, "#1A1816", 1.4)
        p = skia.Path()
        p.moveTo(self.sx(x - 16), self.sy(z))
        p.lineTo(self.sx(x + 16), self.sy(z))
        p.lineTo(self.sx(x + 6), self.sy(z + 14))
        p.lineTo(self.sx(x - 6), self.sy(z + 14))
        p.close()
        self.c.drawPath(p, fill(shade))
        self.circle(x, z - 1, 5.5, bulb)
        self.glow(x, z - 18, r, bulb, 0.34)

    def save(self, case_id: str, look: Look):
        img_rgba = self.surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
        rgb = img_rgba[..., :3].astype(np.float32) / 255.0
        rgb = finish(rgb, frame=7, look=look, exposure=1.0)
        full = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), "RGB")

        out = os.path.join(OUT_ROOT, case_id)
        os.makedirs(out, exist_ok=True)
        cut_px = round((self.cut_x - self.x0) * P)
        assert cut_px <= 4096 and (self.w - cut_px) <= 4096, f"{case_id} tile exceeds 4096 px: {cut_px}, {self.w - cut_px}"

        left = full.crop((0, 0, cut_px, self.h))
        right = full.crop((cut_px, 0, self.w, self.h))
        left.save(os.path.join(out, "plate-0.webp"), "WEBP", quality=86, method=4)
        right.save(os.path.join(out, "plate-1.webp"), "WEBP", quality=86, method=4)
        full.resize((4096, 1024), Image.LANCZOS).save(os.path.join(out, "plate-map.webp"), "WEBP", quality=82, method=4)

        p0 = os.path.getsize(os.path.join(out, "plate-0.webp")) // 1024
        p1 = os.path.getsize(os.path.join(out, "plate-1.webp")) // 1024
        pm = os.path.getsize(os.path.join(out, "plate-map.webp")) // 1024
        print(f"{case_id}: {self.w}x{self.h} cut@{cut_px} -> plate-0 ({cut_px}px, {p0} KB), plate-1 ({self.w - cut_px}px, {p1} KB), plate-map ({pm} KB)")


def draw_sky_and_ground(p: Painter, sky_top: str, sky_mid: str, sky_bot: str, ground_col: str, ground_line: str, moon_x: float, moon_z: float, stars_seed: int, city_col: str | None = None, mountains: bool = False):
    p.grad_rect(p.x0, 0, p.x1, ZMAX, sky_top, sky_bot)
    p.grad_rect(p.x0, 320, p.x1, ZMAX, sky_top, sky_mid, 140)
    rng = random.Random(stars_seed)
    for _ in range(95):
        sx = rng.uniform(p.x0 + 20, p.x1 - 20)
        sz = rng.uniform(420, 760)
        p.circle(sx, sz, rng.uniform(0.7, 1.8), "#EBF2FF", rng.randint(60, 175))
    # Moon
    p.glow(moon_x, moon_z, 170, "#C9D8FF", 0.24)
    p.circle(moon_x, moon_z, 26, "#EEF2FF", 220)
    if mountains:
        pts = [(p.x0, 0), (p.x0, 460), (p.x0 + 480, 560), (p.x0 + 980, 430), (p.x0 + 1500, 610), (p.x0 + 1950, 505), (p.x0 + 2340, 635), (p.x1, 490), (p.x1, 0)]
        path = skia.Path()
        path.moveTo(p.sx(pts[0][0]), p.sy(pts[0][1]))
        for mx, mz in pts[1:]:
            path.lineTo(p.sx(mx), p.sy(mz))
        path.close()
        p.c.drawPath(path, fill("#1A2538", 220))
        # Snow ridge caps
        ridge = [(p.x0 + 1500, 610), (p.x0 + 1410, 560), (p.x0 + 1565, 565)]
        rp = skia.Path()
        rp.moveTo(p.sx(ridge[0][0]), p.sy(ridge[0][1]))
        for rx, rz in ridge[1:]:
            rp.lineTo(p.sx(rx), p.sy(rz))
        rp.close()
        p.c.drawPath(rp, fill("#CBD8EC", 110))
        ridge2 = [(p.x0 + 2340, 635), (p.x0 + 2245, 580), (p.x0 + 2405, 575)]
        rp2 = skia.Path()
        rp2.moveTo(p.sx(ridge2[0][0]), p.sy(ridge2[0][1]))
        for rx, rz in ridge2[1:]:
            rp2.lineTo(p.sx(rx), p.sy(rz))
        rp2.close()
        p.c.drawPath(rp2, fill("#CBD8EC", 130))
    elif city_col:
        bx = p.x0
        while bx < p.x1:
            bw = rng.uniform(70, 150)
            bh = rng.uniform(120, 340)
            p.box(bx, 0, bx + bw, bh, city_col, 210)
            for _ in range(rng.randint(2, 7)):
                wx = rng.uniform(bx + 10, bx + bw - 18)
                wz = rng.uniform(40, bh - 24)
                p.box(wx, wz, wx + 8, wz + 12, "#F2C98A", rng.randint(40, 120))
            bx += bw + rng.uniform(8, 28)
    # Ground plane
    p.box(p.x0, ZMIN, p.x1, 0, ground_col)
    p.line(p.x0, 0, p.x1, 0, ground_line, 2.0)


def paint_case_002():
    """KNHT 99.1 FM radio station — midnight teal, warm wood, amber bulbs, ON AIR red."""
    p = Painter(-60.0, 2740.0, 1808.0)
    draw_sky_and_ground(p, "#0B1022", "#141E38", "#1F2A45", "#141720", "#384056", 2440, 665, 202, city_col="#0E1426")

    # Roof radio tower on top of Studio A/Control
    tx = 420
    p.line(tx - 46, 598, tx, 765, "#464E66", 3.2)
    p.line(tx + 46, 598, tx, 765, "#464E66", 3.2)
    for hz in [630, 668, 705, 738]:
        t = (hz - 598) / (765 - 598)
        hw = 46 * (1 - t)
        p.line(tx - hw, hz, tx + hw, hz, "#3A4258", 1.8)
    p.circle(tx, 768, 5, "#FF3E45")
    p.glow(tx, 768, 90, "#FF3E45", 0.45)
    # Building exterior east brick wall behind back yard
    p.box(1800, 0, 1816, 598, "#28222C")

    # Exterior back yard & car park
    p.box(1816, 0, 2260, 18, "#2A2D38")
    p.tex_rect(1816, 0, 2260, 18, "stone", scale=0.6, alpha=0.32)
    p.box(2260, 0, 2740, 18, "#1F222B")
    p.tex_rect(2260, 0, 2740, 18, "slate", scale=0.5, alpha=0.35)
    # Chainlink fence behind back yard
    for fx in range(1840, 2260, 42):
        p.line(fx, 18, fx, 168, "#4A5268", 1.6)
    p.line(1816, 168, 2260, 168, "#58627A", 2.0)
    # Back dumpster & crate (balaclava-receipt spot at x=2040, z=115)
    p.box(1975, 18, 2110, 108, "#2B4A44")
    p.box(1970, 102, 2115, 118, "#1D322E")
    p.line(1985, 18, 1985, 102, "#223A36", 2.0)
    p.line(2095, 18, 2095, 102, "#223A36", 2.0)
    # Wooden pallet & crate
    p.box(2145, 18, 2225, 68, "#5A422B")
    p.outline_box(2145, 18, 2225, 68, "#3B2B1C", 1.8)
    # Car park lines & lamp post
    p.box(2290, 18, 2300, 275, "#3E4558")
    p.box(2290, 270, 2365, 278, "#3E4558")
    p.glow(2360, 260, 260, "#FFE0A3", 0.34)
    p.circle(2360, 266, 8, "#FFF1D0")
    # Parked sedan in car park
    p.rbox(2350, 26, 2555, 86, 14, "#2A364F")
    p.rbox(2390, 72, 2508, 118, 18, "#2A364F")
    p.rbox(2402, 78, 2450, 110, 6, "#182236")
    p.rbox(2456, 78, 2498, 110, 6, "#182236")
    p.circle(2394, 28, 19, "#14161D")
    p.circle(2512, 28, 19, "#14161D")
    p.circle(2394, 28, 9, "#6E768A")
    p.circle(2512, 28, 9, "#6E768A")
    # CCTV pole camera (cctv-carpark spot at x=2560, z=245)
    p.box(2588, 18, 2598, 265, "#42485C")
    p.box(2546, 240, 2590, 258, "#222634")
    p.circle(2546, 249, 4, "#FF3E45")
    p.glow(2546, 249, 32, "#FF3E45", 0.5)
    # Parking bay lines
    p.box(2320, 4, 2328, 18, "#C9B46B", 160)
    p.box(2620, 4, 2628, 18, "#C9B46B", 160)
    # Yellow back door exit wall light
    p.glow(1830, 222, 110, "#FFCA72", 0.36)
    p.rbox(1816, 212, 1830, 230, 4, "#FFE1A0")
    p.box(1816, 18, 1882, 215, "#3E4A5C", 40)

    # Interior rooms
    p.room_shell(8, 720, 300, 580, "#2B3244", "#222636", "#3E322B", tex="linen", floor_tex="wood", wainscot="#1D2230")
    p.room_shell(736, 1260, 300, 580, "#242A3A", "#1B202E", "#2C303D", tex="paper", floor_tex="rubber", wainscot="#1B1F2C")
    p.room_shell(1276, 1800, 300, 580, "#302D3E", "#242230", "#3B312B", tex="linen", floor_tex="wood", wainscot="#211F2D")
    p.room_shell(8, 720, 0, 280, "#433834", "#332927", "#4D392C", tex="paper", floor_tex="wood", wainscot="#2B211E")
    p.room_shell(736, 1800, 0, 280, "#343B4A", "#272C38", "#4A4E59", tex="paper", floor_tex="tile")

    # Studio A acoustic foam panels & ON AIR sign
    for ax in range(42, 680, 62):
        for az in [450, 500]:
            p.box(ax, az, ax + 48, az + 36, "#1E2232")
            p.outline_box(ax, az, ax + 48, az + 36, "#2D3448", 1.2)
    # Large glass observation window between Studio A & Control room look
    p.window(150, 405, 315, 515, "#15233E", "#1F2D4A", frame="#1A1D28", mullions=2)
    # Glowing red ON AIR sign (unlit dim red since dead air)
    p.rbox(310, 520, 425, 558, 6, "#2E1519")
    p.outline_box(310, 520, 425, 558, "#942A32", 2.0)
    p.sign(367, 531, "ON AIR", 15, "#FF525A")
    p.glow(367, 539, 95, "#FF4A52", 0.35)
    # Clock in Studio A (12:15)
    p.clock(470, 526, 18, 12, 15)
    # Broadcast desk, boom mic, mixing faders (booth-log spot at 475, 440)
    p.box(340, 318, 565, 398, "#2A2426")
    p.box(334, 394, 572, 408, "#5A4030")
    p.box(378, 408, 522, 442, "#191E29")
    for fx in range(392, 510, 14):
        p.line(fx, 414, fx, 434, "#7B859C", 1.8)
        p.box(fx - 3, 420 + (fx % 9), fx + 3, 426 + (fx % 9), "#E8B85D")
    # Boom mic arm
    p.line(360, 406, 395, 476, "#222630", 3.0)
    p.line(395, 476, 445, 464, "#222630", 2.4)
    p.rbox(442, 456, 458, 472, 5, "#424858")
    # Side jackpot table (jackpot-sheet spot at 615, 410)
    p.box(582, 318, 668, 392, "#403126")
    p.box(578, 388, 672, 398, "#6A4F3B")
    p.box(596, 398, 636, 412, "#EDE6D6")
    # Studio A badge reader (door-log spot at 690, 430)
    p.rbox(682, 414, 700, 446, 3, "#1C202B")
    p.circle(691, 438, 3.2, "#3DD68C")
    p.glow(691, 438, 22, "#3DD68C", 0.5)
    p.strip_light(160, 310, 566, "#D8E4FF")
    p.strip_light(470, 620, 566, "#FFE6BA")

    # Control room: glass window, tape deck, server rack, transmitter log
    p.window(768, 405, 895, 515, "#1E2B46", "#162036", frame="#1A1D28", mullions=1)
    # Reel-to-reel safety tape deck (safety-tape spot at 920, 490)
    p.box(900, 420, 962, 512, "#2F3545")
    p.circle(918, 480, 14, "#1C1E26")
    p.circle(918, 480, 5, "#A8AFBF")
    p.circle(944, 480, 14, "#1C1E26")
    p.circle(944, 480, 5, "#A8AFBF")
    p.box(908, 434, 954, 454, "#181E2B")
    # Control desk
    p.box(850, 318, 1085, 395, "#262B38")
    p.box(846, 391, 1090, 404, "#3E4558")
    # Tall transmitter & rack monitors (transmitter-log at 1055,495; rack-monitor at 1210,470)
    p.box(1010, 318, 1105, 520, "#1D212C")
    p.outline_box(1010, 318, 1105, 520, "#383F52", 1.8)
    for rz in range(345, 505, 28):
        p.box(1018, rz, 1097, rz + 20, "#11151E")
        p.circle(1028, rz + 10, 2.5, "#3DD68C" if rz % 56 else "#F5B841")
        p.circle(1040, rz + 10, 2.5, "#5A8DFF")
    p.box(1168, 318, 1244, 518, "#1A1E28")
    for rz in range(345, 505, 28):
        p.box(1176, rz, 1236, rz + 18, "#111622")
        p.box(1184, rz + 6, 1218, rz + 12, "#2E5E6E")
        p.circle(1228, rz + 9, 2.4, "#FF525A" if rz == 457 else "#3DD68C")
    p.strip_light(820, 1020, 566, "#CBE0FF")
    p.strip_light(1090, 1230, 566, "#CBE0FF")

    # Studio B: quieter backup studio with desk, keyboard, vinyl shelf
    p.box(1310, 408, 1418, 528, "#29232E")
    for sz in [436, 466, 496]:
        p.line(1314, sz, 1414, sz, "#4A3E42", 2.0)
        for vx in range(1322, 1408, 10):
            p.box(vx, sz, vx + 6, sz + 24, "#5A3C4A" if (vx // 10) % 2 else "#364A5E")
    p.box(1440, 318, 1690, 396, "#2A242D")
    p.box(1434, 392, 1696, 404, "#614A38")
    # Laptop & terminal (winner-message 1490,430; spinkings 1640,425)
    p.box(1465, 404, 1520, 444, "#1C212E")
    p.box(1470, 410, 1515, 438, "#609CE0", 160)
    p.box(1612, 404, 1666, 442, "#1C212E")
    p.box(1617, 409, 1661, 437, "#E8A85A", 140)
    p.rbox(1720, 442, 1775, 495, 4, "#242B3C")
    p.sign(1748, 462, "99.1", 12, "#F2C97D")
    p.pendant(1560, 568, 52, "#241F26", "#FFCA7D", 230)

    # Green room (downstairs left): warm sofa, coffee table, neon/poster, kettle
    p.rbox(95, 18, 290, 92, 12, "#5E3336")
    p.rbox(95, 62, 290, 128, 10, "#4B272A")
    p.rbox(82, 40, 108, 105, 8, "#4B272A")
    p.rbox(276, 40, 302, 105, 8, "#4B272A")
    # Small side table for Darla's phone
    p.box(118, 18, 182, 74, "#4A3528")
    p.box(114, 72, 186, 80, "#6E503B")
    p.rbox(140, 80, 158, 92, 2, "#222634")
    p.box(142, 82, 156, 90, "#75B8FF", 190)
    # Framed poster (photo-greenroom spot at 245, 225)
    p.box(195, 178, 305, 250, "#1E1918")
    p.box(202, 185, 298, 243, "#A84E3E")
    p.sign(250, 206, "KNHT", 13, "#F5E4C3")
    # Coffee table & counter with kettle
    p.box(508, 18, 690, 98, "#3C2D25")
    p.box(502, 94, 694, 104, "#664C3A")
    p.rbox(540, 104, 578, 138, 6, "#C9CCD4")
    p.box(612, 104, 650, 146, "#2A2426")
    p.pendant(220, 268, 52, "#2A1F1D", "#FFCB7A", 240)
    p.pendant(585, 268, 52, "#2A1F1D", "#FFCB7A", 210)

    # Corridor (downstairs right): stairs, noticeboard, radio charger, fire exit
    p.switchback_stairs(820, 6)
    p.box(1145, 155, 1280, 248, "#2A2420")
    p.box(1152, 162, 1273, 241, "#7A5D44")
    p.box(1168, 186, 1202, 225, "#F2E9D5")
    p.box(1216, 176, 1256, 214, "#D6E2EE")
    # Staff radio charger shelf (staff-radio spot at 1410, 185)
    p.box(1372, 120, 1448, 132, "#323644")
    for rx in [1386, 1410, 1434]:
        p.rbox(rx - 7, 132, rx + 7, 162, 2, "#1A1E28")
        p.line(rx, 162, rx, 184, "#1A1E28", 1.8)
        p.circle(rx, 138, 2.0, "#3DD68C")
    # Corridor bench
    p.box(1480, 18, 1620, 62, "#4B3A2E")
    p.box(1476, 56, 1624, 66, "#7A5C46")
    # Fire exit door & reader (fire-door spot at 1765, 135)
    p.rbox(1748, 118, 1774, 150, 3, "#1C202B")
    p.circle(1761, 140, 3.0, "#FF525A")
    p.box(1736, 224, 1796, 248, "#246B4C")
    p.sign(1766, 232, "EXIT", 10, "#E9F8EE")
    p.glow(1766, 236, 70, "#4BE396", 0.32)
    p.strip_light(1080, 1260, 266, "#FFE8C4")
    p.strip_light(1440, 1620, 266, "#FFE8C4")

    # Structural cutaway walls & doors
    p.cutaway_frame(8, 1800, 0, 580, walls_x=[728, 1268], mid_z=280)
    p.divider(728, 300, 580)
    p.divider(1268, 300, 580)
    p.door_opening(728, 300, 200)
    p.door_opening(1268, 300, 200)
    p.door_opening(728, 0, 200)
    p.door_opening(1808, 0, 210, frame_col="#394452")
    p.stairwell_cutout(820)
    p.save("case-002", Look(bloom=0.4, halation=0.22, contrast=1.08, saturation=0.98, vignette=0.38, grain=0.025, fringe=1.0))


def paint_case_003():
    """Maison Lune — Parisian bistro at 9:45 PM: cream plaster, brass lamps, burgundy banquettes, tiled kitchen."""
    p = Painter(-60.0, 2540.0, 1668.0)
    draw_sky_and_ground(p, "#101325", "#1C213B", "#2A2B48", "#17161C", "#423B40", 2320, 675, 303, city_col="#121426")

    # Mansard roof trim & Maison Lune sign
    p.box(8, 598, 2480, 648, "#252938")
    p.box(1060, 608, 1440, 650, "#1E1418")
    p.outline_box(1060, 608, 1440, 650, "#C9A258", 2.0)
    p.sign(1250, 620, "MAISON LUNE", 17, "#F2D79B")
    p.glow(1250, 630, 180, "#F2C478", 0.28)

    # Interior rooms
    p.room_shell(8, 840, 300, 580, "#D8D2C6", "#C2B9A9", "#C5BEB0", tex="tile", floor_tex="tile", wainscot="#9AA3A8", baseboard="#3E4348")
    p.room_shell(856, 1660, 300, 580, "#C8C5BF", "#AEACA8", "#9EA3A8", tex="tile", floor_tex="slate", wainscot="#7A8088", baseboard="#2D3238")
    p.room_shell(1676, 2480, 300, 580, "#4B4642", "#3A3532", "#4F4944", tex="stone", floor_tex="stone", wainscot="#35312E")
    p.room_shell(8, 1220, 0, 280, "#4E222A", "#38181F", "#5D3E2B", tex="linen", floor_tex="oak", wainscot="#2C1A1C", baseboard="#1D1214")
    p.room_shell(1236, 2480, 0, 280, "#4E222A", "#38181F", "#5D3E2B", tex="linen", floor_tex="oak", wainscot="#2C1A1C", baseboard="#1D1214")

    # Pastry kitchen (upstairs left)
    p.box(46, 318, 220, 515, "#8E949E")
    p.outline_box(46, 318, 220, 515, "#4A4F58", 2.0)
    p.box(64, 415, 202, 482, "#1F222A")
    p.box(74, 425, 192, 470, "#FF9A48", 110)
    p.glow(133, 448, 120, "#FF9E52", 0.34)
    # Marble pastry bench
    p.box(260, 318, 630, 398, "#5A5552")
    p.box(252, 394, 638, 410, "#ECE8E0")
    # Stand mixer + jars
    p.rbox(460, 410, 505, 456, 8, "#C93D3D")
    p.box(448, 410, 464, 440, "#C4C9D4")
    # Tall wooden shelf holding Ruth's letter (720,435)
    p.box(668, 318, 795, 512, "#593E2D")
    for sz in [365, 415, 465]:
        p.line(672, sz, 790, sz, "#3D2A1E", 2.5)
    p.box(700, 418, 742, 448, "#F2E6CE")
    p.strip_light(180, 410, 566, "#FFF2DA")
    p.strip_light(520, 740, 566, "#FFF2DA")

    # The Pass (upstairs middle)
    # Allergen sheet wall clip (945, 485)
    p.box(920, 458, 972, 515, "#F2E8D2")
    p.box(934, 510, 958, 520, "#3A3F48")
    # Stainless steel pass counter & heat lamps
    p.box(1060, 318, 1495, 405, "#8E949E")
    p.box(1054, 400, 1502, 414, "#CFD4DC")
    p.box(1160, 482, 1400, 496, "#4A4F5A")
    for lx in [1200, 1280, 1360]:
        p.pendant(lx, 568, 72, "#7A6238", "#FFBC64", 150)
    # Ticket clips on rail
    for tx in range(1180, 1385, 28):
        p.box(tx, 460, tx + 16, 484, "#FAF5E8")
    # Pass camera (1530, 515)
    p.box(1505, 502, 1554, 526, "#1E222B")
    p.circle(1506, 514, 4, "#FF4A52")
    # House rules framed notice (1595, 425)
    p.box(1568, 396, 1626, 456, "#2A241E")
    p.box(1574, 402, 1620, 450, "#F0E6CE")
    p.clock(1018, 526, 16, 9, 45)
    p.strip_light(960, 1180, 566, "#FFF2DF")
    p.strip_light(1360, 1560, 566, "#FFF2DF")

    # Storeroom (upstairs right) + stairs down to Table 9
    p.switchback_stairs(1760, 6)
    # Red first-aid cabinet (1980, 480)
    p.rbox(1955, 452, 2005, 508, 4, "#C93D3D")
    p.box(1975, 466, 1985, 494, "#FFFFFF")
    p.box(1966, 475, 1994, 485, "#FFFFFF")
    # Metal storage shelving + oil tins
    for sx_ in [2090, 2240]:
        p.box(sx_, 318, sx_ + 132, 518, "#3B3734")
        for sz in [366, 416, 466]:
            p.line(sx_, sz, sx_ + 132, sz, "#6A645E", 2.5)
            for cx in range(sx_ + 14, sx_ + 118, 28):
                p.box(cx, sz + 2, cx + 18, sz + 34, "#D4B878" if (cx + sz) % 3 else "#6E7F5A")
    p.strip_light(2060, 2320, 566, "#FFE6BA")

    # Table 1 (downstairs left): cream tablecloth, brass sconces, wine rack, lectern
    p.window(110, 128, 340, 240, "#141D35", "#242A48", frame="#261B1A", mullions=2)
    # Table 1 foreground
    p.box(430, 18, 610, 108, "#3E2620")
    p.box(418, 92, 622, 114, "#F5EFE2")
    p.box(430, 18, 450, 92, "#F5EFE2")
    p.box(590, 18, 610, 92, "#F5EFE2")
    # Candle & wine glass on Table 1
    p.box(516, 114, 524, 134, "#FAF6EE")
    p.glow(520, 142, 65, "#FFCB78", 0.4)
    p.circle(520, 139, 3.5, "#FFE5A3")
    # Host lectern (booking spot at 1100, 130)
    p.box(1070, 18, 1130, 118, "#3A221E")
    p.box(1060, 114, 1140, 126, "#6A3E30")
    p.box(1080, 126, 1120, 136, "#EAE0CC")
    # Wall framed painting (photo-table1 at 490,220)
    p.box(445, 186, 535, 248, "#C9A258")
    p.box(452, 193, 528, 241, "#2A3548")
    p.pendant(620, 268, 48, "#B8934A", "#FFD48A", 230)
    p.pendant(920, 268, 48, "#B8934A", "#FFD48A", 210)

    # Table 9 (downstairs right): burgundy booth, wine cellar bar, laptop
    p.box(1340, 18, 1525, 108, "#3E2620")
    p.box(1328, 92, 1537, 114, "#F5EFE2")
    p.box(1425, 114, 1433, 134, "#FAF6EE")
    p.glow(1429, 142, 65, "#FFCB78", 0.4)
    # Bar counter & illuminated bottle shelves on far right
    p.box(1990, 18, 2420, 118, "#321D1A")
    p.box(1984, 114, 2426, 126, "#C9A86A")
    p.box(2015, 145, 2395, 245, "#241414")
    for bz in [175, 210]:
        p.line(2020, bz, 2390, bz, "#8A6D42", 2.0)
        for bx in range(2034, 2376, 20):
            p.box(bx, bz + 2, bx + 10, bz + 28, "#3B6E4C" if (bx // 20) % 2 else "#7A2E3A")
    # Laptop on bar (sale-email at 2040,135)
    p.box(2014, 126, 2068, 156, "#1E222E")
    p.box(2019, 131, 2063, 151, "#79B2F2", 180)
    # Framed night scene (photo-table9 at 2160,225)
    p.pendant(1430, 268, 48, "#B8934A", "#FFD48A", 240)
    p.pendant(1910, 268, 48, "#B8934A", "#FFD48A", 240)

    # Structural cutaway walls & doors
    p.cutaway_frame(8, 2480, 0, 580, walls_x=[1228], mid_z=280, slab_col="#181216", edge_col="#3D2E32")
    p.divider(848, 300, 580, slab_col="#181216", edge_col="#3D2E32")
    p.divider(1668, 300, 580, slab_col="#181216", edge_col="#3D2E32")
    p.door_opening(848, 300, 200, frame_col="#4E3828")
    p.door_opening(1668, 300, 200, frame_col="#4E3828")
    p.door_opening(1228, 0, 220, frame_col="#6E4E30")
    p.stairwell_cutout(1760)
    p.save("case-003", Look(bloom=0.45, halation=0.25, contrast=1.06, saturation=1.02, vignette=0.35, grain=0.022, fringe=0.9))


def paint_case_004():
    """Pinecrest Lodge — snowy Alpine timber lodge at 12:20 AM. CRITICAL: snow stopped at 11:30 PM (NO falling snow!)."""
    p = Painter(-60.0, 2740.0, 1828.0)
    draw_sky_and_ground(p, "#0D162C", "#182848", "#2B3D60", "#CBD7E8", "#E6EFFA", 2460, 680, 404, mountains=True)

    # Pitched alpine gable roof with thick settled snow cap
    roof = skia.Path()
    roof.moveTo(p.sx(-20), p.sy(598))
    roof.lineTo(p.sx(918), p.sy(735))
    roof.lineTo(p.sx(1856), p.sy(598))
    roof.close()
    p.c.drawPath(roof, fill("#241C1A"))
    snow_cap = skia.Path()
    snow_cap.moveTo(p.sx(-26), p.sy(598))
    snow_cap.lineTo(p.sx(918), p.sy(744))
    snow_cap.lineTo(p.sx(1862), p.sy(598))
    snow_cap.lineTo(p.sx(1830), p.sy(592))
    snow_cap.lineTo(p.sx(918), p.sy(720))
    snow_cap.lineTo(p.sx(6), p.sy(592))
    snow_cap.close()
    p.c.drawPath(snow_cap, fill("#DDE8F6"))

    # Exterior back garden (settled snow, pines, weather station, snowman — ZERO falling snow!)
    p.box(1836, 0, 2740, 22, "#D5E1F0")
    p.tex_rect(1836, 0, 2740, 22, "paper", scale=0.6, alpha=0.14)
    # Pine trees behind garden
    for px, ph in [(2010, 260), (2260, 320), (2520, 285)]:
        p.box(px - 10, 20, px + 10, 80, "#3D2B22")
        for tier in range(3):
            bw = 68 - tier * 16
            bz = 65 + tier * (ph * 0.23)
            bh = ph * 0.34
            tri = skia.Path()
            tri.moveTo(p.sx(px - bw), p.sy(bz))
            tri.lineTo(p.sx(px), p.sy(bz + bh))
            tri.lineTo(p.sx(px + bw), p.sy(bz))
            tri.close()
            p.c.drawPath(tri, fill("#1D3438"))
            sc = skia.Path()
            sc.moveTo(p.sx(px - bw * 0.55), p.sy(bz + bh * 0.45))
            sc.lineTo(p.sx(px), p.sy(bz + bh))
            sc.lineTo(p.sx(px + bw * 0.55), p.sy(bz + bh * 0.45))
            sc.close()
            p.c.drawPath(sc, fill("#D4E1F2", 180))
    # Back porch warm lantern
    p.glow(1854, 224, 150, "#FFCA78", 0.38)
    p.circle(1854, 224, 8, "#FFE6A8")
    # The snowman in the back garden (finished, calm!)
    p.circle(2380, 56, 36, "#E3ECF7")
    p.circle(2380, 108, 26, "#EBF2FA")
    p.circle(2380, 146, 18, "#F2F7FC")
    p.circle(2373, 150, 2.2, "#1A1D26")
    p.circle(2386, 150, 2.2, "#1A1D26")
    p.box(2364, 160, 2396, 166, "#2A2426")
    p.box(2370, 166, 2390, 184, "#2A2426")
    p.line(2378, 144, 2396, 142, "#D96A2C", 2.4)
    # Weather station pole (weather-station spot at 2610, 210)
    p.box(2606, 22, 2614, 228, "#8A94A8")
    p.line(2582, 210, 2638, 210, "#8A94A8", 2.2)
    p.circle(2582, 218, 6, "#C9D4E4")
    p.circle(2638, 218, 6, "#C9D4E4")
    p.rbox(2596, 155, 2624, 182, 3, "#1E2634")

    # Interior rooms
    p.room_shell(8, 1340, 300, 580, "#5C3E2A", "#462E20", "#4A3122", tex="wood", floor_tex="oak", wainscot="#352318")
    p.room_shell(1356, 1820, 300, 580, "#4B3B32", "#3A2D26", "#4A4E59", tex="wood", floor_tex="slate", wainscot="#2F2622")
    p.room_shell(8, 880, 0, 280, "#3D3E48", "#2B2D36", "#3E3F46", tex="stone", floor_tex="stone")
    p.room_shell(896, 1820, 0, 280, "#343B48", "#272C36", "#3A3E48", tex="paper", floor_tex="slate")

    # Lounge (upstairs left): big frosty windows, stone fireplace, display case, guestbook
    p.window(155, 425, 365, 535, "#192C4E", "#2C456E", frame="#2F2118", mullions=2)
    p.window(965, 425, 1135, 535, "#192C4E", "#2C456E", frame="#2F2118", mullions=2)
    # Stone fireplace centered at x=610
    p.box(518, 318, 702, 568, "#5A5C64")
    p.tex_rect(518, 318, 702, 568, "stone", scale=0.6, alpha=0.35)
    p.box(548, 318, 672, 412, "#1A1716")
    p.glow(610, 355, 220, "#FF9442", 0.42)
    p.circle(602, 348, 22, "#FF8A38", 180)
    p.circle(618, 356, 16, "#FFCC66", 200)
    # Mantel
    p.box(508, 412, 712, 428, "#3D2618")
    # Display case for tiara (case-alarm at 780,435)
    p.box(748, 318, 816, 405, "#3E261A")
    p.box(752, 405, 812, 466, "#CBE0F5", 52)
    p.outline_box(752, 405, 812, 466, "#DCEBFA", 1.8)
    p.box(764, 410, 800, 418, "#6E2332")
    # Front-desk guestbook podium (120,430)
    p.box(88, 318, 152, 418, "#4A3022")
    p.box(82, 414, 158, 424, "#7A5238")
    p.box(102, 424, 138, 434, "#F2E6CE")
    # Coffee table & valuation folder (450,385)
    p.box(402, 318, 498, 376, "#4A2E1E")
    p.box(396, 372, 504, 382, "#754C32")
    p.box(432, 382, 468, 390, "#ECE2CC")
    # Tripod phone (video-still at 1180,465)
    p.line(1180, 452, 1158, 318, "#222630", 2.2)
    p.line(1180, 452, 1202, 318, "#222630", 2.2)
    p.rbox(1170, 452, 1190, 476, 3, "#1A1E28")
    p.box(1172, 454, 1188, 474, "#6EA8E8", 170)
    p.pendant(445, 568, 52, "#2A1F18", "#FFCA78", 250)
    p.pendant(835, 568, 52, "#2A1F18", "#FFCA78", 240)

    # Boot room (upstairs right) + stairs down to Breaker room
    p.switchback_stairs(1440, 6)
    p.rbox(1396, 426, 1422, 456, 3, "#1E222B")
    p.circle(1409, 446, 3.0, "#3DD68C")
    # Keycard pegboard (1550, 465)
    p.box(1512, 432, 1588, 496, "#3C2B22")
    for kx in range(1522, 1580, 14):
        p.box(kx, 458, kx + 8, 480, "#C9A258")
    # Boot rack & bench
    p.box(1608, 318, 1785, 366, "#4A3528")
    p.box(1604, 362, 1789, 372, "#75543B")
    p.pendant(1620, 568, 54, "#2A2420", "#FFE1A3", 210)

    # Boiler room (downstairs left)
    p.rbox(220, 18, 440, 210, 20, "#4F545E")
    p.outline_box(220, 18, 440, 210, "#2E323A", 2.4)
    p.circle(340, 175, 22, "#ECE6D8")
    p.line(340, 175, 352, 186, "#C93D3D", 2.0)
    # Pipes
    p.box(140, 195, 220, 210, "#706860")
    p.box(440, 140, 560, 156, "#706860")
    p.box(550, 140, 566, 268, "#706860")
    # Tin desk with Alpine Bank letter (690, 120)
    p.box(642, 18, 745, 102, "#38424F")
    p.box(636, 98, 750, 108, "#5A6678")
    p.box(672, 108, 712, 118, "#F2E6CE")
    p.pendant(460, 268, 48, "#22242C", "#FFD68A", 230)

    # Breaker room (downstairs right)
    p.box(980, 108, 1082, 226, "#2D3340")
    p.outline_box(980, 108, 1082, 226, "#4D5668", 2.0)
    for bz in [138, 168, 198]:
        for bx in [998, 1022, 1046]:
            p.box(bx, bz, bx + 14, bz + 18, "#181C26")
    # Grid report chart/screen (1290, 185)
    p.box(1230, 138, 1352, 228, "#1A202E")
    p.outline_box(1230, 138, 1352, 228, "#4A566E", 2.0)
    p.line(1246, 158, 1336, 206, "#5A9EFF", 2.4)
    p.circle(1306, 189, 5, "#FF525A")
    p.strip_light(1080, 1340, 266, "#CBE0FF")

    # Structural cutaway walls & doors
    p.cutaway_frame(8, 1820, 0, 580, walls_x=[888], mid_z=280, slab_col="#16141A", edge_col="#363038")
    p.divider(1348, 300, 580, slab_col="#16141A", edge_col="#363038")
    p.door_opening(1348, 300, 200, frame_col="#4E3828")
    p.door_opening(888, 0, 200, frame_col="#383E4A")
    p.door_opening(1828, 0, 210, frame_col="#4E3828")
    p.stairwell_cutout(1440)
    p.save("case-004", Look(bloom=0.42, halation=0.22, contrast=1.06, saturation=0.95, vignette=0.35, grain=0.022, fringe=0.9))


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
