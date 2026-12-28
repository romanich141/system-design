---
title: Система доменних імен
titleEn: Domain name system
---

Перший крок кожного запиту. DNS перетворює ім'я на IP-адресу, а ще це найдешевший глобальний балансувальник.

## Практика: Власний DNS-сервер і TTL

Побачити, чому після зміни адреси частина користувачів ще ходить на стару.

```js
// Власний DNS-сервер на 40 рядків і резолвер із кешем за TTL
import dgram from 'node:dgram';
import { Resolver } from 'node:dns/promises';
let address = '10.0.0.1', asked = 0;
const TTL = 2;

const server = dgram.createSocket('udp4');
server.on('message', (q, from) => {
  asked++;
  let end = 12; while (q[end] !== 0) end += q[end] + 1; end += 5;  // кінець питання
  const head = Buffer.from(q.subarray(0, 12));
  head.writeUInt16BE(0x8180, 2);                                   // це відповідь, без помилок
  head.writeUInt16BE(1, 6); head.writeUInt16BE(0, 8); head.writeUInt16BE(0, 10);
  const ans = Buffer.alloc(16);
  ans.writeUInt16BE(0xc00c, 0);                                    // ім'я: див. байт 12
  ans.writeUInt16BE(1, 2); ans.writeUInt16BE(1, 4);                // тип A, клас IN
  ans.writeUInt32BE(TTL, 6); ans.writeUInt16BE(4, 10);
  address.split('.').forEach((b, i) => (ans[12 + i] = Number(b)));
  server.send(Buffer.concat([head, q.subarray(12, end), ans]), from.port, from.address);
});
await new Promise((r) => server.bind(5355, '127.0.0.1', r));

const upstream = new Resolver(); upstream.setServers(['127.0.0.1:5355']);
const cache = new Map();
async function resolve(name) {
  const hit = cache.get(name);
  if (hit && hit.until > Date.now()) return `${hit.ip} (кеш)`;
  const [r] = await upstream.resolve4(name, { ttl: true });
  cache.set(name, { ip: r.address, until: Date.now() + r.ttl * 1000 });
  return `${r.address} (запит до сервера)`;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
console.log('0,0 с', await resolve('shop.test'));
address = '10.0.0.2';
console.log('--- адресу змінено на 10.0.0.2 ---');
await sleep(500); console.log('0,5 с', await resolve('shop.test'));
await sleep(1000); console.log('1,5 с', await resolve('shop.test'));
await sleep(700); console.log('2,2 с', await resolve('shop.test'));
console.log('запитів до авторитетного сервера:', asked);
server.close();
```

### Що має вийти

```text
0,0 с 10.0.0.1 (запит до сервера)
--- адресу змінено на 10.0.0.2 ---
0,5 с 10.0.0.1 (кеш)
1,5 с 10.0.0.1 (кеш)
2,2 с 10.0.0.2 (запит до сервера)
запитів до авторитетного сервера: 2
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Адресу змінили майже одразу, а клієнт дізнався про це лише після двох секунд, коли минув TTL. На 1,5 с він упевнено йшов на адресу, якої вже немає. Авторитетний сервер при цьому отримав лише 2 запити замість 4: кеш економить і водночас затримує зміни.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Постав `TTL = 0`. Скільки запитів отримає сервер? Уяви це для мільйона користувачів.
- Поверни дві адреси (`answers = 2`) і обирай випадкову: вийде round-robin DNS.
- Запусти `dig @127.0.0.1 -p 5355 shop.test` паралельно, прибравши `server.close()`, і знайди TTL у відповіді.

## Перевір себе

### Ти змінив A-запис із TTL 86400, а старий сервер вимкнув за годину. Що станеться?

Клієнти, чиї резолвери закешували стару адресу, до 24 годин отримуватимуть помилку з'єднання. Треба було заздалегідь знизити TTL, а старий сервер тримати щонайменше один старий TTL після перемикання.
