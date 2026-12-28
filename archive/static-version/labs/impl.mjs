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
