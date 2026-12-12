import { fallbackChain, type Locale } from './config.ts';

// content ids are `<folder>/<lang>` (see content.config.ts): the folder is what ties translations together
type Entry = { id: string; data: { lang: string; date?: Date | undefined; slug?: string | undefined } };

export const entryKey = (id: string) => id.slice(0, id.lastIndexOf('/'));

// the URL slug: an explicit `slug` in the front matter, else the folder name
export const entrySlug = (e: Entry) => e.data.slug ?? entryKey(e.id).split('/').pop()!;

// one entry per translation group: this locale's version, else along the fallback chain, else whatever exists
export const localizedEntries = <T extends Entry>(entries: T[], locale: Locale) => {
  const groups = new Map<string, T[]>();
  for (const e of entries) groups.set(entryKey(e.id), [...(groups.get(entryKey(e.id)) ?? []), e]);
  return [...groups.values()]
    .map((g) => fallbackChain[locale].map((l) => g.find((e) => e.data.lang === l)).find(Boolean) ?? g[0]!)
    .sort((a, b) => (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0));
};
