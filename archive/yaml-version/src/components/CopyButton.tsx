'use client';

import { useState } from 'react';
import styles from './CopyButton.module.scss';

/** Clipboard API працює лише через HTTPS і на localhost, а з iPad книгу відкривають за http://<адреса Mac>. */
function copyWithSelection(text: string): boolean {
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  const isCopied = document.execCommand('copy');
  field.remove();
  return isCopied;
}

async function copyText(text: string): Promise<boolean> {
  if (!navigator.clipboard) return copyWithSelection(text);
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const LABELS = { idle: 'Копіювати', copied: 'Скопійовано', failed: 'Не вдалося' } as const;

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<keyof typeof LABELS>('idle');

  async function copy() {
    setState((await copyText(text)) ? 'copied' : 'failed');
    setTimeout(() => setState('idle'), 1500);
  }

  return (
    <button type="button" className={styles.button} onClick={copy} aria-live="polite">
      {LABELS[state]}
    </button>
  );
}
