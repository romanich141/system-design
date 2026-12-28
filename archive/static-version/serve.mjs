// Маленький сервер без залежностей: node serve.mjs → http://localhost:4000
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT ?? 4000);
http.createServer(async (req, res) => {
  if (new URL(req.url, 'http://x').pathname !== '/') return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(await readFile(new URL('./index.html', import.meta.url)));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
