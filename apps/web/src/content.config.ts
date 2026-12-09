import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentLangs, locales } from './i18n/config';

// content lives at the repo root so Sveltia and tex2web can reach it
const root = '../../content';

const common = z.object({
  title: z.string(),
  lang: z.enum(contentLangs),
  translationKey: z.string().optional(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['draft', 'published']).default('draft'),
  description: z.string().max(160).optional(),
});

const blog = defineCollection({
  loader: glob({ base: `${root}/blog`, pattern: '*/index.mdx', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    common.extend({
      cover: image().optional(),
      series: z.string().optional(),
    }),
});

const projects = defineCollection({
  loader: glob({ base: `${root}/projects`, pattern: '*/index.mdx', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: ({ image }) =>
    common.extend({
      kind: z.enum(['project', 'research', 'publication']),
      role: z.string(),
      stack: z.array(z.string()).default([]),
      links: z.object({ repo: z.url().optional(), demo: z.url().optional(), paper: z.url().optional() }).default({}),
      period: z.string(),
      featured: z.boolean().default(false),
      cover: image().optional(),
      model: z.string().optional(),
    }),
});

const subjects = defineCollection({
  loader: glob({ base: `${root}/notes`, pattern: '*/subject.yaml', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: z.object({
    title: z.string(),
    lang: z.enum(locales),
    order: z.number().int(),
    level: z.enum(['shs', 'university']),
    ornament: z.string().optional(),
    description: z.string().max(160).optional(),
  }),
});

// metadata only; the LaTeX bodies go through tex2web (Phase 1) into .generated/
const notes = defineCollection({
  loader: glob({
    base: `${root}/notes`,
    pattern: '*/*/note.yaml',
    generateId: ({ entry }) => entry.split('/').slice(0, 2).join('/'),
  }),
  schema: common.extend({
    date: z.coerce.date().optional(),
    title: z.string().optional(), // falls back to \title
    subject: reference('subjects'),
    slug: z.string(),
    order: z.number().int(),
    prerequisites: z.array(z.string()).default([]),
    split: z.enum(['auto', 'none', 'chapter']).default('auto'),
    pdf: z.boolean().default(true),
  }),
});

const slides = defineCollection({
  loader: glob({ base: `${root}/slides`, pattern: '*/meta.yaml', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: common.extend({ event: z.string(), venue: z.string().optional() }),
});

const cheatsheets = defineCollection({
  loader: glob({ base: `${root}/cheatsheets`, pattern: '*/meta.yaml', generateId: ({ entry }) => entry.split('/')[0] }),
  schema: common.extend({ course: z.string() }),
});

// the landing page's music shelf
const music = defineCollection({
  loader: glob({ base: `${root}/music`, pattern: '*.yaml' }),
  schema: ({ image }) =>
    z.object({
      kind: z.enum(['record', 'playlist', 'composition', 'log']),
      title: z.string(),
      artist: z.string().optional(),
      cover: image().optional(),
      links: z
        .object({ bandcamp: z.url().optional(), spotify: z.url().optional(), youtube: z.url().optional() })
        .default({}),
      audio: z.string().optional(),
      note: z.string().optional(),
      lang: z.enum(locales).default('en'),
      date: z.coerce.date(),
    }),
});

// the topster: a grid of favourites per medium, with a one-line take on each
const topster = defineCollection({
  loader: glob({ base: `${root}/topster`, pattern: '*.yaml' }),
  schema: ({ image }) =>
    z.object({
      order: z.number().int(),
      items: z.array(
        z.object({
          title: z.string(),
          creator: z.string().optional(),
          year: z.number().int().optional(),
          cover: image().optional(),
          take: z.object({ en: z.string(), id: z.string().optional() }).optional(),
        }),
      ),
    }),
});

const pages = defineCollection({
  loader: glob({ base: `${root}/pages`, pattern: '*.mdx' }),
  schema: common,
});

export const collections = { blog, projects, subjects, notes, slides, cheatsheets, music, topster, pages };
