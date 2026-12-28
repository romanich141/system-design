import re,glob
C='content/'
def load():
    D={}
    for f in sorted(glob.glob('content/x*.md')):
        for p in re.split(r'(?m)^@@ ',open(C+f if '/' not in f else f,encoding='utf8').read())[1:]:
            s,b=p.split('\n',1);s=s.strip();assert s not in D,s
            code=[]
            def k(m):code.append(m[0]);return f'\x01{len(code)-1}\x01'
            b=re.sub(r'```.*?```',k,b,flags=re.S)
            T=re.findall(r'(?m)^T: (.+?) \| (.+)$',b);Q=re.findall(r'(?m)^\? (.+)\n! (.+)$',b)
            b=re.sub(r'(?m)^T: .*\n?','',b);b=re.sub(r'(?m)^\? .+\n! .+\n?','',b)
            b=re.sub('\x01(\\d+)\x01',lambda m:code[int(m[1])],b).strip()
            assert Q,s
            D[s]=(b,T,Q)
    for f in('z1.md','z2.md'):
        for p in re.split(r'(?m)^@@ ',open(C+f if '/' not in f else f,encoding='utf8').read())[1:]:
            s,b=p.split('\n',1);s=s.strip();o=D[s];D[s]=(o[0]+'\n\n'+b.strip(),o[1],o[2])
    return D
def labs():
    L={}
    for p in re.split(r'(?m)^@@ ',open('content/labs.md').read())[1:]:
        h,b=p.split('\n',1);i,t=[x.strip() for x in h.split('|')];goal,see,ex=[x.strip() for x in b.split('%%')]
        code=open(f'../labs/{i}.mjs').read().rstrip();out=open(f'labs-output/{i}.out').read().strip()
        L[i]=(t,f'''**Мета.** {goal}

Збережи як `{i}.mjs` і запусти: `node {i}.mjs`. Потрібен лише Node.js 22.13 або новіший, нічого встановлювати не треба.

```js
{code}
```

### Що має вийти

```text
{out}
```

Числа в тебе трохи відрізнятимуться: є випадковість, та й комп'ютер інший. Важливе співвідношення.

### Що ти побачив

{see}

### Зміни й передбач

Спершу запиши, що очікуєш, і лише потім запускай.

{ex}''')
    return L
FORM='''| Формула | Коли потрібна | Приклад |
|---|---|---|
| RPS = користувачі × дії / 86 400 | Перша оцінка | 5 млн × 20 / 86 400 ≈ 1 160/с |
| Пік = середнє × 2–5 | Запас | 1 160 → до 5 800/с |
| L = λ × W (закон Літтла) | Пули, воркери, bulkhead | 200/с × 0,1 с = 20 одночасних |
| T = S / (1 − ρ) | Чому не можна 95 % | 10 мс за 90 % → 100 мс |
| 1 / (s + (1 − s) / N) | Межа масштабування | s = 5 %, N = 100 → 16,8 |
| Послідовно: A₁ × A₂ | Ланцюжок залежностей | 0,999² = 99,8 % |
| Паралельно: 1 − (1 − A)² | Дублювання | 99 % → 99,99 % |
| MTBF / (MTBF + MTTR) | Доступність зі збоїв | 720 / 721 = 99,86 % |
| 1 − (1 − p)ⁿ | Хвіст при fan-out | 1 %, 100 викликів → 63 % |
| W + R > N | Кворум | 2 + 2 > 3 |
| h × кеш + (1 − h) × база | Користь кешу | 95 %: 3,5 мс |
| Навантаження / (N − 1) | Чи переживемо смерть вузла | 3 вузли по 66 % → 99 % |
| Черга / (обробка − надходження) | Коли розгребемо | 90 000 / 400 = 225 с |
| Вікно / RTT | Швидкість одного TCP | 64 КБ / 0,1 с = 640 КБ/с |
| Помилки / (1 − SLO) | Burn rate | 1,44 % / 0,1 % = 14,4 |'''

def plain():
    P={}
    for f in('p1.md','p2.md','p3.md'):
        for p in re.split(r'(?m)^@@ ',open(C+f if '/' not in f else f,encoding='utf8').read())[1:]:
            s,b=p.split('\n',1);P[s.strip()]=b.strip()
    return P
