// Общие помощники критика этапа 1 варианта «V». Сайт не меняет — только читает страницу в браузере.
const path = require('path');
exports.URL = 'http://127.0.0.1:4520/sait/v/index.html';
exports.SHOTS = path.join(__dirname, '..', '..', 'shots', 'etap1', 'critic');
exports.BLOCKS = [['hero', '.hero'], ['why', '.why'], ['about', '#o-klinike'], ['uslugi', '#uslugi'], ['vrachi', '#vrachi'], ['oborud', '#oborudovanie'], ['otzyvy', '#otzyvy'], ['zapis', '#zapis'], ['footer', 'footer#kontakty']];
exports.hFor = (w) => (w <= 320 ? 568 : w < 400 ? 700 : w < 500 ? 760 : 900);
// прогрузить ленивые картинки и шрифты
exports.settle = async (page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); }
    window.scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.all([...document.images].filter((i) => i.offsetParent !== null && !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
  });
  await page.waitForTimeout(350);
};

// автоматический поиск дефектов вёрстки (выполняется в странице)
exports.audit = () => {
  const out = [];
  const add = (kind, el, msg) => out.push({ kind, block: (el.closest('section, footer, header, .menu') || {}).className || '?', msg });
  const shown = (e) => { for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } return !e.closest('.sr, .skip, [hidden]'); };
  const lab = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''} «${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 34)}»`;
  // строки текста: прямые текстовые узлы
  const lines = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!shown(el)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.width > 1 && b.height > 1) lines.push({ el, l: b.left, r: b.right, t: b.top + scrollY, b: b.bottom + scrollY });
  }
  // а) текст у края экрана или за ним
  for (const L of lines) {
    if (getComputedStyle(L.el.closest('.hdr, .menu') || document.body).position === 'fixed') continue;
    if (L.l < 11.5 || L.r > innerWidth - 11.5) add('край', L.el, `${lab(L.el)}: слева ${Math.round(L.l)}, справа до края ${Math.round(innerWidth - L.r)}`);
  }
  // б) наложение строк разных элементов
  const seen = new Set();
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const A = lines[i], B = lines[j]; if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    if (A.el.closest('.hdr, .menu') || B.el.closest('.hdr, .menu')) continue;
    const ox = Math.min(A.r, B.r) - Math.max(A.l, B.l), oy = Math.min(A.b, B.b) - Math.max(A.t, B.t);
    // высота строки больше глифов: считаем наложением, только если перекрытие по высоте больше трети строки
    if (ox > 2 && oy > Math.min(A.b - A.t, B.b - B.t) * 0.34) { const k = lab(A.el) + '|' + lab(B.el); if (!seen.has(k)) { seen.add(k); add('наложение', A.el, `${lab(A.el)} × ${lab(B.el)} (${Math.round(ox)}×${Math.round(oy)})`); } }
  }
  // в) текст вылезает из своего блока-родителя или обрезан overflow
  for (const L of lines) {
    let p = L.el; while (p && getComputedStyle(p).display.startsWith('inline') && p.parentElement) p = p.parentElement;
    const pb = p.getBoundingClientRect();
    if (L.r > pb.right + 1.5 || L.l < pb.left - 1.5) add('вылез', L.el, `${lab(L.el)} шире родителя ${lab(p)} на ${Math.round(Math.max(L.r - pb.right, pb.left - L.l))}px`);
    for (let a = L.el; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const ab = a.getBoundingClientRect(); if (L.r > ab.right + 1.5 || L.b - scrollY > ab.bottom + 1.5 || L.l < ab.left - 1.5) { add('обрезан', L.el, `${lab(L.el)} обрезан в ${lab(a)}`); } break; } }
  }
  for (const e of document.querySelectorAll('select, input, .split__t, .hdr__btn, .hdr__tel, .zapis__tel')) if (shown(e) && e.scrollWidth > e.clientWidth + 1) add('обрезан', e, `${lab(e)}: содержимое ${e.scrollWidth} > ${e.clientWidth}`);
  // г) висячее одинокое слово в заголовке
  for (const h of document.querySelectorAll('h1, h2, h3, .usl__name, .doc__name, .video__name, .stat b')) {
    if (!shown(h)) continue; const words = []; const w2 = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let n = w2.nextNode(); n; n = w2.nextNode()) { const re = /[^\s\u00a0]+/g; let m; while ((m = re.exec(n.nodeValue))) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getClientRects()[0]; if (b) words.push({ w: m[0], t: Math.round(b.top), l: b.left, r: b.right }); } }
    const rows = {}; words.forEach((w) => (rows[w.t] = rows[w.t] || []).push(w)); const ks = Object.keys(rows).map(Number).sort((a, b) => a - b);
    if (ks.length > 1) { const last = rows[ks[ks.length - 1]], hb = h.getBoundingClientRect(); const lw = last[last.length - 1].r - last[0].l; if (last.length === 1 && lw < hb.width * 0.3) add('висит', h, `${lab(h)}: в последней строке одно слово «${last[0].w}» (${ks.length} строк)`); }
    if (ks.length >= 5) add('длинно', h, `${lab(h)}: ${ks.length} строк`);
  }
  // д) картинки: искажение пропорций и растяжение мелкого файла
  for (const i of document.images) {
    if (!shown(i) || !i.naturalWidth) continue; const b = i.getBoundingClientRect(); if (b.width < 2) continue; const c = getComputedStyle(i);
    const pw = b.width - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth) * 2, ph = b.height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) * 2;
    const nat = i.naturalWidth / i.naturalHeight, box = pw / ph;
    if (c.objectFit === 'fill' && Math.abs(nat / box - 1) > 0.03) add('искажение', i, `${i.getAttribute('src')}: файл ${nat.toFixed(2)}, рамка ${box.toFixed(2)}`);
    const scale = c.objectFit === 'contain' ? Math.min(pw / i.naturalWidth, ph / i.naturalHeight) : c.objectFit === 'cover' ? Math.max(pw / i.naturalWidth, ph / i.naturalHeight) : pw / i.naturalWidth;
    if (scale > 1.15) add('мыло', i, `${i.getAttribute('src')}: растянут в ${scale.toFixed(2)} раза (файл ${i.naturalWidth}px, рамка ${Math.round(pw)}×${Math.round(ph)})`);
  }
  // е) соседние карточки: верх названий на одном уровне, высоты фото равны
  const groups = { 'врачи: фото': '.doc__ph', 'врачи: ФИО': '.doc__name', 'преимущества: h3': '.cell h3', 'преимущества: абзац': '.cell p', 'отзывы: фото': '.video__ph', 'отзывы: имя': '.video__name', 'цифры': '.stat', 'приборы: фото': '.oborud__list img', 'подвал: заголовок': '.ftr__h' };
  for (const [name, s] of Object.entries(groups)) {
    const els = [...document.querySelectorAll(s)].filter(shown).map((e) => ({ e, b: e.getBoundingClientRect() }));
    const rows = []; els.forEach((x) => { const row = rows.find((r) => Math.abs(r[0].b.top - x.b.top) < 60 && r[0].e.parentElement !== x.e.parentElement); row ? row.push(x) : rows.push([x]); });
    for (const row of rows) { if (row.length < 2) continue; const tops = row.map((x) => x.b.top), hs = row.map((x) => x.b.height); const dt = Math.max(...tops) - Math.min(...tops), dh = Math.max(...hs) - Math.min(...hs);
      if (dt > 1.5) add('ряд', row[0].e, `${name}: верх отличается на ${dt.toFixed(1)}px`);
      if (/фото|цифры/.test(name) && dh > 1.5) add('ряд', row[0].e, `${name}: высота отличается на ${dh.toFixed(1)}px (${hs.map((h) => Math.round(h)).join('/')})`); }
  }
  // ж) мелкие цели нажатия на телефоне
  if (innerWidth <= 834) for (const a of document.querySelectorAll('a, button, select, input')) { if (!shown(a)) continue; const b = a.getBoundingClientRect(); if (b.width > 0 && (b.height < 40 || b.width < 40)) add('цель', a, `${lab(a)}: ${Math.round(b.width)}×${Math.round(b.height)}`); }
  return { out, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, h: document.documentElement.scrollHeight, blocks: [...document.querySelectorAll('.hero, main > section, footer')].map((s) => `${(s.id || s.className.split(' ').pop())}:${Math.round(s.getBoundingClientRect().height)}`) };
};

