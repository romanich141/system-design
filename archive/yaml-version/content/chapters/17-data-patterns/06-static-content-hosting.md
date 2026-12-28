---
slug: static-content-hosting
title: Хостинг статики
titleEn: Static content hosting
videos:
- id: X9cdkqBgLbs
  title: Amazon S3 - Static Website Hosting with Custom Domain and TLS
  channel: Bryan Krausen
  duration: '16:28'
  note: Статичний сайт на S3 з власним доменом і TLS
articles:
- title: Static Content Hosting pattern
  url: https://learn.microsoft.com/en-us/azure/architecture/patterns/static-content-hosting
- title: Amazon S3 and CloudFront for Static Content
  url: https://aws.amazon.com/blogs/networking-and-content-delivery/amazon-s3-amazon-cloudfront-a-match-made-in-the-cloud/
terms:
- term: Object storage
  definition: Сховище файлів за ключем через HTTP (S3, R2, GCS)
- term: Origin access
  definition: Доступ до bucket лише для CDN
exercises:
- question: Чому не варто вмикати публічний доступ до bucket, якщо є CDN?
  answer: 'Користувачі зможуть обійти CDN: ліміти, WAF і кеш не діятимуть, а за трафік платиш ти.'
---

## Простими словами

Шеф-кухар стоїть біля входу й роздає рекламні листівки. Вони однакові для всіх, готувати їх не треба. Тим часом на кухні ніхто не готує.

Сервер, який рахує замовлення й працює з базою, коштує дорого. Змушувати його роздавати логотипи й картинки, однакові для всіх, — та сама марна трата.

**Хостинг статики** означає віддати цю роботу простому дешевому сховищу, яке вміє лише одне: видавати файли. Воно коштує копійки й не боїться натовпу. А якщо головний сервер ляже, сторінка все одно відкриється й зможе ввічливо повідомити про негаразди.

## Точніше

Файли, однакові для всіх (JS, CSS, картинки, відео, документи), віддає не сервер застосунку, а object storage із CDN попереду.

```flow
Браузер -[/assets/*]-> CDN -> Object storage
Браузер -[/api/*]-> CDN -> Балансувальник -> Сервіси
```

**Навіщо:** сервер застосунку дорогий, і витрачати його на видачу картинок марнотратно. Object storage коштує копійки, практично не має межі обсягу й не падає від сплеску. Статичний фронтенд лишиться доступним, навіть коли API лежить, і зможе показати зрозуміле повідомлення.

## Порядок деплою SPA

1. Залити нові файли з хешами в назві (`max-age=31536000, immutable`).
2. Потім `index.html` (`no-cache`).
3. Старі файли **не видаляти** кілька днів: у відкритих вкладках ще живе стара версія, яка довантажує свої chunk-и.

**Дрібниці, що ламаються:** CORS для шрифтів з іншого домену; маршрутизація SPA (невідомий шлях має віддати `index.html`, але не для відсутніх `.js`, інакше отримаєш `Unexpected token '<'`); випадково публічний bucket. Доступ до сховища дозволь лише CDN.

## Схема кеш-заголовків для кожного файла

| Шлях | Заголовок | Чому |
|---|---|---|
| `/index.html` | `no-cache` | Має завжди вказувати на свіжі файли |
| `/assets/*.hash.js` | `max-age=31536000, immutable` | Новий вміст — новий URL |
| `/favicon.ico` | `max-age=86400` | Без хеша, міняється рідко |
| `/sw.js` | `no-cache` | Старий Service Worker здатен зламати все надовго |

## Правильне перенаправлення SPA

```flow
Запит /profile/7 -> Файл є? -[ні]-> Має розширення? -[ні]-> 200 index.html
Має розширення? -[так: /assets/old.js]-> 404
Файл є? -[так]-> Віддати файл
```

**Розбір.** Якщо на `/assets/old.js` віддати `index.html`, браузер спробує виконати HTML як JavaScript: `Unexpected token '<'`. Чесний 404 можна зловити.

## Зловити застарілу вкладку

```ts
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault();
  if (!sessionStorage.getItem('reloaded')) { sessionStorage.setItem('reloaded', '1'); location.reload(); }
});
```

Прапорець захищає від нескінченного перезавантаження.

## Гроші
1 млн відвідувачів × 2 МБ = 2 ТБ на місяць. Через сервери застосунку: канал, процесори, масштабування. Через CDN із влучанням 98 %: до сховища доходить 40 ГБ.
