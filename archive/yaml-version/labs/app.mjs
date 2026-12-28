// Два екземпляри застосунку: сесії в пам'яті процесу проти спільного сховища
import http from 'node:http';
import { randomUUID } from 'node:crypto';
const app = (port, sessions) => http.createServer((req, res) => {
  const id = req.headers.cookie?.split('=')[1];
  if (req.url === '/login') { const s = randomUUID(); sessions.set(s, 'Оля'); res.setHeader('Set-Cookie', `sid=${s}`); return res.end(); }
  res.writeHead(sessions.has(id) ? 200 : 401).end();
}).listen(port);

async function experiment(name, a, b) {
  const servers = [app(4201, a), app(4202, b)]; let i = 0;
  const go = (path, cookie) => fetch(`http://localhost:${4201 + i++ % 2}${path}`, { headers: cookie ? { cookie } : {} });
  const cookie = (await go('/login')).headers.get('set-cookie');
  let ok = 0; for (let k = 0; k < 100; k++) if ((await go('/me', cookie)).status === 200) ok++;
  console.log(name.padEnd(26), 'успішних запитів:', ok, 'зі 100');
  servers.forEach((s) => { s.close(); s.closeAllConnections(); });
}
await experiment('сесії в пам\'яті процесу', new Map(), new Map());
const shared = new Map();                       // роль Redis
await experiment('спільне сховище', shared, shared);
