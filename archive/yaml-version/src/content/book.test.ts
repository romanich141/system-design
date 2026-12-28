import { access } from 'node:fs/promises';
import { getBook, getGlossary } from './book';
import { parseFlow, parseSequence } from './diagram';
import { buildSearchIndex, searchTopics } from './search';

const book = await getBook();
const topics = book.flatMap((chapter) => chapter.topics);

describe('зміст книги', () => {
  it('має 19 розділів і 126 тем без повторів адрес', () => {
    expect(book).toHaveLength(19);
    expect(new Set(topics.map(({ slug }) => slug)).size).toBe(126);
  });

  it.each(topics.map((topic) => [topic.slug, topic] as const))('%s: починається простими словами, має відео та вправу', (_, topic) => {
    expect(topic.body).toMatch(/^## Простими словами/);
    expect(topic.videos.length).toBeGreaterThan(0);
    expect(topic.exercises.length).toBeGreaterThan(0);
  });

  it('не має посилань на неіснуючі теми', () => {
    const slugs = new Set(topics.map(({ slug }) => slug));
    const texts = book.flatMap((chapter) => [chapter.intro, ...chapter.topics.map(({ body }) => body)]);
    const links = texts.flatMap((text) => [...text.matchAll(/\]\(\/topics\/([^)]+)\)/g)].map((match) => match[1]!));
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it('усі схеми розбираються', () => {
    const fences = topics.flatMap(({ body }) => [...body.matchAll(/```(flow|seq)\n(.*?)```/gs)]);
    expect(fences).toHaveLength(163);
    for (const [, kind, source] of fences) (kind === 'flow' ? parseFlow : parseSequence)(source!);
  });

  it('для кожного розділу існує файл практики', async () => {
    await Promise.all(book.map(({ lab }) => access(`labs/${lab.file}`)));
  });

  it('збирає словник з усіх тем', async () => {
    expect(await getGlossary()).toHaveLength(topics.reduce((sum, { terms }) => sum + terms.length, 0));
  });
});

describe('пошук', () => {
  const index = buildSearchIndex(book);

  it('ставить збіг у назві вище за збіг у тексті', () => {
    expect(searchTopics(index, 'шардинг')[0]?.slug).toBe('sharding');
    expect(searchTopics(index, 'Circuit Breaker')[0]?.slug).toBe('circuit-breaker');
  });

  it('знаходить поняття, якого немає в назвах', () => {
    expect(searchTopics(index, 'fencing').length).toBeGreaterThan(0);
  });

  it('нічого не повертає на порожній або невідомий запит', () => {
    expect(searchTopics(index, '   ')).toEqual([]);
    expect(searchTopics(index, 'щосьнеіснуюче')).toEqual([]);
  });
});
