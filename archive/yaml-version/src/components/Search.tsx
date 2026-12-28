'use client';

import classNames from 'classnames';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, type FocusEvent, type KeyboardEvent } from 'react';
import { searchTopics, type SearchEntry } from '@/content/search';
import styles from './Search.module.scss';

type Index = { status: 'idle' | 'loading' | 'failed' } | { status: 'ready'; entries: SearchEntry[] };

export function Search() {
  const router = useRouter();
  const listId = useId();
  const [index, setIndex] = useState<Index>({ status: 'idle' });
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = index.status === 'ready' ? searchTopics(index.entries, query) : [];
  const expanded = open && query.trim() !== '';

  async function loadIndex() {
    setOpen(true);
    if (index.status === 'loading' || index.status === 'ready') return;
    setIndex({ status: 'loading' });
    try {
      const response = await fetch('/search-index.json');
      if (!response.ok) throw new Error(String(response.status));
      setIndex({ status: 'ready', entries: await response.json() });
    } catch {
      setIndex({ status: 'failed' });
    }
  }

  function close() {
    setOpen(false);
    setQuery('');
    setActive(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') return close();
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + results.length) % results.length);
    }
    const selected = results[active];
    if (event.key === 'Enter' && selected) {
      event.currentTarget.blur();
      router.push(`/topics/${selected.slug}`);
      close();
    }
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  const message = {
    idle: 'Завантажую…',
    loading: 'Завантажую…',
    failed: 'Пошук не завантажився. Натисни на поле ще раз.',
    ready: 'Нічого не знайдено. Спробуй англійський термін.',
  }[index.status];

  return (
    <div className={styles.search} onBlur={handleBlur}>
      <input
        className={styles.input}
        type="search"
        role="combobox"
        placeholder="Знайти тему"
        aria-label="Знайти тему"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && results.length > 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="go"
        value={query}
        onFocus={loadIndex}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {expanded && (
        <div className={styles.panel} id={listId} role="listbox" aria-label="Результати">
          {results.map((entry, i) => (
            <Link
              key={entry.slug}
              id={`${listId}-${i}`}
              href={`/topics/${entry.slug}`}
              role="option"
              aria-selected={i === active}
              className={classNames(styles.result, { [styles.active!]: i === active })}
              onClick={close}
            >
              {entry.title}
              <small>
                {entry.titleEn} · {entry.chapter}
              </small>
            </Link>
          ))}
          {results.length === 0 && <p className={styles.empty}>{message}</p>}
        </div>
      )}
    </div>
  );
}
