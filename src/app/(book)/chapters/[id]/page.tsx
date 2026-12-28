import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import article from '@/components/Article.module.scss';
import { Markdown } from '@/components/Markdown';
import { Pager } from '@/components/Pager';
import { Questions } from '@/components/Questions';
import { TopicLink } from '@/components/TopicLink';
import { getBook, getChapter } from '@/content/book';
import styles from './page.module.scss';

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  return (await getBook()).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getChapter((await params).id);
  return { title: page?.chapter.title };
}

export default async function ChapterPage({ params }: Props) {
  const page = await getChapter((await params).id);
  if (!page) notFound();
  const { chapter, previous, next } = page;

  return (
    <article className={article.article}>
      <p className={article.crumbs}>Розділ {chapter.number}</p>
      <h1>{chapter.title}</h1>
      <p className={article.meta}>{chapter.titleEn}</p>
      <div className={styles.intro}>
        <Markdown>{chapter.intro}</Markdown>
      </div>
      <h2>Теми</h2>
      <ol className={styles.topics}>
        {chapter.topics.map((topic) => (
          <li key={topic.slug}>
            <TopicLink slug={topic.slug} className={styles.topic}>
              <span>{topic.title}</span>
              <small>
                {topic.titleEn} · {topic.readingMinutes} хв
              </small>
            </TopicLink>
          </li>
        ))}
      </ol>
      {chapter.lab && (
        <section className={styles.lab} id="practice">
          <h2>Практика: {chapter.lab.title}</h2>
          <p>
            Запусти на комп’ютері: <code>pnpm lab {chapter.id}</code>
          </p>
          <Markdown>{chapter.lab.body}</Markdown>
        </section>
      )}
      <Questions title="Перевір себе" questions={chapter.quiz} />
      <Pager
        previous={previous && { href: `/chapters/${previous.id}`, title: previous.title }}
        next={next && { href: `/chapters/${next.id}`, title: next.title }}
      />
    </article>
  );
}
