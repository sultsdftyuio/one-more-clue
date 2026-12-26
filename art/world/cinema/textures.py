"""Surfaces for film sets, photos and buildings: wood, linen, paper, marble, steel, tile, oak, coir, slate, rubber, mud and stone.

Copied from omc_cinema/textures.py in the one-more-clue-videos repo.
"""
from __future__ import annotations

import numpy as np
import skia

try:
    from scipy.ndimage import gaussian_filter
except ImportError:
    def _blur1d(arr: np.ndarray, sigma: float, axis: int, mode: str = "nearest") -> np.ndarray:
        rad = max(1, int(round(sigma * 2.5)))
        x = np.arange(-rad, rad + 1, dtype=np.float32)
        k = np.exp(-0.5 * (x / sigma) ** 2)
        k /= k.sum()
        pad = [(0, 0)] * arr.ndim
        pad[axis] = (rad, rad)
        padded = np.pad(arr, pad, mode="wrap" if mode == "wrap" else "edge")
        out = np.zeros_like(arr, dtype=np.float32)
        for i, w in enumerate(k):
            sl = [slice(None)] * arr.ndim
            sl[axis] = slice(i, i + arr.shape[axis])
            out += padded[tuple(sl)] * w
        return out

    def gaussian_filter(arr: np.ndarray, sigma, mode: str = "nearest"):
        sigmas = sigma if isinstance(sigma, (tuple, list)) else (sigma,) * arr.ndim
        out = arr.astype(np.float32, copy=False)
        for ax, s in enumerate(sigmas):
            if float(s) > 0.05:
                out = _blur1d(out, float(s), ax, mode=mode)
        return out

SIZE = 512
_cache: dict[str, skia.Image] = {}


def _fbm(seed: int, base: float = 48, octaves: int = 4) -> np.ndarray:
    """Soft, cloud-like noise that tiles, scaled to roughly -2 to 2."""
    rng = np.random.default_rng(seed)
    out = np.zeros((SIZE, SIZE), dtype=np.float32)
    amp = 1.0
    for o in range(octaves):
        n = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), base / 2**o, mode="wrap")
        out += n / (n.std() + 1e-6) * amp
        amp *= 0.5
    return out / (out.std() + 1e-6)


def _mix(a, b, k):
    return np.stack([a[i] + (b[i] - a[i]) * k for i in range(3)], axis=-1)


def _rgb(hex_: str):
    h = hex_.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


def _wood(dark="#20110A", light="#5A3620", seed=3):
    y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    warp = _fbm(seed, 60, 3)
    planks = 4
    width = SIZE / planks
    out = np.zeros((SIZE, SIZE), dtype=np.float32)
    rng = np.random.default_rng(seed + 1)
    for p in range(planks):
        mask = (x >= p * width) & (x < (p + 1) * width)
        rings = np.sin((x * 0.045 + warp * 1.3 + y * 0.004) * (1.2 + rng.uniform(-0.2, 0.2)) + rng.uniform(0, 6))
        out[mask] = 0.5 + 0.13 * rings[mask] + rng.uniform(-0.08, 0.08)
    fine = gaussian_filter(np.random.default_rng(seed + 2).standard_normal((SIZE, SIZE)).astype(np.float32), (9, 0.7), mode="wrap")
    out = np.clip(out + fine / (fine.std() + 1e-6) * 0.045, 0, 1)
    img = _mix(_rgb(dark), _rgb(light), out)
    for p in range(planks):
        i = int(p * width)
        img[:, i:i + 2] *= 0.35
    return img


def _weave():
    rng = np.random.default_rng(5)
    warp = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (9, 0.7), mode="wrap")
    weft = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0.7, 9), mode="wrap")
    v = warp / (warp.std() + 1e-6) + weft / (weft.std() + 1e-6)
    v = 0.9 + np.clip(v, -2.5, 2.5) * 0.035 + _fbm(6, 40, 2) * 0.02
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, axis=2) * 255


def _paper():
    rng = np.random.default_rng(7)
    fibres = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0.8, 2.4), mode="wrap")
    v = 0.93 + np.clip(fibres / (fibres.std() + 1e-6), -2.5, 2.5) * 0.015 + _fbm(8, 70, 3) * 0.025
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, axis=2) * 255


def _marble(base="#2E2A2C", vein="#8F8780", seed=11):
    y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
    n = _fbm(seed, 56, 4)
    veins = 1 - np.abs(np.sin((x + y) * 0.012 + n * 2.6))
    return _mix(_rgb(base), _rgb(vein), np.clip(veins, 0, 1) ** 9 * 0.8 + (n * 0.5 + 0.5).clip(0, 1) * 0.1)


def _steel(dark="#4E4F58", light="#A7A9B4", seed=13):
    rng = np.random.default_rng(seed)
    n = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0.6, 70), mode="wrap")
    n = (n / (n.std() + 1e-6)) * 0.22 + 0.45 + _fbm(seed + 1, 90, 2) * 0.1
    return _mix(_rgb(dark), _rgb(light), np.clip(n, 0, 1))


def _tile(base="#D9D2C2", grout="#6A6258", seed=17):
    img = np.full((SIZE, SIZE, 3), _rgb(base), dtype=np.float32)
    img *= (0.92 + _fbm(seed, 34, 3) * 0.05)[..., None]
    rng = np.random.default_rng(seed)
    for r in range(4):
        for k in range(4):
            x0, y0 = k * SIZE // 4, r * SIZE // 4
            img[y0:y0 + SIZE // 4, x0:x0 + SIZE // 4] *= rng.uniform(0.9, 1.04)
    for i in range(4):
        p = i * SIZE // 4
        img[:, p:p + 4] = _rgb(grout)
        img[p:p + 4, :] = _rgb(grout)
    return img


def _coir(seed=23):
    rng = np.random.default_rng(seed)
    a = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0.6, 3.5), mode="wrap")
    b = gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (3.5, 0.6), mode="wrap")
    k = gaussian_filter((_fbm(seed + 1, 10, 2) > 0).astype(np.float32), 1.5, mode="wrap")
    fibres = a / (a.std() + 1e-6) * k + b / (b.std() + 1e-6) * (1 - k)
    v = np.clip(0.5 + fibres * 0.17 + _fbm(seed + 2, 50, 3) * 0.06, 0, 1)
    return _mix(_rgb("#4A3015"), _rgb("#C59A5C"), v)


def _slate(seed=29):
    fine = gaussian_filter(np.random.default_rng(seed + 1).standard_normal((SIZE, SIZE)).astype(np.float32), 0.8, mode="wrap")
    v = np.clip(0.45 + _fbm(seed, 30, 4) * 0.1 + fine / (fine.std() + 1e-6) * 0.05, 0, 1)
    return _mix(_rgb("#1F2530"), _rgb("#6A7686"), v)


def _rubber(seed=31):
    fine = gaussian_filter(np.random.default_rng(seed).standard_normal((SIZE, SIZE)).astype(np.float32), 0.7, mode="wrap")
    v = np.clip(0.4 + fine / (fine.std() + 1e-6) * 0.06 + _fbm(seed + 1, 60, 2) * 0.05, 0, 1)
    return _mix(_rgb("#141517"), _rgb("#4A4D52"), v)


def _mud(seed=37):
    rng = np.random.default_rng(seed)
    grit = gaussian_filter((rng.uniform(size=(SIZE, SIZE)) > 0.985).astype(np.float32), 0.6, mode="wrap") * 4
    v = np.clip(0.42 + _fbm(seed, 18, 4) * 0.14 + grit * 0.25, 0, 1)
    return _mix(_rgb("#2A190C"), _rgb("#8C6238"), v)


def _stone(seed=41):
    rng = np.random.default_rng(seed)
    specks = gaussian_filter((rng.uniform(size=(SIZE, SIZE)) > 0.97).astype(np.float32), 0.7, mode="wrap") * 3
    v = np.clip(0.55 + _fbm(seed, 14, 3) * 0.12 - specks * 0.35, 0, 1)
    return _mix(_rgb("#4F4B45"), _rgb("#C8C1B4"), v)


MAKERS = {
    "wood": _wood,
    "linen": _weave,
    "paper": _paper,
    "marble": _marble,
    "steel": _steel,
    "tile": _tile,
    "oak": lambda: _wood("#6E4A2C", "#BE915E", seed=21),
    "coir": _coir,
    "slate": _slate,
    "rubber": _rubber,
    "mud": _mud,
    "stone": _stone,
}


def _image(name: str) -> skia.Image:
    if name not in _cache:
        rgb = np.clip(MAKERS[name](), 0, 255).astype(np.uint8)
        rgba = np.dstack([rgb, np.full((SIZE, SIZE), 255, dtype=np.uint8)])
        _cache[name] = skia.Image.fromarray(rgba, colorType=skia.kRGBA_8888_ColorType)
    return _cache[name]


def surface(name: str, scale: float = 1.0, angle: float = 0.0, alpha: float = 1.0, blend=None) -> skia.Paint:
    m = skia.Matrix()
    m.setScale(scale, scale)
    if angle:
        m.postRotate(angle)
    shader = _image(name).makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, skia.SamplingOptions(skia.FilterMode.kLinear), m)
    paint = skia.Paint(Shader=shader, AntiAlias=True)
    paint.setAlphaf(alpha)
    if blend is not None:
        paint.setBlendMode(blend)
    return paint


def weave(c: skia.Canvas, path: skia.Path, name: str = "linen", scale: float = 1.0, angle: float = 0.0):
    c.drawPath(path, surface(name, scale, angle, blend=skia.BlendMode.kMultiply))
