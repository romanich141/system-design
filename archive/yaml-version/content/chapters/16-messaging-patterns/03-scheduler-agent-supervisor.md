---
slug: scheduler-agent-supervisor
title: Планувальник, агент, наглядач
titleEn: Scheduler agent supervisor
videos:
- id: Abetdn-dd0k
  title: Scheduler Agent Supervisor pattern
  channel: Palash on engineering
  duration: '12:52'
  note: Ролі патерну на прикладі
- id: C6Km1ernr0c
  title: Scheduler - Agent - Supervisor Architectural Pattern
  channel: Think. Design. Work Smart.
  duration: '34:21'
  note: Докладний розбір
articles:
- title: Scheduler Agent Supervisor pattern
  url: https://learn.microsoft.com/en-us/azure/architecture/patterns/scheduler-agent-supervisor
terms:
- term: Durable execution
  definition: Код, стан якого переживає перезапуск процесу
- term: Complete-by
  definition: Час, до якого крок має завершитись, інакше вважається завислим
exercises:
- question: Чому `complete_by` не можна поставити рівно середньому часу кроку?
  answer: Половина нормальних виконань буде «прострочена» й повториться даремно. Беруть із запасом понад p99.
---

## Простими словами

Ти організовуєш весілля: ресторан, фотограф, музика. Кожному дзвониш, кожен може не відповісти або забути. Щоб нічого не загубити, ти ведеш список: кому дзвонив, хто підтвердив, до якого числа чекаєш. А подруга щодня переглядає його й каже: «фотограф мав відповісти вчора, подзвони ще раз».

У програмах довга справа з багатьох кроків має ту саму проблему: на будь-якому можна застрягнути, а той, хто керує, може й сам вимкнутись.

У цьому патерні три ролі: хтось **веде список**, хтось **робить кожен крок**, а хтось **перевіряє, чи нічого не зависло**. Завдяки списку справу можна продовжити навіть після повного вимкнення.

## Точніше

**Проблема.** Процес із кількох віддалених кроків: зарезервувати товар → списати гроші → замовити доставку. Будь-який крок може впасти або зависнути, а сам координатор — перезавантажитись посередині.

**Рішення.** Три ролі та спільне сховище стану:

- **Scheduler** — веде процес: записує кожен крок і його стан, запускає агентів.
- **Agent** — виконує один виклик до зовнішнього сервісу, має таймаут і повтори.
- **Supervisor** — періодично переглядає стан, знаходить завислі або невдалі кроки й просить Scheduler повторити чи скасувати.

```flow
Scheduler -[стан кроків]-> Сховище стану
Scheduler -> Агент -> Зовнішній сервіс
Supervisor -[шукає прострочені кроки]-> Сховище стану
Supervisor -[повторити / компенсувати]-> Scheduler
```

| Крок | Стан | Виконати до | Спроб |
|---|---|---|---|
| reserve_stock | done | — | 1 |
| charge_card | running | 14:02:10 | 2 |
| ship_order | pending | — | 0 |

О 14:02:11 наглядач бачить прострочений `charge_card`. Чи списано гроші — невідомо, тому крок мусить бути [ідемпотентним](/topics/idempotent-operations).

Наглядачів запускають кілька, а працює один — тут потрібен [вибір лідера](/topics/leader-election).

> Сьогодні цей патерн рідко пишуть руками. Його готові реалізації — Temporal, AWS Step Functions, Azure Durable Functions, Cloudflare Workflows. Розуміння ролей допомагає збагнути, що саме вони роблять за тебе.

## Схема: відновлення після падіння

```seq
Scheduler -> Стан: charge_card = running, до 14:02:10
Scheduler -> Агент оплати: списати 500, ключ o81-charge
Агент оплати -> Банк: POST, ключ o81-charge
Агент оплати -x Scheduler: процес помер
Supervisor -> Стан: що прострочено?
Стан -> Supervisor: charge_card, спроба 1
Supervisor -> Scheduler: повторити
Scheduler -> Агент оплати: списати 500, ключ o81-charge
Банк -> Агент оплати: уже виконано, ось результат
Агент оплати -> Scheduler: успіх
```

**Розбір.** Ніхто не знав, чи списано гроші. Однаковий ключ `o81-charge` зробив повтор безпечним: банк повернув попередній результат. Ключ будується з ID процесу й кроку, а не випадково, тож він той самий після будь-якого падіння.

## Мінімальна реалізація на PostgreSQL

```ts
// supervisor: раз на 5 секунд
const stuck = await db.query(`UPDATE steps SET status = 'pending', attempts = attempts + 1
  WHERE status = 'running' AND complete_by < now() AND attempts < 5 RETURNING id`);
const dead = await db.query(`UPDATE processes SET status = 'compensating'
  WHERE id IN (SELECT process_id FROM steps WHERE attempts >= 5 AND status = 'running')
  AND status = 'active' RETURNING id`);
```

## Durable execution: той самий патерн, прихований у бібліотеці

```ts
export async function orderWorkflow(o: Order) {   // Temporal-подібний код
  await reserveStock(o);     // результат кожного кроку збережено
  await chargeCard(o);       // після падіння процес «програється» і продовжить звідси
  await sleep('2 days');     // так, справді два дні: стан у сховищі, а не в пам'яті
  await askForReview(o);
}
```
