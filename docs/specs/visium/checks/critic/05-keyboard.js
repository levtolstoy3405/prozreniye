// 4. Клавиатура: порядок Tab, видимость фокуса на разных фонах, ловушки, «К содержимому».
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const info = () => { const e = document.activeElement; if (!e || e === document.body) return null; const b = e.getBoundingClientRect(); const c = getComputedStyle(e);
  // обрезает ли кольцо фокуса какой-нибудь предок с overflow
  let clipped = null; for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) { const ca = getComputedStyle(a); if (ca.overflowX !== 'visible' || ca.overflowY !== 'visible') { const ab = a.getBoundingClientRect(); const need = c.outlineOffset.startsWith('-') ? 0 : 5; if (b.left - need < ab.left - 0.5 || b.right + need > ab.right + 0.5 || b.top - need < ab.top - 0.5 || b.bottom + need > ab.bottom + 0.5) { clipped = a.className || a.tagName; } break; } }
  const sec = e.closest('section, footer, header, .menu');
  return { t: (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 32), tag: e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''), sec: sec ? (sec.id || sec.className.split(' ').pop()) : 'вне', x: Math.round(b.left), y: Math.round(b.top + scrollY), w: Math.round(b.width), h: Math.round(b.height), inView: b.top >= 0 && b.bottom <= innerHeight, underHdr: b.top < document.querySelector('.hdr').getBoundingClientRect().bottom && !e.closest('.hdr') && !e.closest('.skip') && !e.closest('.menu'), outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor} off ${c.outlineOffset}`, shadow: c.boxShadow === 'none' ? 'нет' : 'есть', clipped }; };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [375, 700]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    console.log(`\n=== Tab по странице, ${w}×${h}`);
    const stops = []; const shotOnce = new Set();
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('Tab'); await page.waitForTimeout(w === 1440 ? 260 : 200);
      const s = await page.evaluate(info); if (!s) { console.log('  фокус ушёл со страницы после', stops.length, 'остановок'); break; }
      if (stops.length > 3 && stops.slice(-1)[0].t === s.t && stops.slice(-1)[0].y === s.y) { console.log('  ЛОВУШКА: фокус не двигается с', s.t); break; }
      stops.push(s);
      const flags = [!s.inView ? 'ВНЕ ЭКРАНА' : '', s.underHdr ? 'ПОД ШАПКОЙ' : '', s.clipped ? `кольцо обрезает ${s.clipped}` : '', s.outline.startsWith('none') && s.shadow === 'нет' ? 'НЕТ ФОКУСА' : ''].filter(Boolean).join(', ');
      console.log(`  ${String(stops.length).padStart(2)} ${s.sec.padEnd(13)} ${s.tag.padEnd(16)} ${s.t.padEnd(33)} ${String(s.x).padStart(4)},${String(s.y).padStart(5)} ${s.w}×${s.h} ${flags}`);
      // по одному кадру на тип элемента
      const key = s.sec + '/' + s.tag;
      if (!shotOnce.has(key)) { shotOnce.add(key); const bb = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
        const clip = { x: Math.max(0, bb.x - 60), y: Math.max(0, bb.y - 50), width: Math.min(w - Math.max(0, bb.x - 60), Math.min(bb.w + 120, 900)), height: Math.min(h - Math.max(0, bb.y - 50), Math.min(bb.h + 100, 520)) };
        if (clip.width > 5 && clip.height > 5) await page.screenshot({ path: path.join(SHOTS, `focus-${w}-${String(stops.length).padStart(2, '0')}-${key.replace(/[^a-z0-9а-я_.-]+/gi, '_')}.png`), clip }); }
    }
    // порядок: скачки назад вверх больше чем на экран
    const back = stops.filter((s, i) => i > 0 && s.y < stops[i - 1].y - 200).map((s) => s.t); console.log('  скачки фокуса вверх:', back.length ? back.join(' | ') : 'нет');
    console.log('  всего остановок:', stops.length);
    // «К содержимому»
    await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); }); await page.reload({ waitUntil: 'networkidle' });
    await page.keyboard.press('Tab'); await page.waitForTimeout(200); const sk = await page.evaluate(info);
    await page.screenshot({ path: path.join(SHOTS, `focus-${w}-skip.png`), clip: { x: 0, y: 0, width: Math.min(w, 700), height: 160 } });
    await page.keyboard.press('Enter'); await page.waitForTimeout(700);
    const after = await page.evaluate(() => ({ hash: location.hash, y: Math.round(scrollY), active: document.activeElement.tagName + '.' + (document.activeElement.className || ''), mainTop: Math.round(document.getElementById('main').getBoundingClientRect().top), mainTabindex: document.getElementById('main').getAttribute('tabindex') }));
    await page.keyboard.press('Tab'); await page.waitForTimeout(200); const next = await page.evaluate(info);
    console.log('  «К содержимому»: видна при фокусе', JSON.stringify({ t: sk.t, y: sk.y, inView: sk.inView }), '→ после Enter', JSON.stringify(after), '→ следующий Tab:', next ? `${next.sec} / ${next.t}` : 'нет');
    // Shift+Tab назад из первой ссылки main — нет ли ловушки
    await ctx.close();
  }
  // шторка: ловушка фокуса
  { const ctx = await b.newContext({ viewport: { width: 375, height: 700 } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' });
    await page.focus('.burger'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); const seq = [];
    for (let i = 0; i < 14; i++) { seq.push(await page.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 18) + (e.closest('#menu') || e.closest('.hdr') ? '' : ' [ПОД ШТОРКОЙ]'); })); await page.keyboard.press('Tab'); }
    console.log('\n=== Tab в открытой шторке (375):', seq.join(' → '));
    const seq2 = []; for (let i = 0; i < 6; i++) { await page.keyboard.press('Shift+Tab'); seq2.push(await page.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 18) + (e.closest('#menu') || e.closest('.hdr') || e === document.body ? '' : ' [ВНЕ]'); })); }
    console.log('    Shift+Tab:', seq2.join(' → ')); await ctx.close(); }
  await b.close();
})();
