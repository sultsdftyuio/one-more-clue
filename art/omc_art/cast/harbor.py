"""Custom Cozy Harbor Old Town locals in One More Clue's upgraded iconic shape style:
- Marco (Harbor Bakery): warm circle, puffy chef toque, handlebar mustache, flour-dusted apron & red neckerchief
- Arthur (Black Cat Antiques): parchment square, white side tufts, brass spectacles, emerald tweed waistcoat & watch chain
- Nora (Harbor FM 99.1): cool teal-slate triangle, chunky pink studio headphones, graphic hoodie & studio pass
- Clara (Old Town Apartments): terracotta rectangle, tilted navy artist beret, paint-splattered smock & mustard scarf
"""
import skia

from ..paint import curve, fill, pen, solid
from ..palette import CREAM, INK, WHITE
from ..shapes import oval, poly, rect, rrect
from .base import Character, blush, collar, glasses, lapels

# ----- Marco (Harbor Baker) ------------------------------------------------

def _marco_body(c, ch, mood):
    # Flour-dusted white baker's apron over warm cream shirt + red neckerchief
    apron = poly([(108, 294), (292, 294), (316, 412), (84, 412)], 12)
    solid(c, apron, "#F7F3EA", "#DCD4C4", shadow=(12, 8), outline=7)
    # Apron pocket + subtle flour smudges
    solid(c, rrect(156, 336, 244, 382, 8), "#EFE9DC", "#D4CBB8", shadow=(6, 6), outline=5)
    c.drawOval(rect(112, 344, 146, 366), fill(WHITE, 120))
    c.drawOval(rect(248, 352, 286, 376), fill(WHITE, 110))
    # Red bistro neckerchief tied neatly at collar
    neck = poly([(146, 284), (254, 284), (232, 314), (168, 314)], 10)
    solid(c, neck, "#D6453D", "#9E2A25", shadow=(8, 6), outline=6)
    knot = poly([(194, 304), (218, 304), (228, 342), (186, 334)], 6)
    solid(c, knot, "#D6453D", "#9E2A25", shadow=(6, 4), outline=6)


def _marco_face(c, ch, mood):
    blush(c, ch, mood, "#F07A6A", 120)
    # Twirly dark-brown baker's mustache
    for side in (-1, 1):
        p = skia.Path()
        p.moveTo(200, 300)
        p.cubicTo(200 + side * 26, 286, 200 + side * 56, 294, 200 + side * 66, 312)
        p.cubicTo(200 + side * 52, 326, 200 + side * 20, 318, 200, 312)
        p.close()
        solid(c, p, "#4A2E20", "#2B1912", shadow=(4, 4), outline=5)


def _marco_top(c, ch, mood):
    # Tall puffy pleated chef's toque!
    puffs = [
        oval(146, 98, 42, 36),
        oval(200, 82, 48, 42),
        oval(254, 98, 42, 36),
    ]
    for pf in puffs:
        solid(c, pf, "#FAF7F0", "#DED7C8", shadow=(10, 8), outline=7)
    band = rrect(126, 110, 274, 152, 10)
    solid(c, band, "#F2ECE0", "#CFC7B6", shadow=(8, 6), outline=7)
    # Pleat stitch marks
    for x in (164, 200, 236):
        c.drawLine(x, 114, x, 146, pen("#9C9383", 4))


# ----- Arthur (Black Cat Antiques) -----------------------------------------

def _arthur_body(c, ch, mood):
    # Emerald tweed waistcoat over cream shirt + crimson bow tie + gold pocket-watch chain
    solid(c, rrect(80, 292, 320, 392, 8), "#2E5948", "#1C3B2F", shadow=(14, 10), outline=7)
    collar(c, ch, "#F5EFE0", "#D6CEBD", 292, depth=46, width=54)
    # Crimson bow tie
    for side in (-1, 1):
        wing = poly([(200, 304), (200 + side * 28, 290), (200 + side * 28, 318)], 5)
        solid(c, wing, "#B8353B", "#7D1E24", shadow=(4, 3), outline=5)
    solid(c, oval(200, 304, 8), "#D6474D", "#8C2228", shadow=(2, 2), outline=4)
    # Gold pocket-watch chain draped across waistcoat
    curve(c, (206, 344), (254, 374), (294, 346), width=5, color="#F2C14E")
    for y in (328, 354):
        c.drawCircle(200, y, 5.5, fill("#F2C14E"))
        c.drawCircle(200, y, 5.5, pen(INK, 3.5))


def _arthur_face(c, ch, mood):
    blush(c, ch, mood, "#E88B7D", 85)


def _arthur_top(c, ch, mood):
    # Fluffy white side hair tufts + round brass antique spectacles
    for side in (-1, 1):
        cx = 200 + side * 120
        for dy, r in ((-12, 22), (8, 24), (28, 18)):
            solid(c, oval(cx, 178 + dy, r), "#ECE9E2", "#C7C2B8", shadow=(6, 4), outline=6)
    glasses(c, ch, mood, kind="round", colour="#C9963B", lens_alpha=45)


# ----- Nora (Harbor FM 99.1 Radio DJ) --------------------------------------

def _nora_body(c, ch, mood):
    # Deep indigo studio hoodie + neon pink soundwave stripe + studio lanyard
    solid(c, poly([(94, 292), (306, 292), (354, 412), (46, 412)], 8), "#2D3659", "#1B213B", shadow=(14, 10), outline=7)
    # Pink audio wave across chest
    wave = skia.Path()
    wave.moveTo(116, 340)
    for x, y in [(142, 340), (156, 322), (170, 358), (186, 316), (202, 360), (218, 324), (234, 352), (248, 340), (284, 340)]:
        wave.lineTo(x, y)
    c.drawPath(wave, pen("#FF6394", 6))
    # Studio lanyard + ON AIR pass
    c.drawLine(178, 292, 198, 348, pen("#FF6394", 5))
    c.drawLine(222, 292, 202, 348, pen("#FF6394", 5))
    solid(c, rrect(182, 346, 218, 384, 5), CREAM, "#D9CEB8", shadow=(4, 4), outline=5)
    c.drawRect(rect(188, 352, 212, 364), fill("#FF477E"))


def _nora_top(c, ch, mood):
    # Swept dark-plum indie bob + chunky glowing coral-pink studio headphones!
    hair = poly([(158, 108), (200, 56), (244, 108), (262, 174), (138, 174)], 18)
    solid(c, hair, "#2D223D", "#1A1226", shadow=(10, 6), outline=7)
    # Headphone band & earcups
    curve(c, (112, 224), (200, 126), (288, 224), width=11, color=INK)
    curve(c, (112, 224), (200, 126), (288, 224), width=5, color="#FF5C8D")
    for cx in (110, 290):
        solid(c, rrect(cx - 18, 212, cx + 18, 276, 12), "#FF5C8D", "#B82A5A", shadow=(6, 6), outline=6)
        c.drawCircle(cx, 244, 7, fill("#FFE09E"))


# ----- Clara (Old Town Apartments Artist) ----------------------------------

def _clara_body(c, ch, mood):
    # Indigo artist's smock with colourful paint splashes + warm mustard scarf
    lapels(c, ch, "#32496E", "#1E2E4A", 268, bottom=406, open_w=18)
    # Playful paint dabs on the smock
    for px, py, r, col in [(152, 324, 9, "#F2B33D"), (248, 344, 10, "#4AD496"), (164, 366, 7, "#FF6E7A"), (236, 314, 6, "#FFF2C9")]:
        c.drawCircle(px, py, r, fill(col))
        c.drawCircle(px, py, r, pen(INK, 2.5))
    # Cozy mustard artist scarf
    solid(c, rrect(120, 260, 280, 294, 14), "#F2B33D", "#C4841D", shadow=(8, 6), outline=6)
    solid(c, rrect(226, 286, 258, 364, 10), "#F2B33D", "#C4841D", shadow=(6, 6), outline=6)


def _clara_face(c, ch, mood):
    blush(c, ch, mood, "#FF857A", 115)


def _clara_top(c, ch, mood):
    # Tilted navy artist's beret + warm espresso fringe
    c.save()
    c.rotate(-10, 200, 78)
    beret = poly([(116, 92), (144, 42), (258, 42), (288, 86), (200, 102)], 24)
    solid(c, beret, "#2B3C63", "#1A2540", shadow=(12, 8), outline=7)
    c.drawLine(196, 44, 192, 26, pen(INK, 8))
    c.restore()


HARBOR_CAST = (
    Character("harbor-marco", "Marco", "circle", "#F0B98C", "#CC8D5E", attitude="cheerful", arms="akimbo", body=_marco_body, face=_marco_face, top=_marco_top, mouth_drop=14),
    Character("harbor-arthur", "Arthur", "square", "#D8CFC0", "#B0A492", attitude="stern", arms="behind", body=_arthur_body, face=_arthur_face, top=_arthur_top),
    Character("harbor-nora", "Nora", "triangle", "#59B5AE", "#37857E", attitude="calm", arms="down", body=_nora_body, top=_nora_top),
    Character("harbor-clara", "Clara", "rectangle", "#E87A64", "#BF533F", attitude="smug", arms="akimbo", body=_clara_body, face=_clara_face, top=_clara_top),
)
