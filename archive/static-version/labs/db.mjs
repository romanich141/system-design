// Мільйон замовлень: перебір, простий індекс, складений індекс
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE orders(id INTEGER PRIMARY KEY, user_id INT, status TEXT, created_at INT, total INT);
  WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 1000000)
  INSERT INTO orders SELECT i, abs(random()) % 2000, CASE WHEN i % 10 THEN 'paid' ELSE 'new' END, i, i % 900 FROM n;`);

const sql = `SELECT * FROM orders WHERE user_id = 42 AND status = 'paid' ORDER BY created_at DESC LIMIT 20`;
function measure(title) {
  const q = db.prepare(sql); q.all();
  const t = performance.now(); for (let i = 0; i < 20; i++) q.all();
  console.log(`\n${title}: ${((performance.now() - t) / 20).toFixed(3)} мс`);
  for (const r of db.prepare('EXPLAIN QUERY PLAN ' + sql).all()) console.log('   ', r.detail);
}
measure('без індексу');
db.exec('CREATE INDEX a ON orders(user_id)');
measure('індекс (user_id)');
db.exec('CREATE INDEX b ON orders(user_id, status, created_at)');
measure('індекс (user_id, status, created_at)');

const page = (q, ...a) => { const s = db.prepare(q); const t = performance.now(); for (let i = 0; i < 5; i++) s.all(...a); return ((performance.now() - t) / 5).toFixed(3); };
console.log('\nсторінка 45 000: OFFSET', page('SELECT * FROM orders ORDER BY id LIMIT 20 OFFSET 900000'), 'мс | курсор', page('SELECT * FROM orders WHERE id > ? ORDER BY id LIMIT 20', 900000), 'мс');
