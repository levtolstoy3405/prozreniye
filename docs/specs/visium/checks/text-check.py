#!/usr/bin/env python3
"""Сверка текста: каждый кусок видимого текста страницы варианта Z (sait/z/src/<страница>.html)
есть в собранной странице варианта V (sait/v/<страница>.html).
Запуск: python3 -I text-check.py lazernaya-korrekciya katarakta …"""
import pathlib, re, sys
from html.parser import HTMLParser

sait = pathlib.Path(__file__).resolve().parents[4] / 'sait'
VOID = {'img', 'br', 'input', 'meta', 'link', 'source', 'use', 'path', 'circle', 'line', 'stop'}
BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'div', 'dt', 'dd', 'td', 'th', 'summary', 'a', 'caption', 'section', 'nav', 'br'}


class Text(HTMLParser):
    def __init__(self, skip_op):
        super().__init__()
        self.skip_op, self.depth, self.out = skip_op, 0, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in BLOCK:
            self.out.append('\n')
        if self.depth:
            self.depth += tag not in VOID
        elif tag in ('svg', 'script') or (self.skip_op and 'op' in (a.get('class') or '').split()):
            self.depth = 1
        # подписи фото и таблиц тоже часть текста
        self.out += [f'\n{a[k]}\n' for k in ('alt', 'aria-label') if a.get(k) and not self.depth]

    def handle_endtag(self, tag):
        if self.depth:
            self.depth -= tag not in VOID
        elif tag in BLOCK:
            self.out.append('\n')

    def handle_data(self, data):
        if not self.depth:
            self.out.append(data)


def lines(path, skip_op):
    t = Text(skip_op)
    t.feed(path.read_text())
    norm = (' '.join(x.split()) for x in ''.join(t.out).split('\n'))
    return [x for x in norm if x]


bad = 0
for name in sys.argv[1:]:
    src = lines(sait / f'z/src/{name}.html', False)
    page = ' '.join(lines(sait / f'v/{name}.html', False))
    parts = [s for x in src for s in re.split(r'(?<=[.?!])\s+(?=[А-ЯЁ])', x) if re.search(r'\w', s)]


    def found(s):
        s = s.replace('↗', '').strip()  # стрелки Z в варианте V не нужны
        m = re.fullmatch(r'\[ (.*) \]', s)  # метки «в скобках» в V строчные и стоят в рельсе
        return m.group(1).lower() in page.lower() if m else s in page


    miss = [s for s in parts if not found(s)]
    print(f'{name}: проверено кусков: {len(parts)}, расхождений: {len(miss)}')
    for s in miss:
        print(' -', s)
    bad += len(miss)
sys.exit(1 if bad else 0)
