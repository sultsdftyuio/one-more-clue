"""Export pixel-accurate Whitebox Artist Blueprint PNGs for Cozy Harbor.

Coordinates match `src/data/cases/harbor.building.ts`, `src/lib/world/plates.ts`,
and `src/lib/world/geometry.ts` (2 px/cm, full plate 6400 x 1800 px).

Outputs:
  1. docs/art-brief/harbor-whitebox-vertical-slice.png
     1:1 plate pixels (2048 x 1800 px) covering Harbor Pier + Harbor Bakery & Bistro.
     An illustrator can drop this directly as Layer 0 and paint over exact coordinates.
  2. docs/art-brief/harbor-whitebox-full-street.png
     50% overview (3200 x 900 px) covering all 4 buildings, 13 rooms, stairs, doors,
     occluders, and all 8 characters' exact standing heights.
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "docs" / "art-brief"

PX_PER_CM = 2
EXTENT = {"x0": 0, "x1": 3200, "z0": -132, "z1": 768}
PLATE_W = 6400
PLATE_H = 1800

CHARACTER_SCALE = 0.8
DET_HEIGHT_CM = 220 * CHARACTER_SCALE  # 176 cm -> 352 px
SUS_HEIGHT_CM = 235.5 * CHARACTER_SCALE  # 188.4 cm -> 376.8 px

ROOMS = [
    # Building 1: Harbor FM 99.1
    {"id": "records", "name": "Vinyl Lounge", "building": "Harbor FM 99.1", "kind": "inside", "x0": 64, "x1": 530, "z0": 0, "z1": 256, "color": "#FF6E99"},
    {"id": "studio", "name": "Harbor FM Studio", "building": "Harbor FM 99.1", "kind": "inside", "x0": 64, "x1": 530, "z0": 278, "z1": 525, "color": "#FF6E99"},
    # Street 1
    {"id": "alley", "name": "Harbor Dock Alley", "building": "Street", "kind": "outside", "x0": 530, "x1": 976, "z0": 0, "z1": 260, "color": "#6BA3D6"},
    # Building 2: Halden Innovation
    {"id": "halden_security", "name": "Halden Security", "building": "Halden Lab", "kind": "inside", "x0": 976, "x1": 1256, "z0": 0, "z1": 256, "color": "#8FA8E8"},
    {"id": "halden_lobby", "name": "Halden Lobby", "building": "Halden Lab", "kind": "inside", "x0": 1264, "x1": 1564, "z0": 0, "z1": 256, "color": "#8FA8E8"},
    {"id": "halden_lab4", "name": "Halden Lab 4", "building": "Halden Lab", "kind": "inside", "x0": 976, "x1": 1364, "z0": 278, "z1": 525, "color": "#8FA8E8"},
    {"id": "halden_corridor", "name": "Halden Corridor", "building": "Halden Lab", "kind": "inside", "x0": 1372, "x1": 1564, "z0": 278, "z1": 525, "color": "#8FA8E8"},
    # Street 2 (Vertical Slice!)
    {"id": "pier", "name": "Harbor Pier", "building": "Street", "kind": "outside", "x0": 1564, "x1": 2010, "z0": 0, "z1": 260, "color": "#6BA3D6"},
    # Building 3: Harbor Bakery & Bistro (Vertical Slice!)
    {"id": "bakery", "name": "Harbor Bakery", "building": "Harbor Bakery & Bistro", "kind": "inside", "x0": 2010, "x1": 2486, "z0": 0, "z1": 256, "color": "#E6A345"},
    {"id": "bistro", "name": "Bistro Loft", "building": "Harbor Bakery & Bistro", "kind": "inside", "x0": 2010, "x1": 2486, "z0": 278, "z1": 520, "color": "#E6A345"},
    # Street 3
    {"id": "lane", "name": "Black Cat Lane", "building": "Street", "kind": "outside", "x0": 2486, "x1": 2672, "z0": 0, "z1": 260, "color": "#6BA3D6"},
    # Building 4: Black Cat Antiques
    {"id": "antiques", "name": "Black Cat Antiques", "building": "Black Cat Antiques", "kind": "inside", "x0": 2672, "x1": 3156, "z0": 0, "z1": 256, "color": "#4AD496"},
    {"id": "attic", "name": "Antique Attic", "building": "Black Cat Antiques", "kind": "inside", "x0": 2672, "x1": 3156, "z0": 278, "z1": 520, "color": "#4AD496"},
]

LINKS = [
    {"kind": "door", "path": [(518, 6), (542, 6)]},
    {"kind": "door", "path": [(964, 6), (988, 6)]},
    {"kind": "door", "path": [(1244, 6), (1276, 6)]},
    {"kind": "door", "path": [(1552, 6), (1576, 6)]},
    {"kind": "door", "path": [(1998, 6), (2022, 6)]},
    {"kind": "door", "path": [(2474, 6), (2498, 6)]},
    {"kind": "door", "path": [(2660, 6), (2684, 6)]},
    {"kind": "door", "path": [(1352, 284), (1384, 284)]},
    {"kind": "stairs", "label": "Stairs", "path": [(470, 6), (496, 152), (392, 284)]},
    {"kind": "stairs", "label": "Stairs", "path": [(1504, 6), (1448, 148), (1394, 284)]},
    {"kind": "stairs", "label": "Stairs", "path": [(2424, 6), (2424, 150), (2424, 284)]},
    {"kind": "stairs", "label": "Stairs", "path": [(3088, 6), (3040, 148), (2992, 284)]},
]

OCCLUDERS = [
    {"id": "alley-lamp", "label": "Alley Lamp (Occluder)", "x0": 670, "x1": 760, "z0": -24, "z1": 280},
    {"id": "pier-lamp", "label": "Pier Lamp (Occluder)", "x0": 1815, "x1": 1905, "z0": -24, "z1": 280},
    {"id": "studio-console", "label": "Studio Console", "x0": 218, "x1": 470, "z0": 282, "z1": 352},
    {"id": "halden-desk", "label": "Halden Desk", "x0": 1288, "x1": 1454, "z0": 2, "z1": 74},
    {"id": "bakery-counter", "label": "Bakery Counter (Occluder)", "x0": 2174, "x1": 2392, "z0": 2, "z1": 80},
    {"id": "antiques-counter", "label": "Antiques Counter", "x0": 2816, "x1": 3018, "z0": 2, "z1": 80},
]

PROPS = [
    {"id": "oven", "label": "Brick Bread Oven", "x": 2095, "z": 110},
    {"id": "espresso", "label": "Espresso Machine", "x": 2350, "z": 125},
    {"id": "bistro-tables", "label": "Candlelit Tables + Arched Window", "x": 2250, "z": 360},
    {"id": "records-wall", "label": "Vinyl Wall", "x": 180, "z": 120},
    {"id": "studio-desk", "label": "ON AIR Console", "x": 350, "z": 370},
    {"id": "halden-sec", "label": "CCTV Screens", "x": 1090, "z": 150},
    {"id": "halden-lab", "label": "Robotics Bench", "x": 1140, "z": 380},
    {"id": "antiques-clock", "label": "Grandfather Clock", "x": 2742, "z": 145},
    {"id": "antiques-piano", "label": "Attic Grand Piano", "x": 3010, "z": 360},
]

PEOPLE = [
    {"id": "sam", "label": "Sam (Cat · 352px)", "x": 850, "z": 6, "detective": True, "color": "#F5D061"},
    {"id": "mei", "label": "Mei (Fox)", "x": 1365, "z": 6, "detective": True, "color": "#F5D061"},
    {"id": "ali", "label": "Ali (Otter)", "x": 1730, "z": 6, "detective": True, "color": "#F5D061"},
    {"id": "jo", "label": "Jo (Raccoon)", "x": 310, "z": 6, "detective": True, "color": "#F5D061"},
    {"id": "nora", "label": "Nora (Raven)", "x": 315, "z": 284, "detective": False, "color": "#FF6E99"},
    {"id": "clara", "label": "Clara (Fawn)", "x": 1170, "z": 284, "detective": False, "color": "#5CE1FF"},
    {"id": "marco", "label": "Marco (Bear · 377px)", "x": 2283, "z": 6, "detective": False, "color": "#FF9E38"},
    {"id": "arthur", "label": "Arthur (Owl)", "x": 2890, "z": 6, "detective": False, "color": "#4AD496"},
]

VERTICAL_SLICE_PEOPLE = [
    {"id": "sam", "label": "Sam (Cat · Skeleton A · 352 px)", "x": 1730, "z": 6, "detective": True, "color": "#F5D061"},
    {"id": "marco", "label": "Marco (Bear · Skeleton B · 377 px · Behind Counter)", "x": 2283, "z": 6, "detective": False, "color": "#FF9E38"},
]


def hex_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def blend_hex(fg_hex: str, bg_hex: str, alpha: float) -> tuple[int, int, int, int]:
    fr, fg, fb = hex_rgb(fg_hex)
    br, bg, bb = hex_rgb(bg_hex)
    return (
        round(fr * alpha + br * (1 - alpha)),
        round(fg * alpha + bg * (1 - alpha)),
        round(fb * alpha + bb * (1 - alpha)),
        255,
    )


def hex_rgba(h: str, alpha: int = 255) -> tuple[int, int, int, int]:
    r, g, b = hex_rgb(h)
    return (r, g, b, alpha)


def load_font(size: int, bold: bool = False, mono: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = []
    if mono:
        candidates = ["C:/Windows/Fonts/consolab.ttf" if bold else "C:/Windows/Fonts/consola.ttf"]
    else:
        candidates = ["C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf"]
    candidates += ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf"]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def draw_dashed_line(
    draw: ImageDraw.ImageDraw,
    p0: tuple[float, float],
    p1: tuple[float, float],
    fill: tuple[int, int, int, int],
    width: int = 3,
    dash: int = 14,
    gap: int = 10,
) -> None:
    dx = p1[0] - p0[0]
    dy = p1[1] - p0[1]
    dist = (dx * dx + dy * dy) ** 0.5
    if dist < 1:
        return
    ux, uy = dx / dist, dy / dist
    pos = 0.0
    while pos < dist:
        end = min(dist, pos + dash)
        draw.line([(p0[0] + ux * pos, p0[1] + uy * pos), (p0[0] + ux * end, p0[1] + uy * end)], fill=fill, width=width)
        pos += dash + gap


def draw_pill(
    draw: ImageDraw.ImageDraw,
    x: float,
    y: float,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    bg: tuple[int, int, int, int],
    fg: tuple[int, int, int, int],
    border: tuple[int, int, int, int] | None = None,
    pad_x: int = 10,
    pad_y: int = 5,
    center: bool = False,
) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    rx = x - (tw / 2 + pad_x) if center else x
    ry = y - (th / 2 + pad_y) if center else y
    box = [rx, ry, rx + tw + pad_x * 2, ry + th + pad_y * 2]
    draw.rounded_rectangle(box, radius=8, fill=bg, outline=border, width=2 if border else 0)
    draw.text((rx + pad_x - bbox[0], ry + pad_y - bbox[1]), text, font=font, fill=fg)


def render_blueprint(
    out_path: Path,
    crop_x_cm: tuple[int, int],
    scale: float,
    title: str,
    subtitle: str,
    people: list[dict],
    show_props: bool,
) -> None:
    x_min_cm, x_max_cm = crop_x_cm
    w_px = round((x_max_cm - x_min_cm) * PX_PER_CM * scale)
    h_px = round(PLATE_H * scale)

    def to_xy(x_cm: float, z_cm: float) -> tuple[float, float]:
        px = (x_cm - x_min_cm) * PX_PER_CM * scale
        py = (EXTENT["z1"] - z_cm) * PX_PER_CM * scale
        return (px, py)

    img = Image.new("RGBA", (w_px, h_px), hex_rgba("#0F1522"))
    draw = ImageDraw.Draw(img, "RGBA")

    f_title = load_font(max(18, round(30 * scale)), bold=True)
    f_sub = load_font(max(13, round(18 * scale)), bold=False)
    f_room = load_font(max(13, round(22 * scale)), bold=True)
    f_dim = load_font(max(11, round(15 * scale)), mono=True)
    f_small = load_font(max(11, round(14 * scale)), bold=True)

    # 1. Background sky/ground bands & 50 cm (100 px) blueprint grid
    _, y_ground = to_xy(x_min_cm, 0)
    _, y_upstairs = to_xy(x_min_cm, 278)
    _, y_roof = to_xy(x_min_cm, 525)

    draw.rectangle([0, 0, w_px, y_roof], fill=hex_rgba("#121A2B"))
    draw.rectangle([0, y_ground, w_px, h_px], fill=hex_rgba("#172033"))

    step_cm = 50
    start_grid = (x_min_cm // step_cm) * step_cm
    for gx in range(start_grid, x_max_cm + step_cm, step_cm):
        x, _ = to_xy(gx, 0)
        major = gx % 200 == 0
        col = hex_rgba("#273552", 180 if major else 85)
        draw.line([(x, 0), (x, h_px)], fill=col, width=2 if major else 1)
        if major and 20 < x < w_px - 60:
            draw.text((x + 6, h_px - round(34 * scale)), f"x={gx}cm ({gx*2}px)", font=f_dim, fill=hex_rgba("#6E85B2"))

    for gz in range(-100, 800, 50):
        _, y = to_xy(x_min_cm, gz)
        major = gz in (0, 278, 525)
        col = hex_rgba("#273552", 170 if major else 85)
        draw.line([(0, y), (w_px, y)], fill=col, width=2 if major else 1)

    # 2. Sky / parallax zone callout
    draw.text(
        (round(28 * scale), round(140 * scale)),
        "LAYER 10 · BACKDROP (SKY / BAY / LIGHTHOUSE / PARALLAX)",
        font=f_dim,
        fill=hex_rgba("#6BA3D6", 190),
    )

    # 3. Rooms & street segments (opaque dark-tinted fills so text stays razor-sharp!)
    for r in ROOMS:
        if r["x1"] < x_min_cm or r["x0"] > x_max_cm:
            continue
        x0, y0 = to_xy(r["x0"], r["z1"])
        x1, y1 = to_xy(r["x1"], r["z0"])
        is_inside = r["kind"] == "inside"
        fill_col = blend_hex(r["color"], "#111827", 0.16 if is_inside else 0.09)
        draw.rectangle(
            [x0, y0, x1, y1],
            fill=fill_col,
            outline=hex_rgba(r["color"], 255),
            width=max(2, round(4 * scale)),
        )
        # Room title & exact plate pixel dimensions
        rw_px = (r["x1"] - r["x0"]) * PX_PER_CM
        rh_px = (r["z1"] - r["z0"]) * PX_PER_CM
        pad = round(16 * scale)
        label_x = max(x0 + pad, round(16 * scale))
        if x1 - label_x > round(110 * scale):
            draw.text((label_x, y0 + pad), r["name"].upper(), font=f_room, fill=hex_rgba("#FAF6EE"))
            draw.text(
                (label_x, y0 + pad + round(30 * scale)),
                f"{rw_px} x {rh_px} px  (x:{r['x0']}..{r['x1']}cm)",
                font=f_dim,
                fill=hex_rgba("#C7D6ED"),
            )
        if is_inside and r["z0"] == 0:
            beam_y0 = to_xy(r["x0"], 278)[1]
            beam_y1 = to_xy(r["x0"], 256)[1]
            draw.rectangle([x0, beam_y0, x1, beam_y1], fill=blend_hex(r["color"], "#111827", 0.34), outline=hex_rgba(r["color"], 255), width=max(1, round(2 * scale)))
            if x1 - label_x > round(160 * scale):
                draw.text(
                    (label_x, beam_y0 + round(10 * scale)),
                    f"FLOOR BEAM / SIGN STRIP ({rw_px} x 44 px)",
                    font=f_dim,
                    fill=hex_rgba("#FFF7E6"),
                )

    # 4. Ground & Upstairs walk lines (feet z = 6 cm & z = 284 cm)
    for z_walk, label in [(6, "GROUND WALK LINE  z=6cm (plate y=1524px)"), (284, "UPSTAIRS WALK LINE  z=284cm (plate y=968px)")]:
        _, yw = to_xy(x_min_cm, z_walk)
        draw_dashed_line(draw, (0, yw), (w_px, yw), hex_rgba("#F5D061", 240), width=max(2, round(3 * scale)), dash=round(18 * scale), gap=round(10 * scale))
        pill_x = round(140 * scale) if z_walk == 6 else round(24 * scale)
        pill_y = yw + round(14 * scale) if z_walk == 6 else yw - round(34 * scale)
        draw_pill(
            draw,
            pill_x,
            pill_y,
            label,
            f_dim,
            bg=hex_rgba("#1B2336", 255),
            fg=hex_rgba("#F5D061"),
            border=hex_rgba("#F5D061", 220),
            pad_x=round(10 * scale),
            pad_y=round(5 * scale),
        )

    # 5. Doors & interior staircases
    for link in LINKS:
        pts = link["path"]
        if all(p[0] < x_min_cm or p[0] > x_max_cm for p in pts):
            continue
        spts = [to_xy(px, pz) for px, pz in pts]
        if link["kind"] == "door":
            mx = (spts[0][0] + spts[-1][0]) / 2
            my = spts[0][1]
            door_h = 210 * PX_PER_CM * scale
            door_w = 24 * PX_PER_CM * scale
            draw.rectangle(
                [mx - door_w / 2, my - door_h, mx + door_w / 2, my],
                fill=blend_hex("#4AD496", "#111827", 0.25),
                outline=hex_rgba("#4AD496", 255),
                width=max(2, round(3 * scale)),
            )
            draw_pill(
                draw,
                mx,
                my - door_h - round(16 * scale),
                "DOOR",
                f_dim,
                bg=hex_rgba("#102920", 230),
                fg=hex_rgba("#4AD496"),
                center=True,
                pad_x=round(6 * scale),
                pad_y=round(3 * scale),
            )
        else:
            for a, b in zip(spts, spts[1:]):
                draw_dashed_line(draw, a, b, hex_rgba("#5CE1FF", 245), width=max(3, round(6 * scale)), dash=round(16 * scale), gap=round(9 * scale))
            for pt in spts:
                r_dot = max(4, round(8 * scale))
                draw.ellipse([pt[0] - r_dot, pt[1] - r_dot, pt[0] + r_dot, pt[1] + r_dot], fill=hex_rgba("#5CE1FF"))
            mid = spts[len(spts) // 2]
            draw_pill(
                draw,
                mid[0] - round(16 * scale),
                mid[1],
                "STAIRS PATH",
                f_dim,
                bg=hex_rgba("#0E2733", 235),
                fg=hex_rgba("#5CE1FF"),
                border=hex_rgba("#5CE1FF", 200),
                center=True,
                pad_x=round(8 * scale),
                pad_y=round(4 * scale),
            )

    # 6. Hero props (Vertical Slice & reference markers)
    if show_props:
        for pr in PROPS:
            if pr["x"] < x_min_cm or pr["x"] > x_max_cm:
                continue
            px, py = to_xy(pr["x"], pr["z"])
            r_dot = round(9 * scale)
            draw.ellipse([px - r_dot, py - r_dot, px + r_dot, py + r_dot], fill=hex_rgba("#FFD166"), outline=hex_rgba("#121826"), width=2)
            draw_pill(
                draw,
                px,
                py - round(26 * scale),
                pr["label"],
                f_small,
                bg=hex_rgba("#241E12", 225),
                fg=hex_rgba("#FFD166"),
                border=hex_rgba("#FFD166", 170),
                center=True,
                pad_x=round(8 * scale),
                pad_y=round(4 * scale),
            )

    # 7. Character height & silhouette guides (behind occluders!)
    for p in people:
        if p["x"] < x_min_cm or p["x"] > x_max_cm:
            continue
        fx, fy = to_xy(p["x"], p["z"])
        h_cm = DET_HEIGHT_CM if p["detective"] else SUS_HEIGHT_CM
        w_cm = h_cm * (300 / 420) * 0.56
        h_draw = h_cm * PX_PER_CM * scale
        w_draw = w_cm * PX_PER_CM * scale
        head_r = w_draw * 0.42
        col = blend_hex(p["color"], "#111827", 0.34)
        edge = hex_rgba(p["color"], 255)

        # Clean graphic silhouette (torso + head + grounded shadow)
        draw.ellipse([fx - w_draw * 0.55, fy - round(10 * scale), fx + w_draw * 0.55, fy + round(10 * scale)], fill=hex_rgba("#090D16", 255))
        body_top = fy - h_draw + head_r * 2.1
        draw.rounded_rectangle(
            [fx - w_draw * 0.45, body_top, fx + w_draw * 0.45, fy],
            radius=round(18 * scale),
            fill=col,
            outline=edge,
            width=max(2, round(3 * scale)),
        )
        draw.ellipse(
            [fx - head_r, fy - h_draw, fx + head_r, fy - h_draw + head_r * 2],
            fill=col,
            outline=edge,
            width=max(2, round(3 * scale)),
        )
        # Height ruler tick
        rx = fx + w_draw * 0.62
        draw.line([(rx, fy - h_draw), (rx, fy)], fill=edge, width=max(1, round(2 * scale)))
        draw.line([(rx - round(6 * scale), fy - h_draw), (rx + round(6 * scale), fy - h_draw)], fill=edge, width=max(1, round(2 * scale)))
        draw.line([(rx - round(6 * scale), fy), (rx + round(6 * scale), fy)], fill=edge, width=max(1, round(2 * scale)))
        draw_pill(
            draw,
            fx,
            fy - h_draw - round(24 * scale),
            p["label"],
            f_small,
            bg=hex_rgba("#121826", 235),
            fg=hex_rgba(p["color"]),
            border=edge,
            center=True,
            pad_x=round(8 * scale),
            pad_y=round(4 * scale),
        )

    # 8. Foreground Occluders (Layer 50 — drawn OVER characters!)
    for occ in OCCLUDERS:
        if occ["x1"] < x_min_cm or occ["x0"] > x_max_cm:
            continue
        x0, y0 = to_xy(occ["x0"], occ["z1"])
        x1, y1 = to_xy(occ["x1"], occ["z0"])
        ow = (occ["x1"] - occ["x0"]) * PX_PER_CM
        oh = (occ["z1"] - occ["z0"]) * PX_PER_CM
        draw.rectangle(
            [x0, y0, x1, y1],
            fill=blend_hex("#FF4DA6", "#111827", 0.28),
            outline=hex_rgba("#FF4DA6", 255),
            width=max(2, round(4 * scale)),
        )
        # Diagonal hatch to clearly signal foreground occluder cutout
        step = max(16, round(26 * scale))
        cur = x0 - (y1 - y0)
        while cur < x1:
            ax, ay = cur, y1
            bx, by = cur + (y1 - y0), y0
            draw.line([(max(x0, ax), ay - max(0, x0 - ax)), (min(x1, bx), by + max(0, bx - x1))], fill=blend_hex("#FF4DA6", "#111827", 0.45), width=max(1, round(2 * scale)))
            cur += step
        draw_pill(
            draw,
            (x0 + x1) / 2,
            (y0 + y1) / 2,
            f"{occ['label']}\nLAYER 50 · {ow}x{oh}px",
            f_dim,
            bg=hex_rgba("#2B0E22", 235),
            fg=hex_rgba("#FF9BCE"),
            border=hex_rgba("#FF4DA6", 220),
            center=True,
            pad_x=round(8 * scale),
            pad_y=round(5 * scale),
        )

    # 9. Clean header banner + second-row color legend (never collides with title!)
    banner_h = round(136 * scale)
    draw.rectangle([0, 0, w_px, banner_h], fill=hex_rgba("#0B0F1A", 255))
    draw.line([(0, banner_h), (w_px, banner_h)], fill=hex_rgba("#2D3C5E"), width=2)
    draw.text((round(28 * scale), round(16 * scale)), title, font=f_title, fill=hex_rgba("#FAF6EE"))
    draw.text((round(28 * scale), round(54 * scale)), subtitle, font=f_sub, fill=hex_rgba("#9CB0D4"))

    # Legend cleanly on row 3 inside the banner
    legend = [
        ("#E6A345", "Room Box (Layer 20)"),
        ("#FF4DA6", "Foreground Occluder (Layer 50)"),
        ("#5CE1FF", "Stairs Path"),
        ("#4AD496", "Door"),
        ("#F5D061", "Walk Line / Character Height"),
    ]
    lx = round(28 * scale)
    ly = round(92 * scale)
    for col_hex, txt in legend:
        bbox = draw.textbbox((0, 0), txt, font=f_dim)
        tw = bbox[2] - bbox[0]
        sw = round(14 * scale)
        draw.rectangle([lx, ly + round(2 * scale), lx + sw, ly + sw + round(2 * scale)], fill=hex_rgba(col_hex))
        draw.text((lx + sw + round(8 * scale), ly), txt, font=f_dim, fill=hex_rgba("#D8E2F2"))
        lx += tw + sw + round(30 * scale)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(out_path, format="PNG", optimize=True)
    print(f"Saved {out_path.relative_to(ROOT)} ({img.width}x{img.height} px)")


def main() -> None:
    # 1. Vertical Slice 1:1 Plate Blueprint (Harbor Pier + Harbor Bakery & Bistro)
    render_blueprint(
        out_path=OUT_DIR / "harbor-whitebox-vertical-slice.png",
        crop_x_cm=(1520, 2544),  # 1024 cm -> 2048 px wide at 2 px/cm
        scale=1.0,
        title="ONE MORE CLUE — VERTICAL SLICE WHITEBOX BLUEPRINT (1:1 PLATE PIXELS)",
        subtitle="Harbor Pier + Harbor Bakery & Bistro  |  2048 x 1800 px (2 px/cm)  |  Drop as Layer 0 and paint straight over exact coordinates",
        people=VERTICAL_SLICE_PEOPLE,
        show_props=True,
    )

    # 2. Full 4-Building Street Overview (50% scale of 6400 x 1800 px)
    render_blueprint(
        out_path=OUT_DIR / "harbor-whitebox-full-street.png",
        crop_x_cm=(0, 3200),
        scale=0.5,
        title="ONE MORE CLUE — FULL HARBOR STREET WHITEBOX BLUEPRINT (50% OVERVIEW OF 6400 x 1800 PX)",
        subtitle="4 Buildings · 13 Rooms · 4 Staircases · 6 Foreground Occluders · 8 Characters  |  Production scale: 2 px/cm (6400 x 1800 px)",
        people=PEOPLE,
        show_props=False,
    )


if __name__ == "__main__":
    main()
