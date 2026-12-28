import type { Metadata } from 'next';
import article from '@/components/Article.module.scss';
import { Markdown } from '@/components/Markdown';
import { getFormulas } from '@/content/book';

export const metadata: Metadata = { title: 'Формули' };

export default async function FormulasPage() {
  return (
    <article className={article.article}>
      <h1>Формули</h1>
      <p className={article.meta}>П’ятнадцять розрахунків, які варто знати напам’ять.</p>
      <Markdown>{await getFormulas()}</Markdown>
    </article>
  );
}
