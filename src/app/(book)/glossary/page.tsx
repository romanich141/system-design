import type { Metadata } from 'next';
import Link from 'next/link';
import article from '@/components/Article.module.scss';
import { getGlossary, getPage } from '@/content/book';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getPage('glossary')).title });

export default async function GlossaryPage() {
  const [{ title, description }, entries] = await Promise.all([getPage('glossary'), getGlossary()]);
  return (
    <article className={article.article}>
      <h1>{title}</h1>
      <p className={article.meta}>{description}</p>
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
