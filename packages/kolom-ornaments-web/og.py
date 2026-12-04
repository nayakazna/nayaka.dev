"""The share image (Open Graph / Twitter card), 1200x630, in the site's own dress.

The seal (public/favicon.svg) is set large in the middle of a kawung field from build.py's
geometry, and inkscape renders the PNG.

Run (needs inkscape and imagemagick):
  python3 packages/kolom-ornaments-web/og.py
"""

import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import build  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'apps/web/public'

GROUND, KAIN, MOTIF, TEGERAN = '#22100A', '#5A2410', '#E9A27A', '#D49B35'


def main():
    kawung = build.kawung()
    tile = lambda s: s.split('>', 1)[1].rsplit('</svg>', 1)[0].replace('%23', '#')
    seal = (PUBLIC / 'favicon.svg').read_text()
    seal_body = seal.split('>', 1)[1].rsplit('</svg>', 1)[0]

    # the seal alone, large and centred over a kawung field: apps that crop the card to a square
    # (WhatsApp) or a narrower box (Discord, X) still keep the whole seal
    svg = f"""<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630' viewBox='0 0 1200 630'>
  <defs>
    <pattern id='k' width='105' height='105' patternUnits='userSpaceOnUse' patternTransform='translate(547.5 -27.5)'>
      <g transform='scale(1.05)'><g fill='{MOTIF}'>{tile(kawung['kawung'])}</g><g fill='{TEGERAN}'>{tile(kawung['kawung-star'])}</g></g>
    </pattern>
    <radialGradient id='v' cx='.5' cy='.5' r='.62'>
      <stop offset='.35' stop-color='{GROUND}' stop-opacity='.0'/>
      <stop offset='1' stop-color='{GROUND}' stop-opacity='.55'/>
    </radialGradient>
  </defs>
  <rect width='1200' height='630' fill='{KAIN}'/>
  <rect width='1200' height='630' fill='url(#k)'/>
  <rect width='1200' height='630' fill='url(#v)'/>
  <circle cx='600' cy='315' r='236' fill='{GROUND}' opacity='.9'/>
  <g transform='translate(390 105) scale(6.5625)'>{seal_body}</g>
</svg>"""
    tmp = ROOT / 'packages/kolom-ornaments-web/og.svg'
    tmp.write_text(svg)
    png = PUBLIC / 'og.tmp.png'
    subprocess.run(['inkscape', str(tmp), '-o', str(png), '-w', '1200', '-h', '630'], check=True, capture_output=True)
    tmp.unlink()
    # the card is mostly gradients: JPEG keeps them smooth at a fraction of an indexed PNG's size
    subprocess.run(['magick', str(png), '-strip', '-quality', '86', '-sampling-factor', '4:2:0', str(PUBLIC / 'og.jpg')], check=True)
    png.unlink()
    # the touch icon, from the seal
    subprocess.run(['inkscape', str(PUBLIC / 'favicon.svg'), '-o', str(PUBLIC / 'apple-touch-icon.png'), '-w', '180', '-h', '180',
                    '--export-background', GROUND, '--export-background-opacity', '1'], check=True, capture_output=True)
    # the touch icon is flat colour: an indexed PNG is lossless to the eye and small
    for name in ('apple-touch-icon.png',):
        subprocess.run(['magick', str(PUBLIC / name), '-strip', '+dither', '-colors', '96', '-define', 'png:compression-level=9', str(PUBLIC / name)], check=True)


if __name__ == '__main__':
    main()
