import type { Chapter } from './schema';

/** Полегшений зміст: лише те, що потрібно клієнтським компонентам. */
export type TocTopic = { slug: string; title: string; titleEn: string };
export type TocChapter = { id: string; title: string; topics: TocTopic[] };

export const toToc = (book: Chapter[]): TocChapter[] =>
  book.map(({ id, title, topics }) => ({
    id,
    title,
    topics: topics.map(({ slug, title: topicTitle, titleEn }) => ({ slug, title: topicTitle, titleEn })),
  }));
