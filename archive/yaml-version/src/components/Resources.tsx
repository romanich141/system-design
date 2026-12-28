import type { Topic } from '@/content/schema';
import styles from './Resources.module.scss';

export const Resources = ({ videos, articles }: Pick<Topic, 'videos' | 'articles'>) => (
  <section className={styles.resources}>
    <h2>Відео</h2>
    <ul className={styles.videos}>
      {videos.map(({ id, title, channel, duration, note }) => (
        <li key={id}>
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener">
            <span className={styles.play} aria-hidden="true" />
            <span>
              <b>{title}</b>
              <small>
                {channel} · {duration}
              </small>
              {note}
            </span>
          </a>
        </li>
      ))}
    </ul>
    {articles.length > 0 && (
      <>
        <h2>Почитати</h2>
        <ul className={styles.articles}>
          {articles.map(({ title, url }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener">
                {title}
              </a>
            </li>
          ))}
        </ul>
      </>
    )}
  </section>
);
