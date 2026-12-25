#!/usr/bin/env python3
"""Собирает вариант «V» (по образцу Visium): partials + src/<страница>/NN-блок.html -> <страница>.html

PAGES: страница -> (заголовок вкладки, описание, пункт меню для подсветки или '').
В блоке можно написать {{INC:имя}} — подставится partials/имя.html (общие блоки: запись).

css/NN-*.css склеиваются по порядку в v.css, js/NN-*.js — в v.js (оба файла — результат сборки, руками не править).
Блоки страницы — отдельные файлы src/<страница>/NN-имя.html, идут по порядку номеров внутри <main id="main">.
Шапка (partials/head.html) и подвал (partials/footer.html) добавляются сами. Запуск: python3 -I build.py"""
import hashlib, pathlib, re

root = pathlib.Path(__file__).parent
PAGES = {
    'index': ('Глазная клиника «Прозрение» в Махачкале — лазерная коррекция, катаракта, диагностика',
              'Глазная клиника «Прозрение» в Махачкале: диагностика зрения, лазерная коррекция, хирургия катаракты, детская офтальмология. Проспект Имама Шамиля, 18д.', ''),
}

# остальные страницы: заголовок вкладки, описание и пункт меню — из первой строки-комментария исходника варианта Z
# (<!-- заголовок | описание | пункт меню | крошка -->); страница появляется, когда в src/<страница>/ есть блоки
for z in sorted((root.parent / 'z' / 'src').glob('*.html')):
    if z.stem != 'index':
        t, d, nav = [x.strip() for x in re.match(r'<!--(.*?)-->', z.read_text()).group(1).split('|')][:3]
        PAGES[z.stem] = (t, d, {'about': 'o-klinike'}.get(nav, nav))  # в шапке V пункт «О клинике» назван по имени страницы

def glue(folder, ext, out):
    text = ''.join(f'/* ==== {f.name} ==== */\n{f.read_text().rstrip()}\n\n' for f in sorted((root / folder).glob(f'*.{ext}')))
    (root / out).write_text(text)
    return text.encode()

VER = hashlib.md5(glue('css', 'css', 'v.css') + glue('js', 'js', 'v.js')).hexdigest()[:8]
P = {n: (root / 'partials' / f'{n}.html').read_text() for n in ('head', 'footer')}

# фото первого экрана главной задано в CSS — подсказываем браузеру скачать его сразу (условия те же, что в css/02-hero.css)
HERO_PRELOAD = '''
<link rel="preload" as="image" href="img/eye-hero.jpg" fetchpriority="high" media="(max-width: 720px), (max-resolution: 1.49dppx) and (max-width: 1699px)">
<link rel="preload" as="image" href="img/eye-hero-2x.jpg" fetchpriority="high" media="(min-resolution: 1.5dppx) and (min-width: 721px), (min-width: 1700px)">'''

def inc(m):
    return (root / 'partials' / f'{m.group(1)}.html').read_text().strip()

for name, (title, desc, nav) in PAGES.items():
    blocks = sorted((root / 'src' / name).glob('*.html'))
    if not blocks:
        continue
    body = '\n'.join(f'<!-- {b.name} -->\n{b.read_text().strip()}\n' for b in blocks)
    html = P['head'].replace('{{TITLE}}', title).replace('{{DESC}}', desc) + '\n<main id="main">\n' + body + '</main>\n\n' + P['footer']
    html = re.sub(r'\{\{INC:([a-z-]+)\}\}', inc, html)
    html = html.replace('{{HEAD}}', HERO_PRELOAD if name == 'index' else '')
    html = html.replace('{{VER}}', VER)
    if nav:
        html = html.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="true"')
    left = re.findall(r'\{\{[^}]*\}\}', html)
    assert not left, f'{name}: не заменено {left}'
    (root / f'{name}.html').write_text(html)
    print('built', f'{name}.html', f'({len(blocks)} блоков)')
