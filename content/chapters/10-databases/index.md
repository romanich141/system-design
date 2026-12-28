---
title: Бази даних
titleEn: Databases
---

Застосунок легко клонувати, базу — ні, бо в ній стан. Тому саме база найчастіше стає вузьким місцем, і рішення про неї найважче змінити потім.

## Практика: Мільйон рядків і три індекси

Навчитись читати план і побачити ціну `OFFSET`.

```js
// Мільйон замовлень: перебір, простий індекс, складений індекс
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY, user_id INT, status TEXT, created_at INT, total INT);
  WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1000000)
  INSERT INTO orders SELECT i, abs(random()) % 2000, CASE WHEN i % 10 THEN 'paid' ELSE 'new' END, i, i % 900 FROM n;`);

const sql = `SELECT * FROM orders WHERE user_id = 42 AND status = 'paid' ORDER BY created_at DESC LIMIT 20`;
function measure(title) {
  const q = db.prepare(sql); q.all();
  const t = performance.now(); for (let i = 0; i < 20; i++) q.all();
  console.log(`\n${title}: ${((performance.now() - t) / 20).toFixed(3)} мс`);
  for (const r of db.prepare('EXPLAIN QUERY PLAN ' + sql).all()) console.log('   ', r.detail);
}
measure('без індексу');
db.exec('CREATE INDEX a ON orders(user_id)');
measure('індекс (user_id)');
db.exec('CREATE INDEX b ON orders(user_id, status, created_at)');
measure('індекс (user_id, status, created_at)');

const page = (q, ...a) => { const s = db.prepare(q); const t = performance.now(); for (let i = 0; i < 5; i++) s.all(...a); return ((performance.now() - t) / 5).toFixed(3); };
console.log('\nсторінка 45 000: OFFSET', page('SELECT * FROM orders ORDER BY id LIMIT 20 OFFSET 900000'), 'мс | курсор', page('SELECT * FROM orders WHERE id > ? ORDER BY id LIMIT 20', 900000), 'мс');
```

### Що має вийти

```text
без індексу: 24.494 мс
    SCAN orders
    USE TEMP B-TREE FOR ORDER BY

індекс (user_id): 0.266 мс
    SEARCH orders USING INDEX a (user_id=?)
    USE TEMP B-TREE FOR ORDER BY

індекс (user_id, status, created_at): 0.020 мс
    SEARCH orders USING INDEX b (user_id=? AND status=?)

сторінка 45 000: OFFSET 7.082 мс | курсор 0.016 мс
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Без індексу — `SCAN` і ще одне сортування. Простий індекс прискорив майже в сто разів, але `USE TEMP B-TREE` лишився: база сортує все знайдене. Складений індекс прибрав і сортування, бо рядки в ньому вже впорядковані як треба. Пагінація через `OFFSET` читає й викидає 900 000 рядків, курсор — жодного.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Поміняй порядок колонок на `(created_at, user_id, status)`. Що скаже план?
- Прибери `status` з умови. Чи зникне сортування з індексом `b`?
- Заміряй вставку 100 000 рядків без індексів і з двома.

## Перевір себе

### Таблиця повідомлень чату шардована за messageId. Чим це погано?

Щоб відкрити розмову, треба опитати всі шарди й злити результати, тож затримка визначається найповільнішим. Ключ chatId тримає розмову на одному шарді й дозволяє читати її послідовно.

### Є індекс (country, created_at). Чи допоможе він запиту WHERE created_at > '2026-12-01'?

Майже ні. Індекс упорядкований спочатку за країною, тож потрібні дати розкидані по всіх країнах. Потрібен окремий індекс на created_at.

### Чому реплікація не допоможе системі, де 90 % навантаження — записи?

Кожна репліка мусить застосувати всі ті самі записи, тож вони не розподіляються, а множаться. Потрібно ділити дані: федерація або шардинг.
