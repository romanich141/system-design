---
title: Балансувальники навантаження
titleEn: Load balancers
---

Щойно серверів стає більше одного, хтось має вирішувати, куди піде запит. Цей хтось і визначає, чи помітить користувач смерть сервера.

## Практика: Балансувальник із трьома алгоритмами

Порівняти алгоритми, коли один сервер утричі повільніший, і пережити смерть сервера.

```js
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
```

### Що має вийти

```text
round robin       | 200 200 200 | 334 запитів/с
least connections | 253 253  94 | 400 запитів/с
двоє випадкових   | 224 250 126 | 397 запитів/с
--- сервер 1 помер ---
least connections |   0 444 156 | 368 запитів/с
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Round robin чесно дав кожному по 200 запитів, і повільний сервер затримав усіх. Least connections сам віддав йому лише 94, бо той довше тримає з'єднання: ваги налаштовувати не довелось. Два випадкові — майже такий самий результат без спільного стану. Після смерті сервера 1 жоден запит не загубився: перша помилка вивела його з ротації, а запит повторили.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Додай «найшвидшу відповідь» і зроби так, щоб сервер 3 миттєво повертав 500. Куди піде трафік?
- Зараз мертвий сервер не повертається ніколи. Додай перевірку раз на секунду.
- Чи безпечно так повторювати `POST`?

## Перевір себе

### gRPC-сервіс масштабували з 2 до 6 екземплярів, але навантажені лише 2. Чому?

Клієнти тримають довгі HTTP/2-з'єднання, відкриті до появи нових екземплярів, а L4-балансувальник розподіляє з'єднання, а не запити. Потрібен L7-балансувальник, балансування на клієнті або обмеження віку з'єднання.

### Чому алгоритм «найшвидша відповідь» може спрямувати весь трафік на зламаний сервер?

Помилка часто повертається миттєво, тож зламаний сервер виглядає найшвидшим. Треба враховувати частку помилок і виключати вузли, що не проходять перевірку.
