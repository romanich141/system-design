---
slug: sql-tuning
title: Оптимізація SQL
titleEn: SQL tuning
videos:
- id: BHwzDmr6d7s
  title: Secret To Optimizing SQL Queries
  channel: ByteByteGo
  duration: '5:57'
  note: Порядок виконання запиту
- id: BIlFTFrEFOI
  title: SQL indexing best practices
  channel: CockroachDB
  duration: '4:08'
  note: Практика індексів
articles:
- title: Query Optimization for Mere Humans in PostgreSQL
  url: https://towardsdatascience.com/query-optimization-for-mere-humans-in-postgresql-875ab864390a/
- title: Query Optimization
  url: https://system-design.muthu.co/posts/performance/query-optimization/index.html
terms:
- term: Seq Scan
  definition: Повний перебір таблиці
- term: Index Scan
  definition: Пошук за індексом, а потім читання рядка з таблиці
- term: Селективність
  definition: Яку частку рядків відбирає умова
- term: Покривний індекс
  definition: Містить усі потрібні колонки, таблицю читати не треба
exercises:
- question: План оцінює 10 рядків, а реально їх 500 000. Чим це небезпечно?
  answer: Планувальник обирає стратегію за оцінкою. Для 10 рядків він візьме вкладений цикл, який на 500 000 працюватиме хвилини. Оновлюють статистику (`ANALYZE`) або створюють розширену для залежних колонок.
---

## Простими словами

Ти шукаєш слово «шардинг» у товстій книжці. Без покажчика доведеться гортати всі вісімсот сторінок. З покажчиком — подивився на літеру «Ш», побачив номер сторінки, відкрив.

База поводиться так само. Без підказок вона перебирає мільйони рядків заради двадцяти. Сторінка сайту відкривається п'ять секунд, і всім здається, що «потрібен потужніший сервер», хоча бракує одного рядка коду.

**Оптимізація SQL** — це вміння побачити, *як саме* база шукає відповідь, і допомогти їй шукати коротшим шляхом. Найчастіше це найдешевше прискорення з усіх можливих: хвилина роботи, а запит швидший у тисячу разів.

## Точніше

Почни з вимірювання, а не здогадів. `pg_stat_statements` покаже запити, які з'їдають найбільше часу *сумарно*: запит на 5 мс, що виконується мільйон разів, важливіший за звіт на 10 секунд раз на добу. Далі — `EXPLAIN ANALYZE`.

```sql
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 20;
-- Seq Scan on orders (rows=8000000) ... 2100 ms   ← читає всю таблицю

CREATE INDEX CONCURRENTLY ON orders (user_id, created_at DESC);
-- Index Scan ... 0.3 ms
```

## Складені індекси

Індекс `(user_id, created_at)` відсортований як телефонна книга: спочатку прізвище, потім ім'я. Він допоможе для `user_id = 42` і для `user_id = 42 AND created_at > …`, але не для самого `created_at > …`: шукати всіх Іванів у книзі, впорядкованій за прізвищем, доведеться перебором. **Порядок:** спочатку колонки з рівністю, потім із діапазоном чи сортуванням.

## Чому індекс не використовується

- Функція над колонкою: `WHERE lower(email) = …` потребує індексу на `lower(email)`.
- Шаблон із початковим відсотком: `LIKE '%text'`.
- Умова повертає велику частку таблиці, тож перебір справді дешевший.
- Застаріла статистика: виконай `ANALYZE`.

## Часті перемоги

- **Пагінація курсором.** `OFFSET 100000` змушує прочитати й викинути 100 000 рядків. `WHERE (created_at, id) < ($1, $2) ORDER BY created_at DESC, id DESC LIMIT 20` однаково швидкий на будь-якій сторінці.
- **Лише потрібні колонки** замість `SELECT *`: інколи запит вдається закрити самим індексом.
- **Короткі транзакції.** Не роби HTTP-викликів між `BEGIN` і `COMMIT`: увесь цей час тримаються блокування.
- **Уникати N+1**, див. [Chatty I/O](/topics/chatty-io).

## Читаємо план рядок за рядком

```sql
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE user_id = 42 AND status = 'paid' ORDER BY created_at DESC LIMIT 20;

Limit  (actual time=812.4..812.5 rows=20)
  ->  Sort  (actual time=812.4..812.4 rows=20)      Sort Key: created_at DESC
        ->  Seq Scan on orders  (actual time=0.1..790.2 rows=1350)
              Filter: (user_id = 42 AND status = 'paid')
              Rows Removed by Filter: 7998650
              Buffers: shared hit=1200 read=88000
```

**Читай ізсередини назовні:**

1. `Seq Scan` — прочитали всю таблицю.
2. `Rows Removed by Filter: 7998650` — викинули 99,98 % прочитаного. Це головний симптом відсутнього індексу.
3. `read=88000` — сторінок із диска: 88 000 × 8 КБ ≈ 690 МБ заради 20 рядків.
4. `Sort` — відсортували 1 350 рядків, щоб узяти 20.

Після `CREATE INDEX ON orders (user_id, status, created_at DESC)`: база одразу стає на потрібне місце й читає 20 рядків підряд, сортування зникає, близько 5–25 сторінок замість 89 000.

## Який запит який індекс використає
Індекс `(user_id, status, created_at)`:

| Умова | Користь |
|---|---|
| `user_id = 1` | Так |
| `user_id = 1 AND status = 'paid'` | Так, повна |
| `user_id = 1 ORDER BY created_at` | Часткова: `status` посередині ламає порядок |
| `status = 'paid'` | Майже ні: немає першої колонки |
| `user_id = 1 AND created_at > …` | Часткова: звузить лише за `user_id` |

## Покривний і частковий індекси

```sql
CREATE INDEX ON orders (user_id, created_at DESC) INCLUDE (total);      -- запит закриється самим індексом
CREATE INDEX ON orders (created_at) WHERE status = 'pending';           -- у 100 разів менший
```
