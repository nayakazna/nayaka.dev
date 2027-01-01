// the Pustaka shelves: the field tree (content/taxonomy.yaml) with each note placed on its home shelf and
// cross-listed on the shelves named in its `also`
import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n';
import { entrySlug, localizedEntries } from '../i18n/content';

export type Note = CollectionEntry<'notes'>;
export type Field = CollectionEntry<'fields'>;

/** a note as it stands on one shelf: `from` is the home field when it is a cross-listing */
export type Listing = { note: Note; title: string; from?: Field };
export type Shelf = { field: Field; listings: Listing[]; children: Shelf[] };

const parentOf = (id: string) => (id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : undefined);

export const publishedNotes = async (locale: Locale) =>
  localizedEntries(await getCollection('notes', (n) => n.data.status === 'published'), locale);

export const noteSlug = (n: Note) => entrySlug(n);

/** the field and its ancestors, root first: the breadcrumb */
export const fieldPath = (fields: Field[], id: string): Field[] => {
  const byId = new Map(fields.map((f) => [f.id, f]));
  const path: Field[] = [];
  for (let at: string | undefined = id; at; at = parentOf(at)) {
    const f = byId.get(at);
    if (!f) throw new Error(`unknown field "${at}" (content/taxonomy.yaml)`);
    path.unshift(f);
  }
  return path;
};

/** the whole tree, with empty branches pruned so a shelf never shows a bare heading */
export const shelves = async (locale: Locale): Promise<Shelf[]> => {
  const fields = await getCollection('fields');
  const notes = await publishedNotes(locale);
  const byId = new Map(fields.map((f) => [f.id, f]));
  const listings = new Map<string, Listing[]>();
  const place = (id: string, l: Listing) => {
    if (!byId.has(id)) throw new Error(`unknown field "${id}" in ${l.note.id}`);
    listings.set(id, [...(listings.get(id) ?? []), l]);
  };
  for (const note of notes) {
    place(note.data.field.id, { note, title: note.data.title });
    // the label names the home field at the top of the tree: "dari Matematika", not "dari Kalkulus"
    const home = byId.get(note.data.field.id.split('/')[0]!);
    for (const a of note.data.also) place(a.field.id, { note, title: a.title ?? note.data.title, from: home });
  }

  const build = (parent: string | undefined): Shelf[] =>
    fields
      .filter((f) => parentOf(f.id) === parent)
      .sort((a, b) => a.data.order - b.data.order)
      .map((field) => ({
        field,
        listings: (listings.get(field.id) ?? []).sort((a, b) => a.title.localeCompare(b.title, locale)),
        children: build(field.id),
      }))
      .filter((s) => s.listings.length > 0 || s.children.length > 0);
  return build(undefined);
};

/** a note's neighbours in its series, if it has one */
export const seriesNeighbours = (notes: Note[], note: Note) => {
  const s = note.data.series;
  if (!s) return {};
  const run = notes.filter((n) => n.data.series?.id === s.id).sort((a, b) => a.data.series!.order - b.data.series!.order);
  const i = run.findIndex((n) => n.id === note.id);
  return { prev: run[i - 1], next: run[i + 1], run };
};
