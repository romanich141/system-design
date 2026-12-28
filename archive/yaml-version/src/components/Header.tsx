import Link from 'next/link';
import styles from './Header.module.scss';
import { ProgressCounter } from './ProgressCounter';
import { Search } from './Search';

export const Header = ({ topicCount }: { topicCount: number }) => (
  <header className={styles.header}>
    <Link href="/" className={styles.logo}>
      System design
    </Link>
    <Search />
    <ProgressCounter total={topicCount} />
  </header>
);
