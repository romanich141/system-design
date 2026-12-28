// Один обробник, випадкові прибуття: як завантаження перетворюється на очікування
const SERVICE = 10; // мс у середньому
const exp = (mean) => -mean * Math.log(1 - Math.random());

for (const load of [0.5, 0.8, 0.9, 0.95, 0.99]) {
  let clock = 0, freeAt = 0;
  const times = [];
  for (let i = 0; i < 1_000_000; i++) {
    clock += exp(SERVICE / load);              // наступний запит прийшов
    const start = Math.max(clock, freeAt);     // чекає, поки звільниться обробник
    freeAt = start + exp(SERVICE);
    times.push(freeAt - clock);
  }
  times.sort((a, b) => a - b);
  const avg = times.reduce((s, t) => s + t, 0) / times.length;
  console.log(`завантаження ${load * 100} %`, '| середнє', avg.toFixed(0), 'мс | p99', times[times.length * 0.99 | 0].toFixed(0), 'мс');
}
