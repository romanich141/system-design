import type { Metadata } from 'next';
import Link from 'next/link';
import article from '@/components/Article.module.scss';
import { getGlossary } from '@/content/book';

export const metadata: Metadata = { title: 'Словник' };

export default async function GlossaryPage() {
  const entries = await getGlossary();
  return (
    <article className={article.article}>
      <h1>Словник</h1>
      <p className={article.meta}>{entries.length} визначень. Кожне веде до теми, де поняття пояснено.</p>
      <dl>
        {entries.map(({ term, definition, topic }) => (
          <div key={`${term}:${topic.slug}`} className={article.term}>
            <dt>{term}</dt>
            <dd>
              {definition}. <Link href={`/topics/${topic.slug}`}>{topic.title}</Link>
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
