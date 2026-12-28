---
slug: circuit-breaker
title: Запобіжник
titleEn: Circuit breaker
videos:
- id: dJI2saoM5_k
  title: Circuit Breaker Pattern in Microservices
  channel: ByteMonk
  duration: '9:54'
  note: Стани й переходи
- id: 5_Bt_OEg0no
  title: The Circuit Breaker Pattern
  channel: Nick Chapsas
  duration: '7:13'
  note: Реалізація в коді
articles:
- title: Circuit breaker design pattern
  url: https://en.wikipedia.org/wiki/Circuit_breaker_design_pattern
- title: Circuit Breaker Pattern
  url: https://system-design.muthu.co/posts/modern-architecture-patterns/circuit-breaker-pattern/index.html
terms:
- term: Closed / Open / Half-open
  definition: Пропускає / відмовляє / пробує
- term: Fallback
  definition: Запасний результат, коли основний недоступний
exercises:
- question: У сервісу 50 екземплярів, кожен має власний запобіжник. Це проблема?
  answer: Зазвичай ні. Кожен відкриється сам за кілька секунд, а спільний стан додав би залежність. Але пробних викликів буде 50 × 3, це варто врахувати.
---

## Простими словами

У квартирі коротке замикання. Автомат у щитку клацає й вимикає струм. Незручно, зате не згорів будинок. Коли полагодили, автомат вмикають назад.

Тепер програма, яка питає інший сервіс, а той не відповідає. Кожне запитання — десять марних секунд чекання. І так тисячу разів, хоча вже після двадцятого було зрозуміло, що там нікого немає. До того ж хворому сервісу не дають спокою.

**Запобіжник** помічає, що невдач забагато, і «клацає»: далі навіть не питаємо, одразу показуємо запасний варіант. Час від часу обережно перевіряє, чи не ожив, і вмикається сам.

## Точніше

Якщо сервіс явно лежить, немає сенсу чекати таймаут на кожному виклику: ти витрачаєш свої ресурси й не даєш йому піднятись.

```flow
Closed: виклики йдуть -[забагато помилок]-> Open: відмова одразу -[минуло 30 с]-> Half-open: кілька пробних
Half-open: кілька пробних -[успіх]-> Closed: виклики йдуть
Half-open: кілька пробних -[помилка]-> Open: відмова одразу
```

- **Closed** — норма, рахуємо помилки.
- **Open** — не викликаємо взагалі, одразу віддаємо запасний варіант.
- **Half-open** — пропускаємо кілька пробних. Вдалі — закриваємо, ні — знову відкриваємо.

## Налаштування

- Відкривай за **часткою** помилок у вікні й за мінімальної кількості викликів: «понад 50 % із щонайменше 20 за 10 с». Одна помилка з одного виклику — не привід.
- **Повільні відповіді** рахуй як невдалі.
- Помилки 4xx не рахуй: сервіс здоровий, запит поганий. Виняток — 429.
- Окремий запобіжник на кожну залежність, а якщо можна — на операцію.

## Запасний варіант (fallback)

Дані з кешу, значення за замовчуванням, прихований блок. **Не викликай як запасний інший сервіс, який не розрахований на такий потік**: він упаде наступним.

**Retry чи circuit breaker?** Retry — для коротких випадкових збоїв («може, зараз вийде»), запобіжник — для тривалих («точно не вийде»). Разом: повтори працюють усередині, а запобіжник бачить їхній підсумок і зупиняє марні спроби.

## Хронологія з числами
Поріг: 50 % помилок із щонайменше 20 викликів за 10 с, пауза 30 с.

| Час | Викликів | Помилок | Стан | Що відчуває користувач |
|---|---|---|---|---|
| 0–10 с | 200 | 2 | Closed | Норма |
| 10–14 с | 80 | 60 | Closed → **Open** | Таймаути по 1 с |
| 14–44 с | 600 | 0 викликів | Open | Миттєвий запасний варіант |
| 44 с | 3 пробні | 3 | Half-open → Open | Те саме |
| 74 с | 3 пробні | 0 | Half-open → **Closed** | Норма |

Без запобіжника 600 запитів чекали б по секунді й тримали ресурси, а хворий сервіс отримав би ще 600 ударів.

## Реалізація

```ts
type State = 'closed' | 'open' | 'half';
class Breaker {
  private state: State = 'closed'; private openedAt = 0; private probes = 0;
  private win: { t: number; ok: boolean }[] = [];
  constructor(private o = { windowMs: 10_000, min: 20, ratio: 0.5, coolMs: 30_000, probes: 3 }) {}
  async run<T>(fn: () => Promise<T>): Promise<T> {
    const now = Date.now();
    if (this.state === 'open') {
      if (now - this.openedAt < this.o.coolMs) throw new CircuitOpenError();
      this.state = 'half'; this.probes = 0; this.win = [];
    }
    if (this.state === 'half' && this.probes++ >= this.o.probes) throw new CircuitOpenError();
    try { const r = await fn(); this.record(true); return r; }
    catch (e) { this.record(false); throw e; }
  }
  private record(ok: boolean) {
    const now = Date.now();
    this.win = this.win.filter((x) => now - x.t < this.o.windowMs).concat({ t: now, ok });
    const bad = this.win.filter((x) => !x.ok).length;
    if (this.state === 'half') {
      if (!ok) this.open(now);
      else if (this.win.length >= this.o.probes) { this.state = 'closed'; this.win = []; }
    } else if (this.state === 'closed' && this.win.length >= this.o.min && bad / this.win.length >= this.o.ratio) this.open(now);
  }
  private open(now: number) { this.state = 'open'; this.openedAt = now; }
}
```

**Перевір себе за кодом:** навіщо `min`? Чому `half` очищає вікно? Що буде, якщо пробний виклик зависне без таймауту? (Він займе пробу назавжди, тому таймаут усередині обов'язковий.)

## Розбір схеми
**Перший рядок** — шлях у біду й перша спроба вийти. Closed: рахуємо помилки. Поріг перейдено → Open: 30 секунд нікого не турбуємо. Час минув → Half-open: пускаємо кілька розвідників.

**Другий рядок** — розвідники повернулись із доброю звісткою, повний хід.

**Третій** — із поганою: ще 30 секунд тиші.

Прямої стрілки з Open у Closed **немає**, і це навмисно. Якби після паузи одразу пустили весь трафік, сервіс, який щойно підвівся, отримав би тисячі запитів і впав знову.
