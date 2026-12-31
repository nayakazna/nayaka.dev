// one feed per interface locale (/rss.xml, /id/rss.xml): the blog, one entry per translation group,
// in this locale's version where there is one, as the blog index lists them
import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { localeFromParam, localeParams, localizePath, useTranslations } from '../../i18n';
import { localeTags } from '../../i18n/config';
import { entrySlug, localizedEntries } from '../../i18n/content';

export const getStaticPaths = localeParams;

export const GET: APIRoute = async ({ params, site }) => {
  const locale = localeFromParam(params.lang);
  const t = useTranslations(locale);
  const posts = localizedEntries(await getCollection('blog', (p) => p.data.status === 'published'), locale);
  return rss({
    title: `${t('nav.blog')} · ${t('site.name')}`,
    description: t('blog.lede'),
    site: site!,
    customData: `<language>${localeTags[locale]}</language>`,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.date,
      link: localizePath(locale, `/blog/${entrySlug(p)}/`),
      categories: p.data.tags,
    })),
  });
};
