import { watch } from 'node:fs';
import { CONTENT_DIR } from '@/content/book';

export const dynamic = 'force-dynamic';

const DEBOUNCE_MS = 100;

/** Server-Sent Events: повідомляє браузер, що файл у content/ змінився. */
export function GET(request: Request) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let timer: NodeJS.Timeout | undefined;
      const watcher = watch(CONTENT_DIR, { recursive: true }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => controller.enqueue(encoder.encode('data: changed\n\n')), DEBOUNCE_MS);
      });
      controller.enqueue(encoder.encode(': connected\n\n'));
      request.signal.addEventListener('abort', () => {
        clearTimeout(timer);
        watcher.close();
        controller.close();
      });
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform' } });
}
