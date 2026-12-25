#!/usr/bin/env python3
"""Схема проезда для страницы «Контакты» варианта V: рисует SVG в цветах сайта по открытым данным OpenStreetMap.
Запуск: python3 -I make.py  →  пишет sait/v/partials/karta.html (подключается в блоке как {{INC:karta}}).
Данные: osm.json — выгрузка Overpass (улицы, здания, зелень) вокруг клиники; © участники OpenStreetMap, лицензия ODbL.
Точка клиники — объект OSM «Глазная клиника "ПроЗрение"» (42.978882, 47.476867). Единица рисунка = 1 метр, север сверху."""
import json, math, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
LAT0, LON0 = 42.978882, 47.476867
W, H = 1100, 700                      # видимая область, метры
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
def xy(p): return ((p['lon'] - LON0) * KX, -(p['lat'] - LAT0) * KY)
def inside(pts, m=60): return any(-W/2 - m < x < W/2 + m and -H/2 - m < y < H/2 + m for x, y in pts)
def d(pts, close=False):
    out, px, py = [], None, None
    for x, y in pts:
        x, y = round(x), round(y)
        if px is None: out.append(f'M{x} {y}')
        elif (x, y) != (px, py): out.append(f'l{x-px} {y-py}')
        px, py = x, y
    return ''.join(out) + ('z' if close else '')
def area(pts): return abs(sum(pts[i][0]*pts[i+1][1] - pts[i+1][0]*pts[i][1] for i in range(len(pts)-1))) / 2
def length(pts): return sum(math.dist(pts[i], pts[i+1]) for i in range(len(pts)-1))

els = json.load(open(os.path.join(HERE, 'osm.json'), encoding='utf-8'))['elements']
ROAD = {'primary': 'a', 'secondary': 'b', 'tertiary': 'b', 'residential': 'c', 'unclassified': 'c', 'living_street': 'c', 'service': 'd', 'pedestrian': 'd'}
roads = {k: [] for k in 'abcd'}; bld, green, named = [], [], {}
for e in els:
    if e['type'] != 'way' or 'geometry' not in e: continue
    t, pts = e.get('tags', {}), [xy(p) for p in e['geometry']]
    if not inside(pts): continue
    if 'building' in t:
        if area(pts) >= 40: bld.append(d(pts, True))
    elif t.get('highway') in ROAD:
        k = ROAD[t['highway']]; roads[k].append(d(pts))
        if t.get('name') and k in 'abc': named.setdefault(t['name'], []).append(pts)
    elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'forest', 'cemetery') or t.get('natural') == 'wood':
        green.append(d(pts, True))

def short(n):
    n = re.sub(r'^улица\s+', 'ул. ', n); n = re.sub(r'\s+улица$', ' ул.', n); n = n.replace('проспект', 'пр.')
    return n
labels = []
for n, ways in named.items():
    # самый длинный кусок улицы внутри видимой области; подпись идёт слева направо
    best = max(ways, key=lambda p: length([q for q in p if abs(q[0]) < W/2 - 40 and abs(q[1]) < H/2 - 30] or p[:1]))
    vis = [q for q in best if abs(q[0]) < W/2 - 40 and abs(q[1]) < H/2 - 30]
    if len(vis) < 2 or length(vis) < 150: continue
    if vis[-1][0] < vis[0][0]: vis = vis[::-1]
    labels.append((short(n), d(vis), 'пр.' in short(n), vis, length(vis)))
# подписи не должны наезжать друг на друга и на табличку клиники: главная улица первой, дальше по длине
def mid(pts):
    half, acc = length(pts) / 2, 0
    for i in range(len(pts) - 1):
        seg = math.dist(pts[i], pts[i+1])
        if acc + seg >= half:
            k = (half - acc) / seg; return (pts[i][0] + (pts[i+1][0] - pts[i][0]) * k, pts[i][1] + (pts[i+1][1] - pts[i][1]) * k)
        acc += seg
    return pts[-1]
kept, spots = [], [((0, -45), 110)]
for l in sorted(labels, key=lambda l: (not l[2], -l[4])):
    m, r = mid(l[3]), len(l[0]) * 4.5
    if all(math.dist(m, c) > r + cr for c, cr in spots): kept.append(l[:3]); spots.append((m, r))
labels = kept

css = '''.kmap{display:block}.kmap .g{fill:#DCE9E3}.kmap .h{fill:#DFE5EE}
.kmap path.r{fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round}.kmap path.rc{fill:none;stroke:#CBD4E2;stroke-linecap:round;stroke-linejoin:round}
.kmap text{font:15px var(--font);fill:#55627A;paint-order:stroke;stroke:#EEF2F7;stroke-width:4px;stroke-linejoin:round;letter-spacing:.02em}.kmap text.m{font-size:17px;fill:#101B30}'''
wd = {'a': 20, 'b': 13, 'c': 8, 'd': 4}
svg = [f'<svg class="kmap" viewBox="{-W//2} {-H//2} {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">',
       f'<style>{css}</style>', f'<rect x="{-W//2}" y="{-H//2}" width="{W}" height="{H}" fill="#EEF2F7"/>']
if green: svg.append(f'<path class="g" d="{"".join(green)}"/>')
svg.append(f'<path class="h" d="{"".join(bld)}"/>')
for k in 'dcba':
    if roads[k]: svg.append(f'<path class="rc" stroke-width="{wd[k] + 2}" d="{"".join(roads[k])}"/>')
for k in 'dcba':
    if roads[k]: svg.append(f'<path class="r" stroke-width="{wd[k]}" d="{"".join(roads[k])}"/>')
svg.append('<defs>' + ''.join(f'<path id="kl{i}" d="{p}"/>' for i, (_, p, _) in enumerate(labels)) + '</defs>')
for i, (n, _, main) in enumerate(labels):
    svg.append(f'<text{" class=\"m\"" if main else ""} dy="5"><textPath href="#kl{i}" startOffset="50%" text-anchor="middle">{n}</textPath></text>')
svg.append('</svg>')
out = os.path.join(HERE, '..', '..', '..', '..', 'sait', 'v', 'partials', 'karta.html')
open(out, 'w', encoding='utf-8').write('\n'.join(svg) + '\n')
print('зданий', len(bld), 'улиц', {k: len(v) for k, v in roads.items()}, 'подписей', [l[0] for l in labels], 'размер', os.path.getsize(out))
