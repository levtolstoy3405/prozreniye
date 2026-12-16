#!/usr/bin/env python3
"""Собирает вариант «Z» (по шаблону zcliniceg.com): z/src/*.html + z/partials/ -> z/*.html

Первая строка исходника: <!-- Заголовок вкладки | описание | раздел меню -->
  раздел меню: home, uslugi, about, vrachi, ceny, otzyvy (подсвечивается в шапке)
Дальше разметка страницы, начиная с <main id="main">.
Шапка, блок записи, подвал добавляются сами. Запуск: python3 -I build.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).parent
P = {n: (root / 'partials' / f'{n}.html').read_text() for n in ('head', 'footer')}
VER = hashlib.md5(b''.join(f.read_bytes() for f in (root / 'z.css', root / 'z.js'))).hexdigest()[:8]

for src in sorted((root / 'src').glob('*.html')):
    meta, body = src.read_text().split('\n', 1)
    parts = [x.strip() for x in meta.strip()[4:-3].split('|')] + ['', '']
    title, desc, active = parts[:3]
    head = P['head'].replace('{{TITLE}}', title).replace('{{DESC}}', desc)
    head = re.sub(r'\{\{CUR:(\w+)\}\}', lambda m: ' aria-current="page"' if m.group(1) == active else '', head)
    html = (head + '\n' + body + P['footer']).replace('{{VER}}', VER)
    left = re.findall(r'\{\{[^}]*\}\}', html)
    assert not left, f'{src.name}: не заменено {left}'
    (root / src.name).write_text(html)
    print('built', src.name)
