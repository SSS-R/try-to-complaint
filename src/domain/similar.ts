// Which existing titles share enough words with the one being typed. Works for Bangla and English.
const COMMON = new Set("the and for are was not with that this from have has our very too can you all but out there after before when where why how what".split(" "));

const words = (s: string) => [...new Set((s.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).filter((w) => w.length > 2 && !COMMON.has(w)))];
// "lift" and "lifts" count as the same word.
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));

export function rankSimilar<T extends { title: string }>(typed: string, posts: T[]) {
  const mine = words(typed);
  if (mine.length < 2) return [];
  return posts
    .map((post) => {
      const theirs = words(post.title);
      return { post, hits: mine.filter((w) => theirs.some((t) => same(w, t))).length };
    })
    .filter((r) => r.hits >= 2)
    .sort((a, b) => b.hits - a.hits)
    .map((r) => r.post);
}
