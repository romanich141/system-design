import Link from 'next/link';
import type { ComponentProps, ReactElement } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from './CodeBlock';
import { FlowDiagram } from './FlowDiagram';
import styles from './Markdown.module.scss';
import { rehypeResponsiveTables } from './rehypeResponsiveTables';
import { SequenceDiagram } from './SequenceDiagram';

const REMARK_PLUGINS = [remarkGfm];
const REHYPE_PLUGINS = [rehypeResponsiveTables];

const Anchor = ({ href = '', children }: ComponentProps<'a'>) =>
  href.startsWith('/') ? (
    <Link href={href} prefetch={false}>
      {children}
    </Link>
  ) : (
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );

function Fence({ children }: ComponentProps<'pre'>) {
  const { className = '', children: text } = (children as ReactElement<ComponentProps<'code'>>).props;
  const language = className.replace('language-', '');
  const source = String(text).trimEnd();
  if (language === 'flow') return <FlowDiagram source={source} />;
  if (language === 'seq') return <SequenceDiagram source={source} />;
  return <CodeBlock code={source} language={language} />;
}

const COMPONENTS: Components = {
  a: Anchor,
  pre: Fence,
  table: ({ children, className }) => (
    <div className={styles.tableScroll}>
      <table className={className}>{children}</table>
    </div>
  ),
};
const INLINE_COMPONENTS: Components = { ...COMPONENTS, p: ({ children }) => children };

export function Markdown({ children, inline = false }: { children: string; inline?: boolean }) {
  const content = (
    <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={inline ? INLINE_COMPONENTS : COMPONENTS}>
      {children}
    </ReactMarkdown>
  );
  return inline ? <span className={styles.inline}>{content}</span> : <div className={styles.markdown}>{content}</div>;
}
