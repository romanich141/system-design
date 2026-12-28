import { bundledLanguages, codeToHtml, type BundledLanguage } from 'shiki';
import styles from './CodeBlock.module.scss';
import { CopyButton } from './CopyButton';

const isSupported = (language: string): language is BundledLanguage => language in bundledLanguages;

export async function CodeBlock({ code, language }: { code: string; language: string }) {
  const html = await codeToHtml(code, {
    lang: isSupported(language) ? language : 'text',
    themes: { light: 'github-light', dark: 'github-dark' },
    defaultColor: 'light-dark()',
  });
  return (
    <div className={styles.block}>
      <CopyButton text={code} />
      {/* HTML створює Shiki з наших власних файлів під час збирання */}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
