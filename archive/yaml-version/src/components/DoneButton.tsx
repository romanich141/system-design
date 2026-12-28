'use client';

import { toggleDone, updateProgress } from '@/progress/progress';
import { useProgress } from '@/progress/useProgress';
import styles from './DoneButton.module.scss';

export function DoneButton({ slug }: { slug: string }) {
  const isDone = useProgress().done.includes(slug);
  return (
    <button type="button" className={styles.button} aria-pressed={isDone} onClick={() => updateProgress((progress) => toggleDone(progress, slug))}>
      {isDone ? 'Вивчено' : 'Позначити вивченим'}
    </button>
  );
}
