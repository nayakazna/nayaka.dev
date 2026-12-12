// interface locales: the chrome (navigation, labels) exists in these
export const locales = ['en', 'id'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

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
