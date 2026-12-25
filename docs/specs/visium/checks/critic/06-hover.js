// 5. Наведение: строки услуг, липкое превью, карточки врачей, видео, кнопки — скачки вёрстки.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const boxes = () => [...document.querySelectorAll('section, footer, .usl__row, .doc, .video, .split, .cell, .stat')].map((e) => { const b = e.getBoundingClientRect(); return [e.className.split(' ')[0] || e.tagName, b.left, b.top + scrollY, b.width, b.height]; });
// сравнение с допуском 1px: дробная прокрутка даёт шум в доли пикселя
const diff = (a, b) => { const out = []; a.forEach((x, i) => { const y = b[i]; if (!y || (!x[3] && !y[3])) return; for (let k = 1; k < 5; k++) if (Math.abs(x[k] - y[k]) > 1) { out.push(`${x[0]}#${i} ${['', 'x', 'y', 'ширина', 'высота'][k]} ${x[k].toFixed(1)}→${y[k].toFixed(1)}`); break; } }); return out; };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [1101, 700], [1366, 657], [1920, 1080]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    console.log(`\n=== ${w}×${h}`);
    const base = await page.evaluate(boxes); let shifts = 0;
    // строки услуг
    const rows = page.locator('.usl__row'); const n = await rows.count(); const picks = [];
    for (let i = 0; i < n; i++) { await rows.nth(i).scrollIntoViewIfNeeded(); await rows.nth(i).hover(); await page.waitForTimeout(330);
      const r = await page.evaluate((i) => { const imgs = [...document.querySelectorAll('.usl__pv img')]; const on = imgs.findIndex((x) => x.classList.contains('on')); const row = document.querySelectorAll('.usl__row')[i]; const pv = document.querySelector('.usl__pv').getBoundingClientRect(); const im = imgs[on]; return { on, src: im ? im.getAttribute('src').split('/').pop() : null, loaded: im ? im.complete && im.naturalWidth > 0 : false, opac: imgs.map((x) => getComputedStyle(x).opacity).join(''), bg: getComputedStyle(row).backgroundColor, pvVisible: pv.width > 0 && pv.bottom > 0 && pv.top < innerHeight, pvTop: Math.round(pv.top), pvBottom: Math.round(pv.bottom) }; }, i);
      picks.push(`${i}:${r.src}${r.loaded ? '' : '(НЕ ЗАГРУЖЕНО)'}${r.on === i ? '' : '(НЕ ТА)'}`);
      { const d = diff(base, await page.evaluate(boxes)); if (d.length) { shifts++; console.log('  СКАЧОК вёрстки при наведении на строку', i, d.slice(0, 3).join('; ')); } }
      if (i === 2 && w === 1440) await page.screenshot({ path: path.join(SHOTS, `hover-${w}-usl-row3.png`) });
      if (i === 6 && w === 1440) await page.screenshot({ path: path.join(SHOTS, `hover-${w}-usl-row7.png`) });
    }
    console.log('  услуги: строка → фото', picks.join('  '));
    // липкое превью: не вылезает ли из своего блока при прокрутке
    const sec = await page.evaluate(() => { const s = document.querySelector('#uslugi').getBoundingClientRect(); return { top: s.top + scrollY, bottom: s.bottom + scrollY }; });
    let worst = 0, worstTop = 0, minGapHead = 999; const hdrH = await page.evaluate(() => document.querySelector('.hdr').getBoundingClientRect().height);
    for (let y = Math.max(0, sec.top - h); y < sec.bottom; y += 60) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(25);
      const r = await page.evaluate(() => { const pv = document.querySelector('.usl__pv').getBoundingClientRect(); const s = document.querySelector('#uslugi').getBoundingClientRect(); const side = document.querySelector('.usl__side').getBoundingClientRect(); const head = document.querySelector('#uslugi .sec__head').getBoundingClientRect(); return { over: pv.bottom - s.bottom, overSide: pv.bottom - side.bottom, above: s.top - pv.top, pvTop: pv.top, pvH: pv.height, headBottom: head.bottom, vis: pv.bottom > 0 && pv.top < innerHeight }; });
      if (r.vis) { worst = Math.max(worst, r.over); worstTop = Math.max(worstTop, r.above); if (r.pvTop < hdrH - 1 && r.overSide < -2) console.log('  превью заходит под шапку, хотя ещё липнет: top', Math.round(r.pvTop)); minGapHead = Math.min(minGapHead, r.pvTop - r.headBottom); } }
    const pvh = await page.evaluate(() => { const pv = document.querySelector('.usl__pv').getBoundingClientRect(); return Math.round(pv.height); });
    console.log(`  липкое превью: высота ${pvh}, шапка ${hdrH}, окно ${h} → помещается под шапкой: ${pvh + hdrH + 24 <= h}; макс. выход за низ блока услуг ${Math.round(worst)}px, за верх ${Math.round(worstTop)}px; мин. зазор до заголовка блока ${Math.round(minGapHead)}px`);
    if (w === 1440) { await page.evaluate((t) => scrollTo({ top: t + 620, behavior: 'instant' }), sec.top); await rows.nth(5).hover(); await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, `hover-${w}-usl-sticky-mid.png`) });
      await page.evaluate((bt) => scrollTo({ top: bt - 520, behavior: 'instant' }), sec.bottom); await page.waitForTimeout(350); await page.screenshot({ path: path.join(SHOTS, `hover-${w}-usl-sticky-end.png`) }); }
    // остальные наведения
    for (const s of ['.doc', '.video', '.hero .split', '.about .split', '.zapis .split', '.hero__team a', '.hdr__btn', '.nav a', '.more', '.ftr__col a', '.cell', '.stat', '.oborud__list li']) {
      const els = page.locator(s); const c = await els.count(); for (let i = 0; i < Math.min(c, 4); i++) { if (!(await els.nth(i).isVisible())) continue; await els.nth(i).scrollIntoViewIfNeeded(); await els.nth(i).hover(); await page.waitForTimeout(450); { const d = diff(base, await page.evaluate(boxes)); if (d.length) { shifts++; console.log('  СКАЧОК вёрстки при наведении на', s, i, d.slice(0, 3).join('; ')); } }
        if (w === 1440 && i === 1 && (s === '.doc' || s === '.video')) { const bb = await els.nth(i).boundingBox(); await page.screenshot({ path: path.join(SHOTS, `hover-${w}-${s.slice(1)}.png`), clip: { x: Math.max(0, bb.x - 380), y: Math.max(0, bb.y - 30), width: Math.min(w - Math.max(0, bb.x - 380), bb.width + 760), height: Math.min(h - Math.max(0, bb.y - 30), bb.height + 60) } }); } } }
    console.log('  скачков вёрстки при наведении:', shifts, ' горизонтальная прокрутка при наведениях:', await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
    await ctx.close();
  }
  await b.close();
})();
