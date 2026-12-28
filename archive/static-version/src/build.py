# Збирає ../index.html з content/. Запуск із будь-якої папки: python3 src/build.py
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
import re,html,json,glob,markdown
from pygments import highlight
from pygments.lexers import get_lexer_by_name
from pygments.formatters import HtmlFormatter
E=html.escape
from content import load,FORM,labs
LABS=labs()
from content import plain
PL=plain()
DEEP=load();GL=[]
vids={}
for l in open('content/videos.txt',encoding='utf8'):
    i,t,c,d=l.rstrip('\n').split('|'); vids[i]=(t,c,d)
I=lambda x:re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',re.sub(r'`([^`]+)`',r'<code>\1</code>',E(x)))
errs=[];used=set()
def flow(src):
    out=[]
    for line in src.strip().split('\n'):
        p=re.split(r' -(?:\[(.*?)\]-)?> ',line)
        h=f'<span class="n">{E(p[0])}</span>'
        for k in range(1,len(p),2):
            lab=f'<i>{E(p[k])}</i>' if p[k] else ''
            h+=f'<span class="g"><span class="a">{lab}<b aria-label="далі"></b></span><span class="n">{E(p[k+1])}</span></span>'
        out.append(f'<div>{h}</div>')
    return '<div class="flow">'+''.join(out)+'</div>'
def seq(src):
    ms=[];ps=[]
    for l in src.strip().split('\n'):
        m=re.match(r'(.+?) -(>|x) (.+?): (.+)$',l)
        if not m: errs.append('seq '+l);continue
        a,k,b,t=m.groups();ms.append((a,k,b,t))
        for x in(a,b):
            if x not in ps:ps.append(x)
    n=len(ps);gap=[max(110,(len(ps[i])+len(ps[i+1]))*4.3+26) for i in range(n-1)]
    ix={p:i for i,p in enumerate(ps)}
    tail=0
    for a,k,b,t in sorted(ms,key=lambda m:abs(ix[m[0]]-ix[m[2]])):
        i,j=sorted((ix[a],ix[b]));w=len(t)*7.1+30
        if i==j:
            if i<n-1: gap[i]=max(gap[i],w+34)
            else: tail=max(tail,w+34)
            continue
        cur=sum(gap[i:j])
        if cur<w:
            for q in range(i,j):gap[q]+=(w-cur)/(j-i)
    x=[max(60,len(ps[0])*4.6+16)]
    for g in gap:x.append(x[-1]+g)
    W=x[-1]+max(60,len(ps[-1])*4.6+16,tail);y=66;H=y+len(ms)*42+6
    s=f'<svg viewBox="0 0 {W:.0f} {H}" width="{W:.0f}" height="{H}" role="img" aria-label="Послідовність: {E("; ".join(f"{a} → {b}: {t}" for a,k,b,t in ms))}">'
    for p,q in zip(ps,x):
        w=len(p)*8.6+22
        s+=f'<path d="M{q:.0f} 34V{H}" class="life"/><rect x="{q-w/2:.0f}" y="4" width="{w:.0f}" height="30" rx="4" class="who"/><text x="{q:.0f}" y="24" text-anchor="middle" class="wt">{E(p)}</text>'
    for a,k,b,t in ms:
        p,q=x[ix[a]],x[ix[b]]
        if a==b:
            s+=f'<path d="M{p:.0f} {y-6}h22v16h-16" class="ar"/><path d="M{p+1:.0f} {y+10}l8 -4v8z" class="hd"/><text x="{p+30:.0f}" y="{y+6}" class="st">{E(t)}</text>'
        else:
            d=1 if q>p else -1
            e=q if k=='>' else (p+q)/2
            s+=f'<path d="M{p:.0f} {y+8}H{e-d*(7 if k==">" else 0):.0f}" class="ar{" lost" if k=="x" else ""}"/>'
            s+=(f'<path d="M{q:.0f} {y+8}l{-9*d} -4v8z" class="hd"/>' if k=='>' else f'<path d="M{e-6:.0f} {y+2}l12 12m0 -12l-12 12" class="xx"/>')
            s+=f'<text x="{(p+q)/2:.0f}" y="{y}" text-anchor="middle" class="st">{E(t)}</text>'
        y+=42
    return f'<div class="scroll seq" tabindex="0">{s}</svg></div>'
def md(src):
    keep=[];src=src.replace(' %','\u00a0%')
    def f(m):
        lang,code=m.group(1),m.group(2)
        if lang=='flow':h=flow(code)
        elif lang=='seq':h=seq(code)
        else:
            try:lx=get_lexer_by_name(lang)
            except Exception:lx=get_lexer_by_name('text')
            h=f'<div class="code"><button class="cp" type="button">Копіювати</button><pre tabindex="0"><code>{highlight(code,lx,HtmlFormatter(nowrap=True))}</code></pre></div>'
        keep.append(h);return f'\n\nKEEP{len(keep)-1}KEEP\n\n'
    src=re.sub(r'```(\w+)\n(.*?)```',f,src,flags=re.S)
    # lists need a blank line before them
    src=re.sub(r'(?m)^(?!\s*[-*\d>|])(.+)\n(?=(- |\d+\. ))',r'\1\n\n',src)
    h=markdown.markdown(src,extensions=['tables','sane_lists'])
    h=re.sub(r'<p>KEEP(\d+)KEEP</p>',lambda m:keep[int(m.group(1))],h)
    if 'KEEP' in h:errs.append('keep left')
    def tb(m):
        cells=[re.sub('<.*?>','',c) for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>',m.group(0),re.S)]
        cls='stack' if max(map(len,cells))>22 and '✓' not in m.group(0) else 'fit'
        return f'<div class="scroll">{m.group(0).replace("<table>",f"<table class={cls}>",1)}</div>'
    h=re.sub(r'<table>.*?</table>',tb,h,flags=re.S)
    return h.replace('<a href="http','<a target="_blank" rel="noopener" href="http')
chs=[]
for f in sorted(glob.glob('content/0*.md')):
    for part in re.split(r'(?m)^# (?=\w+ \|)',open(f,encoding='utf8').read())[1:]:
        head,rest=part.split('\n',1);cid,ct,ce=[s.strip() for s in head.split('|')]
        bits=re.split(r'(?m)^## (?=[\w,-]+ \|)',rest)
        c=dict(id=cid,t=ct,e=ce,intro=md(bits[0]),topics=[],qs=[])
        qs=re.split(r'(?m)^\? ',bits[-1]);bits[-1]=qs[0]
        for q in qs[1:]:
            a,b=q.split('\n! ',1);c['qs'].append((a.strip(),b.strip()))
        for b in bits[1:]:
            hd,body=b.split('\n',1);sl,t,e=[s.strip() for s in hd.split('|')]
            vs=re.findall(r'(?m)^V: (\S+) \| (.+)$',body);ar=re.findall(r'(?m)^A: (.+) \| (\S+)$',body)
            body=re.sub(r'(?m)^[VA]: .*\n','',body)
            for v,_ in vs:
                if v not in vids:errs.append('video '+v)
                used.add(v)
            if not vs:errs.append('no video '+sl)
            words=len(re.findall(r'\w+',body))
            b2,T,Q=DEEP.pop(sl.split(',')[0]);pl=PL[sl.split(',')[0]];words+=len(re.findall(r'\w+',pl));body=body.strip();body=('' if body.startswith('### ') else '### Точніше\n\n')+body+'\n\n'+b2+'\n';words+=len(re.findall(r'\w+',b2))
            for a_,d_ in T:GL.append((a_,d_,sl.split(',')[0]))
            tail='<h3>Терміни</h3><dl>'+''.join(f'<dt>{E(a_)}</dt><dd>{I(d_)}</dd>' for a_,d_ in T)+'</dl>' if T else ''
            tail+='<h3>Вправа</h3>'+''.join(f'<details><summary>{I(q_)}</summary>{md(a_)}</details>' for q_,a_ in Q)
            c['topics'].append(dict(sl=sl.split(','),t=t,e=e,v=vs,a=ar,h='<div class="plain"><h3>Простими словами</h3>'+md(pl)+'</div>'+md(body)+tail,w=words))
        chs.append(c)
assert not DEEP,DEEP.keys()
key=lambda g:g[0].lower().replace('і','и~').replace('ґ','г~')
GL.sort(key=lambda g:(not re.match('[A-Za-z0-9]',g[0]),key(g)))
nm={t['sl'][0]:t['t'] for c in chs for t in c['topics']}
gh='<dl class="gl">'+''.join(f'<dt>{E(a)}</dt><dd>{I(d)} <a href="#t-{s}">{E(nm[s])}</a></dd>' for a,d,s in GL)+'</dl>'
chs.append(dict(id='ref',t='Формули й словник',e='Cheat sheet',intro=md('Усе, що треба пам’ятати напам’ять, в одному місці. Визначення зібрано з усіх тем, кожне веде туди, де поняття пояснено.'),qs=[],topics=[dict(sl=['formulas'],t='Формули',e='Formulas',v=[],a=[],h=md(FORM),w=170),dict(sl=['glossary'],t='Словник',e='Glossary',v=[],a=[],h=gh,w=len(GL)*12)]))
print('terms',len(GL))
# coverage
have={s for c in chs for t in c['topics'] for s in t['sl']}
allh=''.join(c['intro']+''.join(t['h'] for t in c['topics']) for c in chs)
ids={'t-'+t['sl'][0] for c in chs for t in c['topics']}
for r in set(re.findall(r'href="#([^"]+)"',allh)):
    if r not in ids:print('bad ref',r)
print(errs,'unused',set(vids)-used)
nt=sum(len(c['topics']) for c in chs);nw=sum(t['w'] for c in chs for t in c['topics'])
print(len(chs),nt,len(used),nw)
def vid(v,note):
    t,ch,d=vids[v]
    return f'<li><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v={v}"><span class="pl" aria-hidden="true"></span><span><b>{E(t)}</b><small>{E(ch)} · {d}</small><em>{E(note)}</em></span></a></li>'
main='';mp=''
for k,c in enumerate(chs):
    mp+=f'<section><h2><a href="#c-{c["id"]}">{E(c["t"])}</a></h2><ol>'+''.join(f'<li><a href="#t-{t["sl"][0]}" data-t="{t["sl"][0]}" data-n="{E(t["t"])}">{E(t["t"])}{"" if re.search("[A-Za-z]{3}",t["t"]) else f"<small>{E(t['e'])}</small>"}</a></li>' for t in c['topics'])+'</ol></section>'
    main+=f'<article class="ch" id="c-{c["id"]}"><header><p class="sub">Розділ {k+1} з {len(chs)} · {E(c["e"])}</p><h1>{E(c["t"])}</h1>{c["intro"]}</header>'
    for t in c['topics']:
        s=t['sl'][0]
        main+=f'<section class="tp" id="t-{s}"><h2>{E(t["t"])}</h2><p class="sub">{E(t["e"])} · {max(1,round(t["w"]/170))} хв читання</p>{t["h"]}<div class="res">'
        if t['v']:main+=f'<h3>Відео</h3><ul class="vids">{"".join(vid(*v) for v in t["v"])}</ul>'
        if t['a']:main+='<h3>Почитати</h3><ul class="arts">'+''.join(f'<li><a target="_blank" rel="noopener" href="{E(u)}">{E(n)}</a></li>' for n,u in t['a'])+'</ul>'
        main+=f'</div><button class="done" type="button" data-t="{s}" aria-pressed="false">Позначити вивченим</button></section>'
    if c['id'] in LABS:
        lt,lb=LABS[c['id']];main+=f'<section class="tp lab" id="l-{c["id"]}"><h2>Практика: {E(lt)}</h2>{md(lb)}</section>'
    if c['qs']:
        main+='<section class="qs"><h2>Перевір себе</h2>'+''.join(f'<details><summary>{I(q)}</summary>{md(a)}</details>' for q,a in c['qs'])+'</section>'
    pv=chs[k-1] if k else None;nx=chs[k+1] if k+1<len(chs) else None
    main+='<nav class="pn" aria-label="Сусідні розділи">'+(f'<a href="#c-{pv["id"]}"><small>Попередній</small>{E(pv["t"])}</a>' if pv else '<a href="#home"><small>Назад</small>Карта</a>')+(f'<a href="#c-{nx["id"]}"><small>Наступний</small>{E(nx["t"])}</a>' if nx else '<a href="#home"><small>Кінець</small>Повернутись до карти</a>')+'</nav></article>'
side=''.join(f'<li><a href="#c-{c["id"]}" data-c="{c["id"]}">{E(c["t"])}</a><ol>'+''.join(f'<li><a href="#t-{t["sl"][0]}" data-t="{t["sl"][0]}">{E(t["t"])}</a></li>' for t in c['topics'])+(f'<li><a href="#l-{c["id"]}">Практика</a></li>' if c['id'] in LABS else '')+'</ol></li>' for c in chs)
tpl=open('template.html',encoding='utf8').read()
for a,b in dict(NS=str(main.count('class="flow"')+main.count('scroll seq"')),NL=str(len(LABS)),NQ=str(main.count('<details>')),MAIN=main,MAP=mp,SIDE=side,NT=str(nt),NC=str(len(chs)),NV=str(len(used))).items():tpl=tpl.replace('{{'+a+'}}',b)
open('../index.html','w',encoding='utf8').write(tpl);print(len(tpl.encode()))
