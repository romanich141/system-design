import type { Metadata } from 'next';
import article from '@/components/Article.module.scss';
import { Markdown } from '@/components/Markdown';
import { getPage } from '@/content/book';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getPage('formulas')).title });

export default async function FormulasPage() {
  const { title, description, body } = await getPage('formulas');
  return (
    <article className={article.article}>
      <h1>{title}</h1>
      <p className={article.meta}>{description}</p>
      <Markdown>{body}</Markdown>
    </article>
  );
}
