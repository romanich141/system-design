---
slug: load-balancer-vs-reverse-proxy
title: Балансувальник і reverse proxy
titleEn: LB vs reverse proxy
videos:
- id: xo5V9g9joFs
  title: Proxy vs Reverse Proxy vs Load Balancer
  channel: TechWorld with Nana
  duration: '13:19'
  note: Proxy, reverse proxy і load balancer
- id: RqfaTIWc3LQ
  title: Reverse Proxy vs API Gateway vs Load Balancer
  channel: ByteByteGo
  duration: '3:06'
  note: Плюс API gateway, за 3 хвилини
articles:
- title: Reverse Proxy vs Load Balancer (NGINX)
  url: https://www.nginx.com/resources/glossary/reverse-proxy-vs-load-balancer/
terms:
- term: Forward proxy
  definition: Проксі на боці клієнта
- term: Upstream
  definition: Сервери, до яких проксі пересилає запити
exercises:
- question: Один сервер, трафік малий. Навіщо NGINX перед Node.js?
  answer: TLS, стиснення, статика, захист від повільних клієнтів (проксі сам збирає запит і віддає застосунку готовий), перезапуск без зміни адреси.
---

## Простими словами

Ти налаштував NGINX перед своїм сервером, і в одній статті його називають «reverse proxy», а в іншій «балансувальник». Це одне й те саме?

Майже. Уяви секретаря в приймальні. Якщо директор один, секретар усе одно корисний: перевіряє документи, відповідає на прості питання, нікого не пускає напряму. Це **reverse proxy**. Якщо директорів кілька, він ще й вирішує, до кого вас відправити. Це **балансування**.

Тобто перше — посада «стояти перед сервером», друге — одне з завдань на цій посаді. Різниця потрібна, щоб розуміти, навіщо ставити проксі навіть перед єдиним сервером.

## Точніше

**Reverse proxy** — сервер, що стоїть перед твоїми серверами й відповідає від їхнього імені: термінує TLS, стискає, кешує, ховає внутрішню структуру, додає заголовки. Він корисний навіть з **одним** сервером.

**Load balancer** — роль: розподіляти запити між **кількома** серверами.

Плутанина виникає, бо NGINX, HAProxy та Envoy виконують обидві ролі. L7-балансувальник завжди є reverse proxy, а L4 — не обов'язково. Повна картина:

| Компонент | Головне питання, на яке відповідає |
|---|---|
| Forward proxy | Як *клієнтам* вийти назовні? |
| Reverse proxy | Як сховати й прискорити мої сервери? |
| Load balancer | Який із серверів візьме цей запит? |
| API gateway | Чи має цей клієнт право й ліміт на цей API? |

Vite dev server з `server.proxy` — це теж маленький reverse proxy: браузер бачить один origin, тож CORS не потрібен.

## Схема: хто за кого говорить

```flow
Працівник -> Forward proxy -> Інтернет
Інтернет -> Reverse proxy -> Один сервер
Інтернет -> Load balancer -> Сервер 1
Load balancer -> Сервер 2
Інтернет -> API gateway -[ключ, ліміт, маршрут]-> Сервіси
```

**Розбір.** Forward proxy представляє *клієнта*: сайт бачить адресу проксі, а не працівника. Reverse proxy представляє *сервер*: клієнт не знає, що за ним. Balancer додає вибір. Gateway додає знання про API.

## Один NGINX у трьох ролях

```nginx
upstream api { least_conn; server 10.0.0.1:3000; server 10.0.0.2:3000; }   # балансувальник
limit_req_zone $http_x_api_key zone=per_key:10m rate=10r/s;                # роль gateway
server {
  listen 443 ssl;                                                          # reverse proxy: TLS
  location /api/ {
    limit_req zone=per_key burst=20 nodelay;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_pass http://api;
  }
}
```

## Пастка X-Forwarded-For
За проксі сервер бачить IP проксі, а справжню адресу читає із заголовка. Але його може написати й сам клієнт. Довіряй лише значенню, яке додав **твій** проксі (рахуючи справа), інакше ліміт за IP легко обійти.
