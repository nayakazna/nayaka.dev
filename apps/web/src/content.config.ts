import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { locales } from './i18n/config';
import { fieldIcons } from './data/field-icons';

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

// the Pustaka shelves: a tree of fields (content/taxonomy.yaml), the parent read off the id path
const fields = defineCollection({
  loader: file(`${root}/taxonomy.yaml`),
  schema: z.object({
    order: z.number().int(),
    icon: z.enum(fieldIcons),
    name: z.object(Object.fromEntries(locales.map((l) => [l, z.string()])) as Record<(typeof locales)[number], z.ZodString>),
  }),
});

// an optional ordered reading path through notes from any field (prev/next, one course)
const series = defineCollection({
  loader: localized(`${root}/series`, '*.*.yaml', { flat: true }),
  schema: z.object({
    title: z.string(),
    lang: z.enum(locales),
    description: z.string().max(160).optional(),
  }),
});

// a note sits on one shelf (`field`, its breadcrumb) and may be cross-listed on others (`also`), optionally
// under a title that says where it comes from. URLs stay flat (/notes/<slug>/) so moving a note between
// shelves breaks no links. MDX for now; tex2web notes join this collection later
const notes = defineCollection({
  loader: localized(`${root}/notes`, '*/index.*.mdx'),
  schema: common.extend({
    field: reference('fields'),
    also: z.array(z.object({ field: reference('fields'), title: z.string().optional() })).default([]),
    series: z.object({ id: z.string(), order: z.number().int() }).optional(),
    prerequisites: z.array(z.string()).default([]), // note slugs
    // a word from the author before the note begins: where it came from, how it was made (markdown-free text)
    preface: z.string().optional(),
    // full: a long measure with the sidenotes in the margin; margin: the same, shorter measure; endnotes: no
    // margin, each note opens in place and is listed at its section's end (NoteView.astro)
    layout: z.enum(['margin', 'full', 'endnotes']).default('full'),
  }),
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

export const collections = { blog, projects, story, fields, series, notes, music, topster, pages };
