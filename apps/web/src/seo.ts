// sections that are still empty placeholders. they stay out of search results (noindex) and out of
// the sitemap until their collection has content: delete a section from this list when it does
// (topster: once content/topster/*.yaml holds real picks instead of the placeholders)
export const placeholderSections = ['portfolio', 'library', 'notes', 'slides', 'cheatsheets', 'topster'] as const;

// inner pages that get their own generated social card (src/pages/og); the home page keeps public/og.jpg
export const ogPages = ['portfolio', 'blog', 'library', 'notes', 'slides', 'cheatsheets', 'uses', 'topster'] as const;

// pages that are never indexed: dev fixtures
export const unlisted = ['typetest'] as const;

/** a site path (with or without a locale prefix) that should not be indexed */
export const isUnindexed = (path: string) =>
  [...placeholderSections, ...unlisted].some((s) => new RegExp(`^(/[a-z]{2})?/${s}/$`).test(path));

export const author = {
  name: 'Z. Nayaka Athadiansyah',
  alternateName: 'Nayaka',
  github: 'https://github.com/nayakazna',
  linkedin: 'https://www.linkedin.com/in/nayakazna',
  instagram: 'https://www.instagram.com/nayakazna',
  email: 'mail@nayaka.dev',
  // drop the file at apps/web/public/cv.pdf and the links to it appear; until then nothing offers it (build-info.ts)
  cv: '/cv.pdf',
  affiliation: { name: 'Institut Teknologi Bandung', url: 'https://www.itb.ac.id/' },
  knowsAbout: ['Computer vision', 'Robotics', 'Robot Operating System', 'Unmanned aerial vehicles', 'Software engineering'],
};
