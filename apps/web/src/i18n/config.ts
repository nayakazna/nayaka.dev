// interface locales: the chrome (navigation, labels) exists in these
export const locales = ['en', 'id'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

// languages content can be written in. Javanese has no interface of its own: a Javanese post
// lives under the English or Indonesian chrome and is marked by its lang and a tag
export const contentLangs = ['en', 'id', 'jv'] as const;
export type ContentLang = (typeof contentLangs)[number];

// a missing UI string falls back along this chain
export const fallbackChain: Record<Locale, Locale[]> = {
  en: ['en'],
  id: ['id', 'en'],
};

export const localeNames: Record<Locale, string> = {
  en: 'English',
  id: 'Bahasa Indonesia',
};

// BCP 47 tags for <html lang> and Intl
export const localeTags: Record<Locale, string> = { en: 'en', id: 'id' };
