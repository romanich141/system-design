import { parseArticles, parseChapter, parseQuestions, parseTerms, parseTopic, parseVideos, splitByHeading } from './parse';

describe('розбір Markdown', () => {
  it('не вважає заголовком рядок із ## у блоці коду', () => {
    const { sections } = splitByHeading('## Перший\n```bash\n## коментар\n```\n## Другий\nтекст', 2);
    expect(sections.map(({ heading }) => heading)).toEqual(['Перший', 'Другий']);
  });

  it('читає терміни', () => {
    expect(parseTerms('- **TTL** — час життя — у секундах')).toEqual([{ term: 'TTL', definition: 'час життя — у секундах' }]);
  });

  it('читає відео з усіма подробицями і лише з посиланням', () => {
    expect(parseVideos('- [Кеш \\[2025\\]](https://youtu.be/a) · Канал · 9:05 · Добре пояснено\n- [Коротко](https://youtu.be/b)')).toEqual([
      { title: 'Кеш [2025]', url: 'https://youtu.be/a', details: 'Канал · 9:05', note: 'Добре пояснено' },
      { title: 'Коротко', url: 'https://youtu.be/b', details: '', note: undefined },
    ]);
  });

  it('показує зламаний рядок і зразок', () => {
    expect(() => parseArticles('- просто текст')).toThrow('рядок «- просто текст» має бути таким: - [Назва](https://адреса)');
  });

  it('читає запитання з відповідями на кілька абзаців', () => {
    expect(parseQuestions('### Чому?\n\nТому.\n\nІ ще.')).toEqual([{ question: 'Чому?', answer: 'Тому.\n\nІ ще.' }]);
  });

  it('відокремлює особливі розділи теми від тексту й дозволяє їх не писати', () => {
    expect(parseTopic('## Простими словами\n\nТекст')).toEqual({
      body: '## Простими словами\n\nТекст',
      terms: [],
      exercises: [],
      videos: [],
      articles: [],
    });
    expect(parseTopic('## А\n\nТекст\n\n## Терміни\n\n- **Б** — в\n\n## Г\n\nДалі').body).toBe('## А\n\nТекст\n\n## Г\n\nДалі');
  });

  it('читає розділ із практикою та без неї', () => {
    expect(parseChapter('Вступ\n\n## Практика: Лавина\n\nМета').lab).toEqual({ title: 'Лавина', body: 'Мета' });
    expect(parseChapter('Вступ').lab).toBeUndefined();
  });
});
