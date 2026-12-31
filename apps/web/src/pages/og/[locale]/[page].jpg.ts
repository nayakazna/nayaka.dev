// one social card per inner page and locale, with the page's title and lede (src/og-card.ts)
import type { APIRoute, GetStaticPaths } from 'astro';
import { locales, useTranslations, type Locale, type UIKey } from '../../../i18n';
import { ogPages } from '../../../seo';
import { ogCard } from '../../../og-card';

const copy: Record<(typeof ogPages)[number], { title: UIKey; lede: UIKey }> = {
  portfolio: { title: 'nav.portfolio', lede: 'portfolio.lede' },
  blog: { title: 'nav.blog', lede: 'blog.lede' },
  library: { title: 'nav.library', lede: 'library.lede' },
  notes: { title: 'nav.notes', lede: 'notes.lede' },
  slides: { title: 'nav.slides', lede: 'slides.lede' },
  cheatsheets: { title: 'nav.cheatsheets', lede: 'cheatsheets.lede' },
  uses: { title: 'uses.title', lede: 'uses.lede' },
  topster: { title: 'nav.topster', lede: 'topster.lede' },
};

export const getStaticPaths = (() =>
  locales.flatMap((locale) => ogPages.map((page) => ({ params: { locale, page } })))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const t = useTranslations(params.locale as Locale);
  const { title, lede } = copy[params.page as keyof typeof copy];
  return ogCard({ kicker: `${t('site.name')} · nayaka.dev`, title: t(title), lede: t(lede) });
};
