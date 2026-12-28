import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import article from '@/components/Article.module.scss';
import { DoneButton } from '@/components/DoneButton';
import { Markdown } from '@/components/Markdown';
import { Pager } from '@/components/Pager';
import { Questions } from '@/components/Questions';
import { Resources } from '@/components/Resources';
import { RememberTopic } from '@/components/RememberTopic';
import { TermList } from '@/components/TermList';
import { getBook, getTopic } from '@/content/book';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getBook()).flatMap((chapter) => chapter.topics.map(({ slug }) => ({ slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getTopic((await params).slug);
  return { title: page?.topic.title };
}

export default async function TopicPage({ params }: Props) {
  const page = await getTopic((await params).slug);
  if (!page) notFound();
  const { chapter, topic, previous, next } = page;

  return (
    <article className={article.article}>
      <RememberTopic slug={topic.slug} />
      <p className={article.crumbs}>
        <Link href={`/chapters/${chapter.id}`}>
          {chapter.number}. {chapter.title}
        </Link>
      </p>
      <h1>{topic.title}</h1>
      <p className={article.meta}>
        {topic.titleEn} · {topic.readingMinutes} хв читання
      </p>
      <Markdown>{topic.body}</Markdown>
      <TermList terms={topic.terms} />
      <Questions title="Вправа" questions={topic.exercises} />
      <Resources videos={topic.videos} articles={topic.articles} />
      <DoneButton slug={topic.slug} />
      <Pager
        previous={previous && { href: `/topics/${previous.slug}`, title: previous.title }}
        next={next && { href: `/topics/${next.slug}`, title: next.title }}
      />
    </article>
  );
}
