import type { Locale } from '../i18n';
import type { UIKey } from '../i18n';

export interface UsesItem {
  name: string;
  url?: string;
  note: Record<Locale, string>;
}

export interface UsesGroup {
  key: UIKey;
  icon: 'system' | 'terminal' | 'web' | 'ai';
  items: UsesItem[];
}

// edit freely: this is the whole content of /uses/. add an editor, keyboard or laptop here
export const uses: UsesGroup[] = [
  {
    key: 'uses.system',
    icon: 'system',
    items: [
      {
        name: 'Debian 13 (trixie)',
        url: 'https://www.debian.org/',
        note: { en: 'Stable on the desktop, with the 6.12 LTS kernel.', id: 'Stabil di desktop, dengan kernel LTS 6.12.' },
      },
    ],
  },
  {
    key: 'uses.terminal',
    icon: 'terminal',
    items: [
      {
        name: 'zsh',
        url: 'https://www.zsh.org/',
        note: { en: 'The shell I live in.', id: 'Shell tempat saya sehari-hari.' },
      },
      {
        name: 'zoxide',
        url: 'https://github.com/ajeetdsouza/zoxide',
        note: { en: 'A smarter cd that learns where I go.', id: 'cd yang lebih pintar, belajar dari folder yang sering saya tuju.' },
      },
    ],
  },
  {
    key: 'uses.web',
    icon: 'web',
    items: [
      {
        name: 'Astro',
        url: 'https://astro.build/',
        note: { en: 'This site, with almost no client JavaScript.', id: 'Situs ini, hampir tanpa JavaScript di sisi klien.' },
      },
      {
        name: 'Svelte',
        url: 'https://svelte.dev/',
        note: { en: 'For the few interactive islands.', id: 'Untuk beberapa komponen interaktif.' },
      },
      {
        name: 'pnpm',
        url: 'https://pnpm.io/',
        note: { en: 'Workspace and package manager.', id: 'Manajer workspace dan paket.' },
      },
    ],
  },
  {
    key: 'uses.ai',
    icon: 'ai',
    items: [
      {
        name: 'Claude Code',
        url: 'https://claude.com/claude-code',
        note: { en: 'A pair programmer in the terminal.', id: 'Teman pemrograman di terminal.' },
      },
    ],
  },
];
