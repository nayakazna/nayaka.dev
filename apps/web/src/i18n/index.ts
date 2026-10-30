import en from './en.ts';
import id from './id.ts';
import { defaultLocale, fallbackChain, locales, type Locale } from './config.ts';

export type UIKey = keyof typeof en;
export type Dictionary = Partial<Record<UIKey, string>>;

const dictionaries: Record<Locale, Dictionary> = { en, id };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

export function useTranslations(locale: Locale) {
  return (key: UIKey): string => {
    for (const l of fallbackChain[locale]) {
      const s = dictionaries[l][key];
      if (s !== undefined) return s;
    }
    return key;
  };
}

/** `/notes/` in `id` -> `/id/notes/`; the default locale has no prefix. */
export function localizePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return locale === defaultLocale ? clean : `/${locale}${clean}`;
}

/** strip a locale prefix: `/id/notes/` -> `/notes/` */
export function unlocalizePath(path: string): string {
  const [, first, ...rest] = path.split('/');
  return isLocale(first) && first !== defaultLocale ? `/${rest.join('/')}` : path;
}

/** getStaticPaths helper for `[...lang]` routes: undefined = default locale at the root */
export function localeParams() {
  return locales.map((l) => ({ params: { lang: l === defaultLocale ? undefined : l } }));
}

export function localeFromParam(param: string | undefined): Locale {
  return isLocale(param) ? param : defaultLocale;
}

export { defaultLocale, locales, type Locale };
