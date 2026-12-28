---
title: 'Хмарні патерни: дані'
titleEn: 'Cloud design patterns: Data management'
---

Де тримати дані, у якій формі та як не дати читанням заважати записам. Кілька патернів уже розібрано раніше, тут на них є посилання, щоб не втратити жодного вузла роадмапу.

## Практика: Рахунок на подіях

Зловити конфлікт версій і виміряти користь знімка.

```js
// Event sourcing: стан із подій, версії, знімки, дві проєкції
const log = [];                                           // { stream, version, type, amount }
const apply = (s, e) => ({ balance: s.balance + (e.type === 'Deposited' ? e.amount : -e.amount), version: e.version });
const load = (stream, from = { balance: 0, version: 0 }) =>
  log.filter((e) => e.stream === stream && e.version > from.version).reduce(apply, from);
function append(stream, expected, event) {
  const current = log.filter((e) => e.stream === stream).length;
  if (current !== expected) throw new Error(`конфлікт: очікував версію ${expected}, а вже ${current}`);
  log.push({ stream, version: expected + 1, ...event });
}
function withdraw(stream, amount, seen = load(stream)) {
  if (seen.balance < amount) throw new Error(`відмова: баланс ${seen.balance}`);
  append(stream, seen.version, { type: 'Withdrawn', amount });
}
append('Оля', 0, { type: 'Deposited', amount: 100 });
const [tab1, tab2] = [load('Оля'), load('Оля')];          // дві вкладки бачать баланс 100
withdraw('Оля', 80, tab1); console.log('вкладка 1: списано 80');
try { withdraw('Оля', 80, tab2); } catch (e) { console.log('вкладка 2:', e.message); }
try { withdraw('Оля', 80); } catch (e) { console.log('повтор зі свіжим станом:', e.message); }
console.log('стан після версії 1:', log.slice(0, 1).reduce(apply, { balance: 0 }).balance, '| зараз:', load('Оля').balance);

for (let v = 2; v < 200_002; v++) log.push({ stream: 'Оля', version: v + 1, type: v % 2 ? 'Withdrawn' : 'Deposited', amount: 1 });
const time = (f) => { const t = performance.now(); f(); return (performance.now() - t).toFixed(1); };
const events = log.slice(), snapshot = events.slice(0, 200_000).reduce(apply, { balance: 0, version: 0 });
console.log('200 000 подій:', time(() => events.reduce(apply, { balance: 0, version: 0 })), 'мс | знімок + решта:',
  time(() => events.slice(snapshot.version).reduce(apply, snapshot)), 'мс');
```

### Що має вийти

```text
вкладка 1: списано 80
вкладка 2: конфлікт: очікував версію 1, а вже 2
повтор зі свіжим станом: відмова: баланс 20
стан після версії 1: 100 | зараз: 20
200 000 подій: 4.0 мс | знімок + решта: 0.1 мс
```

Числа в тебе трохи відрізнятимуться. Важливе співвідношення.

### Що ти побачив

Обидві вкладки бачили баланс 100 і хотіли списати 80. Друга отримала **конфлікт версій**, а після повтору зі свіжим станом — чесну відмову: лишилось 20. Подвійної витрати не сталося без жодного блокування. Знімок скоротив завантаження 200 000 подій у десятки разів.

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

- Прибери перевірку версії в `append`. Який баланс вийде?
- Додай другу проєкцію: кількість операцій за типом. Чи довелось змінювати події?
- Додай подію `FeeCharged` і переконайся, що старі події читаються як раніше.

## Перевір себе

### CQRS із окремою базою читання: користувач створив замовлення, його перекинуло на список, а замовлення там немає. Варіанти?

Показати нове замовлення з відповіді на команду (optimistic), повернути версію й почекати, поки проєкція її наздожене, або прочитати саме цей запис із моделі запису. Робити проєкцію синхронною — крайній варіант, бо зникає ізоляція.

### Чому event sourcing погано поєднується з вимогою видалити персональні дані й як це обійти?

Журнал незмінний, а закон вимагає видалення. Персональні дані тримають поза подіями за посиланням або шифрують ключем користувача: знищивши ключ, робимо їх нечитними, не чіпаючи журнал.
