"""Draw the Home Screen icon (rainbow blocks + a star). Run: python3 tools/make_icons.py"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "img"
COLORS = ["#ff8787", "#ffc078", "#ffe066", "#8ce99a", "#74c0fc", "#b197fc"]


def star(cx, cy, r_out, r_in):
    import math
    pts = []
    for i in range(10):
        r = r_out if i % 2 == 0 else r_in
        a = math.pi / 2 + i * math.pi / 5
        pts.append((cx + r * math.cos(a), cy - r * math.sin(a)))
    return pts


def icon(size):
    s = 4  # draw big, shrink for smooth edges
    W = size * s
    img = Image.new("RGB", (W, W), "#fff7ec")
    d = ImageDraw.Draw(img)
    pad, gap = W * 0.08, W * 0.04
    cell = (W - 2 * pad - 2 * gap) / 3
    for i, c in enumerate(COLORS):
        x = pad + (i % 3) * (cell + gap)
        y = pad + (i // 3) * (cell + gap) + cell * 0.55
        d.rounded_rectangle([x, y, x + cell, y + cell], radius=cell * 0.25, fill=c)
    d.polygon(star(W / 2, W * 0.27, W * 0.2, W * 0.085), fill="#fcc419", outline="#f08c00", width=int(W * 0.012))
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for n in (180, 512):
        icon(n).save(OUT / f"icon-{n}.png")
        print("wrote", OUT / f"icon-{n}.png")
