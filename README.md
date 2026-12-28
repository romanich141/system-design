# System design textbook

A Next.js app with topics from https://roadmap.sh/system-design. The content is in Ukrainian.
All content is in Markdown files in `content/`.

## Run

Requires Node.js 22.13 or newer and pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Save a Markdown file, and the open page updates automatically. If a line has an incorrect format,
the page shows the file, the line and an example of the correct format.

### iPad and iPhone

The device must be on the same Wi-Fi network as the Mac. Run `ipconfig getifaddr en0` to get the address
of the Mac, then open `http://<address>:3000` in Safari. For an icon, use Share → Add to Home Screen.

If the address of the Mac changes, start `pnpm dev` again.

Progress is stored in the browser of each device. It is not synchronized.

## Deploy to Cloudflare

`pnpm build` writes a fully static site to `out/`. Cloudflare Workers serves these files, without a server or a database.
The settings are in `wrangler.jsonc`.

```bash
pnpm wrangler login   # one time
pnpm cf:deploy        # build and upload
pnpm preview          # test the build locally in the Cloudflare runtime
```

To deploy on each `git push`, connect the GitHub repository in the Cloudflare dashboard:
Workers & Pages → `system-design` → Settings → Builds. Build command: `pnpm build`. Deploy command: `pnpm wrangler deploy`.

By default, everyone with the link can open the site. To restrict it, use the Access tab of the Worker.

## Content

| File | Contents |
| --- | --- |
| `content/home.md` | Home page text |
| `content/formulas.md` | Formulas |
| `content/glossary.md` | Glossary heading. The terms come from the topics |
| `content/chapters/NN-id/index.md` | Chapter: introduction, practice, quiz |
| `content/chapters/NN-id/KK-slug.md` | Topic |

The number in a file name sets the order. The rest is the page address: `04-sharding.md` → `/topics/sharding`.
To add a topic, add a file. The home page, contents, search and glossary update automatically.
In `home.md` and `glossary.md`, the app replaces `{topics}`, `{chapters}`, `{videos}` and `{terms}` with numbers.

### Topic

The sections `Терміни`, `Вправа`, `Відео` and `Почитати` are optional and have a fixed format.
All other `##` sections are normal text.

````markdown
---
title: Шардинг
titleEn: Sharding
---

## Простими словами

Звичайний текст і [посилання на іншу тему](/topics/caching).

```flow
Клієнт -> Кеш -[промах]-> База
```

```seq
Клієнт -> Сервер: запит
Сервер -x Клієнт: відповідь загубилась
```

## Терміни

- **Resharding** — перерозподіл даних між шардами

## Вправа

### Запитання?

Відповідь.

## Відео

- [Назва](https://www.youtube.com/watch?v=XP98YCr-iXQ) · канал · 9:05 · нотатка

## Почитати

- [Назва](https://example.com)
````

For a video, only the link is required.

### Practice

The code is in the `Практика:` section of the chapter file. The first `js` block runs with:

```bash
pnpm lab caching    # without a name, it lists the chapters
```

## Code

| Path | Contents |
| --- | --- |
| `src/content` | Markdown loader and parsers, search, diagrams |
| `src/components` | UI components with CSS Modules |
| `src/progress` | Learning progress in localStorage |
| `archive/static-version` | The previous single-file version |

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```
