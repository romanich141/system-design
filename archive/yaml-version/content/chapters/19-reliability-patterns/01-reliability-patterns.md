---
slug: reliability-patterns
title: Чотири групи надійності
titleEn: Reliability patterns
videos:
- id: RfPNuaj5Ax0
  title: Top 5 Microservices Resilience Patterns
  channel: ByteMonk
  duration: '6:48'
  note: П'ять головних патернів стійкості
- id: Zgy1miPsTNs
  title: Fail-over and High-Availability (Explained by Example)
  channel: Hussein Nasser
  duration: '19:21'
  note: High availability на прикладах
- id: Xo9N25VI3VU
  title: Best practices to architect a reliable infrastructure
  channel: CloudEnthusiasts
  duration: '9:12'
  note: Практики надійності AWS Well-Architected
articles:
- title: Reliability Patterns (Microsoft)
  url: https://learn.microsoft.com/en-us/azure/architecture/framework/resiliency/reliability-patterns
- title: 'AWS Well-Architected: Reliability Pillar'
  url: https://docs.aws.amazon.com/wellarchitected/latest/framework/reliability.html
terms:
- term: Graceful degradation
  definition: Втрата частини функцій замість повної відмови
- term: Chaos engineering
  definition: Навмисні контрольовані збої для перевірки стійкості
exercises:
- question: Усі захисти є, а сервіс упав через одну залежність. Де дірка найімовірніше?
  answer: 'Виклик без таймауту: DNS, драйвер бази, стороння бібліотека. Один такий виклик займає ресурси безкінечно.'
---

## Простими словами

Щось зламається. Не «може», а точно: диск, мережа, чужий сервіс або власний код у п'ятницю ввечері. Питання не в тому, як цього уникнути, а в тому, що станеться потім. Чи згасне одна лампочка, чи весь будинок?

На кораблі для цього є водонепроникні відсіки, рятувальні шлюпки й запасний двигун. Жодна річ не рятує від усього, але разом вони дають змогу доплисти.

**Патерни надійності** — такий набір для програм. Одні не дають біді поширитись, інші помічають її раніше, треті повертають усе до ладу. Далі розберемо кожен окремо.

## Точніше

- **Availability (доступність)** — частка часу, коли система працює й відповідає.
- **High availability (висока доступність)** — архітектура, що тримає доступність попри збої компонентів завдяки надлишковості й автоматичному перемиканню.
- **Resiliency (стійкість)** — здатність пережити збій, обмежити його та відновитись.
- **Security (безпека)** — захист від зловмисних дій, які теж кладуть системи.

| Патерн | Доступність | Висока доступність | Стійкість | Безпека |
|---|---|---|---|---|
| [Deployment stamps](/topics/deployment-stamps) | ✓ | ✓ | | |
| [Geodes](/topics/geodes) | ✓ | ✓ | | |
| [Health endpoint monitoring](/topics/health-endpoint-monitoring) | ✓ | ✓ | ✓ | |
| [Queue-based load leveling](/topics/queue-based-load-leveling) | ✓ | | ✓ | |
| [Throttling](/topics/throttling) | ✓ | | | |
| [Bulkhead](/topics/bulkhead) | | ✓ | ✓ | |
| [Circuit breaker](/topics/circuit-breaker) | | ✓ | ✓ | |
| [Compensating transaction](/topics/compensating-transaction) | | | ✓ | |
| [Leader election](/topics/leader-election) | | | ✓ | |
| [Retry](/topics/retry) | | | ✓ | |
| [Scheduler agent supervisor](/topics/scheduler-agent-supervisor) | | | ✓ | |
| [Federated identity](/topics/federated-identity) | | | | ✓ |
| [Gatekeeper](/topics/gatekeeper) | | | | ✓ |
| [Valet key](/topics/valet-key) | | | | ✓ |

## Як вони працюють разом

Один виклик зовнішнього сервісу в зрілій системі захищений кількома шарами:

```flow
Виклик -> Bulkhead (є вільне місце?) -> Circuit breaker (сервіс живий?) -> Retry + jitter -> Таймаут на спробу -> Сервіс
```

Таймаут — основа: без нього решта не спрацює, бо завислий виклик не є помилкою. І завжди май відповідь на питання «що показати, якщо все це не допомогло?»: дані з кешу, спрощений екран, чесне повідомлення.

## Схема: один виклик крізь усі захисти

```seq
API -> Bulkhead: є місце? 7 з 10: так
Bulkhead -> Breaker: closed: пропустити
Breaker -> Рекомендації: спроба 1, таймаут 200 мс
Рекомендації -x Breaker: таймаут
Breaker -> Рекомендації: спроба 2 через 80 мс
Рекомендації -> Breaker: 200
Breaker -> API: дані, помилок 4 %
```

## Збираємо все в код

```ts
const getRecs = (userId: string) =>
  recsBulkhead.run(() =>
    recsBreaker.run(() =>
      retry(() => fetchJson(`/recs/${userId}`, { signal: AbortSignal.timeout(200) }), { attempts: 2, base: 100 })))
  .catch(() => cache.get(`recs:${userId}`) ?? []);          // останній рубіж
```

**Порядок важливий.** Bulkhead зовні: зайві відмовляються без жодної роботи. Breaker навколо retry: рахує підсумок, а не кожну спробу. Таймаут усередині: діє на спробу.

## Найгірший час відповіді
2 спроби × 200 мс + затримка до 100 мс = 500 мс. Це число й має бути меншим за бюджет рекомендацій на сторінці.

## Навчання катастрофам

| Вправа | Що перевіряємо |
|---|---|
| Убити випадковий екземпляр | Балансування, draining |
| Додати 2 с затримки до оплати | Таймаути, breaker |
| Вимкнути Redis | Поведінка без кешу |
| Відновити базу з бекапу | RTO насправді |

## Розбір схеми

1. **Bulkhead: 7 з 10.** Перше питання — чи є вільне місце. Було б 10 з 10, виклик відмовили б за мікросекунди, не торкаючись мережі.
2. **Breaker: closed.** Чи є сенс пробувати? Стан «closed» означає, що останнім часом сервіс відповідав.
3. **Спроба 1, таймаут 200 мс.** Сервіс міг і працювати, але довше за межу. Для нас це помилка.
4. **Спроба 2 через 80 мс.** Пауза випадкова. Зверни увагу: слот bulkhead зайнятий весь цей час, тому повтори теж треба враховувати в його розмірі.
5. **200 → дані, помилок 4 %.** Breaker записав один *успіх*, бо рахує підсумок обох спроб.

Кожен шар відповідає на своє питання: «чи є місце?», «чи варто?», «скільки чекати?», «чи спробувати ще?», «а що, як ні?».
