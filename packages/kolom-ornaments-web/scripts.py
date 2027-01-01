"""The name and greeting in other scripts, as outlines.

Each string is shaped with HarfBuzz (so Arabic joins and Javanese sandhangan stack properly) and drawn
from the font with fontTools. The site then needs none of these fonts: the greeting is inlined, the
name variants are small mask files fetched after first paint.

Fonts are read from the paths below. To use Nyk Ngayogyan Jejeg (Apri Nugroho, CC BY-NC-ND 4.0) for
the aksara Jawa, download it from nawaksara.id and point FONTS['jawa'] at the .ttf.

Run (needs fonttools, brotli, uharfbuzz):
  python3 packages/kolom-ornaments-web/scripts.py
"""

import io
import json
import os
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / 'apps/web'
NOTO = Path('/usr/share/fonts')
CACHE = Path(os.environ.get('KOLOM_FONT_CACHE', '/tmp/kolom-fonts'))

FONTS = {
    'jawa': os.environ.get('KOLOM_FONT_JAWA', str(NOTO / 'truetype/noto/NotoSansJavanese-Regular.ttf')),
    'kawi': str(CACHE / 'noto-sans-kawi-kawi-400-normal.woff'),
    'deva': str(NOTO / 'truetype/noto/NotoSerifDevanagari-Regular.ttf'),
    'greek': str(CACHE / 'libertinus-serif-greek-400-normal.woff'),
    'cyrillic': str(CACHE / 'libertinus-serif-cyrillic-400-normal.woff'),
    'arab': str(NOTO / 'truetype/noto/NotoNaskhArabic-Regular.ttf'),
    'jpan': str(NOTO / 'opentype/noto/NotoSerifCJK-Regular.ttc'),  # face 0 is JP
}

# (id, script font, text, lang, height the ink should stand, in units of the em, relative to Latin caps)
# transliterated from the Sanskrit nāyaka: long ā, stress on the first syllable
NAMES = [
    ('jawa', 'jawa', 'ꦤꦪꦏ', 'jv', 0.5),  # no tall strokes: matched to body height, not caps
    ('kawi', 'kawi', '𑼥𑼴𑼫𑼒', 'kaw', 0.62),  # nā: the vowel sign aa marks the long a, as Old Javanese spelled Sanskrit
    ('deva', 'deva', 'नायक', 'sa', 0.68),
    ('greek', 'greek', 'Νάγιακα', 'el', None),  # stress on nā, as in Sanskrit
    ('cyrillic', 'cyrillic', 'Наяка', 'ru', None),
    ('arab', 'arab', 'ناياكا', 'ar', 0.92),
    ('jpan', 'jpan', 'ナーヤカ', 'ja', 0.7),  # long ā marked with ー, as in ナーヤカ朝
]
# framed by the pada rerenggan, the ornaments that open and close a title in a Javanese manuscript
GREETING = ('greeting', 'jawa', '꧁ꦱꦸꦒꦼꦁꦫꦮꦸꦃ꧂', 'jv', 1.6)
ORNAMENTS = {'꧁', '꧂'}
# pada luhur, which opens a letter to someone held in high regard: it opens each chapter of the landing's story.
# drawn on its own (`scripts.py pada`), so the rest of scripts.json is left as it was made
PADA = ('jawa', '꧅')

# a common frame so every variant sits on the same baseline: y from -TOP to +BOTTOM, em = 1000
TOP, BOTTOM = 1000, 420


def load(path: str):
    """a (TTFont, raw font bytes) pair; woff is unpacked so HarfBuzz can read it"""
    f = TTFont(path, fontNumber=0) if path.endswith('.ttc') else TTFont(path)
    buf = io.BytesIO()
    f.flavor = None
    f.save(buf)
    return f, buf.getvalue()


def outline(font_key: str, text: str, target, split=frozenset()):
    """(path, width), or (path, ornament path, width) when `split` names characters to draw apart"""
    tt, data = load(FONTS[font_key])
    face = hb.Face(data)
    font = hb.Font(face)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {})
    upem = tt['head'].unitsPerEm
    order = tt.getGlyphOrder()
    gs = tt.getGlyphSet()
    k = 1000 / upem

    # pass 1: ink bounds at em 1000, to size the script against the Latin caps
    # drawn apart by glyph, not by cluster: shaping can fold a trailing mark into the previous syllable
    cmap = tt.getBestCmap()
    apart = {cmap[ord(c)] for c in split if ord(c) in cmap}
    pen_x, placed = 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        placed.append((name, pen_x + pos.x_offset * k, pos.y_offset * k, name in apart))
        pen_x += pos.x_advance * k
    bp = BoundsPen(gs)
    for name, x, y, _ in placed:
        gs[name].draw(TransformPen(bp, (k, 0, 0, k, x, y)))
    x0, y0, x1, y1 = bp.bounds
    s = (target * 1000) / (y1 - y0) if target else 1.0

    # pass 2: draw flipped into the common frame, starting at the ink's left edge
    pen = SVGPathPen(gs, lambda v: f'{v:.0f}')
    orn = SVGPathPen(gs, lambda v: f'{v:.0f}')
    for name, x, y, apart in placed:
        gs[name].draw(TransformPen(orn if apart else pen, (k * s, 0, 0, -k * s, (x - x0) * s, -y * s)))
    width = round((x1 - x0) * s)
    return (pen.getCommands(), orn.getCommands(), width) if split else (pen.getCommands(), width)


def pada():
    """the chapter mark, cropped to its ink at em 1000, into scripts.json beside what is already there"""
    font_key, text = PADA
    tt, _ = load(FONTS[font_key])
    gs = tt.getGlyphSet()
    name = tt.getBestCmap()[ord(text)]
    k = 1000 / tt['head'].unitsPerEm
    bp = BoundsPen(gs)
    gs[name].draw(TransformPen(bp, (k, 0, 0, k, 0, 0)))
    x0, y0, x1, y1 = bp.bounds
    pen = SVGPathPen(gs, lambda v: f'{v:.0f}')
    gs[name].draw(TransformPen(pen, (k, 0, 0, -k, -x0, y1)))
    path = WEB / 'src/generated/scripts.json'
    meta = json.loads(path.read_text())
    meta['pada'] = {'text': text, 'width': round(x1 - x0), 'height': round(y1 - y0), 'd': pen.getCommands()}
    path.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n')


def main():
    out = {}
    for key, font_key, text, lang, target in NAMES:
        d, w = outline(font_key, text, target)
        out[key] = {'text': text, 'lang': lang, 'width': w, 'd': d}
        svg = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 {-TOP} {w} {TOP + BOTTOM}'><path d='{d}'/></svg>\n"
        (WEB / f'public/orn/name-{key}.svg').write_text(svg)
    key, font_key, text, lang, target = GREETING
    d, orn, w = outline(font_key, text, target, ORNAMENTS)
    out[key] = {'text': text, 'lang': lang, 'width': w, 'd': d, 'ornament': orn}
    meta = {'top': TOP, 'bottom': BOTTOM, 'names': {k: {kk: v[kk] for kk in ('text', 'lang', 'width')} for k, v in out.items() if k != 'greeting'},
            'greeting': out['greeting']}
    (WEB / 'src/generated').mkdir(exist_ok=True)
    (WEB / 'src/generated/scripts.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    import sys
    pada() if sys.argv[1:] == ['pada'] else main()
