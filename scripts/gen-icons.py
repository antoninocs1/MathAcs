# Gera os ícones PNG do PWA (assets/icons/) com o mesmo desenho de assets/mathacs.svg:
# quatro teclas de calculadora (azul e âmbar) com + − × ÷.
# Uso: python scripts/gen-icons.py   (precisa do Pillow: pip install pillow)
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "icons")
BG = (15, 17, 23, 255)
LINE = (30, 58, 138, 255)
BLUE = (59, 130, 246, 255)
AMBER = (245, 158, 11, 255)
WHITE = (255, 255, 255, 255)

KEYS = [((7, 7), BLUE), ((53, 7), AMBER), ((7, 53), AMBER), ((53, 53), BLUE)]
LINES = [((27, 17), (27, 37)), ((17, 27), (37, 27)), ((63, 27), (83, 27)),
         ((20, 66), (34, 80)), ((34, 66), (20, 80)), ((63, 73), (83, 73))]
DOTS = [(73, 63.5), (73, 82.5)]


def draw_icon(size, content=0.86, rounded=True):
    ss = 4  # supersampling para bordas suaves
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)
    else:
        d.rectangle([0, 0, S, S], fill=BG)
    k = S * content / 100
    off = (S - 100 * k) / 2
    P = lambda x, y: (off + x * k, off + y * k)
    for (x, y), col in KEYS:
        d.rounded_rectangle([P(x, y), P(x + 40, y + 40)], radius=int(11 * k), fill=col, outline=LINE, width=max(1, int(3 * k)))
    w = int(6 * k)
    for a, b in LINES:
        d.line([P(*a), P(*b)], fill=WHITE, width=w)
        for px, py in (P(*a), P(*b)):  # pontas arredondadas
            d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=WHITE)
    for cx, cy in DOTS:
        x, y = P(cx, cy)
        r = 3.6 * k
        d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE)
    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
draw_icon(192).save(os.path.join(OUT, "icon-192.png"))
draw_icon(512).save(os.path.join(OUT, "icon-512.png"))
draw_icon(512, content=0.62, rounded=False).save(os.path.join(OUT, "icon-maskable-512.png"))
draw_icon(180, rounded=False).save(os.path.join(OUT, "apple-touch-icon.png"))
print("Ícones gerados em", OUT)
