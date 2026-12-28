import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import matter from 'gray-matter';
import { chapterSchema, topicSchema, type Chapter, type Topic } from './schema';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const CHAPTERS_DIR = path.join(CONTENT_DIR, 'chapters');
const LABS_DIR = path.join(process.cwd(), 'labs');
const WORDS_PER_MINUTE = 170;

const countWords = (text: string) => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

async function readTopic(file: string): Promise<Topic> {
  const { data, content } = matter(await readFile(file, 'utf8'));
  const topic = topicSchema.parse(data, { error: () => `Помилка у frontmatter: ${file}` });
  return { ...topic, body: content.trim(), readingMinutes: Math.max(1, Math.round(countWords(content) / WORDS_PER_MINUTE)) };
}

async function readChapter(dir: string, number: number): Promise<Chapter> {
  const files = (await readdir(dir)).filter((name) => name.endsWith('.md') && name !== 'index.md').sort();
  const { data, content } = matter(await readFile(path.join(dir, 'index.md'), 'utf8'));
  const topics = await Promise.all(files.map((name) => readTopic(path.join(dir, name))));
  return { ...chapterSchema.parse(data), number, intro: content.trim(), topics };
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

export type GlossaryEntry = { term: string; definition: string; topic: Pick<Topic, 'slug' | 'title'> };

export async function getGlossary(): Promise<GlossaryEntry[]> {
  const isLatin = (text: string) => /^[a-z0-9]/i.test(text);
  return (await getBook())
    .flatMap((chapter) => chapter.topics)
    .flatMap(({ slug, title, terms }) => terms.map((entry) => ({ ...entry, topic: { slug, title } })))
    .sort((a, b) => Number(isLatin(b.term)) - Number(isLatin(a.term)) || a.term.localeCompare(b.term, 'uk'));
}

export const getFormulas = () => readFile(path.join(CONTENT_DIR, 'formulas.md'), 'utf8');

export const getLabCode = async (file: string) => (await readFile(path.join(LABS_DIR, path.basename(file)), 'utf8')).trimEnd();
