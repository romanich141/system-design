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
