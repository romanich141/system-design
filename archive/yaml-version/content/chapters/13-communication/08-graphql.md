---
slug: graphql
title: GraphQL
titleEn: GraphQL
videos:
- id: yWzKJPw_VzM
  title: What Is GraphQL? REST vs. GraphQL
  channel: ByteByteGo
  duration: '5:15'
  note: REST vs GraphQL
- id: qP8-5npRic0
  title: 'REST vs GraphQL: Over-fetching, N+1, Caching'
  channel: Dev Primer
  duration: '8:11'
  note: Over-fetching, N+1, кешування
articles:
- title: GraphQL Architecture
  url: https://system-design.muthu.co/posts/api-design/graphql-architecture/index.html
- title: 'GraphQL: Big Picture'
  url: https://www.howtographql.com/basics/3-big-picture/
terms:
- term: Resolver
  definition: Функція, що обчислює значення поля
- term: DataLoader
  definition: Групує окремі запити ID в один
- term: Persisted query
  definition: Заздалегідь зареєстрований запит, який викликають за хешем
exercises:
- question: Чому `200 OK` з помилкою всередині небезпечний для моніторингу й CDN?
  answer: Метрика помилок за кодами покаже 0 %, а CDN може закешувати відповідь із помилкою як успішну. Треба рахувати поле `errors` окремо й не кешувати такі відповіді.
---

## Простими словами

Екран телефону показує ім'я, три замовлення й фото. Щоб зібрати це, застосунок робить три запити й отримує сотню зайвих полів, які викидає. На повільному інтернеті людина дивиться на крутилку.

Уяви ресторан із фіксованими обідами: хочеш лише суп — бери ще салат і компот. А в іншому ти просто пишеш на папірці, що саме принести.

**GraphQL** — такий папірець для даних. Застосунок сам перелічує, що йому потрібно, і отримує рівно це за один раз. Кухні, тобто серверу, від цього складніше: замовити можуть що завгодно, і хтось неодмінно попросить усе меню одразу.

## Точніше

Клієнт сам описує форму відповіді, сервер повертає рівно її. Один endpoint, типізована схема.

```graphql
query ProductPage {
  product(id: 81) {
    title
    price
    reviews(first: 3) { stars author { name } }
  }
}
```

Один запит замість трьох і жодного зайвого поля. Для продуктів із багатьма екранами та клієнтами це помітно пришвидшує розробку: новий екран не потребує нового endpoint.

## Проблеми, які ти береш на себе

- **N+1.** Три відгуки → три запити за авторами. Рішення — **DataLoader**: збирає всі ID за один такт event loop і робить один запит `WHERE id IN (…)`.
- **Дорогі запити.** Клієнт може попросити друзів друзів друзів. Обмежуй глибину та складність, а для власних застосунків дозволяй лише заздалегідь зареєстровані запити.
- **Кешування.** Усе йде `POST` на одну адресу, тож HTTP-кеш і CDN не допомагають без додаткових зусиль. Тому клієнти (Apollo, Relay) мають власний нормалізований кеш.
- **Помилки.** Зазвичай приходить `200 OK` з полем `errors`. Моніторинг за кодами HTTP їх не побачить.
- **Права доступу** перевіряють на рівні полів, а не маршруту.

**Не бери,** якщо в тебе один клієнт і десяток простих екранів: REST чи tRPC дадуть те саме дешевше.

## Схема: DataLoader крок за кроком

```seq
Виконавець -> DataLoader: author(5)
Виконавець -> DataLoader: author(9)
Виконавець -> DataLoader: author(5)
DataLoader -> DataLoader: кінець такту: [5, 9]
DataLoader -> База: SELECT ... WHERE id IN (5, 9)
База -> DataLoader: 2 рядки
DataLoader -> Виконавець: 5, 9, 5
```

```ts
const authors = new DataLoader(async (ids: readonly string[]) => {
  const rows = await db.query('SELECT * FROM users WHERE id = ANY($1)', [ids]);
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id) ?? null); // порядок і довжина мають збігатись із ids
});
```

**Важливо:** DataLoader створюють **на кожен запит**. Глобальний стане кешем без TTL і покаже одному користувачеві дані іншого.

## Вартість запиту
Правило: 1 бал за об'єкт, список множить. `products(first: 50) { reviews(first: 20) { author } }` = 50 + 50 × 20 + 50 × 20 = 2 050 балів. За межі 1 000 запит відхиляють **до** виконання.

## Нормалізований кеш клієнта

```json
{ "Product:81": { "title": "Кросівки", "reviews": ["Review:5"] }, "Review:5": { "stars": 4 } }
```

Мутація повернула `Review:5 { stars: 5 }` — і всі екрани з цим відгуком оновились самі. Тому мутація має повертати `id` та змінені поля.
