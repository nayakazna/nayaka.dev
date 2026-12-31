// a social card per blog post and locale: the post's title and description (src/og-card.ts)
import type { APIRoute } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { locales, useTranslations, type Locale } from '../../../../i18n';
import { entrySlug, localizedEntries } from '../../../../i18n/content';
import { ogCard } from '../../../../og-card';

export async function getStaticPaths() {
  const posts = await getCollection('blog', (p) => p.data.status === 'published');
  return locales.flatMap((locale) => localizedEntries(posts, locale).map((entry) => ({ params: { locale, slug: entrySlug(entry) }, props: { entry } })));
}

export const GET: APIRoute = async ({ params, props }) => {
  const t = useTranslations(params.locale as Locale);
  const { title, description } = (props.entry as CollectionEntry<'blog'>).data;
  return ogCard({ kicker: `${t('nav.blog')} · nayaka.dev`, title, lede: description });
};
