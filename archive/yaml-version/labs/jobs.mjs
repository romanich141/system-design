// Подвійний запис проти outbox. Процес «падає» у випадкову мить.
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY);
         CREATE TABLE outbox(id INTEGER PRIMARY KEY, order_id INT, published INT DEFAULT 0)`);
const crash = () => { if (Math.random() < 0.1) throw new Error('процес упав'); };
const N = 10_000;

const naive = new Set();
for (let id = 1; id <= N; id++) {
  try { db.prepare('INSERT INTO orders VALUES (?)').run(id); crash(); naive.add(id); } catch {}
}
console.log('без outbox: замовлень', N, '| втрачених подій', N - naive.size);

db.exec('DELETE FROM orders');
let sent = 0; const received = new Set();
for (let id = 1; id <= N; id++) {
  db.exec('BEGIN');
  db.prepare('INSERT INTO orders VALUES (?)').run(id);
  db.prepare('INSERT INTO outbox(order_id) VALUES (?)').run(id);
  db.exec('COMMIT');
}
let left;
while ((left = db.prepare('SELECT * FROM outbox WHERE published = 0').all()).length) {
  for (const row of left) {
    try {
      sent++; received.add(row.order_id);   // споживач дедуплікує за ID
      crash();                              // впали після публікації, до позначки
      db.prepare('UPDATE outbox SET published = 1 WHERE id = ?').run(row.id);
    } catch { break; }                      // «перезапуск»: починаємо цикл знову
  }
}
console.log('з outbox:   замовлень', N, '| втрачених', N - received.size, '| повторних відправлень', sent - N);
