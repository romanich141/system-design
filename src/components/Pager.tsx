import Link from 'next/link';
import styles from './Pager.module.scss';

type Target = { href: string; title: string };

export const Pager = ({ previous, next }: { previous?: Target; next?: Target }) => (
  <nav className={styles.pager} aria-label="Сусідні сторінки">
    <Link href={previous?.href ?? '/'}>
      <small>Назад</small>
      {previous?.title ?? 'Карта'}
    </Link>
    <Link href={next?.href ?? '/'}>
      <small>Далі</small>
      {next?.title ?? 'Карта'}
    </Link>
  </nav>
);
