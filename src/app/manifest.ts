import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Підручник з system design',
    short_name: 'System design',
    lang: 'uk',
    start_url: '/',
    display: 'standalone',
    background_color: '#1240e0',
    theme_color: '#1240e0',
    icons: [{ src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }],
  };
}
