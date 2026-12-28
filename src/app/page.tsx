import { ContinueLink } from '@/components/ContinueLink';
import { Markdown } from '@/components/Markdown';
import { Roadmap } from '@/components/Roadmap';
import { getBook, getPage } from '@/content/book';
import { toToc } from '@/content/toc';
import styles from './page.module.scss';

export default async function HomePage() {
  const book = await getBook();
  const { title, body } = await getPage('home');
  const toc = toToc(book);

  return (
    <main className={styles.home}>
      <div className={styles.lead}>
        <h1>{title}</h1>
        <div>
          <Markdown>{body}</Markdown>
          <ContinueLink topics={toc.flatMap((chapter) => chapter.topics)} firstHref={`/chapters/${book[0]?.id}`} />
        </div>
      </div>
      <Roadmap chapters={toc} />
    </main>
  );
}
