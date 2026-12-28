// Вузол ламається раз на ~30 діб і лежить ~1 годину. Рік у хвилинах, 200 повторів.
const YEAR = 525_600, MTBF = 43_200, MTTR = 60;
const exp = (m) => -m * Math.log(1 - Math.random());

function outages() {                        // проміжки простою одного вузла
  const list = []; let t = exp(MTBF);
  while (t < YEAR) { const d = exp(MTTR); list.push([t, t + d]); t += d + exp(MTBF); }
  return list;
}
const len = (xs) => xs.reduce((s, [a, b]) => s + b - a, 0);
const both = (A, B) => A.flatMap(([a, b]) => B.map(([c, d]) => [Math.max(a, c), Math.min(b, d)])).filter(([a, b]) => b > a);

let one = 0, pair = 0, pairSlow = 0; const RUNS = 20_000;
for (let i = 0; i < RUNS; i++) {
  const A = outages(), B = outages();
  one += len(A);
  pair += len(both(A, B));
  pairSlow += len(both(A, B)) + A.length * 2;  // перемикання на резерв триває 2 хвилини
}
const show = (name, x) => console.log(name.padEnd(34), (x / RUNS).toFixed(1).padStart(6), 'хв/рік', (100 - x / RUNS / YEAR * 100).toFixed(4), '%');
show('один вузол', one);
show('два, миттєве перемикання', pair);
show('два, перемикання 2 хв', pairSlow);
