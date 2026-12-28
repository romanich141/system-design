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
