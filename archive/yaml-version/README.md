# System design textbook

A Next.js app with 126 topics from https://roadmap.sh/system-design. The content is in Ukrainian.

## Run

Requires Node.js 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

## Read on an iPad or iPhone

The device must be on the same Wi-Fi network as the Mac.

```bash
pnpm build && pnpm start
ipconfig getifaddr en0   # prints the address of the Mac
```

Open `http://<address>:3000` in Safari. To get an icon, use Share → Add to Home Screen.
Do not use `pnpm dev` for this: Next.js blocks dev resources for other devices.

Every page is static, so you can also deploy the app to any host that supports Next.js.

Progress is stored in the browser of each device. It is not synchronized.

## Structure

| Path | Contents |
| --- | --- |
| `content/chapters/NN-id/index.md` | Chapter: introduction, quiz, lab |
| `content/chapters/NN-id/KK-slug.md` | Topic: text, videos, articles, terms, exercises |
| `labs/*.mjs` | Practice scripts without dependencies: `node labs/cache.mjs` |
| `src/content` | Content loader, zod schemas, search, diagram parsers |
| `src/components` | UI components with colocated CSS Modules |
| `src/progress` | Learning progress in localStorage |
| `archive/static-version` | The previous single-file version |

## Edit the content

Change the Markdown files. The numbers in the file names set the order. Each topic starts with
`## Простими словами`; a test checks this.

Diagrams are code fences:

````
```flow
Клієнт -> Кеш -[промах]-> База
```

```seq
Клієнт -> Сервер: запит
Сервер -x Клієнт: відповідь загубилась
```
````

## Check

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```
