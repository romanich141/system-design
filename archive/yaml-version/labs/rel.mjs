// Одна хвора залежність і чотири рівні захисту
import http from 'node:http';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let sick = false, hits = 0;
const dep = http.createServer(async (_, res) => { hits++; await sleep(sick ? 3000 : 20); res.end('ok'); }).listen(4401);
const call = (ms) => fetch('http://localhost:4401', { signal: ms ? AbortSignal.timeout(ms) : undefined }).then((r) => r.text());

const retry = async (f, n = 2) => { for (let i = 1; ; i++) try { return await f(); } catch (e) { if (i >= n) throw e; await sleep(Math.random() * 50 * 2 ** i); } };
function breaker(f, { fails = 5, cool = 5000 } = {}) {
  let bad = 0, openUntil = 0;
  return async () => {
    if (Date.now() < openUntil) throw new Error('open');
    try { const r = await f(); bad = 0; return r; } catch (e) { if (++bad >= fails) openUntil = Date.now() + cool; throw e; }
  };
}
async function test(name, guarded) {
  hits = 0; const times = []; let fallback = 0;
  await Promise.all(Array.from({ length: 10 }, async () => {            // 10 користувачів, по 5 сторінок
    for (let i = 0; i < 5; i++) {
      const t = performance.now(); await guarded().catch(() => fallback++); times.push(performance.now() - t);
    }
  }));
  const avg = times.reduce((a, b) => a + b) / times.length;
  console.log(name.padEnd(26), '| сторінка', String(Math.round(avg)).padStart(4), 'мс | викликів', String(hits).padStart(3), '| запасний варіант', fallback, 'з 50');
}
await test('залежність здорова', () => call());
sick = true; console.log('--- залежність сповільнилась до 3 с ---');
await test('без захисту', () => call());
await test('таймаут 200 мс', () => call(200));
await test('таймаут + 2 спроби', () => retry(() => call(200)));
await test('+ circuit breaker', breaker(() => retry(() => call(200))));
dep.close(); dep.closeAllConnections();
