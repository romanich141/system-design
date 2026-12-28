---
title: Комунікація
titleEn: Communication
---

Сервіси домовляються через протоколи. Унизу — TCP і UDP, вище — HTTP, а над ним стилі API: REST, RPC, gRPC, GraphQL.

## Практика: Втрачені правки й ціна з'єднань

Побачити оптимістичне блокування та навіщо потрібен keep-alive.

```js
// Оптимістичне блокування через ETag / If-Match і ціна нового з'єднання
import http from 'node:http';
let doc = { v: 1, text: 'чернетка' };
const server = http.createServer(async (req, res) => {
  if (req.method === 'PUT') {
    const want = req.headers['if-match'];
    if (want && want !== `"${doc.v}"`) return res.writeHead(412).end();
    let body = ''; for await (const c of req) body += c;
    doc = { v: doc.v + 1, text: body };
  }
  res.setHeader('ETag', `"${doc.v}"`); res.end(doc.text);
}).listen(4301);
const url = 'http://localhost:4301';
const put = (body, etag) => fetch(url, { method: 'PUT', body, headers: etag ? { 'If-Match': etag } : {} });

await put('правки Ані'); await put('правки Бориса');
console.log('без If-Match: ', doc.text, '← правки Ані зникли');
const etag = (await fetch(url)).headers.get('etag');
const a = await put('правки Ані', etag), b = await put('правки Бориса', etag);
console.log('з If-Match:   ', doc.text, '| Аня', a.status, '| Борис', b.status);

const get = (agent) => new Promise((ok) => http.get(url, { agent }, (r) => r.resume().on('end', ok)));
for (const keepAlive of [false, true]) {
  const agent = new http.Agent({ keepAlive }); let conns = 0;
  const count = () => conns++; server.on('connection', count);
  for (let i = 0; i < 200; i++) await get(agent);
  server.off('connection', count); agent.destroy();
  console.log('keep-alive', keepAlive, '→ TCP-з\'єднань на 200 запитів:', conns);
}
server.close(); server.closeAllConnections();
```

### Що має вийти

```text
без If-Match:  правки Бориса ← правки Ані зникли
з If-Match:    правки Ані | Аня 200 | Борис 412
keep-alive false → TCP-з'єднань на 200 запитів: 200
keep-alive true → TCP-з'єднань на 200 запитів: 1
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Без `If-Match` правки Ані зникли, і ніхто не отримав помилки. З ним Борис побачив 412 і може об'єднати зміни. Друга частина: без keep-alive 200 запитів — це 200 рукостискань TCP, з ним — одне.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Додай Борисові автоматичний цикл: 412 → перечитати → застосувати свою зміну → повторити.
- Додай у сервер затримку 50 мс на кожне *нове* з'єднання, імітуючи далекий сервер. Скільки триватимуть 200 запитів у двох режимах?
- Зроби `If-Match` обов'язковим і повертай 428, якщо його немає.

## Перевір себе

### Чому HTTP/2 не розв'язав head-of-line blocking повністю?

Він прибрав його на рівні HTTP, але всі потоки йдуть одним TCP-з'єднанням. TCP гарантує порядок байтів, тож втрачений пакет затримує всі потоки, поки його не перенадішлють. HTTP/3 обходить це завдяки QUIC, де потоки незалежні.

### Сервіс A має таймаут 2 с на виклик B, а B чекає C до 10 с. Що не так?

A відмовиться через 2 с, а B ще 8 с триматиме з'єднання, потік і пам'ять заради відповіді, яку ніхто не чекає. Під навантаженням це вичерпає ресурси B. Таймаути мають зменшуватись углиб, а краще передавати загальний дедлайн.
