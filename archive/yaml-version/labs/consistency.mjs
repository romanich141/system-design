// Три копії. Запис чекає W підтверджень, решта копій наздоганяє пізніше. Читання питає R випадкових.
const N = 3, TRIES = 100_000;
const pick = (n) => [...Array(N).keys()].sort(() => Math.random() - 0.5).slice(0, n);

for (const [W, R] of [[1, 1], [1, 2], [2, 1], [2, 2], [3, 1], [1, 3]]) {
  let stale = 0;
  for (let t = 0; t < TRIES; t++) {
    const versions = Array(N).fill(1);
    for (const i of pick(W)) versions[i] = 2;               // запис підтверджено
    const seen = Math.max(...pick(R).map((i) => versions[i])); // беремо найновішу з прочитаних
    if (seen === 1) stale++;
  }
  console.log(`W=${W} R=${R}`, W + R > N ? 'W+R>N ' : 'W+R<=N', '→ старе значення:', (stale / TRIES * 100).toFixed(1), '%');
}
