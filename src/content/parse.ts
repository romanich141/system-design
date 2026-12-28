import type { Article, Question, Term, Topic, Video, Chapter } from './schema';

type Section = { heading: string; body: string };

/** Ділить Markdown за заголовками рівня `level`, не зачіпаючи рядки всередині блоків коду. */
export function splitByHeading(markdown: string, level: 2 | 3): { intro: string; sections: Section[] } {
  const prefix = `${'#'.repeat(level)} `;
  const parts: { heading: string; lines: string[] }[] = [{ heading: '', lines: [] }];
  let isCode = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('```')) isCode = !isCode;
    if (!isCode && line.startsWith(prefix)) parts.push({ heading: line.slice(prefix.length).trim(), lines: [] });
    else parts.at(-1)?.lines.push(line);
  }
  const [intro, ...sections] = parts.map(({ heading, lines }) => ({ heading, body: lines.join('\n').trim() }));
  return { intro: intro?.body ?? '', sections };
}

const joinSections = (intro: string, sections: Section[]) =>
  [intro, ...sections.map(({ heading, body }) => `## ${heading}\n\n${body}`)].filter(Boolean).join('\n\n');

/** Читає список, де кожен пункт має бути за зразком `pattern`; інакше пояснює, який рядок виправити. */
function parseList(body: string, pattern: RegExp, example: string): RegExpExecArray[] {
  return body
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const match = pattern.exec(line.trim());
      if (!match) throw new Error(`рядок «${line.trim()}» має бути таким: ${example}`);
      return match;
    });
}

const unescape = (text = '') => text.replace(/\\([[\]\\])/g, '$1');
const LINK = String.raw`\[((?:\\.|[^\]\\])+)\]\((https?:\/\/\S+)\)`;

export const parseTerms = (body: string): Term[] =>
  parseList(body, /^[-*] \*\*(.+?)\*\*\s*[—–:-]\s*(.+)$/, '- **Термін** — пояснення').map(([, term = '', definition = '']) => ({ term, definition }));

export const parseArticles = (body: string): Article[] =>
  parseList(body, new RegExp(`^[-*] ${LINK}$`), '- [Назва](https://адреса)').map(([, title, url = '']) => ({ title: unescape(title), url }));

/** Після посилання можна додати канал, тривалість і нотатку через « · ». Нотатка — завжди третя. */
export const parseVideos = (body: string): Video[] =>
  parseList(body, new RegExp(String.raw`^[-*] ${LINK}(?:\s+·\s+(.+))?$`), '- [Назва](https://адреса) · канал · 9:05 · нотатка').map(
    ([, title, url = '', rest = '']) => {
      const [channel, duration, ...note] = rest.split(/\s+·\s+/);
      return { title: unescape(title), url, details: [channel, duration].filter(Boolean).join(' · '), note: note.join(' · ') || undefined };
    },
  );

export const parseQuestions = (body: string): Question[] =>
  splitByHeading(body, 3).sections.map(({ heading, body: answer }) => ({ question: heading, answer }));

type TopicContent = Pick<Topic, 'body' | 'terms' | 'exercises' | 'videos' | 'articles'>;

/** Розділи з цими назвами мають власний вигляд; усі інші — звичайний текст теми. */
export function parseTopic(markdown: string): TopicContent {
  const { intro, sections } = splitByHeading(markdown, 2);
  const special = new Set(['Терміни', 'Вправа', 'Відео', 'Почитати']);
  const read = (heading: string) => sections.find((section) => section.heading === heading)?.body ?? '';
  return {
    body: joinSections(intro, sections.filter(({ heading }) => !special.has(heading))),
    terms: parseTerms(read('Терміни')),
    exercises: parseQuestions(read('Вправа')),
    videos: parseVideos(read('Відео')),
    articles: parseArticles(read('Почитати')),
  };
}

type ChapterContent = Pick<Chapter, 'intro' | 'lab' | 'quiz'>;

const LAB_PREFIX = 'Практика:';

export function parseChapter(markdown: string): ChapterContent {
  const { intro, sections } = splitByHeading(markdown, 2);
  const lab = sections.find(({ heading }) => heading.startsWith(LAB_PREFIX));
  const quiz = sections.find(({ heading }) => heading === 'Перевір себе');
  return {
    intro: joinSections(intro, sections.filter((section) => section !== lab && section !== quiz)),
    lab: lab && { title: lab.heading.slice(LAB_PREFIX.length).trim(), body: lab.body },
    quiz: parseQuestions(quiz?.body ?? ''),
  };
}
