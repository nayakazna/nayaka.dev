// the social card, drawn at build time: a title and lede on mori paper, tumpal teeth along the foot, and a
// strip of the kawung from the home card on the right. used by the section cards and the blog posts' (src/pages/og)
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import tokens from '@kolom/tokens/tokens.json';

const W = 1200;
const H = 630;
const STRIP = 360; // width of the kawung strip on the right: clear of the seal's halo, which ends 365px from the edge

const font = (pkg: string, file: string) => readFile(resolve('node_modules/@fontsource', pkg, 'files', file));
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n))}…`);

const { paper } = tokens.papers.mori;
const ink = tokens.ink.light.ink;
const muted = tokens.ink.light.muted;
const accent = tokens.palettes.soga.accent;
const second = tokens.palettes.soga.second;

// tumpal: a row of triangles over a rule. composited after satori, which cannot nest an svg image
const teeth = (width: number) => {
  const n = Math.floor(width / 22);
  const tri = Array.from({ length: n }, (_, i) => `<polygon points="${i * 22},22 ${i * 22 + 11},2 ${i * 22 + 22},22"/>`).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * 22}" height="28"><g fill="${second}">${tri}<rect y="24" width="${n * 22}" height="4"/></g></svg>`);
};
const BAND_H = 28;

/** a 1200×630 JPEG. `kicker` is the line above the title; a section name fits the full size, a post title steps down */
export async function ogCard({ kicker, title, lede = '' }: { kicker: string; title: string; lede?: string }) {
  // the headings' face at 500, the static cut nearest the site's 550 (satori reads no variable fonts)
  const [piazzolla, jakarta, jakartaBold, kawung] = await Promise.all([
    font('piazzolla', 'piazzolla-latin-500-normal.woff'),
    font('plus-jakarta-sans', 'plus-jakarta-sans-latin-400-normal.woff'),
    font('plus-jakarta-sans', 'plus-jakarta-sans-latin-600-normal.woff'),
    readFile(resolve('public/og.jpg')),
  ]);

  const el = (type: string, style: Record<string, unknown>, children?: unknown, props: Record<string, unknown> = {}) => ({
    type,
    props: { style: { display: 'flex', ...style }, children, ...props },
  });

  const size = title.length <= 14 ? 104 : title.length <= 40 ? 76 : 60;
  const card = el(
    'div',
    { width: W, height: H, background: paper, flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px 56px' },
    [
      el('div', { fontFamily: 'Jakarta', fontWeight: 600, fontSize: 30, color: accent, letterSpacing: 1 }, kicker),
      el('div', { flexDirection: 'column', width: W - STRIP - 144 }, [
        el('div', { fontFamily: 'Piazzolla', fontWeight: 500, fontSize: size, lineHeight: 1.05, color: ink, letterSpacing: size / -52 }, clip(title, 90)),
        lede && el('div', { fontFamily: 'Jakarta', fontSize: 30, lineHeight: 1.45, color: muted, marginTop: 24, lineClamp: 3 }, clip(lede, 150)),
      ]),
      el('div', { height: BAND_H }),
    ],
  );

  const svg = await satori(card as never, {
    width: W,
    height: H,
    fonts: [
      { name: 'Piazzolla', data: piazzolla, weight: 500, style: 'normal' },
      { name: 'Jakarta', data: jakarta, weight: 400, style: 'normal' },
      { name: 'Jakarta', data: jakartaBold, weight: 600, style: 'normal' },
    ],
  });

  const strip = await sharp(kawung).extract({ left: W - STRIP, top: 0, width: STRIP, height: H }).toBuffer();
  const jpg = await sharp(Buffer.from(svg)).flatten({ background: paper }).composite([
      { input: strip, left: W - STRIP, top: 0 },
      { input: teeth(W - STRIP - 144), left: 72, top: H - 56 - BAND_H },
    ]).jpeg({ quality: 88, mozjpeg: true }).toBuffer();

  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
}
