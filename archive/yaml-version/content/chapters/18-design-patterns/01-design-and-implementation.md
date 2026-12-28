---
slug: design-and-implementation
title: Огляд патернів будови
titleEn: Design & implementation
videos:
- id: QocPWgXDMGY
  title: Every CLOUD Design Pattern Explained in 6 Minutes
  channel: Serket Studios
  duration: '5:37'
  note: Швидкий огляд каталогу
articles:
- title: Design and implementation patterns
  url: https://learn.microsoft.com/en-us/azure/architecture/patterns/category/design-implementation
- title: What Are Microservices Design Patterns? (IBM)
  url: https://www.ibm.com/think/topics/microservices-design-patterns
terms:
- term: Наскрізна турбота
  definition: 'Те, що потрібно всім сервісам: логи, TLS, права'
exercises:
- question: Чому «розумний gateway» з бізнес-правилами стає проблемою?
  answer: Кожна команда змушена змінювати спільний компонент, релізи знову в черзі. Це моноліт, що повернувся під іншою назвою.
---

## Простими словами

Програм стало двадцять. Кожній потрібно перевіряти, хто прийшов, шифрувати розмову, записувати, що сталось. Кожна команда пише це по-своєму, і щоразу хтось забуває. А ще є стара система, яку давно пора замінити, але на ній тримається весь бізнес.

Це вже не питання «як зробити функцію», а питання «як розставити частини, щоб вони не заважали одна одній».

**Патерни будови** відповідають саме на нього: що винести на спільний вхід, що поставити поруч із кожною програмою, як говорити з чужою системою і як міняти старе на нове, не зупиняючи роботу.

## Точніше

Патерни діляться на чотири групи:

- **Перед сервісами:** [gateway routing](/topics/gateway-routing), [aggregation](/topics/gateway-aggregation), [offloading](/topics/gateway-offloading), [BFF](/topics/backends-for-frontend).
- **Поруч із сервісом:** [sidecar](/topics/sidecar), [ambassador](/topics/ambassador).
- **Між старим і новим:** [strangler fig](/topics/strangler-fig), [anti-corruption layer](/topics/anti-corruption-layer).
- **Усередині платформи:** [leader election](/topics/leader-election), [external config store](/topics/external-config-store), [compute resource consolidation](/topics/compute-resource-consolidation).

До цієї ж групи роадмап відносить [CQRS](/topics/cqrs), [pipes and filters](/topics/pipes-and-filters) та [static content hosting](/topics/static-content-hosting), розібрані вище.

Спільна ідея — винести **наскрізні турботи** (TLS, автентифікація, повтори, логи) з бізнес-коду. Питання лише, куди саме: у бібліотеку, у проксі поруч чи в gateway попереду.

| Де | Плюс | Мінус |
|---|---|---|
| Бібліотека | Швидко, без мережі | Для кожної мови своя, оновлення в кожному сервісі |
| Sidecar | Будь-яка мова, оновлюється окремо | Ресурси на кожен екземпляр |
| Gateway | Одне місце | Спільна точка відмови, лише вхідний трафік |

## Схема: де стоїть кожен патерн

```flow
Клієнт -> Gateway: routing, offloading, aggregation -> BFF -> Сервіс + sidecar -[ambassador]-> Зовнішній API
Сервіс + sidecar -[anti-corruption layer]-> Стара система
Gateway: routing, offloading, aggregation -[strangler fig]-> Стара система
```

## Вибір місця для повторів і таймаутів

| Питання | Так → |
|---|---|
| Усі сервіси однією мовою? | Бібліотека |
| П'ять мов і платформна команда? | Sidecar / mesh |
| Правило стосується лише зовнішнього трафіку? | Gateway |
| Код не можна змінити? | Ambassador |

Обери **одне** місце для кожної турботи. Повтори в бібліотеці, sidecar і gateway разом дають 27 запитів замість одного.

## Розбір схеми

1. **Клієнт → Gateway.** Єдині двері. Тут TLS, перевірка токена, ліміти (offloading), вибір сервісу (routing) і, за потреби, складання відповіді (aggregation).
2. **Gateway → BFF.** Далі логіка під конкретний екран. Gateway про екрани нічого не знає.
3. **BFF → Сервіс + sidecar.** Sidecar стоїть поруч із сервісом і бере на себе шифрування, логи, метрики.
4. **Сервіс → Зовнішній API через ambassador.** Той самий сусід, але для вихідних викликів: повтори, таймаути.
5. **Сервіс → Стара система через anti-corruption layer.** Тут перекладають чужу мову на свою.
6. **Gateway → Стара система через strangler fig.** Частина адрес ще веде у старе, і щомісяця їх менше.

## Простіше: будинок
Gateway — вахтер у під'їзді: перевіряє перепустки в усіх. Sidecar — помічник у кожній квартирі. Ambassador — той самий помічник, коли йде у справах до міста замість тебе. Anti-corruption layer — перекладач для сусіда, який говорить іншою мовою. Strangler fig — ремонт кімната за кімнатою, поки в будинку живуть.

## З чого починати насправді
Для нового продукту з однією командою досить одного reverse proxy. BFF з'являється, коли є другий клієнт із іншими потребами. Sidecar — коли мов програмування кілька або потрібне шифрування між сервісами. ACL — у день, коли підключаєш першу чужу систему, і це єдиний патерн, який варто брати одразу: він коштує один файл.
