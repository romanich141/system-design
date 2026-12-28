import type { Topic } from '@/content/schema';
import article from './Article.module.scss';

export const TermList = ({ terms }: { terms: Topic['terms'] }) =>
  terms.length > 0 && (
    <section>
      <h2>Терміни</h2>
      <dl>
        {terms.map(({ term, definition }) => (
          <div key={term} className={article.term}>
            <dt>{term}</dt>
            <dd>{definition}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
