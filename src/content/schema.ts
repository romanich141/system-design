import { z } from 'zod';

export const frontmatterSchema = z.object({ title: z.string().min(1), titleEn: z.string().min(1) });

export type Question = { question: string; answer: string };
export type Term = { term: string; definition: string };
export type Video = { url: string; title: string; details: string; note?: string };
export type Article = { url: string; title: string };
export type Lab = { title: string; body: string };

export type Topic = z.infer<typeof frontmatterSchema> & {
  slug: string;
  body: string;
  readingMinutes: number;
  terms: Term[];
  exercises: Question[];
  videos: Video[];
  articles: Article[];
};

export type Chapter = z.infer<typeof frontmatterSchema> & {
  id: string;
  number: number;
  intro: string;
  lab?: Lab;
  quiz: Question[];
  topics: Topic[];
};
