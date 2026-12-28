'use client';

import { useProgress } from '@/progress/useProgress';
import styles from './ProgressCounter.module.scss';

export function ProgressCounter({ total }: { total: number }) {
  const { done } = useProgress();
  return (
    <span className={styles.counter}>
      <span className={styles.label}>Вивчено </span>
      {done.length} з {total}
    </span>
  );
}
