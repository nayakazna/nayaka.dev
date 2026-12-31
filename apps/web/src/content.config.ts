import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { locales } from './i18n/config';

// content lives at the repo root so Sveltia and tex2web can reach it
const root = '../../content';

// translations are sibling files in one folder (`index.en.mdx`, `index.id.mdx`; `about.id.mdx` for flat pages).
// the id is `<folder>/<lang>`, and the folder is what links the translations. `slug` overrides the folder as the URL slug
const localized = (base: string, pattern: string, { flat = false } = {}) =>
  glob({
    base,
    pattern,
    generateId: ({ entry, data }) => {
      const parts = entry.split('/');
      const [stem, lang] = parts.pop()!.split('.');
      if (!(locales as readonly string[]).includes(lang ?? '')) throw new Error(`${entry}: unknown language "${lang}" in the file name`);
      if (data['lang'] !== lang) throw new Error(`${entry}: front matter lang "${String(data['lang'])}" does not match the file name`);
      return [...parts, ...(flat ? [stem] : []), lang].join('/');
    },
  });

const common = z.object({
  title: z.string(),
  lang: z.enum(locales),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).optional(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  status: z.enum(['draft', 'published']).default('draft'),
  description: z.string().max(160).optional(),
});

const blog = defineCollection({
  loader: localized(`${root}/blog`, '*/index.*.mdx'),
  schema: ({ image }) =>
    common.extend({
      cover: image().optional(),
      series: z.string().optional(),
    }),
});

const projects = defineCollection({
  loader: localized(`${root}/projects`, '*/index.*.mdx'),
  schema: ({ image }) =>
    common.extend({
      kind: z.enum(['project', 'research', 'publication']),
      role: z.string(),
      stack: z.array(z.string()).default([]),
      links: z.object({ repo: z.url().optional(), demo: z.url().optional(), paper: z.url().optional() }).default({}),
      period: z.string(),
      featured: z.boolean().default(false),
      // in the hands of real users, not a class or competition build. `impact` is its one line of evidence: "5,000+ students"
      shipped: z.boolean().default(false),
      impact: z.string().optional(),
      cover: image().optional(),
      model: z.string().optional(),
    }),
});

// the landing's story, a chapter per folder (`content/story/01-.../index.en.mdx`). each chapter opens from the
// line before it: `invite` is that line, the summary a reader presses to read on
const story = defineCollection({
  loader: localized(`${root}/story`, '*/index.*.mdx'),
  schema: z.object({
    title: z.string(),
    lang: z.enum(locales),
    order: z.number().int(),
    invite: z.string(),
    status: z.enum(['draft', 'published']).default('draft'),
  }),
});

const subjects = defineCollection({
  loader: localized(`${root}/notes`, '*/subject.*.yaml'),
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
  loader: localized(`${root}/notes`, '*/*/note.*.yaml'),
  schema: common.extend({
    date: z.coerce.date().optional(),
    title: z.string().optional(), // falls back to \title
    subject: reference('subjects'),
    order: z.number().int(),
    prerequisites: z.array(z.string()).default([]),
    split: z.enum(['auto', 'none', 'chapter']).default('auto'),
    pdf: z.boolean().default(true),
  }),
});

const slides = defineCollection({
  loader: localized(`${root}/slides`, '*/meta.*.yaml'),
  schema: common.extend({ event: z.string(), venue: z.string().optional() }),
});

const cheatsheets = defineCollection({
  loader: localized(`${root}/cheatsheets`, '*/meta.*.yaml'),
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
  loader: localized(`${root}/pages`, '*.*.mdx', { flat: true }),
  schema: common,
});

export const collections = { blog, projects, story, subjects, notes, slides, cheatsheets, music, topster, pages };
