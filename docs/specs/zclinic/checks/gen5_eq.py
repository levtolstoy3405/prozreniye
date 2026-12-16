import sys, html
L = [l.strip() for l in open(sys.argv[1], encoding='utf-8').read().split('\n')]
a = next(i for i, l in enumerate(L) if 'ALLEGRETTO' in l)
items = []
i = a
while not L[i].startswith('Оставить заявку'):
    items.append((L[i], L[i+1])); i += 2
imgs = ['allegretto','autoclave','kront','obn75','sm211','labomed','huvitz','keratograph','iolmaster','novus','pachpen','sinoptofor','denas','ambliokor','appasamy','yag','bscan','oct','adaptica','oksis','makulotester','lazerstim','optikon','hrt7000','proektor']
assert len(items) == len(imgs) == 25, len(items)
fix = {'Факоэмульсифактор OPTIKON ASSISTANT': 'Факоэмульсификатор OPTIKON ASSISTANT', 'Щелевая Лампа APPASAMY ASSOCIATES': 'Щелевая лампа APPASAMY ASSOCIATES', 'Синоптофор мг-1': 'Синоптофор МГ-1'}
main = ['allegretto','optikon','iolmaster','keratograph','oct','yag','novus','labomed','bscan']
def card(n, d, im):
    n = fix.get(n, n)
    return f'      <li class="eqcard"><div class="eqcard__ph"><img src="img/eq-{im}.jpg" alt="" loading="lazy" width="1672" height="941"></div><h3 class="eqcard__t">{html.escape(n)}</h3><p class="eqcard__p">{html.escape(d)}</p></li>'
by = {im: (n, d) for (n, d), im in zip(items, imgs)}
first = [card(*by[m], m) for m in main]
rest = [card(n, d, im) for (n, d), im in zip(items, imgs) if im not in main]
out = '<!--EQ-MAIN-->\n' + '\n'.join(first) + '\n<!--EQ-REST-->\n' + '\n'.join(rest) + '\n'
open(sys.argv[2], 'w').write(out); print(len(first), len(rest))
