'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ToggleEvent } from 'react';
import type { TocChapter } from '@/content/toc';
import styles from './Contents.module.scss';
import { TopicLink } from './TopicLink';

const PANEL_ID = 'contents';

/** На широкому екрані — бічна колонка, на вузькому — панель, яку відкриває кнопка (Popover API). */
export function Contents({ chapters }: { chapters: TocChapter[] }) {
  const pathname = usePathname();
  const panel = useRef<HTMLElement>(null);
  const isCurrent = (chapter: TocChapter) =>
    pathname === `/chapters/${chapter.id}` || chapter.topics.some(({ slug }) => pathname === `/topics/${slug}`);
  const current = chapters.find(isCurrent);

  function closePanel() {
    if (panel.current?.matches(':popover-open')) panel.current.hidePopover();
  }

  function showCurrentChapter(event: ToggleEvent<HTMLElement>) {
    if (event.newState === 'open') event.currentTarget.querySelector('[data-current="true"]')?.scrollIntoView({ block: 'start' });
  }

  return (
    <>
      <button type="button" className={styles.toggle} popoverTarget={PANEL_ID}>
        <span className={styles.icon} aria-hidden="true" />
        <span className={styles.toggleText}>Зміст{current && `: ${current.title}`}</span>
      </button>
      <nav ref={panel} id={PANEL_ID} popover="auto" className={styles.panel} aria-label="Зміст" onToggle={showCurrentChapter}>
        <div className={styles.panelHeader}>
          <strong>Зміст</strong>
          <button type="button" popoverTarget={PANEL_ID} popoverTargetAction="hide" className={styles.close}>
            Закрити
          </button>
        </div>
        <ul className={styles.chapters}>
          {chapters.map((chapter) => (
            <li key={chapter.id} data-current={chapter === current}>
              <Link
                href={`/chapters/${chapter.id}`}
                className={styles.chapter}
                aria-current={pathname === `/chapters/${chapter.id}` ? 'page' : undefined}
                onClick={closePanel}
              >
                {chapter.title}
              </Link>
              {chapter === current && (
                <ul className={styles.topics}>
                  {chapter.topics.map((topic) => (
                    <li key={topic.slug}>
                      <TopicLink slug={topic.slug} className={styles.topic} onClick={closePanel}>
                        {topic.title}
                      </TopicLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li>
            <Link href="/formulas" className={styles.chapter} aria-current={pathname === '/formulas' ? 'page' : undefined} onClick={closePanel}>
              Формули
            </Link>
          </li>
          <li>
            <Link href="/glossary" className={styles.chapter} aria-current={pathname === '/glossary' ? 'page' : undefined} onClick={closePanel}>
              Словник
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}
