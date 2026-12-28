import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './globals.scss';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ContentRefresh } from '@/components/ContentRefresh';
import { Header } from '@/components/Header';
import { getBook } from '@/content/book';

export const metadata: Metadata = {
  title: { default: 'Підручник з system design', template: '%s · System design' },
  description: 'System design за роадмапом roadmap.sh: пояснення простими словами, схеми, практика та відео.',
  appleWebApp: { capable: true, title: 'System design' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#1240e0' },
    { media: '(prefers-color-scheme: dark)', color: '#0f2a94' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const topicCount = (await getBook()).reduce((sum, chapter) => sum + chapter.topics.length, 0);
  return (
    <html lang="uk">
      <body>
        <Header topicCount={topicCount} />
        {children}
        {process.env.NODE_ENV === 'development' && <ContentRefresh />}
      </body>
    </html>
  );
}
