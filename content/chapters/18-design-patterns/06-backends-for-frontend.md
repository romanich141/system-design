---
title: Backend for frontend
titleEn: Backends for frontend
---

## Простими словами

Один і той самий сервер обслуговує сайт, телефон і телевізор. Телефону треба мало даних, бо інтернет повільний. Телевізору — величезні картинки. Сайту — усі подробиці. Команда сервера розривається: одні просять додати, інші прибрати, і кожна зміна комусь шкодить.

Уяви, що в кожного з них є власний асистент, який збирає по відділах саме те, що потрібно його начальнику.

**Backend for frontend** — такий особистий сервер для кожного виду застосунку. Він нічого не вирішує сам, лише збирає й подає в зручному вигляді. А найприємніше: ним керує та сама команда, що робить екран, тож ні в кого не треба просити дозволу.

## Точніше

**Проблема.** Один API обслуговує веб, мобільний застосунок і телевізор. Мобільному треба мало полів, вебу — багато, телевізору — великі картинки. API обростає параметрами на кшталт `?forMobile=true`, і кожна зміна потребує узгодження трьох команд.

**Рішення.** Окремий бекенд для кожного типу клієнта. Він викликає спільні сервіси та складає відповідь саме для свого екрана.

```flow
Веб -> Web BFF -> Каталог
Мобільний -> Mobile BFF -> Каталог
Web BFF -> Замовлення
Mobile BFF -> Замовлення
```

**Головна перевага — власність.** BFF належить фронтенд-команді, вона змінює його разом з інтерфейсом. Route handlers і Server Components у Next.js — типовий BFF.

## Безпека, про яку часто забувають

BFF може тримати токени в себе, а браузеру віддавати лише `HttpOnly`-cookie. Тоді XSS не викраде access token. Для SPA це один із рекомендованих підходів.

**Пастки:**

- Бізнес-логіка просочується в BFF і дублюється в кожному. Тут має бути лише складання й форматування.
- П'ять BFF для п'яти майже однакових клієнтів. Роби окремий, лише коли потреби справді розходяться.
- Це ще один сервіс у шляху запиту: потребує таймаутів, моніторингу, чергувань.

## Схема входу через BFF

```seq
Браузер -> BFF: /login
BFF -> IdP: обмін коду на токени
IdP -> BFF: access + refresh
BFF -> Redis: зберегти токени, сесія s_9
BFF -> Браузер: Set-Cookie s_9, HttpOnly, Secure, SameSite
Браузер -> BFF: GET /api/orders, cookie
BFF -> Замовлення: Authorization Bearer
Замовлення -> BFF: дані
BFF -> Браузер: лише потрібні поля
```

**Розбір.** Токен ніколи не потрапляє в JavaScript, тож XSS не може його винести. Проте cookie браузер додає автоматично, і з'являється ризик CSRF: `SameSite=Lax` плюс перевірка `Origin` для змін.

## Одна функція — три форми

| Клієнт | Поля товару | Фото |
|---|---|---|
| Веб | 25, відгуки, схожі | 1200 px, 6 шт. |
| Телефон | 9, перші 2 відгуки | 600 px, 1 шт. |
| Телевізор | 5 | 1920 px |

## Next.js як BFF

```ts
// app/api/product/[id]/route.ts
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const token = await getServerSessionToken();                         // лише на сервері
  const [p, r] = await Promise.all([catalog.get(id, token), reviews.top(id, 2).catch(() => [])]);
  return Response.json({ id: p.id, title: p.title, price: p.price, reviews: r });
}
```

## Терміни

- **HttpOnly** — Cookie, недоступна для JavaScript
- **CSRF** — Чужий сайт змушує браузер виконати запит із твоїми cookie

## Вправа

### Чим BFF відрізняється від API gateway?

Gateway один, загальний і про інфраструктуру. BFF кожному клієнтові свій, належить фронтенд-команді й складає дані під екрани.

## Відео

- [Backends For Frontends Pattern](https://www.youtube.com/watch?v=wgD9t3R3x-w) · Hussein Awad · 12:11 · Патерн BFF у деталях

## Почитати

- [Backends for Frontends pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends)
- [Backend for Frontend](https://system-design.muthu.co/posts/modern-architecture-patterns/backend-for-frontend/index.html)
