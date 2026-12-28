---
title: Асинхронність
titleEn: Asynchronism
---

Коли сервіси спілкуються через чергу, один може впасти, а другий цього не помітить. Плата за це — інша модель мислення: результат буде, але не зараз.

## Практика: Платіж, який натиснули п'ять разів

Переконатись, що перевірка `if` не захищає від подвійного списання.

```js
// Платіж із повторами: перевірка if проти унікального ключа
import { DatabaseSync } from 'node:sqlite';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE payments(id INTEGER PRIMARY KEY, amount INT);
         CREATE TABLE keys(key TEXT PRIMARY KEY, response TEXT)`);
const charged = () => db.prepare('SELECT coalesce(sum(amount), 0) s FROM payments').get().s;
const pay = async () => { await sleep(Math.random() * 20); db.exec('INSERT INTO payments(amount) VALUES (100)'); return 'сплачено'; };

const seen = new Set();
async function withIf(key) {
  if (seen.has(key)) return 'повтор';
  const r = await pay(); seen.add(key); return r;      // між перевіркою й записом минає час
}
async function withKey(key) {
  const mine = db.prepare('INSERT OR IGNORE INTO keys(key) VALUES (?)').run(key).changes === 1;
  if (mine) { const r = await pay(); db.prepare('UPDATE keys SET response = ? WHERE key = ?').run(r, key); return r; }
  for (;;) {                                           // хтось уже виконує: чекаємо його відповідь
    const { response } = db.prepare('SELECT response FROM keys WHERE key = ?').get(key);
    if (response) return response;
    await sleep(5);
  }
}
for (const [name, f] of [['без ключа      ', () => pay()], ['перевірка if   ', withIf], ['унікальний ключ', withKey]]) {
  db.exec('DELETE FROM payments');
  const answers = await Promise.all(Array.from({ length: 5 }, () => f('намір-1')));
  console.log(name, '| 5 одночасних повторів → списано', charged(), 'грн | відповіді:', [...new Set(answers)].join(', '));
}
```

### Що має вийти

```text
без ключа       | 5 одночасних повторів → списано 500 грн | відповіді: сплачено
перевірка if    | 5 одночасних повторів → списано 500 грн | відповіді: сплачено
унікальний ключ | 5 одночасних повторів → списано 100 грн | відповіді: сплачено
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Перевірка `if` списала 500 грн так само, як і повна відсутність захисту: усі п'ять повторів перевірили ключ **до** того, як перший устиг його записати. Унікальний ключ у базі дозволив рівно одне списання, а решта дочекалась тієї самої відповіді.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Нехай `pay` після списання кидає помилку. Клієнт повторить: що станеться з ключем без відповіді? Як це виправити?
- Додай хеш тіла запиту й відмову, якщо з тим самим ключем прийшла інша сума.
- Опиши, чому `Set` у пам'яті не допоміг би на двох серверах, навіть якби гонки не було.

## Перевір себе

### Черга гарантує at-least-once. Споживач шле email. Як не надіслати двічі?

Повністю виключити не можна, бо поштовий сервіс — зовнішня дія. Зменшуємо ризик: перед відправкою записуємо ID повідомлення з унікальним ключем і передаємо цей ключ поштовому сервісу, якщо він підтримує ідемпотентність.

### Надходить 500 повідомлень/с, один воркер обробляє 60/с. Скільки воркерів потрібно?

500 / 60 ≈ 8,3, тож мінімум 9 лише щоб встигати. Із запасом на піки та щоб розгрібати накопичене — 12–13. Якщо це Kafka, стільки ж потрібно й партицій.
