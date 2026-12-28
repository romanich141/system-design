import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import matter from 'gray-matter';
import { parseChapter, parseTopic } from './parse';
import { frontmatterSchema, type Chapter, type Term, type Topic } from './schema';

export const CONTENT_DIR = path.join(process.cwd(), 'content');
const CHAPTERS_DIR = path.join(CONTENT_DIR, 'chapters');
const WORDS_PER_MINUTE = 170;

const countWords = (text: string) => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

/** `04-sharding.md` → `sharding`: число задає порядок, решта — адресу сторінки. */
const withoutOrder = (name: string) => name.replace(/^\d+-/, '').replace(/\.md$/, '');

/** Читає файл і додає його назву до будь-якої помилки, щоб було видно, що виправляти. */
async function readMarkdown<T>(file: string, parse: (content: string) => T) {
  try {
    // {} вимикає кеш gray-matter: інакше після помилки він повертає порожній frontmatter
    const { data, content } = matter(await readFile(file, 'utf8'), {});
    return { ...frontmatterSchema.parse(data), ...parse(content) };
  } catch (error) {
    throw new Error(`${path.relative(process.cwd(), file)}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

async function readTopic(file: string): Promise<Topic> {
  const topic = await readMarkdown(file, parseTopic);
  return { ...topic, slug: withoutOrder(path.basename(file)), readingMinutes: Math.max(1, Math.round(countWords(topic.body) / WORDS_PER_MINUTE)) };
}

async function readChapter(dir: string, number: number): Promise<Chapter> {
  const files = (await readdir(dir)).filter((name) => name.endsWith('.md') && name !== 'index.md').sort();
  const chapter = await readMarkdown(path.join(dir, 'index.md'), parseChapter);
  const topics = await Promise.all(files.map((name) => readTopic(path.join(dir, name))));
  return { ...chapter, id: withoutOrder(path.basename(dir)), number, topics };
}

/** Уся книга. Порядок розділів і тем задають числа на початку назв файлів. */
export const getBook = cache(async (): Promise<Chapter[]> => {
  const dirs = (await readdir(CHAPTERS_DIR, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  return Promise.all(dirs.map((name, index) => readChapter(path.join(CHAPTERS_DIR, name), index + 1)));
});

export async function getChapter(id: string) {
  const book = await getBook();
  const index = book.findIndex((chapter) => chapter.id === id);
  const chapter = book[index];
  return chapter && { chapter, previous: book[index - 1], next: book[index + 1] };
}

export async function getTopic(slug: string) {
  const pages = (await getBook()).flatMap((chapter) => chapter.topics.map((topic) => ({ chapter, topic })));
  const index = pages.findIndex(({ topic }) => topic.slug === slug);
  const page = pages[index];
  return page && { ...page, previous: pages[index - 1]?.topic, next: pages[index + 1]?.topic };
}

export type GlossaryEntry = Term & { topic: Pick<Topic, 'slug' | 'title'> };

export async function getGlossary(): Promise<GlossaryEntry[]> {
  const isLatin = (text: string) => /^[a-z0-9]/i.test(text);
  return (await getBook())
    .flatMap((chapter) => chapter.topics)
    .flatMap(({ slug, title, terms }) => terms.map((entry) => ({ ...entry, topic: { slug, title } })))
    .sort((a, b) => Number(isLatin(b.term)) - Number(isLatin(a.term)) || a.term.localeCompare(b.term, 'uk'));
}

/** Окрема сторінка (home, formulas, glossary). `{topics}` та інші лічильники підставляються самі. */
export async function getPage(name: 'home' | 'formulas' | 'glossary') {
  const book = await getBook();
  const topics = book.flatMap((chapter) => chapter.topics);
  const counts: Record<string, number> = {
    chapters: book.length,
    topics: topics.length,
    videos: new Set(topics.flatMap(({ videos }) => videos.map(({ url }) => url))).size,
    terms: topics.reduce((sum, { terms }) => sum + terms.length, 0),
  };
  const { data, content } = matter(await readFile(path.join(CONTENT_DIR, `${name}.md`), 'utf8'), {});
  const fill = (text: unknown) => String(text ?? '').replace(/\{(\w+)\}/g, (placeholder, key: string) => String(counts[key] ?? placeholder));
  return { title: fill(data.title), description: fill(data.description), body: fill(content).trim() };
}
