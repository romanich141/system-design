---
title: Антипатерни продуктивності
titleEn: Performance antipatterns
---

Десять способів зробити систему повільною. Кожен виглядає розумно на ноутбуці з десятьма записами й ламається під реальним навантаженням.

## Практика: Заблокований event loop

Виміряти, скільки мовчить сервер під час важкого розрахунку.

```js
// Важкий розрахунок у головному потоці проти worker_threads
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
function heavy() { let x = 0; for (let i = 0; i < 6e8; i++) x += i % 7; return x; }
if (!isMainThread) { parentPort.postMessage(heavy()); }
else {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function longestPause(work) {      // «серцебиття» раз на 10 мс: найбільша пауза = затримка всіх запитів
    let last = performance.now(), worst = 0;
    const beat = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last); last = n; }, 10);
    await sleep(50); await work(); await sleep(50); clearInterval(beat);
    return Math.round(worst);
  }
  console.log('у головному потоці :', await longestPause(async () => heavy()), 'мс тиші для всіх користувачів');
  console.log('у worker_threads   :', await longestPause(() => new Promise((ok) => new Worker(new URL(import.meta.url)).on('message', ok))), 'мс');

  const io = () => sleep(20);               // звернення до бази з RTT 20 мс
  let t = performance.now(); for (let i = 0; i < 30; i++) await io();
  const seq = performance.now() - t; t = performance.now(); await Promise.all(Array.from({ length: 30 }, io));
  console.log('30 запитів по черзі:', Math.round(seq), 'мс | разом:', Math.round(performance.now() - t), 'мс');
}
```

### Що має вийти

```text
у головному потоці : 778 мс тиші для всіх користувачів
у worker_threads   : 13 мс
30 запитів по черзі: 610 мс | разом: 20 мс
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Один розрахунок у головному потоці — сотні мілісекунд тиші для **всіх** користувачів. У `worker_threads` та сама робота майже непомітна. Нижній рядок — chatty I/O: 30 звернень по черзі тривають 30 × RTT, разом — один RTT.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Поділи `heavy` на шматки з `await setImmediate` між ними. Як змінились пауза й загальний час?
- Запусти 20 воркерів одночасно. Чи лишилась пауза малою? Чому?
- Встанови межу паралельності 5 для тридцяти звернень і порахуй очікуваний час перед запуском.

## Перевір себе

### Сервіс повільний, CPU застосунку 5 %, CPU бази 10 %. Де шукати?

Хтось чекає. Перевір чергу до пулу з'єднань, блокування в базі, послідовні мережеві виклики (chatty I/O) і синхронний I/O. Насичений ресурс тут не процесор.

### Три рівні системи роблять по 4 спроби кожен. Скільки запитів отримає база на один клік у гіршому випадку?

4 × 4 × 4 = 64. Повтори треба лишити на одному рівні й обмежити бюджетом.

### Чому збільшення пулу з'єднань з 20 до 500 може сповільнити базу?

База має, наприклад, 16 ядер. 500 одночасних запитів змагаються за процесор, пам'ять і блокування, а перемикання між ними коштує додатково. Краще черга перед невеликим пулом.
