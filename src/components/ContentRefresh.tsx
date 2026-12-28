'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Живуть поза React: помилка в Markdown прибирає всі компоненти, але зв'язок має лишитись,
// щоб сторінка ожила, щойно файл виправлено
let changes: EventSource | undefined;
let refresh: (() => void) | undefined;

/** Лише для розробки: оновлює сторінку, коли змінюється Markdown у content/. */
export function ContentRefresh() {
  const router = useRouter();
  useEffect(() => {
    refresh = router.refresh;
    changes ??= new EventSource('/content-changes');
    changes.onmessage = () => (refresh ? refresh() : location.reload());
    return () => {
      refresh = undefined;
    };
  }, [router]);
  return null;
}
