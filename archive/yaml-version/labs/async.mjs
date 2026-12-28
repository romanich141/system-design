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
