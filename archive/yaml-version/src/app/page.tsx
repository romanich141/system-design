import { ContinueLink } from '@/components/ContinueLink';
import { Roadmap } from '@/components/Roadmap';
import { getBook } from '@/content/book';
import { toToc } from '@/content/toc';
import styles from './page.module.scss';

export default async function HomePage() {
  const book = await getBook();
  const topics = book.flatMap((chapter) => chapter.topics);
  const videos = new Set(topics.flatMap((topic) => topic.videos.map((video) => video.id)));
  const toc = toToc(book);

  return (
    <main className={styles.home}>
      <div className={styles.lead}>
        <h1>Підручник з system design за роадмапом roadmap.sh</h1>
        <div>
          <p>
            {topics.length} тем у {book.length} розділах. Кожна починається простими словами, а далі йдуть схеми з розбором, код, вправи та{' '}
            {videos.size} відео. Вивчені теми зафарбовуються.
          </p>
          <ContinueLink topics={toc.flatMap((chapter) => chapter.topics)} firstHref={`/chapters/${book[0]?.id}`} />
        </div>
      </div>
      <Roadmap chapters={toc} />
    </main>
  );
}
