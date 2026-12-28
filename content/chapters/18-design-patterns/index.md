---
title: 'Хмарні патерни: будова'
titleEn: 'Cloud design patterns: Design & implementation'
---

Як ділити систему на частини, ставити щось перед сервісами й поруч із ними та як замінити старе, не зупиняючи роботу.

## Практика: Зомбі-лідер

Побачити, чому самої оренди недостатньо.

```js
// Оренда лідера, «зомбі» після паузи та fencing token
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lease = { owner: null, until: 0, term: 0 };
function acquire(me, ms) {
  if (lease.until > Date.now() && lease.owner !== me) return null;
  if (lease.owner !== me || lease.until <= Date.now()) lease.term++;   // нова епоха
  lease.owner = me; lease.until = Date.now() + ms; return lease.term;
}
async function scenario(fencing) {
  Object.assign(lease, { owner: null, until: 0, term: 0 });
  const store = { value: null, term: 0 };
  const write = (who, term) => {
    if (fencing && term < store.term) return console.log(`   ${who} (term ${term}): ВІДХИЛЕНО, сховище бачило ${store.term}`);
    Object.assign(store, { value: who, term }); console.log(`   ${who} (term ${term}): записано`);
  };
  const a = acquire('A', 50); write('A', a);
  await sleep(80);                                   // A завмер довше за оренду
  const b = acquire('B', 50); write('B', b);
  write('A', a);                                     // A прокинувся й думає, що він лідер
  console.log('   у сховищі лишилось значення від', store.value);
}
console.log('без fencing:'); await scenario(false);
console.log('з fencing:');   await scenario(true);
```

### Що має вийти

```text
без fencing:
   A (term 1): записано
   B (term 2): записано
   A (term 1): записано
   у сховищі лишилось значення від A
з fencing:
   A (term 1): записано
   B (term 2): записано
   A (term 1): ВІДХИЛЕНО, сховище бачило 2
   у сховищі лишилось значення від B
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Лідер A завмер, оренда минула, обрали B. Без fencing A прокинувся й затер запис нового лідера, і ніхто цього не помітив. З fencing сховище порівняло номери епох і відхилило застарілий запис. Захист стоїть **у сховищі**, а не в лідера: сам A не знає, що спізнився.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Збільш оренду до 200 мс. Проблема зникла? А якщо пауза триватиме 300?
- Змусь A перевіряти `lease.until` перед записом. Чому між перевіркою й записом усе одно лишається щілина?
- Перенеси `store` у SQLite і зроби перевірку одним `UPDATE … WHERE term <= ?`.

## Перевір себе

### Чим sidecar відрізняється від gateway?

Gateway один на систему й обробляє трафік, що входить ззовні. Sidecar окремий для кожного екземпляра сервісу й обслуговує його локально, зокрема виклики між сервісами.

### Під час міграції за strangler fig нову функцію перевели на 100 %, але старий код лишили «про всяк випадок». Чим це погано?

Треба підтримувати дві реалізації й синхронізувати їхні дані, хтось неодмінно змінить не ту. Визнач строк (наприклад, два тижні без повернень) і видаляй.

### Екземпляр взяв оренду лідера на 15 с і завмер на 20. Чи допоможе збільшити оренду до 60 с?

Лише зменшить імовірність і водночас подовжить паузу після справжньої смерті лідера. Коректне рішення — fencing token, який перевіряє сховище.
