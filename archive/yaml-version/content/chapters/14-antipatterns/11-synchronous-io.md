---
slug: synchronous-io
title: Синхронний ввід-вивід
titleEn: Synchronous I/O
videos:
- id: wB9tIg209-8
  title: Non-blocking I/O and how Node uses it
  channel: Studying With Alex
  duration: '8:29'
  note: Non-blocking I/O простими словами
- id: cCOL7MC4Pl0
  title: Jake Archibald on the web browser event loop
  channel: JSConf
  duration: '35:12'
  note: Event loop від Jake Archibald
articles:
- title: Synchronous I/O antipattern
  url: https://learn.microsoft.com/en-us/azure/architecture/antipatterns/synchronous-io/
- title: Blocking vs Non-Blocking (Node.js)
  url: https://nodejs.org/learn/asynchronous-work/overview-of-blocking-vs-non-blocking
terms:
- term: Неблокуючий I/O
  definition: Операція повертає керування одразу, результат приходить подією
- term: libuv
  definition: 'Бібліотека Node.js: event loop і пул потоків для файлів та DNS'
exercises:
- question: '`fs.promises.readFile` на 100 файлах одночасно не прискорює понад 4. Чому?'
  answer: Файлові операції Node виконує пул libuv, типово 4 потоки. Мережа його не використовує. Розмір змінює `UV_THREADPOOL_SIZE`.
---

## Простими словами

Ти поставив чайник і стоїш, дивишся на нього, поки закипить. П'ять хвилин ти не робиш нічого, хоча міг би нарізати хліб, помити чашку й відповісти на повідомлення.

Програма, яка читає файл або питає базу, часто так і стоїть над чайником. Процесор вільний, але зайнятий чеканням. Якщо таких «стоячих» багато, система вичерпала всіх працівників, хоча насправді ніхто не працює.

**Синхронний ввід-вивід** — це чекання з порожніми руками. Правильно поставити чайник, зайнятись іншим і повернутись на свисток. Саме так один працівник встигає обслужити тисячі людей.

## Точніше

Потік чекає на диск чи мережу, нічого не роблячи, але займаючи пам'ять. Модель «один потік на запит» із 200 потоками й запитами до бази по 500 мс обслужить щонайбільше 400 запитів/с, а процесор при цьому відпочиватиме.

**Неблокуючий I/O** віддає очікування операційній системі. Один потік обслуговує тисячі з'єднань, бо більшість часу вони просто чекають.

```ts
const data = fs.readFileSync('report.csv');           // зупиняє ВЕСЬ процес Node
const data = await fs.promises.readFile('report.csv'); // поки чекаємо, обробляємо інших
```

У Node.js `*Sync`-функції допустимі під час старту й у CLI, але не в обробнику запиту.

## Послідовно — теж втрата

```ts
const user = await getUser(id);      // 80 мс
const cart = await getCart(id);      // 80 мс → разом 160
const [user, cart] = await Promise.all([getUser(id), getCart(id)]); // 80
```

**Обмеження:** асинхронність не прискорює обчислення. `JSON.parse` на 100 МБ заблокує event loop незалежно від `async` навколо. І `Promise.all` на 10 000 елементів завалить базу, тож обмежуй паралельність.

## Схема: один потік, два запити

```seq
Запит A -> Event loop: старт
Event loop -> База: запит A, не чекаємо
Запит B -> Event loop: старт
Event loop -> База: запит B
База -> Event loop: відповідь B
Event loop -> Запит B: готово
База -> Event loop: відповідь A
Event loop -> Запит A: готово
```

**Розбір.** Потік зайнятий лише мікросекунди на кожному кроці, а решту часу чекають сокети. Тому один процес Node тримає тисячі запитів, але лише поки жоден крок не рахує довго.

## Потоки проти event loop

| | 200 потоків | Event loop |
|---|---|---|
| Пам'ять на з'єднання | ~1 МБ стеку | Десятки КБ |
| 10 000 з'єднань | ~10 ГБ | ~0,5 ГБ |
| Один важкий розрахунок | Гальмує один запит | Гальмує всіх |

## Обмежена паралельність

```ts
async function mapLimit<T, R>(xs: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => {
    while (i < xs.length) { const k = i++; out[k] = await f(xs[k]); }
  }));
  return out;
}
await mapLimit(userIds, 10, sendReport); // 10 000 елементів, одночасно 10
```

`k = i++` безпечне: між читанням і збільшенням немає `await`, тож інший «воркер» не втрутиться.
