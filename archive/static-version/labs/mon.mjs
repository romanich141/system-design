// Чому середнє та «середнє з p99» брешуть
const rnd = (a, b) => a + Math.random() * (b - a);
const fast = Array.from({ length: 95_000 }, () => rnd(20, 100));
const sick = Array.from({ length: 5_000 }, () => rnd(1500, 3000));   // один хворий сервер, 5 % трафіку
const p = (xs, q) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * q)];
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const all = [...fast, ...sick], f = (x) => Math.round(x) + ' мс';

console.log('середнє            ', f(avg(all)));
console.log('p50 / p95 / p99    ', f(p(all, 0.5)), '/', f(p(all, 0.95)), '/', f(p(all, 0.99)));
console.log('середнє з двох p99 ', f((p(fast, 0.99) + p(sick, 0.99)) / 2), '← неправда');

const edges = [50, 100, 250, 500, 1000, 2500, 5000];                 // кошики гістограми
const hist = (xs) => { const h = edges.map(() => 0); for (const x of xs) h[edges.findIndex((e) => x <= e)]++; return h; };
const sum = hist(fast).map((n, i) => n + hist(sick)[i]);             // кошики складати можна
function quantile(h, q) {
  const target = h.reduce((a, b) => a + b) * q; let seen = 0;
  for (let i = 0; i < h.length; i++) {
    if (seen + h[i] >= target) { const lo = i ? edges[i - 1] : 0; return lo + (target - seen) / h[i] * (edges[i] - lo); }
    seen += h[i];
  }
}
console.log('p99 з гістограм    ', f(quantile(sum, 0.99)), '| справжній', f(p(all, 0.99)));
