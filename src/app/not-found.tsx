import Link from 'next/link';
import styles from '@/components/Article.module.scss';

export default function NotFound() {
  return (
    <main className={styles.standalone}>
      <h1>Такої сторінки немає</h1>
      <p>
        Можливо, тему перейменовано. Пошукай її вгорі або <Link href="/">повернись до карти</Link>.
      </p>
    </main>
  );
}
