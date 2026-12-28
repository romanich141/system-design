---
slug: sidecar
title: Sidecar
titleEn: Sidecar
videos:
- id: zcJWvhzkPsw
  title: What is the Sidecar pattern and why is it heavily used
  channel: Hussein Nasser
  duration: '12:12'
  note: Що це й чому популярний
- id: 6-pQKhIYbEU
  title: The Sidecar and Ambassador Patterns
  channel: Chris Reddington
  duration: '41:40'
  note: Sidecar і ambassador разом
articles:
- title: Sidecar pattern
  url: https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar
- title: Sidecar Pattern
  url: https://system-design.muthu.co/posts/modern-architecture-patterns/sidecar-pattern/index.html
terms:
- term: mTLS
  definition: 'Взаємний TLS: обидві сторони показують сертифікати'
- term: Service mesh
  definition: Мережа проксі з централізованим керуванням
- term: Pod
  definition: Група контейнерів Kubernetes зі спільною мережею
exercises:
- question: Застосунок стартує швидше за проксі й падає на першому запиті. Рішення?
  answer: 'Почати sidecar раніше (як у прикладі) і додати повтор на старті: залежність від порядку запуску однаково крихка.'
---

## Простими словами

У тебе десять програм, написаних трьома різними мовами. Кожна має вести журнал і шифрувати розмови. Це означає написати те саме тричі, а потім у десяти місцях оновлювати.

Згадай мотоцикл із коляскою. Мотоцикл їде, а в колясці сидить помічник: тримає мапу, дивиться по дзеркалах. Мотоцикл для цього переробляти не довелось.

**Sidecar** — маленька допоміжна програма, яка завжди їде поруч з основною й робить за неї побутову роботу. Помічника можна замінити або навчити новому, не чіпаючи водія. І він однаковий для всіх мотоциклів, хоч якої вони марки.

## Точніше

Допоміжний процес, що живе **поруч** з основним: той самий хост, та сама мережа, спільний життєвий цикл, але окремий контейнер.

```flow
Pod: застосунок -[localhost / спільний диск]-> Pod: sidecar -> Зовнішній світ
```

**Що виносять:** збирання логів, оновлення сертифікатів, проксі з mTLS, синхронізацію конфігурації.

**Чому не бібліотека:** сервіси на Go, Node та Python отримують однакову поведінку без трьох реалізацій; платформна команда оновлює sidecar, не чіпаючи код продукту; його падіння не вбиває процес застосунку.

**Service mesh** (Istio, Linkerd) — це sidecar-проксі біля кожного сервісу з централізованим керуванням: шифрування, повтори, трасування для всіх викликів. Оскільки проксі на кожен екземпляр дорогі, з'являються варіанти без sidecar, як-от ambient-режим в Istio.

**Ціна:** 200 екземплярів × 100 МБ проксі = 20 ГБ пам'яті, плюс затримка на кожному виклику. Для трьох сервісів mesh зайвий.

## Схема mTLS через sidecar

```seq
Orders -> Проксі orders: http://payments, без шифрування
Проксі orders -> Проксі payments: mTLS, сертифікати обох
Проксі payments -> Проксі payments: чи дозволено orders?
Проксі payments -> Payments: http на localhost
Payments -> Проксі payments: 200
Проксі payments -> Orders: 200, метрики записано
```

**Розбір.** Код обох сервісів не знає про шифрування. Обидва проксі довели одне одному, хто вони, і перевірили правило «orders може викликати payments». Сертифікати оновлює платформа кожні кілька годин.

## Pod у Kubernetes

```yaml
spec:
  initContainers:
    - name: log-shipper          # restartPolicy: Always робить його справжнім sidecar:
      image: vector:latest       # стартує до застосунку й зупиняється після нього
      restartPolicy: Always
      volumeMounts: [{ name: logs, mountPath: /logs }]
  containers:
    - name: app
      image: shop/orders:412
      volumeMounts: [{ name: logs, mountPath: /logs }]
  volumes: [{ name: logs, emptyDir: {} }]
```

## Ціна затримки
Кожен виклик проходить два проксі: +1–3 мс. Ланцюжок із 6 викликів — до 18 мс. Прийнятно для вебу, боляче для систем реального часу.
