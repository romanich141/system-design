import type { ReactNode } from 'react';
import { Contents } from '@/components/Contents';
import { getBook } from '@/content/book';
import { toToc } from '@/content/toc';
import styles from './layout.module.scss';

export default async function BookLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.book}>
      <Contents chapters={toToc(await getBook())} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
