#!/usr/bin/env python3
"""Собирает вариант «Z» (по шаблону zcliniceg.com): z/src/*.html + z/partials/ -> z/*.html

Первая строка исходника: <!-- Заголовок вкладки | описание | раздел меню -->
  раздел меню: home, uslugi, about, vrachi, ceny, otzyvy (подсвечивается в шапке)
  4-е поле (необязательно): услуга, заранее выбранная в форме записи внизу страницы
  5-е поле (необязательно): noform — без блока записи внизу (как у образца на «Консультации» и юр. страницах)
Дальше разметка страницы, начиная с <main id="main">.
Шапка, блок записи, подвал добавляются сами. Запуск: python3 -I build.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).parent
P = {n: (root / 'partials' / f'{n}.html').read_text() for n in ('head', 'footer')}
VER = hashlib.md5(b''.join(f.read_bytes() for f in (root / 'z.css', root / 'z.js'))).hexdigest()[:8]

for src in sorted((root / 'src').glob('*.html')):
    meta, body = src.read_text().split('\n', 1)
    parts = [x.strip() for x in meta.strip()[4:-3].split('|')] + ['', '', '', '']
    title, desc, active, usl, flag = parts[:5]
    assert flag in ('', 'noform'), f'{src.name}: неизвестный флаг «{flag}»'
    head = P['head'].replace('{{TITLE}}', title).replace('{{DESC}}', desc)
    head = re.sub(r'\{\{CUR:(\w+)\}\}', lambda m: ' aria-current="page"' if m.group(1) == active else '', head)
    foot = P['footer']
    if usl:
        assert f'<option>{usl}</option>' in foot, f'{src.name}: нет услуги «{usl}» в форме записи'
        foot = foot.replace(f'<option>{usl}</option>', f'<option selected>{usl}</option>')
    if flag == 'noform':
        a, b = foot.index('<section class="consult"'), foot.index('</section>') + len('</section>')
        foot = foot[:a] + foot[b:]
    html = (head + '\n' + body + foot).replace('{{VER}}', VER)
    left = re.findall(r'\{\{[^}]*\}\}', html)
    assert not left, f'{src.name}: не заменено {left}'
    (root / src.name).write_text(html)
    print('built', src.name)
