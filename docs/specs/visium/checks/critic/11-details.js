// Прицельные кадры: чёткость портретов на экране ×2, шапка на 360/320, строка «операций», границы 899/900 и 1100/1101.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
(async () => {
  const b = await chromium.launch();
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page); await page.addStyleTag({ content: '.hdr,.skip{visibility:hidden!important}' });
    const g = page.locator('.vrachi__grid'); await g.scrollIntoViewIfNeeded(); const bb = await g.boundingBox();
    await page.screenshot({ path: path.join(SHOTS, 'detail-1440x2-vrachi-left.png'), clip: { x: 0, y: bb.y, width: 720, height: 420 } });
    await page.screenshot({ path: path.join(SHOTS, 'detail-1440x2-vrachi-right.png'), clip: { x: 720, y: bb.y, width: 720, height: 420 } });
    const r = await page.evaluate(() => [...document.querySelectorAll('.doc__ph img, .hero__team img, .about__pics img, .video__ph img, .oborud__lead img, .oborud__list img')].map((i) => { const b = i.getBoundingClientRect(); return `${i.getAttribute('src').split('/').pop()}: файл ${i.naturalWidth}×${i.naturalHeight}, показ ${Math.round(b.width)}×${Math.round(b.height)}, на экране ×2 нужно ${Math.round(b.width * 2)}px → ${(b.width * 2 / i.naturalWidth).toFixed(2)}`; }));
    console.log('1440, экран ×2 — во сколько раз файл растянут (больше 1 = мыло):\n  ' + r.join('\n  '));
    const hb = await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.hero__bg')); return { img: c.backgroundImage.split('/').pop(), size: c.backgroundSize, shown: Math.max(innerWidth * 1.25, 1500) }; }); console.log('  фон героя:', JSON.stringify(hb));
    await ctx.close(); }
  for (const w of [320, 360]) { const ctx = await b.newContext({ viewport: { width: w, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    await page.screenshot({ path: path.join(SHOTS, `detail-hdr-${w}.png`), clip: { x: 0, y: 0, width: w, height: 90 } });
    await page.evaluate(() => scrollTo(0, 1200)); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `detail-hdr-${w}-solid.png`), clip: { x: 0, y: 0, width: w, height: 90 } }); await ctx.close(); }
  // преимущества: на каких ширинах заголовки ячеек в разное число строк и где одинокая строка «операций»
  { const ctx = await b.newContext({ viewport: { width: 1101, height: 800 } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page); const bad = [], lone = [];
    for (let w = 1101; w <= 1920; w += 10) { await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(40);
      const r = await page.evaluate(() => { const hs = [...document.querySelectorAll('.cell h3')].map((h) => Math.round(h.getBoundingClientRect().height)); const p = document.querySelector('.cell p'); const rg = document.createRange(); rg.selectNodeContents(p); const rows = {}; for (const b of rg.getClientRects()) { const k = Math.round(b.top); rows[k] = (rows[k] || 0) + b.width; } const ws = Object.values(rows); const names = [...document.querySelectorAll('.doc__name')].map((h) => Math.round(h.getBoundingClientRect().height)); return { uneven: new Set(hs).size > 1, short: ws.slice(0, -1).some((x) => x < p.getBoundingClientRect().width * 0.45), namesUneven: new Set(names).size > 1 }; });
      if (r.uneven) bad.push(w); if (r.short) lone.push(w); }
    const rng = (a) => a.length ? `${a[0]}–${a[a.length - 1]} (${a.length} точек из 82)` : 'нет';
    console.log('преимущества: заголовки ячеек разной высоты на ширинах', rng(bad), '; короткая строка посреди абзаца 1-й ячейки на', rng(lone)); await ctx.close(); }
  await b.close();
})();
