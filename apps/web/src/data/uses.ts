import type { UIKey } from '../i18n';
import type { UsesGlyph } from './glyphs';

export interface UsesItem {
  name: string;
  url?: string;
  /** a short line under the name on /uses/ (English on both locales) */
  note?: string;
  /** slug of a brand icon in public/icons/tech (from techicons.dev) */
  icon?: string;
  /** drawn glyph for a tool without a brand icon */
  glyph?: UsesGlyph;
}

export interface UsesGroup {
  key: UIKey;
  icon: UsesGlyph;
  items: UsesItem[];
}

// edit freely: this is the whole content of /uses/ and of the list on the landing page
export const uses: UsesGroup[] = [
  {
    key: 'uses.hardware',
    icon: 'laptop',
    items: [{ name: 'ThinkPad T14 Gen 2', icon: 'thinkpad', note: 'The laptop everything here runs on.' }],
  },
  {
    key: 'uses.system',
    icon: 'monitor',
    items: [
      { name: 'Debian 13 (trixie)', url: 'https://www.debian.org/', icon: 'debian', note: 'Stable on the desktop, with the 6.12 LTS kernel.' },
    ],
  },
  {
    key: 'uses.terminal',
    icon: 'terminal',
    items: [
      { name: 'zsh', url: 'https://www.zsh.org/', icon: 'zsh', note: 'The shell I live in.' },
      { name: 'zoxide', url: 'https://github.com/ajeetdsouza/zoxide', icon: 'zoxide', note: 'A smarter cd that learns where I go.' },
    ],
  },
  {
    key: 'uses.editor',
    icon: 'code',
    items: [
      { name: 'VSCodium', url: 'https://vscodium.com/', icon: 'vscodium', note: 'VS Code without the telemetry.' },
      { name: 'Gruvbox Dark Hard', url: 'https://github.com/morhetz/gruvbox', glyph: 'palette', note: 'The theme, in the editor and the terminal.' },
      { name: 'Fira Code', url: 'https://github.com/tonsky/FiraCode', glyph: 'type', note: 'The font, with its ligatures.' },
    ],
  },
  {
    key: 'uses.apps',
    icon: 'grid',
    items: [
      { name: 'Vivaldi', url: 'https://vivaldi.com/', icon: 'vivaldi', note: 'The browser.' },
      { name: 'YouTube Music', url: 'https://music.youtube.com/', icon: 'youtubemusic', note: 'For streaming.' },
      { name: 'Strawberry', url: 'https://www.strawberrymusicplayer.org/', icon: 'strawberry.png', note: 'For the music I keep locally.' },
    ],
  },
  {
    key: 'uses.creative',
    icon: 'palette',
    items: [
      { name: 'Figma', url: 'https://www.figma.com/', icon: 'figma', note: 'Interface design.' },
      { name: 'Inkscape', url: 'https://inkscape.org/', icon: 'inkscape', note: 'Vector graphics.' },
      { name: 'Blender', url: 'https://www.blender.org/', icon: 'blender', note: '3D.' },
    ],
  },
  {
    key: 'uses.languages',
    icon: 'braces',
    items: [
      { name: 'Python', url: 'https://www.python.org/', icon: 'python' },
      { name: 'TypeScript', url: 'https://www.typescriptlang.org/', icon: 'typescript' },
      { name: 'Go', url: 'https://go.dev/', icon: 'go' },
      { name: 'C++', url: 'https://isocpp.org/', icon: 'cplusplus' },
      { name: 'MATLAB', url: 'https://www.mathworks.com/products/matlab.html', icon: 'matlab' },
      { name: 'LaTeX', url: 'https://www.latex-project.org/', icon: 'latex', note: 'For notes, slides and papers.' },
    ],
  },
  {
    key: 'uses.web',
    icon: 'globe',
    items: [
      { name: 'Astro', url: 'https://astro.build/', icon: 'astro', note: 'This site, with almost no client JavaScript.' },
      { name: 'Svelte', url: 'https://svelte.dev/', icon: 'svelte', note: 'For the few interactive islands.' },
      { name: 'Next.js', url: 'https://nextjs.org/', icon: 'nextjs', note: 'The T3 Stack, as in Anmategra.' },
      { name: 'React', url: 'https://react.dev/', icon: 'react' },
      { name: 'tRPC', url: 'https://trpc.io/', icon: 'trpc', note: 'Typed APIs between server and client.' },
      { name: 'Tailwind CSS', url: 'https://tailwindcss.com/', icon: 'tailwindcss' },
      { name: 'Drizzle ORM', url: 'https://orm.drizzle.team/', icon: 'drizzle' },
      { name: 'PostgreSQL', url: 'https://www.postgresql.org/', icon: 'postgresql' },
      { name: 'Docker', url: 'https://www.docker.com/', icon: 'docker' },
      { name: 'Dokploy', url: 'https://dokploy.com/', icon: 'dokploy', note: 'Self-hosted deploys.' },
      { name: 'pnpm', url: 'https://pnpm.io/', icon: 'pnpm', note: 'Workspace and package manager.' },
    ],
  },
  {
    key: 'uses.ai',
    icon: 'sparkle',
    items: [
      { name: 'PyTorch', url: 'https://pytorch.org/', icon: 'pytorch', note: 'Training models.' },
      { name: 'Ultralytics YOLO', url: 'https://www.ultralytics.com/', icon: 'ultralytics', note: 'Object detection.' },
      { name: 'OpenCV', url: 'https://opencv.org/', icon: 'opencv', note: 'Image processing.' },
      { name: 'NumPy', url: 'https://numpy.org/', icon: 'numpy' },
      { name: 'Jupyter', url: 'https://jupyter.org/', icon: 'jupyter', note: 'Notebooks.' },
      { name: 'Claude Code', url: 'https://claude.com/claude-code', icon: 'claude', note: 'A pair programmer in the terminal.' },
    ],
  },
];

// uses <-> portfolio: a project lists the tools it was made with in its `stack`, by the names above
// (any case, e.g. `stack: [Astro, Svelte, PostgreSQL]`). a name that matches links the project's line to
// the tool on /uses/, and the tool on /uses/ lists the project under "Used in". names that match
// nothing (a tool that isn't listed here) still show, unlinked
const byName = new Map(uses.flatMap((g) => g.items).map((i) => [i.name.toLowerCase(), i]));

/** the uses entry a project's stack name refers to, if it is listed */
export const findUse = (name: string) => byName.get(name.trim().toLowerCase());

/** the tool's anchor on /uses/: `#use-` and its name as a slug (C++ -> cpp, Next.js -> next-js) */
export const useSlug = (item: UsesItem) =>
  `use-${item.name.toLowerCase().replaceAll('+', 'p').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
