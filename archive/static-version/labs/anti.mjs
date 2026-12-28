// Важкий розрахунок у головному потоці проти worker_threads
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
function heavy() { let x = 0; for (let i = 0; i < 6e8; i++) x += i % 7; return x; }
if (!isMainThread) { parentPort.postMessage(heavy()); }
else {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function longestPause(work) {      // «серцебиття» раз на 10 мс: найбільша пауза = затримка всіх запитів
    let last = performance.now(), worst = 0;
    const beat = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last); last = n; }, 10);
    await sleep(50); await work(); await sleep(50); clearInterval(beat);
    return Math.round(worst);
  }
  console.log('у головному потоці :', await longestPause(async () => heavy()), 'мс тиші для всіх користувачів');
  console.log('у worker_threads   :', await longestPause(() => new Promise((ok) => new Worker(new URL(import.meta.url)).on('message', ok))), 'мс');

  const io = () => sleep(20);               // звернення до бази з RTT 20 мс
  let t = performance.now(); for (let i = 0; i < 30; i++) await io();
  const seq = performance.now() - t; t = performance.now(); await Promise.all(Array.from({ length: 30 }, io));
  console.log('30 запитів по черзі:', Math.round(seq), 'мс | разом:', Math.round(performance.now() - t), 'мс');
}
