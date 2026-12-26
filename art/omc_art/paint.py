"""Paints and the flat cartoon fill used by every shape."""
import skia

from .palette import INK, OUTLINE, WHITE
from .shapes import minus, moved


def col(hex_: str, a: int = 255) -> int:
    h = hex_.lstrip("#")
    return skia.Color(int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def fill(hex_: str, a: int = 255) -> skia.Paint:
    return skia.Paint(Color=col(hex_, a), AntiAlias=True)


def pen(hex_: str, width: float, a: int = 255) -> skia.Paint:
    return skia.Paint(
        Color=col(hex_, a),
        AntiAlias=True,
        Style=skia.Paint.kStroke_Style,
        StrokeWidth=width,
        StrokeCap=skia.Paint.kRound_Cap,
        StrokeJoin=skia.Paint.kRound_Join,
    )


def _tint(hex_: str, factor: float) -> int:
    h = hex_.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return skia.Color(min(255, int(r * factor)), min(255, int(g * factor)), min(255, int(b * factor)), 255)


def solid(c, path, base, dark=None, shadow=(14, 12), shine=None, outline=OUTLINE):
    """Upgraded cartoon fill: rich directional gradient, crisp cel shadow crescent, soft top glow, shine & ink."""
    bounds = path.getBounds()
    if bounds.width() > 2 and bounds.height() > 2:
        grad = skia.Paint(
            AntiAlias=True,
            Shader=skia.GradientShader.MakeLinear(
                [(bounds.left(), bounds.top()), (bounds.right(), bounds.bottom())],
                [_tint(base, 1.13), col(base), col(dark) if dark else _tint(base, 0.86)],
                [0.0, 0.58, 1.0],
            ),
        )
        c.drawPath(path, grad)
    else:
        c.drawPath(path, fill(base))
    if dark or shine:
        c.save()
        c.clipPath(path, doAntiAlias=True)
        if dark:
            c.drawPath(minus(path, moved(path, -shadow[0], -shadow[1])), fill(dark, 215))
        if shine:
            # Soft warm top-left studio glow + crisp specular arc
            c.drawOval(
                skia.Rect.MakeXYWH(bounds.left() - bounds.width() * 0.1, bounds.top() - bounds.height() * 0.1, bounds.width() * 0.72, bounds.height() * 0.48),
                fill(WHITE, 34),
            )
            c.drawPath(shine, pen(WHITE, 9.5, 165))
        c.restore()
    if outline:
        c.drawPath(path, pen(INK, outline))


def curve(c, p0, ctrl, p1, width=7, color=INK, a=255):
    p = skia.Path()
    p.moveTo(*p0)
    p.quadTo(*ctrl, *p1)
    c.drawPath(p, pen(color, width, a))
