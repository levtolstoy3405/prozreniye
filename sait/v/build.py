#!/usr/bin/env python3
"""Собирает вариант «V» (по образцу Visium): partials + src/<страница>/NN-блок.html -> <страница>.html

css/NN-*.css склеиваются по порядку в v.css, js/NN-*.js — в v.js (оба файла — результат сборки, руками не править).
Блоки страницы — отдельные файлы src/<страница>/NN-имя.html, идут по порядку номеров внутри <main id="main">.
Шапка (partials/head.html) и подвал (partials/footer.html) добавляются сами. Запуск: python3 -I build.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).parent
PAGES = {
    'index': ('Глазная клиника «Прозрение» в Махачкале — лазерная коррекция, катаракта, диагностика',
              'Глазная клиника «Прозрение» в Махачкале: диагностика зрения, лазерная коррекция, хирургия катаракты, детская офтальмология. Проспект Имама Шамиля, 18д.'),
}

def glue(folder, ext, out):
    text = ''.join(f'/* ==== {f.name} ==== */\n{f.read_text().rstrip()}\n\n' for f in sorted((root / folder).glob(f'*.{ext}')))
    (root / out).write_text(text)
    return text.encode()

VER = hashlib.md5(glue('css', 'css', 'v.css') + glue('js', 'js', 'v.js')).hexdigest()[:8]
P = {n: (root / 'partials' / f'{n}.html').read_text() for n in ('head', 'footer')}

for name, (title, desc) in PAGES.items():
    blocks = sorted((root / 'src' / name).glob('*.html'))
    assert blocks, f'{name}: нет блоков в src/{name}/'
    body = '\n'.join(f'<!-- {b.name} -->\n{b.read_text().strip()}\n' for b in blocks)
    html = P['head'].replace('{{TITLE}}', title).replace('{{DESC}}', desc) + '\n<main id="main">\n' + body + '</main>\n\n' + P['footer']
    html = html.replace('{{VER}}', VER)
    left = re.findall(r'\{\{[^}]*\}\}', html)
    assert not left, f'{name}: не заменено {left}'
    (root / f'{name}.html').write_text(html)
    print('built', f'{name}.html', f'({len(blocks)} блоков)')
