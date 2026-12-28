---
title: Асинхронний запит — відповідь
titleEn: Async request-reply
---

## Простими словами

Ти здаєш плівку в проявку. Ніхто не змушує стояти біля прилавка дві години. Дають квитанцію: «приходьте о четвертій». Прийшов раніше — кажуть «ще не готово», прийшов вчасно — забрав.

А браузер звик інакше: спитав і чекає відповіді тут-таки. Якщо вона не прийшла за пів хвилини, показує помилку, навіть коли робота нормально триває.

**Асинхронний запит — відповідь** дає браузеру квитанцію. Сервер одразу каже «прийняв, ось номер», а браузер час від часу питає за номером. Нічого не зависає, сторінку можна навіть закрити й повернутись пізніше.

## Точніше

Браузеру потрібен HTTP, а робота триває хвилини. Тримати з'єднання не можна: проксі й балансувальники типово обривають їх за 30–60 с, а користувач із метро втратить мережу.

```http
POST /exports                       → 202 Accepted
                                      Location: /exports/ex_9
                                      Retry-After: 3

GET /exports/ex_9                   → 200 { "status": "running", "progress": 35 }
GET /exports/ex_9                   → 200 { "status": "succeeded", "resultUrl": "/files/ex_9.csv" }
```

## Деталі, що відрізняють добру реалізацію

- **Валідуй до 202.** Помилки в параметрах повертай одразу як 400, а не через хвилину в статусі.
- **Помилка завдання ≠ помилка HTTP.** `GET` статусу повертає 200 зі `status: "failed"` і причиною.
- **Скасування:** `DELETE /exports/ex_9`.
- **Термін життя результату** — вкажи `expiresAt`.
- **Ідемпотентність:** подвійний клік не повинен створити два експорти.

Клієнт із TanStack Query:

```ts
useQuery({
  queryKey: ['export', id],
  queryFn: () => getExport(id),
  refetchInterval: (q) => (q.state.data?.status === 'running' ? 3000 : false),
});
```

## Автомат станів операції

```flow
queued -> running -[успіх]-> succeeded -[7 днів]-> expired
running -[помилка]-> failed
queued -[DELETE]-> cancelled
running -[DELETE]-> cancelling -> cancelled
```

**Розбір.** `cancelling` окремо від `cancelled`: скасування запиту не миттєве, воркер має помітити прапорець і зупинитись. `expired` пояснює клієнтові, чому файла вже немає, замість загадкового 404.

## Сервер цілком

```ts
app.post('/exports', async (req, res) => {
  const input = ExportInput.parse(req.body);                         // 400 одразу
  const key = req.header('Idempotency-Key')!;
  const op = await db.operations.insertOrGet({ key, status: 'queued', input }); // без дублів
  await queue.add('export', { id: op.id }, { jobId: op.id });
  res.status(202).location(`/exports/${op.id}`).set('Retry-After', '3').json({ id: op.id, status: op.status });
});
```

## Прогрес, якому можна вірити
Рахуй за одиницями роботи (`45 000 із 120 000 рядків`), а не за часом. Не відомо скільки — показуй етап: «Збираємо дані», «Формуємо файл». Відсоток, що завмер на 99, гірший за його відсутність.

## Скільки коштує polling
2 000 активних операцій, опитування раз на 3 с = 667 запитів/с, кожен читає один рядок за ключем. Для бази дрібниця, але відповідь краще кешувати на 1 с.

## Терміни

- **202 Accepted** — Запит прийнято, результату ще немає
- **Retry-After** — Через скільки секунд питати знову

## Вправа

### Користувач оновив сторінку. Як не загубити операцію?

Зберегти її ID в URL (`/exports/ex_9`) або показувати список останніх операцій користувача з сервера.

## Відео

- [How Polling can help you with long-running tasks](https://www.youtube.com/watch?v=DBU36FbPojI) · Software Developer Diaries · 7:34 · Опитування для довгих операцій
- [Asynchronous Request-Response Pattern](https://www.youtube.com/watch?v=6UC6btG3wVI) · CodeOpinion · 9:43 · Як дізнатись, що повідомлення оброблено
- [Avoiding long running HTTP API requests](https://www.youtube.com/watch?v=2yUnY61zdAk) · CodeOpinion · 7:24 · Уникаємо довгих HTTP-запитів

## Почитати

- [Asynchronous Request-Reply pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/async-request-reply)
- [Async Workflows with a REST API (AWS)](https://aws.amazon.com/blogs/architecture/managing-asynchronous-workflows-with-a-rest-api/)
