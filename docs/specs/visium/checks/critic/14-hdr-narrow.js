// Шапка на узких телефонах после прокрутки: на месте ли, что попадает под палец.
const { chromium } = require('playwright'); const path = require('path'); const { URL, SHOTS, settle } = require('./lib');
(async () => { const b = await chromium.launch();
  for (const w of [320, 344, 360]) { const ctx = await b.newContext({ viewport: { width: w, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    await page.evaluate(() => scrollTo(0, 1200)); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const h = document.querySelector('.hdr').getBoundingClientRect(); const bu = document.querySelector('.burger').getBoundingClientRect(); const at = (x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.className || e.tagName) : null; }; return { y: scrollY, hdr: [Math.round(h.left), Math.round(h.top), Math.round(h.right), Math.round(h.bottom)], burger: [Math.round(bu.left), Math.round(bu.right)], visibleBurgerPx: Math.max(0, Math.round(innerWidth - bu.left)), linesVisible: innerWidth - (bu.left + 10) > 0 ? Math.round(Math.min(24, innerWidth - (bu.left + 10))) + ' из 24px' : 'нет', underFinger: at(innerWidth - 12, 32), vv: [visualViewport.width, visualViewport.scale] }; });
    console.log(w, JSON.stringify(r)); await page.screenshot({ path: path.join(SHOTS, `detail-hdr-${w}-scrolled-full.png`) }); await ctx.close(); }
  await b.close(); })();
