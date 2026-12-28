---
slug: instrumentation
title: Інструментування
titleEn: Instrumentation
videos:
- id: hLvwoow3XTk
  title: 'OpenTelemetry: Simplifying Hybrid Cloud Monitoring'
  channel: IBM Technology
  duration: '5:40'
  note: OpenTelemetry за 6 хвилин
- id: gviWKCXwyvY
  title: Context Propagation makes OpenTelemetry awesome
  channel: Lightstep
  duration: '9:40'
  note: Передавання контексту між сервісами
articles:
- title: What is OpenTelemetry
  url: https://opentelemetry.io/docs/concepts/what-is-opentelemetry
- title: Instrumenting an application
  url: https://learn.microsoft.com/en-us/azure/architecture/best-practices/monitoring#instrumenting-an-application
terms:
- term: Span
  definition: 'Одна операція в трасі: початок, кінець, батько, атрибути'
- term: Context propagation
  definition: Передавання ID траси між сервісами
- term: Семплювання
  definition: Збереження лише частини трас
exercises:
- question: Траса обривається на черзі. Яка причина?
  answer: Контекст не поклали в заголовки повідомлення або не витягли на боці споживача, тож він почав нову трасу.
---

## Простими словами

Панель приладів у машині нічого не покаже, якщо всередині двигуна немає датчиків. Хтось мав їх туди вкрутити.

З програмою те саме: сама вона мовчить. Запит тривав чотири секунди, а куди вони пішли, невідомо: через десять сервісів пройшов, і кожен каже «я ні до чого».

**Інструментування** — це датчики в коді. Вони повідомляють: почав тут, закінчив там, ось скільки зайняло. Якщо кожен запит має власний номер, який передають далі, як посилка з трекінгом, видно весь його шлях і місце, де він застряг.

## Точніше

Код, який видає сигнали. Галузевий стандарт — **OpenTelemetry**: один набір API, а сховище (Grafana, Datadog, інше) змінюється без переписування застосунку.

## Траса й span

**Траса** — шлях одного запиту крізь усі сервіси. Складається зі **span** — відрізків роботи з початком, кінцем і батьком.

```flow
gateway 420 мс -> orders 390 мс -> payments 310 мс -> HTTP до банку 295 мс
```

Щоб сервіси знали, що належать до однієї траси, контекст передають заголовком `traceparent`. У чергах його кладуть у метадані повідомлення, інакше траса обірветься.

```ts
await tracer.startActiveSpan('checkout.charge', async (span) => {
  try {
    span.setAttribute('order.id', order.id);
    return await payments.charge(order);
  } catch (e) {
    span.recordException(e as Error);
    span.setStatus({ code: SpanStatusCode.ERROR });
    throw e;
  } finally { span.end(); }
});
```

Автоматичне інструментування HTTP, бази та черг дає більшість користі одразу. Вручну додавай лише бізнес-кроки.

**Семплювання.** Зберігати всі траси дорого. Head-based вирішує на початку («1 %»), tail-based — після завершення, тож може лишити всі помилкові й повільні. Другий корисніший, але складніший.

## Схема траси як водоспаду

| Span | Початок | Тривалість | Батько |
|---|---|---|---|
| gateway | 0 | 420 | — |
| auth | 5 | 12 | gateway |
| orders | 20 | 390 | gateway |
| db.select | 25 | 8 | orders |
| payments | 60 | 310 | orders |
| bank HTTP | 70 | 295 | payments |

**Як читати.** *Власний час* = тривалість мінус діти. payments: 310 − 295 = 15 мс, тобто сам сервіс швидкий. orders: 390 − 8 − 310 = 72 мс власного часу — ось де варто шукати. Банк — 295 мс, на нього не вплинеш, але можна не змушувати користувача чекати.

## Заголовок traceparent

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             │  └ trace-id: один на весь запит    └ span батька    └ 01 = записувати
             └ версія
```

## Передати контекст через чергу

```ts
const headers = {};
propagation.inject(context.active(), headers);          // відправник
await queue.publish('order.paid', body, { headers });
// споживач
const ctx = propagation.extract(context.active(), msg.headers);
context.with(ctx, () => tracer.startActiveSpan('handle order.paid', handler));
```

## Скільки зберігати
1 000 запитів/с × 15 span × 500 Б = 7,5 МБ/с = **650 ГБ на добу**. Tail-семплювання «усі помилки, усі повільні, 1 % решти» лишає близько 2–3 %.
