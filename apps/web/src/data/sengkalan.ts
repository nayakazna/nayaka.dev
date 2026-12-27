// the copyright year as a surya sengkala: the word chronogram Javanese inscriptions and manuscripts are dated
// with, surya because the year is a solar (Gregorian) one. each word stands for a digit and the words are read
// from the back, so the first word is the ones. the digits are the tembung watak of the Javanese Wikipedia's
// Sengkalan article (and Hadisoeprapta, Keterangan Candrasengkala, 1980). the footer shows the newest year
// with an entry here, or the build's year, whichever is later; a year with no entry shows as a plain number
import type { Locale } from '../i18n';

type Text = Record<Locale, string>;
type Word = { word: string; digit: number } & Text;
export type Sengkalan = {
  words: Word[];
  /** the phrase in plain words */
  reads: Text;
  /** why this phrase, for this site */
  about: Text;
};

export const sengkalan: Record<number, Sengkalan> = {
  2027: {
    words: [
      { word: 'Sabda', digit: 7, en: 'word', id: 'kata' },
      { word: 'Miyat', digit: 2, en: 'to see', id: 'melihat' },
      { word: 'Nir', digit: 0, en: 'without', id: 'tanpa' },
      { word: 'Netra', digit: 2, en: 'eye', id: 'mata' },
    ],
    reads: { en: 'the word sees without eyes', id: 'kata melihat tanpa mata' },
    about: {
      en: 'A nod to what I build: AI models that learn to see through words and code, with no eyes of their own.',
      id: 'Anggukan pada yang saya bangun: model AI yang belajar melihat lewat kata dan kode, tanpa mata sendiri.',
    },
  },
};

// a chronogram that doesn't spell its own year fails the build rather than the footer
for (const [year, { words }] of Object.entries(sengkalan)) {
  const read = words.map((w) => w.digit).reverse().join('');
  if (Number(read) !== Number(year)) throw new Error(`sengkalan for ${year} reads ${read}`);
}

/** the year the imprint carries: this build's, or a later one already written as a sengkalan */
export const imprintYear = Math.max(new Date().getFullYear(), ...Object.keys(sengkalan).map(Number));
