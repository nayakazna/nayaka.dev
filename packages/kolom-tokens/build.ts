// tokens.json -> dist/tokens.css (web) + dist/kolom-palette-colors.tex (TeX).
// Fails if any palette x paper (or dark mode) misses the WCAG contrast minimums.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type Hex = string;
type Palette = { accent: Hex; second: Hex; ornament?: Hex; dark?: { accent: Hex; second: Hex; ornament?: Hex } };
type Tokens = {
  defaults: { palette: string; paper: string };
  ink: { light: { ink: Hex; muted: Hex }; dark: { paper: Hex; ink: Hex; muted: Hex; rule: Hex } };
  palettes: Record<string, Palette>;
  papers: Record<string, { paper: Hex; rule: Hex }>;
  contrast: { ink: number; muted: number; accent: number };
  type: { base: string; leading: string; scale: Record<string, string> };
  space: Record<string, string>;
  rule: Record<string, string>;
  metal: Record<string, Hex>;
  dyes: Record<string, Hex>;
};

const here = dirname(fileURLToPath(import.meta.url));
const t: Tokens = JSON.parse(readFileSync(join(here, 'tokens.json'), 'utf8'));
const out = join(here, 'dist');

// ---- colour maths ----
const rgb = (h: Hex) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
// xcolor's a!p!b: p% of a, the rest b
const mix = (a: Hex, p: number, b: Hex) => hex(rgb(a).map((v, i) => (v * p + rgb(b)[i] * (100 - p)) / 100));
const lum = (h: Hex) => {
  const [r, g, b] = rgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Hex, b: Hex) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

// dark dyes: explicit if given, else the kolom-palette.sty derivation
const darkOf = (p: Palette) => ({
  accent: p.dark?.accent ?? mix(p.accent, 55, '#FFFFFF'),
  second: p.dark?.second ?? mix(p.second, 45, '#FFFFFF'),
  ornament: p.dark?.ornament ?? (p.ornament ? mix(p.ornament, 55, '#FFFFFF') : undefined),
});

// ---- contrast gate ----
const failures: string[] = [];
const check = (label: string, fg: Hex, bg: Hex, min: number) => {
  const c = contrast(fg, bg);
  if (c < min) failures.push(`${label}: ${fg} on ${bg} = ${c.toFixed(2)} (needs ${min})`);
};
for (const [pn, p] of Object.entries(t.palettes)) {
  for (const [qn, q] of Object.entries(t.papers)) {
    check(`${pn}/${qn} ink`, t.ink.light.ink, q.paper, t.contrast.ink);
    check(`${pn}/${qn} muted`, t.ink.light.muted, q.paper, t.contrast.muted);
    check(`${pn}/${qn} accent`, p.accent, q.paper, t.contrast.accent);
  }
  const d = darkOf(p);
  check(`${pn}/dark ink`, t.ink.dark.ink, t.ink.dark.paper, t.contrast.ink);
  check(`${pn}/dark muted`, t.ink.dark.muted, t.ink.dark.paper, t.contrast.muted);
  check(`${pn}/dark accent`, d.accent, t.ink.dark.paper, t.contrast.accent);
  // text on a kain surface (the open thumb-index tab): mori on the dye, cream on the sunk dye
  check(`${pn}/kain`, t.papers[t.defaults.paper].paper, p.accent, t.contrast.accent);
  check(`${pn}/dark kain`, t.ink.dark.ink, mix(p.accent, 55, '#000000'), t.contrast.accent);
}
// engraved plate labels
check('metal groove on patina', t.metal['groove-light'], t.metal.patina, t.contrast.accent);
check('metal fill on burnished', t.metal['groove-dark'], t.metal.burnished, t.contrast.accent);
if (failures.length) {
  console.error('kolom-tokens: contrast check failed\n  ' + failures.join('\n  '));
  process.exit(1);
}

// ---- CSS ----
const decl = (vars: Record<string, string | undefined>) =>
  Object.entries(vars)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `  --${k}: ${v};`)
    .join('\n');

const paletteBlock = (name: string, p: Palette) => {
  const d = darkOf(p);
  const sel = name === t.defaults.palette ? `:root, [data-palette="${name}"]` : `[data-palette="${name}"]`;
  return `${sel} {\n${decl({
    'kp-accent-l': p.accent,
    'kp-second-l': p.second,
    'kp-ornament-l': p.ornament ?? p.accent,
    'kp-accent-d': d.accent,
    'kp-second-d': d.second,
    'kp-ornament-d': d.ornament ?? d.accent,
  })}\n}`;
};
const paperBlock = (name: string, q: { paper: Hex; rule: Hex }) => {
  const sel = name === t.defaults.paper ? `:root, [data-paper="${name}"]` : `[data-paper="${name}"]`;
  return `${sel} {\n${decl({ 'kp-paper-l': q.paper, 'kp-rule-l': q.rule })}\n}`;
};

const light = decl({
  'k-paper': 'var(--kp-paper-l)',
  'k-ink': t.ink.light.ink,
  'k-muted': t.ink.light.muted,
  'k-rule': 'var(--kp-rule-l)',
  'k-accent': 'var(--kp-accent-l)',
  'k-second': 'var(--kp-second-l)',
  'k-ornament': 'var(--kp-ornament-l)',
  // kain: a dyed cloth surface. light is soga ground with the mori showing through the resist
  'k-kain': 'var(--kp-accent-l)',
  'k-kain-motif': `color-mix(in srgb, ${t.dyes.peach} 92%, var(--kp-paper-l))`,
  'k-on-kain': 'var(--kp-paper-l)',
});
const dark = decl({
  'k-paper': t.ink.dark.paper,
  'k-ink': t.ink.dark.ink,
  'k-muted': t.ink.dark.muted,
  'k-rule': t.ink.dark.rule,
  'k-accent': 'var(--kp-accent-d)',
  'k-second': 'var(--kp-second-d)',
  'k-ornament': 'var(--kp-ornament-d)',
  // dark: the same cloth by lamplight, ground sunk toward ireng, motif in the lifted dye
  'k-kain': 'color-mix(in srgb, var(--kp-accent-l) 55%, #000)',
  'k-kain-motif': 'color-mix(in srgb, var(--kp-accent-d) 80%, var(--k-kain))',
  'k-on-kain': t.ink.dark.ink,
});

const scale = Object.fromEntries(Object.entries(t.type.scale).map(([k, v]) => [`k-size-${k}`, v]));
const space = Object.fromEntries(Object.entries(t.space).map(([k, v]) => [`k-space-${k}`, v]));
const metal = Object.fromEntries(Object.entries(t.metal).filter(([k]) => !k.startsWith('$')).map(([k, v]) => [`k-metal-${k}`, v]));
const dyes = Object.fromEntries(Object.entries(t.dyes).filter(([k]) => !k.startsWith('$')).map(([k, v]) => [`k-dye-${k}`, v]));
const rules = Object.fromEntries(Object.entries(t.rule).map(([k, v]) => [`k-rule-${k}`, v]));

const css = `/* generated by @kolom/tokens from tokens.json. do not edit. */
${Object.entries(t.palettes).map(([n, p]) => paletteBlock(n, p)).join('\n')}
${Object.entries(t.papers).map(([n, q]) => paperBlock(n, q)).join('\n')}
:root {
  color-scheme: light;
${light}
  /* tumpal triangles: second dye, 85% over the paper (as in kolom-palette.sty) */
  --k-tumpal: color-mix(in srgb, var(--k-second) 85%, var(--k-paper));
${decl({ 'k-size-base': t.type.base, 'k-leading': t.type.leading, ...scale, ...space, ...rules, ...metal, ...dyes })}
}
:root[data-theme="dark"] {
  color-scheme: dark;
${dark}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${dark.replace(/^/gm, '  ')}
  }
}
`;

// ---- TeX: macros consumed by kolom-palette.sty ----
const h = (x: Hex) => x.slice(1).toUpperCase();
const tex = `%% generated by @kolom/tokens from tokens.json. do not edit.
%% palettes: accent / second dye, light and dark (A, B, Ad, Bd; O/Od = ornament override)
${Object.entries(t.palettes)
  .map(([n, p]) => {
    const d = darkOf(p);
    const orn = p.ornament ? `\\def\\kolom@dyeO{${h(p.ornament)}}\\def\\kolom@dyeOd{${h(d.ornament!)}}` : '';
    return `\\def\\kolom@pal@${n}{\\def\\kolom@dyeA{${h(p.accent)}}\\def\\kolom@dyeB{${h(p.second)}}\\def\\kolom@dyeAd{${h(d.accent)}}\\def\\kolom@dyeBd{${h(d.second)}}${orn}}`;
  })
  .join('\n')}
%% papers: ground / hairline (light mode)
${Object.entries(t.papers)
  .map(([n, q]) => `\\def\\kolom@pap@${n}{\\def\\kolom@papA{${h(q.paper)}}\\def\\kolom@papB{${h(q.rule)}}}`)
  .join('\n')}
%% ink
\\def\\kolom@inkL{${h(t.ink.light.ink)}}\\def\\kolom@mutedL{${h(t.ink.light.muted)}}
\\def\\kolom@paperD{${h(t.ink.dark.paper)}}\\def\\kolom@inkD{${h(t.ink.dark.ink)}}%
\\def\\kolom@mutedD{${h(t.ink.dark.muted)}}\\def\\kolom@ruleD{${h(t.ink.dark.rule)}}
\\def\\kolom@defaultpalette{${t.defaults.palette}}\\def\\kolom@defaultpaper{${t.defaults.paper}}
\\endinput
`;

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'tokens.css'), css);
// committed next to the .sty files so TeX finds it without a build step
writeFileSync(join(here, '../kolom-tex/kolom-palette-colors.tex'), tex);
console.log(`kolom-tokens: ${Object.keys(t.palettes).length} palettes x ${Object.keys(t.papers).length} papers, contrast ok`);
