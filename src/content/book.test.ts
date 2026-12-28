import { getBook, getGlossary } from './book';
import { parseFlow, parseSequence } from './diagram';
import { buildSearchIndex, searchTopics } from './search';

const book = await getBook();
const topics = book.flatMap((chapter) => chapter.topics);

describe('зміст книги', () => {
  it('не має двох тем з однаковою адресою', () => {
    expect(topics.length).toBeGreaterThan(0);
    expect(new Set(topics.map(({ slug }) => slug)).size).toBe(topics.length);
  });

  it.each(topics.map((topic) => [topic.slug, topic] as const))('%s починається простими словами', (_, topic) => {
    expect(topic.body).toMatch(/^## Простими словами/);
  });

  it('не має посилань на неіснуючі теми', () => {
    const slugs = new Set(topics.map(({ slug }) => slug));
    const texts = book.flatMap((chapter) => [chapter.intro, chapter.lab?.body ?? '', ...chapter.topics.map(({ body }) => body)]);
    const links = texts.flatMap((text) => [...text.matchAll(/\]\(\/topics\/([^)]+)\)/g)].map((match) => match[1]!));
    expect(links.length).toBeGreaterThan(0);
    expect(links.filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it('усі схеми розбираються', () => {
    const fences = topics.flatMap(({ body }) => [...body.matchAll(/```(flow|seq)\n(.*?)```/gs)]);
    expect(fences.length).toBeGreaterThan(0);
    for (const [, kind, source] of fences) (kind === 'flow' ? parseFlow : parseSequence)(source!);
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
