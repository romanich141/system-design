import { z } from 'zod';

const questionSchema = z.object({ question: z.string(), answer: z.string() });

export const topicSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  titleEn: z.string(),
  videos: z.array(
    z.object({ id: z.string().length(11), title: z.string(), channel: z.string(), duration: z.string(), note: z.string() }),
  ),
  articles: z.array(z.object({ title: z.string(), url: z.url() })),
  terms: z.array(z.object({ term: z.string(), definition: z.string() })),
  exercises: z.array(questionSchema),
});

export const labSchema = z.object({
  title: z.string(),
  file: z.string().endsWith('.mjs'),
  goal: z.string(),
  output: z.string(),
  explanation: z.string(),
  experiments: z.array(z.string()),
});

export const chapterSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  titleEn: z.string(),
  quiz: z.array(questionSchema),
  lab: labSchema,
});

export type Question = z.infer<typeof questionSchema>;
export type Lab = z.infer<typeof labSchema>;
export type Topic = z.infer<typeof topicSchema> & { body: string; readingMinutes: number };
export type Chapter = z.infer<typeof chapterSchema> & { number: number; intro: string; topics: Topic[] };
