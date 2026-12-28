---
title: Фонові завдання
titleEn: Background jobs
---

Користувач не повинен чекати, поки сервер згенерує PDF, надішле 10 000 листів чи перекодує відео. Таку роботу виносять у фон.

## Практика: Подвійний запис проти outbox

Втратити події власноруч, а потім полагодити.

```js
// Подвійний запис проти outbox. Процес «падає» у випадкову мить.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY);
         CREATE TABLE outbox(id INTEGER PRIMARY KEY, order_id INT, published INT DEFAULT 0)`);
const crash = () => { if (Math.random() < 0.1) throw new Error('процес упав'); };
const N = 10_000;

const naive = new Set();
for (let id = 1; id <= N; id++) {
  try { db.prepare('INSERT INTO orders VALUES (?)').run(id); crash(); naive.add(id); } catch {}
}
console.log('без outbox: замовлень', N, '| втрачених подій', N - naive.size);

db.exec('DELETE FROM orders');
let sent = 0; const received = new Set();
for (let id = 1; id <= N; id++) {
  db.exec('BEGIN');
  db.prepare('INSERT INTO orders VALUES (?)').run(id);
  db.prepare('INSERT INTO outbox(order_id) VALUES (?)').run(id);
  db.exec('COMMIT');
}
let left;
while ((left = db.prepare('SELECT * FROM outbox WHERE published = 0').all()).length) {
  for (const row of left) {
    try {
      sent++; received.add(row.order_id);   // споживач дедуплікує за ID
      crash();                              // впали після публікації, до позначки
      db.prepare('UPDATE outbox SET published = 1 WHERE id = ?').run(row.id);
    } catch { break; }                      // «перезапуск»: починаємо цикл знову
  }
}
console.log('з outbox:   замовлень', N, '| втрачених', N - received.size, '| повторних відправлень', sent - N);
```

### Що має вийти

```text
без outbox: замовлень 10000 | втрачених подій 982
з outbox:   замовлень 10000 | втрачених 0 | повторних відправлень 1204
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Без outbox процес падає між записом у базу й публікацією, і близько 10 % подій зникають назавжди без жодної помилки в логах. З outbox утрат 0, зате з'явились повторні відправлення. Саме так виглядає at-least-once: втрати обміняли на дублі.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Прибери `received` як множину й рахуй повідомлення масивом. Скільки замовлень «відвантажили» двічі?
- Поміняй місцями публікацію й позначку `published = 1`. Що тепер: втрати чи дублі?
- Додай колонку `attempts` і відкладай рядок після п'яти невдач.

## Перевір себе

### Чому «зберегти в БД, потім опублікувати подію» — ненадійна послідовність навіть із retry?

Між двома діями процес може померти, і повторювати буде нікому: інформація про потребу публікації зникла разом із пам'яттю процесу. Outbox зберігає цей намір у тій самій транзакції, що й дані.
