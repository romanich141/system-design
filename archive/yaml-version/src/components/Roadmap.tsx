import Link from 'next/link';
import type { TocChapter } from '@/content/toc';
import styles from './Roadmap.module.scss';
import { TopicLink } from './TopicLink';

const hasLatinWord = (text: string) => /[a-z]{3}/i.test(text);

export const Roadmap = ({ chapters }: { chapters: TocChapter[] }) => (
  <div className={styles.map}>
    {chapters.map((chapter) => (
      <section key={chapter.id}>
        <h2>
          <Link href={`/chapters/${chapter.id}`}>{chapter.title}</Link>
        </h2>
        <ol>
          {chapter.topics.map(({ slug, title, titleEn }) => (
            <li key={slug}>
              <TopicLink slug={slug} className={styles.topic}>
                {title}
                {!hasLatinWord(title) && <small>{titleEn}</small>}
              </TopicLink>
            </li>
          ))}
        </ol>
      </section>
    ))}
    <section>
      <h2>
        <Link href="/formulas">Формули</Link>
      </h2>
      <h2>
        <Link href="/glossary">Словник</Link>
      </h2>
    </section>
  </div>
);
