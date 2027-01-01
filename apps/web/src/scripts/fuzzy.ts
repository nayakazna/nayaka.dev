// forgiving search for the Pustaka catalog: accents and case folded, every query word must land somewhere in
// the text, and a word lands if it is a substring, or within a typo or two of a word (or the start of one)

export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// optimal string alignment distance: edits, with a swap of two neighbours counted as one ("kalkuuls")
const distance = (a: string, b: string, cap: number) => {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2]! + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > cap) return cap + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length]!;
};

// how many typos a query word may carry: none while it is short, so "ge" doesn't match everything
const slack = (q: string) => (q.length >= 8 ? 2 : q.length >= 4 ? 1 : 0);

/** a matcher for one query, reused across every row */
export const fuzzy = (query: string) => {
  const terms = words(query);
  return (text: string) => {
    if (terms.length === 0) return true;
    const folded = fold(text);
    const pool = words(text);
    return terms.every((q) => {
      if (folded.includes(q)) return true;
      const k = slack(q);
      if (k === 0) return false;
      // a whole word, or the word's start at the query's length (so "turun" finds "turunan" even misspelt)
      return pool.some((w) => distance(q, w, k) <= k || (w.length > q.length && distance(q, w.slice(0, q.length), k) <= k));
    });
  };
};
