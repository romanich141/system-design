// Балансувальник L7: три алгоритми, один сервер утричі повільніший, потім один помирає
import http from 'node:http';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const make = (port, delay) => {
  const s = { port, active: 0, served: 0, up: true };
  s.srv = http.createServer(async (_, res) => { await sleep(delay); res.end('ok'); }).listen(port);
  return s;
};
const pool = [make(4101, 20), make(4102, 20), make(4103, 60)];
let turn = 0;
const algorithms = {
  'round robin      ': (xs) => xs[turn++ % xs.length],
  'least connections': (xs) => xs.reduce((a, b) => (b.active < a.active ? b : a)),
  'двоє випадкових  ': (xs) => { const r = () => xs[Math.random() * xs.length | 0]; const [a, b] = [r(), r()]; return a.active <= b.active ? a : b; },
};
async function call(choose) {
  for (;;) {
    const s = choose(pool.filter((x) => x.up));
    s.active++;
    try { await (await fetch(`http://localhost:${s.port}`)).text(); s.served++; return; }
    catch { s.up = false; }                         // пасивна перевірка: виводимо й пробуємо інший
    finally { s.active--; }
  }
}
async function run(name, total = 600, clients = 12) {
  pool.forEach((s) => (s.served = 0)); const t = performance.now(); let n = 0;
  await Promise.all(Array.from({ length: clients }, async () => { while (n < total) { n++; await call(algorithms[name]); } }));
  console.log(name, '|', pool.map((s) => String(s.served).padStart(3)).join(' '), '|', Math.round(total / (performance.now() - t) * 1000), 'запитів/с');
}
for (const name of Object.keys(algorithms)) await run(name);
pool[0].srv.close(); pool[0].srv.closeAllConnections();
console.log('--- сервер 1 помер ---');
await run('least connections');
pool.forEach((s) => { s.srv.close(); s.srv.closeAllConnections(); });
