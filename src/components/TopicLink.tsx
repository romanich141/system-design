'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useProgress } from '@/progress/useProgress';

type Props = { slug: string; className?: string; onClick?: () => void; children: ReactNode };

/** Посилання на тему, яке знає, чи її вивчено (data-done) і чи вона відкрита. */
export function TopicLink({ slug, className, onClick, children }: Props) {
  const href = `/topics/${slug}`;
  const isDone = useProgress().done.includes(slug);
  const isCurrent = usePathname() === href;
  return (
    <Link href={href} prefetch={false} className={className} onClick={onClick} data-done={isDone} aria-current={isCurrent ? 'page' : undefined}>
      {children}
      {isDone && <span className="visuallyHidden"> (вивчено)</span>}
    </Link>
  );
}
