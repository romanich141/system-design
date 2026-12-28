// Конкуруючі споживачі: visibility timeout закороткий, із продовженням і смерть воркера
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Queue {
  items = [];
  push(id) { this.items.push({ id, visibleAt: 0 }); }
  take(ms) { const m = this.items.find((x) => x.visibleAt <= Date.now()); if (m) m.visibleAt = Date.now() + ms; return m; }
  extend(m, ms) { m.visibleAt = Date.now() + ms; }
  ack(m) { this.items = this.items.filter((x) => x !== m); }
}
async function run(name, { timeout, extend, dies }) {
  const q = new Queue(), done = []; for (let i = 1; i <= 12; i++) q.push(i);
  const worker = async (n) => {
    while (q.items.length) {
      const m = q.take(timeout); if (!m) { await sleep(5); continue; }
      const beat = extend && setInterval(() => q.extend(m, timeout), timeout / 3);
      await sleep(80);                                    // обробка
      clearInterval(beat);
      if (dies && n === 1) return;                        // воркер 1 помер, не підтвердивши
      done.push(m.id); q.ack(m);
    }
  };
  const t = performance.now(); await Promise.all([1, 2, 3].map(worker));
  console.log(name.padEnd(30), '| оброблено', done.length, '| унікальних', new Set(done).size, '|', Math.round(performance.now() - t), 'мс');
}
await run('таймаут 200 мс', { timeout: 200 });
await run('таймаут 30 мс, робота 80 мс', { timeout: 30 });
await run('30 мс із продовженням', { timeout: 30, extend: true });
await run('воркер 1 помер', { timeout: 200, dies: true });
