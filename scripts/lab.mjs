// Запускає код практики просто з Markdown: pnpm lab caching
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHAPTERS = path.join(import.meta.dirname, '../content/chapters');
const dirs = readdirSync(CHAPTERS).filter((name) => /^\d+-/.test(name)).sort();
const idOf = (dir) => dir.replace(/^\d+-/, '');

const dir = dirs.find((name) => idOf(name) === process.argv[2]);
if (!dir) {
  console.error(`Вкажи розділ: pnpm lab <розділ>\n\n${dirs.map((name) => `  ${idOf(name)}`).join('\n')}`);
  process.exit(1);
}

const markdown = readFileSync(path.join(CHAPTERS, dir, 'index.md'), 'utf8');
const code = /^## Практика:.*?^```js\r?\n(.*?)^```/ms.exec(markdown)?.[1];
if (!code) {
  console.error(`У ${dir}/index.md немає блока \`\`\`js у розділі «Практика»`);
  process.exit(1);
}

const temp = mkdtempSync(path.join(tmpdir(), 'lab-'));
try {
  const file = path.join(temp, 'lab.mjs');
  writeFileSync(file, code);
  process.exitCode = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', file], { stdio: 'inherit' }).status ?? 1;
} finally {
  rmSync(temp, { recursive: true, force: true });
}
