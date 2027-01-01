// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import svelte from '@astrojs/svelte';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defaultLocale, locales } from './src/i18n/config.ts';
import { isUnindexed } from './src/seo.ts';
import remarkMath from 'remark-math';
import rehypeTemml from './src/plugins/rehype-temml.mjs';

export default defineConfig({
  site: 'https://nayaka.dev',
  trailingSlash: 'always',
  // the library was once split into kinds; notes live at /notes/<slug>/ and their index is the library
  redirects: { '/notes/': '/library/', '/id/notes/': '/id/library/' },
  // $…$ and $$…$$ in MDX become native MathML at build time (spec D6)
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [
      [
        rehypeTemml,
        {
          macros: {
            '\\R': '\\mathbb{R}',
            '\\Z': '\\mathbb{Z}',
            '\\Q': '\\mathbb{Q}',
            '\\C': '\\mathbb{C}',
            '\\B': '\\mathbb{B}',
          },
        },
      ],
    ],
  },
  integrations: [
    svelte(),
    mdx(),
    // hreflang alternates in the sitemap too; placeholders and fixtures left out (src/seo.ts)
    sitemap({
      i18n: { defaultLocale, locales: Object.fromEntries(locales.map((l) => [l, l])) },
      filter: (page) => !isUnindexed(new URL(page).pathname),
    }),
  ],
  i18n: {
    locales: [...locales],
    defaultLocale,
    routing: { prefixDefaultLocale: false },
  },
  // hover/viewport prefetch; upgraded to speculation-rules prerender where supported
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  experimental: { clientPrerender: true },
  // the whole stylesheet is a few KB: inlining it removes the only render-blocking request
  build: { inlineStylesheets: 'always' },
  fonts: [
    {
      // body and interface. by Tokotype, Jakarta
      provider: fontProviders.fontsource(),
      name: 'Plus Jakarta Sans',
      cssVariable: '--font-sans',
      weights: [400, 600],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Arial', 'sans-serif'],
    },
    {
      // display: headings, entry titles, the ribbon and the plates. by Huerta Tipográfica; its optical sizes
      // and sturdy serifs hold up from the plates' small engraving to a title
      provider: fontProviders.fontsource(),
      name: 'Piazzolla',
      cssVariable: '--font-serif',
      weights: ['100 900'],
      styles: ['normal', 'italic'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['Georgia', 'serif'],
    },
    {
      // the reading text of notes and posts (global.css .prose). by Kiwari Kolektiv, named after the Kakawin
      // Sutasoma; bundled locally via @fontsource-variable/sutasoma so builds never drop it on a remote fetch miss
      provider: fontProviders.local(),
      name: 'Sutasoma',
      cssVariable: '--font-text',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '200 800',
            style: 'normal',
            src: ['./node_modules/@fontsource-variable/sutasoma/files/sutasoma-latin-full-normal.woff2'],
          },
        ],
      },
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Libertinus Mono',
      cssVariable: '--font-mono',
      weights: [400],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['monospace'],
    },
    {
      // math in the notes and posts: a large x-height that holds up small and in dark mode, and the fullest set
      // of symbols and stretching brackets. set to the body's x-height in global.css. only fetched where a page
      // draws math, since nothing preloads it
      provider: fontProviders.fontsource(),
      name: 'STIX Two Math',
      cssVariable: '--font-math',
      weights: [400],
      styles: ['normal'],
      subsets: ['math'],
      fallbacks: ['math'],
    },
    {
      // Aksara Jawa: only downloaded on pages that contain U+A980–A9DF
      provider: fontProviders.fontsource(),
      name: 'Noto Sans Javanese',
      cssVariable: '--font-javanese',
      weights: [400, 700],
      styles: ['normal'],
      subsets: ['javanese'],
      unicodeRange: ['U+A980-A9DF'],
      fallbacks: [],
    },
  ],
});
