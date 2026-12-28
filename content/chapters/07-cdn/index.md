---
title: Мережі доставки контенту
titleEn: CDN
---

Швидкість світла не обдуриш: пакет із Києва в Каліфорнію й назад летить понад 100 мс. CDN вирішує це найпростішим способом — кладе копію поруч із користувачем.

## Практика: Маленький CDN із stale-while-revalidate

Побачити різницю між HIT, STALE і MISS у мілісекундах.

```js
// Pull CDN у мініатюрі: max-age, stale-while-revalidate, ETag
import http from 'node:http';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let version = 1, full = 0, notModified = 0;

const origin = http.createServer(async (req, res) => {
  await sleep(300);                                   // origin далеко й повільний
  const etag = `"v${version}"`;
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) { notModified++; return res.writeHead(304).end(); }
  full++; res.end(`вміст ${version}`);
}).listen(4001);

const MAX_AGE = 1000, SWR = 2000; let copy = null;
async function refresh() {
  const r = await fetch('http://localhost:4001/', { headers: copy ? { 'If-None-Match': copy.etag } : {} });
  copy = r.status === 304 ? { ...copy, at: Date.now() } : { body: await r.text(), etag: r.headers.get('etag'), at: Date.now() };
}
async function edge() {
  const t = performance.now(); let state;
  const age = copy ? Date.now() - copy.at : Infinity;
  if (age < MAX_AGE) state = 'HIT';
  else if (age < MAX_AGE + SWR) { state = 'STALE'; refresh(); }  // віддаємо старе, оновлюємо у фоні
  else { state = 'MISS'; await refresh(); }
  return `${state.padEnd(5)} ${String(Math.round(performance.now() - t)).padStart(3)} мс  ${copy.body}`;
}
console.log('0,0 с ', await edge());
console.log('0,3 с ', await edge());
await sleep(1100); version = 2; console.log('--- на origin нова версія ---');
console.log('1,4 с ', await edge());
await sleep(500);  console.log('1,9 с ', await edge());
await sleep(1200); console.log('3,1 с ', await edge());
await sleep(500);  console.log('повних відповідей origin:', full, '| 304:', notModified);
origin.close(); origin.closeAllConnections();
```

### Що має вийти

```text
0,0 с  MISS  339 мс  вміст 1
0,3 с  HIT     0 мс  вміст 1
--- на origin нова версія ---
1,4 с  STALE   1 мс  вміст 1
1,9 с  HIT     0 мс  вміст 2
3,1 с  STALE   1 мс  вміст 2
повних відповідей origin: 2 | 304: 1
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Лише перший запит чекав 300 мс. На 1,4 с користувач миттєво отримав **стару** версію, і саме його запит запустив оновлення: на 1,9 с уже видно нову. На 3,1 с вміст не змінився, тож origin відповів коротким 304.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Прибери SWR (`SWR = 0`). Хто тепер платить 300 мс і як часто?
- Почекай 4 секунди між запитами. Чому вийшов MISS, хоча копія є?
- Запусти 20 паралельних `edge()` на порожньому кеші. Скільки запитів прийшло до origin? Додай об'єднання однакових запитів.

## Перевір себе

### HTML-сторінка закешована в CDN на 1 годину, а JS-файли мають хеші в назві. Після деплою старі JS видалено. Що побачить користувач?

Протягом години CDN віддаватиме старий HTML із посиланнями на видалені файли — отримаємо 404 і білий екран. Треба тримати старі файли кілька днів після деплою, а HTML кешувати дуже коротко або інвалідувати під час релізу.
