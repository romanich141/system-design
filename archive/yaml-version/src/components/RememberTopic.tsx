'use client';

import { useEffect } from 'react';
import { updateProgress } from '@/progress/progress';

/** Запам'ятовує відкриту тему, щоб на головній з'явилось «Продовжити». */
export function RememberTopic({ slug }: { slug: string }) {
  useEffect(() => updateProgress((progress) => ({ ...progress, last: slug })), [slug]);
  return null;
}
