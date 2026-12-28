'use client';

import Link from 'next/link';
import type { TocTopic } from '@/content/toc';
import { useProgress } from '@/progress/useProgress';
import styles from './ContinueLink.module.scss';

export function ContinueLink({ topics, firstHref }: { topics: TocTopic[]; firstHref: string }) {
  const { last } = useProgress();
  const topic = topics.find(({ slug }) => slug === last);
  return (
    <Link className={styles.link} href={topic ? `/topics/${topic.slug}` : firstHref}>
      {topic ? `Продовжити: ${topic.title}` : 'Почати з першого розділу'}
    </Link>
  );
}
