"""Batik motifs for the web, drawn as small SVG tiles.

Each motif is our own simplified drawing after reference cloths (traced, slimmed and altered,
used with the authors' permission): parang, kawung, truntum and mega mendung.

Every motif is split into colour layers, one single-colour mask per layer, stacked in paint order.
The page dyes each layer from the tokens, so a cloth follows the active palette and theme.
Small, sitewide layers are printed as CSS custom properties to paste into global.css; the rest are
written to apps/web/public/orn/ and fetched only where that cloth hangs.

Run:  python3 packages/kolom-ornaments-web/build.py
"""

import math
from pathlib import Path
from urllib.parse import quote
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'apps/web/public/orn'
MEGAMENDUNG = ROOT / 'packages/kolom-ornaments-web/assets/megamendung-cloud.svg'
NS = "xmlns='http://www.w3.org/2000/svg'"
R2 = math.sqrt(2)


def f(v: float) -> str:
    return f'{v:.2f}'.rstrip('0').rstrip('.')


def svg(w: float, h: float, body: str) -> str:
    return f"<svg {NS} viewBox='0 0 {f(w)} {f(h)}'>{body}</svg>"


def data_uri(s: str) -> str:
    return 'url("data:image/svg+xml,' + quote(s, safe=" =:/'-.,()").replace('%2523', '%23') + '")'


def placed(w, h, spots, reach, use):
    """<use> at every spot, plus copies shifted by the tile size wherever a figure crosses an edge."""
    out = []
    for x, y, *rest in spots:
        for dx in (-w, 0, w):
            for dy in (-h, 0, h):
                X, Y = x + dx, y + dy
                if -reach < X < w + reach and -reach < Y < h + reach:
                    out.append(use(X, Y, *rest))
    return ''.join(out)


# ---- kawung: carved from interlocking circles, turned 45 degrees. star spaces sit on a diagonal
# lattice (spacing d = T/sqrt2); between each pair of neighbours is a petal whose tips touch the next
# petals', so four petals cross in an X at every flower centre. the petal arcs are flatter than the
# circles' own (radius 1.05d), which makes them slim and sharp-tipped. the kolom {7/3} star fills
# each space, a cecek marks each flower's heart
def kawung():
    T = 100
    d = T / R2
    rho = 1.05 * d

    def lens(a, b):
        return f"M{f(a[0])} {f(a[1])}A{f(rho)} {f(rho)} 0 0 1 {f(b[0])} {f(b[1])}A{f(rho)} {f(rho)} 0 0 1 {f(a[0])} {f(a[1])}Z"

    h = T / 2
    tips = [((h, 0), (0, h)), ((h, 0), (T, h)), ((0, h), (h, T)), ((T, h), (h, T))]
    petals = ''.join(f"<path d='{lens(a, b)}'/>" for a, b in tips)

    def heptagram(cx, cy, s):
        pts = [(cx + s * math.cos(math.radians(-90 + 360 * 3 * i / 7)), cy + s * math.sin(math.radians(-90 + 360 * 3 * i / 7))) for i in range(7)]
        return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts) + 'Z'

    spaces = [(h, h), (0, 0), (T, 0), (0, T), (T, T)]
    hearts = [(h, 0), (0, h), (T, h), (h, T)]
    stars = ''.join(f"<path fill-rule='evenodd' d='{heptagram(x, y, 13)}M{f(x - 2.6)} {f(y)}a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0Z'/>" for x, y in spaces)
    stars += ''.join(f"<circle cx='{f(x)}' cy='{f(y)}' r='3.2'/>" for x, y in hearts)
    return {'kawung': svg(T, T, petals), 'kawung-star': svg(T, T, stars)}


# ---- parang: wide bands that sway in an S, a domed head and a rounded foot, split head to foot.
# neighbouring bands sit almost edge to edge, so the dark between them is a thin wavy channel and the
# white reads as one diagonal ribbon; each column steps a third lower, which draws the diagonal.
# where one band ends and the next begins, a pair of round mlinjon, with small dark ticks beside them
def parang():
    W, H = 108, 104
    half, body, cap = 13.6, 27, 14  # half-width, half-height of the straight run, dome/foot depth

    def sway(y):
        # gentle enough that the channel to the next band (36 across) never closes
        return 3.2 * math.sin(math.pi * y / (body + cap))

    ys = [(-body + 2 * body * i / 12) for i in range(13)]
    left = [(-half + sway(y), y) for y in ys]
    right = [(half + sway(y), y) for y in reversed(ys)]
    top_l, top_r, bot_l, bot_r = left[0], right[-1], left[-1], right[0]
    blade = (f'M{f(top_l[0])} {f(top_l[1])}'
             + ''.join(f'L{f(x)} {f(y)}' for x, y in left[1:])
             # the rounded foot, a little fuller on the side the band sways toward
             + f'C{f(bot_l[0])} {f(body + cap)} {f(bot_r[0] + 2)} {f(body + cap + 1)} {f(bot_r[0])} {f(bot_r[1])}'
             + ''.join(f'L{f(x)} {f(y)}' for x, y in right[1:])
             # the domed head
             + f'C{f(top_r[0])} {f(-body - cap - 1)} {f(top_l[0] - 2)} {f(-body - cap)} {f(top_l[0])} {f(top_l[1])}Z')
    split = 'M' + ' L'.join(f'{f(sway(y) + 1)} {f(y)}' for y in range(-body - cap - 4, body + cap + 5, 4))
    rings = [(-8.6, H / 2 - 2.5, 8.2), (8.6, H / 2 + 2.5, 8.2)]
    ticks = ''.join(f"<path d='M{f(x + 11 * sd)} {f(y - 4.5)}Q{f(x + 13.5 * sd)} {f(y)} {f(x + 11 * sd)} {f(y + 4.5)}' fill='none' stroke='%23000' stroke-width='1.6' stroke-linecap='round'/>"
                    for (x, y, r), sd in zip(rings, (-1, 1)))
    cols = [(18, H / 2), (54, H / 2 + H / 3), (90, H / 2 - H / 3)]  # each column a third lower than the last
    use = lambda X, Y: f"<use href='#s' x='{f(X)}' y='{f(Y)}'/>"
    light = (f"<defs><g id='s'><path d='{blade}'/>" + ''.join(f"<circle cx='{x}' cy='{f(y)}' r='{r}'/>" for x, y, r in rings) + '</g>'
             "<mask id='m'><rect x='-60' y='-60' width='230' height='230' fill='%23fff'/>"
             + placed(W, H, cols, 60, lambda X, Y: f"<path transform='translate({f(X)} {f(Y)})' d='{split}' fill='none' stroke='%23000' stroke-width='1.6'/>")
             + "</mask></defs><g mask='url(%23m)'>" + placed(W, H, cols, 60, use) + '</g>')
    dark = f"<defs><g id='s'>{ticks}</g></defs>" + placed(W, H, cols, 60, use)
    return {'parang-light': svg(W, H, light), 'parang-dot': svg(W, H, dark)}


# ---- truntum: the star flower (eight rays with a curl either side, a ring of petals), small
# flowers of cecek between, single dots. one figure per layer, placed with <use>
def truntum():
    W = 120
    stars = [(30, 30), (90, 90)]
    blooms = [(90, 30), (30, 90)]
    dots = [(60, 0), (0, 60), (60, 60), (0, 0)]

    rays, petals = [], []
    for k in range(8):
        a = math.radians(45 * k)
        ca, sa = math.cos(a), math.sin(a)
        tip = (30 * ca, 30 * sa)
        l = (11 * ca - 3.2 * sa, 11 * sa + 3.2 * ca)
        r = (11 * ca + 3.2 * sa, 11 * sa - 3.2 * ca)
        rays.append(f"<path d='M{f(l[0])} {f(l[1])}L{f(tip[0])} {f(tip[1])}L{f(r[0])} {f(r[1])}Z'/>")
        for side in (1, -1):
            hx, hy = 20 * ca - side * 4.5 * sa, 20 * sa + side * 4.5 * ca
            rays.append(f"<circle cx='{f(hx)}' cy='{f(hy)}' r='2.3' fill='none' stroke='%23000' stroke-width='1.4'/>")
        px, py = 7.5 * math.cos(a + math.pi / 8), 7.5 * math.sin(a + math.pi / 8)
        petals.append(f"<ellipse cx='{f(px)}' cy='{f(py)}' rx='4' ry='2.2' transform='rotate({f(45 * k + 22.5)} {f(px)} {f(py)})'/>")
    gold_star = "<path fill-rule='evenodd' d='M-3.4 0a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0ZM-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0Z'/>"
    bloom = ''.join(f"<circle cx='{f(6 * math.cos(math.radians(45 * k)))}' cy='{f(6 * math.sin(math.radians(45 * k)))}' r='2'/>" for k in range(8))

    def lay(fig, spots, reach=34, extra=''):
        return svg(W, W, f"<defs><g id='s'>{fig}</g></defs>" + placed(W, W, [(x, y) for x, y in spots], reach, lambda X, Y: f"<use href='#s' x='{f(X)}' y='{f(Y)}'/>") + extra)

    return {
        'truntum-rays': lay(''.join(rays), stars),
        'truntum-petals': lay(''.join(petals), stars),
        'truntum-gold': lay(gold_star, stars, extra=placed(W, W, dots, 3, lambda X, Y: f"<circle cx='{f(X)}' cy='{f(Y)}' r='1.8'/>")),
        'truntum-bloom': lay(bloom, blooms, reach=10),
        'truntum-heart': lay("<circle r='2.2'/>", blooms, reach=4),
    }


# ---- mega mendung: the edited cloud is the single ink mask; placed variants make the cloth field.
def megamendung():
    source = ET.parse(MEGAMENDUNG).getroot()
    cloud = source.find('{http://www.w3.org/2000/svg}path')
    if cloud is None:
        raise ValueError(f'No cloud path found in {MEGAMENDUNG}')
    d = cloud.get('d', '')
    fill_rule = cloud.get('fill-rule', 'nonzero')

    W, H = 460, 320
    cx, cy = 5.5, 55.3
    spots = [
        (20, 58, .46, .46, -8),
        (172, 30, -.45, .45, 180),
        (324, 58, .46, .46, 8),
        (96, 158, -.46, .46, 180),
        (248, 130, .45, .45, -7),
        (400, 158, -.46, .46, 173),
        (20, 258, -.46, .46, 180),
        (172, 230, .46, .46, 7),
        (324, 258, -.46, .46, 173),
    ]
    uses = []
    for x, y, sx, sy, angle in spots:
        xs = [x, x + W] if x < 60 else [x - W, x] if x > W - 60 else [x]
        ys = [y, y + H] if y < 32 else [y - H, y] if y > H - 32 else [y]
        for X in xs:
            for Y in ys:
                uses.append(
                    f"<use href='#cloud' transform='translate({f(X)} {f(Y)}) rotate({f(angle)}) scale({f(sx)} {f(sy)}) translate({f(-cx)} {f(-cy)})'/>"
                )
    body = f"<defs><path id='cloud' fill-rule='{fill_rule}' d='{d}'/></defs>" + ''.join(uses)
    return {'mendung-cloud': svg(W, H, body)}



INLINE = {'kawung', 'kawung-star'}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    tiles = {**kawung(), **parang(), **truntum(), **megamendung()}
    for name, s in tiles.items():
        if name in INLINE:
            print(f'    --orn-{name}: {data_uri(s)};')
        else:
            (OUT / f'{name}.svg').write_text(s.replace('%23', '#') + '\n')
