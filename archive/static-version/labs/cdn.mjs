// Pull CDN у мініатюрі: max-age, stale-while-revalidate, ETag
import http from 'node:http';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let version = 1, full = 0, notModified = 0;

const origin = http.createServer(async (req, res) => {
  await sleep(300);                                   // origin далеко й повільний
  const etag = `"v${version}"`;
  res.setHeader('ETag', etag);
  if (req.headers['if-none-match'] === etag) { notModified++; return res.writeHead(304).end(); }
  full++; res.end(`вміст ${version}`);
}).listen(4001);

const MAX_AGE = 1000, SWR = 2000; let copy = null;
async function refresh() {
  const r = await fetch('http://localhost:4001/', { headers: copy ? { 'If-None-Match': copy.etag } : {} });
  copy = r.status === 304 ? { ...copy, at: Date.now() } : { body: await r.text(), etag: r.headers.get('etag'), at: Date.now() };
}
async function edge() {
  const t = performance.now(); let state;
  const age = copy ? Date.now() - copy.at : Infinity;
  if (age < MAX_AGE) state = 'HIT';
  else if (age < MAX_AGE + SWR) { state = 'STALE'; refresh(); }  // віддаємо старе, оновлюємо у фоні
  else { state = 'MISS'; await refresh(); }
  return `${state.padEnd(5)} ${String(Math.round(performance.now() - t)).padStart(3)} мс  ${copy.body}`;
}
console.log('0,0 с ', await edge());
console.log('0,3 с ', await edge());
await sleep(1100); version = 2; console.log('--- на origin нова версія ---');
console.log('1,4 с ', await edge());
await sleep(500);  console.log('1,9 с ', await edge());
await sleep(1200); console.log('3,1 с ', await edge());
await sleep(500);  console.log('повних відповідей origin:', full, '| 304:', notModified);
origin.close(); origin.closeAllConnections();
