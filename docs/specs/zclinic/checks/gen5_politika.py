import sys, html, re
src, out = sys.argv[1], sys.argv[2]
L = [l.strip() for l in open(src, encoding='utf-8').read().split('\n')]
a = L.index('1. Общие положения'); b = next(i for i in range(a, len(L)) if L[i] == 'О клинике')
e = lambda s: html.escape(s, quote=False)
body, ul, toc = [], False, []
for l in L[a:b]:
    if l.startswith('–'):
        if not ul: body.append('    <ul>'); ul = True
        body.append(f'      <li>{e(l.lstrip("– ").strip())}</li>'); continue
    if ul: body.append('    </ul>'); ul = False
    m = re.match(r'^(\d)\. (.+)$', l)
    if m:
        toc.append((m.group(1), m.group(2)))
        body.append(f'    <h2 class="legal__h" id="p{m.group(1)}">{e(l)}</h2>'); continue
    if re.match(r'^\d\.\d+\. [^.:]{3,55}$', l):
        body.append(f'    <h3 class="legal__h3">{e(l)}</h3>'); continue
    l = e(l).replace('https://prozrenie-clinic.ru/privacy/', '<a href="https://prozrenie-clinic.ru/privacy/" target="_blank" rel="noopener">https://prozrenie-clinic.ru/privacy/</a>')
    body.append(f'    <p>{l}</p>')
if ul: body.append('    </ul>')
tocs = ''.join(f'<li><a href="#p{n}">{e(t)}</a></li>' for n, t in toc)
page = f'''<!-- Политика обработки персональных данных — «Прозрение» | Политика ООО «ПРОЗРЕНИЕ» в отношении обработки персональных данных: цели, хранение, передача, защита данных, файлы cookie | | | noform -->
<main id="main">

<nav class="crumbs shell" aria-label="Хлебные крошки">
  <ol><li><a href="index.html">Главная</a></li><li><span aria-current="page">Политика обработки персональных данных</span></li></ol>
</nav>

<article class="legal shell" aria-labelledby="legal-t">
  <h1 class="legal__t" id="legal-t">Политика обработки персональных данных</h1>
  <p class="legal__meta">Утверждена Приказом № 1205 от 31.07.2017 г. Генерального директора ООО «ПРОЗРЕНИЕ». Редакция от 16.02.2026.</p>
  <nav class="legal__toc" aria-label="Разделы политики"><ol>{tocs}</ol></nav>
  <div class="legal__body">
{chr(10).join(body)}
  </div>
</article>
'''
open(out, 'w').write(page)
print(len(body), 'строк', len(toc), 'разделов')
