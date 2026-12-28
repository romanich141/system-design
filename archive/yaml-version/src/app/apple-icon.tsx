import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default async function AppleIcon() {
  const svg = await readFile(path.join(process.cwd(), 'src/app/icon.svg'), 'base64');
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#1240e0' }}>
        {/* oxlint-disable-next-line nextjs/no-img-element -- next/image недоступний усередині ImageResponse */}
        <img alt="" width={180} height={180} src={`data:image/svg+xml;base64,${svg}`} />
      </div>
    ),
    size,
  );
}
