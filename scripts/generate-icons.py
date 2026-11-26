"""Generates every MyMorhen app icon asset from code (house + water/gas/electricity).

Run from the project root:  python3 -I scripts/generate-icons.py
Needs Pillow (pip install pillow). Everything is drawn at 4096 px and downsampled,
so edges are anti-aliased. Outputs overwrite the files in assets/.
"""

import math
import os
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter

S = 4096  # working canvas
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

# Brand + utility colors (src/theme/colors.ts, src/types UTILITY_COLORS)
BG_TOP = (99, 92, 246)  # lighter indigo
BG_BOTTOM = (55, 48, 190)  # deeper indigo
WATER = (37, 125, 224)
GAS = (244, 114, 48)
GAS_CORE = (255, 196, 140)
ELECTRICITY = (242, 166, 0)
HOUSE_TOP = (255, 255, 255)
HOUSE_BOTTOM = (232, 234, 255)
SHADOW = (24, 18, 110)


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))


def vertical_gradient(size, top, bottom):
    col = Image.new("RGB", (1, 256))
    for y in range(256):
        col.putpixel((0, y), lerp(top, bottom, y / 255))
    return col.resize((size, size), Image.BICUBIC)


def background(size):
    """Indigo gradient with a soft glow in the upper-left (gives a glassy depth)."""
    img = vertical_gradient(size, BG_TOP, BG_BOTTOM).convert("RGBA")
    glow = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(glow)
    r = size * 0.55
    cx, cy = size * 0.28, size * 0.12
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=110)
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.16))
    white = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    img = Image.composite(white, img, glow.point(lambda v: v * 0.35))
    return img


# ---------- shapes (unit coordinates, 0..1 of the mark box) ----------

def rounded_polygon_mask(size, pts, radius):
    """Polygon grown by a disk of `radius` (Minkowski sum) -> rounded corners."""
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    px = [(x * size, y * size) for x, y in pts]
    r = radius * size
    d.polygon(px, fill=255)
    for i in range(len(px)):
        a, b = px[i], px[(i + 1) % len(px)]
        d.line([a, b], fill=255, width=round(2 * r))
        d.ellipse((a[0] - r, a[1] - r, a[0] + r, a[1] + r), fill=255)
    return m


def bezier(p0, p1, p2, p3, n=60):
    out = []
    for i in range(n + 1):
        t = i / n
        mt = 1 - t
        out.append((
            mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0],
            mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1],
        ))
    return out


def drop_points(cx, cy, h):
    """Water drop, tip up, height h centred on (cx, cy): round base + tangent sides."""
    r = h * 0.33
    c = (cx, cy + h / 2 - r)  # circle centre
    tip = (cx, cy - h / 2)
    d = c[1] - tip[1]
    theta = math.acos(r / d)  # angle from the up-vector to the tangent points
    up = -math.pi / 2
    t_right = (c[0] + r * math.cos(up + theta), c[1] + r * math.sin(up + theta))
    t_left = (c[0] + r * math.cos(up - theta), c[1] + r * math.sin(up - theta))
    # straight sides, exactly tangent to the base circle -> no kink
    arc = [(c[0] + r * math.cos(a), c[1] + r * math.sin(a))
           for a in [up + theta + (2 * math.pi - 2 * theta) * i / 160 for i in range(161)]]
    return [tip] + arc


def flame_points(cx, cy, h):
    """Flame: pointed tip leaning slightly right, round base."""
    w = h * 0.38
    tip = (cx + w * 0.12, cy - h / 2)
    bottom = (cx, cy + h / 2)
    a = bezier(tip, (cx + w * 0.55, cy - h * 0.22), (cx + w * 1.15, cy - h * 0.02), (cx + w * 1.0, cy + h * 0.2))
    b = bezier(a[-1], (cx + w * 0.9, cy + h * 0.44), (cx + w * 0.5, bottom[1]), bottom)
    c = bezier(bottom, (cx - w * 0.5, bottom[1]), (cx - w * 0.95, cy + h * 0.42), (cx - w * 0.98, cy + h * 0.16))
    # small notch on the left gives the classic flicker
    e = bezier(c[-1], (cx - w * 1.0, cy - h * 0.02), (cx - w * 0.7, cy - h * 0.12), (cx - w * 0.52, cy - h * 0.2))
    f = bezier(e[-1], (cx - w * 0.42, cy - h * 0.06), (cx - w * 0.2, cy - h * 0.05), (cx - w * 0.12, cy - h * 0.1))
    g = bezier(f[-1], (cx - w * 0.05, cy - h * 0.3), (cx - w * 0.1, cy - h * 0.38), tip)
    return a + b + c + e + f + g


def bolt_points(cx, cy, h):
    s = h / 2
    pts = [(0.32, -1.0), (-0.72, 0.2), (0.02, 0.2), (-0.32, 1.0), (0.72, -0.2), (-0.02, -0.2)]
    return [(cx + x * s * 0.78, cy + y * s) for x, y in pts]


# House (inner pentagon; final shape is this grown by HOUSE_R)
HOUSE = [(0.5, 0.245), (0.775, 0.475), (0.775, 0.765), (0.225, 0.765), (0.225, 0.475)]
HOUSE_R = 0.045
SYMBOL_Y = 0.6
SYMBOL_H = 0.19
SYMBOL_X = (0.335, 0.5, 0.665)


def symbol_masks(size):
    out = []
    for kind, x in zip(("water", "gas", "electricity"), SYMBOL_X):
        m = Image.new("L", (size, size), 0)
        d = ImageDraw.Draw(m)
        cx, cy, h = x * size, SYMBOL_Y * size, SYMBOL_H * size
        if kind == "water":
            d.polygon(drop_points(cx, cy, h), fill=255)
        elif kind == "gas":
            d.polygon(flame_points(cx, cy, h), fill=255)
        else:
            bolt = Image.new("L", (size, size), 0)
            ImageDraw.Draw(bolt).polygon(bolt_points(cx, cy, h * 0.96), fill=255)
            # soften the bolt corners a touch
            m = bolt.filter(ImageFilter.GaussianBlur(size * 0.003)).point(lambda v: 255 if v > 110 else 0)
        out.append((kind, m))
    return out


def flame_core_mask(size):
    m = Image.new("L", (size, size), 0)
    cx, cy, h = SYMBOL_X[1] * size, (SYMBOL_Y + SYMBOL_H * 0.18) * size, SYMBOL_H * 0.5 * size
    ImageDraw.Draw(m).polygon(drop_points(cx, cy, h), fill=255)
    return m


def mark(size, mono=False):
    """House + symbols on transparent canvas (unit box == full canvas)."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    house = rounded_polygon_mask(size, HOUSE, HOUSE_R)

    if mono:
        white = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        canvas.paste(white, (0, 0), house)
        for _, m in symbol_masks(size):
            canvas.paste((0, 0, 0, 0), (0, 0), m)
        return canvas

    # soft shadow under the house
    shadow = house.filter(ImageFilter.GaussianBlur(size * 0.025))
    shadow = ImageChops.offset(shadow, 0, round(size * 0.022)).point(lambda v: v * 0.45)
    canvas.paste(Image.new("RGBA", (size, size), SHADOW + (255,)), (0, 0), shadow)

    body = vertical_gradient(size, HOUSE_TOP, HOUSE_BOTTOM).convert("RGBA")
    canvas.paste(body, (0, 0), house)

    colors = {"water": WATER, "gas": GAS, "electricity": ELECTRICITY}
    for kind, m in symbol_masks(size):
        top = lerp(colors[kind], (255, 255, 255), 0.18)
        fill = vertical_gradient(size, top, colors[kind]).convert("RGBA")
        canvas.paste(fill, (0, 0), m)
    canvas.paste(Image.new("RGBA", (size, size), GAS_CORE + (255,)), (0, 0), flame_core_mask(size))
    return canvas


def scaled(img, factor):
    """Shrink content around the centre (for Android's safe zone)."""
    size = img.width
    inner = img.resize((round(size * factor),) * 2, Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    off = (size - inner.width) // 2
    out.paste(inner, (off, off), inner)
    return out


def squircle_mask(size, radius=0.2237):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * radius), fill=255)
    return m


def save(img, name, px, mode="RGBA"):
    path = os.path.join(ASSETS, name)
    img.resize((px, px), Image.LANCZOS).convert(mode).save(path, optimize=True)
    print(f"  {name:32s} {px}x{px} {mode}")


def main():
    if not os.path.isdir(ASSETS):
        sys.exit(f"assets/ not found at {ASSETS}")
    print("Rendering…")
    bg = background(S)
    m = mark(S)
    full = bg.copy()
    full.alpha_composite(m)

    save(full, "icon.png", 1024, "RGB")  # App Store: no alpha
    save(bg, "android-icon-background.png", 512)
    save(scaled(m, 0.72), "android-icon-foreground.png", 512)
    save(scaled(mark(S, mono=True), 0.72), "android-icon-monochrome.png", 432)

    # Splash: just the mark on transparent; the native splash paints the indigo behind it
    # (app.json -> expo-splash-screen backgroundColor). Same file is reused by AnimatedSplash.
    save(m, "splash-icon.png", 1024)

    fav = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    fav.paste(full, (0, 0), squircle_mask(S, 0.18))
    save(fav, "favicon.png", 48)
    print("Done.")


if __name__ == "__main__":
    main()
