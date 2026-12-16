#!/usr/bin/env python3
"""Собирает вариант «Близко к оригиналу»: blizko/src/*.html + blizko/partials/ -> blizko/*.html

Первая строка исходника: <!-- Заголовок вкладки | описание | раздел меню | доп. стили -->
  раздел меню: home, about, uslugi, ceny, vrachi, otzyvy (подсвечивается в шапке)
  доп. стили: имя файла из pages/ (например lkz.css) или пусто
Дальше разметка страницы, начиная с <main id="main">. Вставки:
  {{BOOKING:Заголовок формы}} — блок записи с формой (id="zapis")
Шапка и подвал добавляются сами. Запуск: python3 build.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).parent
P = {n: (root / 'partials' / f'{n}.html').read_text() for n in ('head', 'booking', 'footer')}
files = sorted((root / 'pages').glob('*.css')) + [root / 'blizko.css']
VER = hashlib.md5(b''.join(f.read_bytes() for f in files)).hexdigest()[:8]

for src in sorted((root / 'src').glob('*.html')):
    meta, body = src.read_text().split('\n', 1)
    parts = [x.strip() for x in meta.strip()[4:-3].split('|')] + ['', '', '']
    title, desc, active, extra = parts[:4]
    head = P['head'].replace('{{TITLE}}', title).replace('{{DESC}}', desc).replace('{{VER}}', VER)
    head = head.replace('{{EXTRA_CSS}}', f'\n<link rel="stylesheet" href="pages/{extra}?v={VER}">' if extra else '')
    head = re.sub(r'\{\{CUR:(\w+)\}\}', lambda m: ' aria-current="page"' if m.group(1) == active else '', head)
    body = re.sub(r'\{\{BOOKING:(.+?)\}\}', lambda m: P['booking'].replace('{{BOOK_TITLE}}', m.group(1)), body)
    html = head + '\n' + body + P['footer']
    if 'id="zapis"' not in html:  # страница без формы: запись ведёт на форму главной
        html = html.replace('href="#zapis"', 'href="index.html#zapis"')
    left = re.findall(r'\{\{[^}]*\}\}', html)
    assert not left, f'{src.name}: не заменено {left}'
    (root / src.name).write_text(html)
    print('built', src.name)
