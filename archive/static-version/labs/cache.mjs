// Stampede: 1000 одночасних запитів по протухлий ключ
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0, active = 0, worst = 0;
async function slowDb() {                  // що більше паралельних запитів, то повільніша база
  calls++; active++; worst = Math.max(worst, active);
  await sleep(20 + active * 2); active--; return 'топ товарів';
}
const cache = new Map(), inFlight = new Map();
async function naive(key) {
  if (cache.has(key)) return cache.get(key);
  const v = await slowDb(); cache.set(key, v); return v;
}
async function coalesced(key) {
  if (cache.has(key)) return cache.get(key);
  if (!inFlight.has(key)) inFlight.set(key, slowDb().then((v) => (cache.set(key, v), v)).finally(() => inFlight.delete(key)));
  return inFlight.get(key);                // усі отримують той самий проміс
}
for (const [name, get] of [['наївно     ', naive], ['coalescing ', coalesced]]) {
  cache.clear(); calls = worst = 0; const t = performance.now();
  await Promise.all(Array.from({ length: 1000 }, () => get('top')));
  console.log(name, '| запитів до бази', String(calls).padStart(4), '| одночасно', String(worst).padStart(4), '| останній чекав', Math.round(performance.now() - t), 'мс');
}
