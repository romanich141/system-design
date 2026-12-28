import type { Chapter } from './schema';

export type SearchEntry = { slug: string; title: string; titleEn: string; chapter: string; text: string };

const MAX_RESULTS = 12;

const plainText = (markdown: string) =>
  markdown
    .replace(/```.*?```/gs, ' ')
    .replace(/\]\([^)]*\)/g, ' ')
    .replace(/[*`#|[\]>]/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();

export const buildSearchIndex = (book: Chapter[]): SearchEntry[] =>
  book.flatMap((chapter) =>
    chapter.topics.map(({ slug, title, titleEn, terms, body }) => ({
      slug,
      title,
      titleEn,
      chapter: chapter.title,
      text: `${terms.map(({ term }) => term.toLowerCase()).join(' ')} ${plainText(body)}`,
    })),
  );

/** Збіг у назві важливіший за збіг у тексті. */
export function searchTopics(index: SearchEntry[], query: string): SearchEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const inTitle = (entry: SearchEntry) => `${entry.title} ${entry.titleEn}`.toLowerCase().includes(needle);
  const byTitle = index.filter(inTitle);
  const byText = index.filter((entry) => !inTitle(entry) && entry.text.includes(needle));
  return [...byTitle, ...byText].slice(0, MAX_RESULTS);
}
