// Перепроверка якорей после того, как автор сменил ссылки меню на index.html#… (сборка 36000858).
const { chromium } = require('playwright'); const { URL, settle } = require('./lib');
const still = async (page) => { let last = -1; for (let i = 0; i < 60; i++) { const y = await page.evaluate(() => Math.round(scrollY)); if (y === last) return; last = y; await page.waitForTimeout(120); } };
(async () => { const b = await chromium.launch();
  for (const [w, h, menu] of [[1440, 900, false], [375, 700, true]]) { const ctx = await b.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage(); let loads = 0; page.on('load', () => loads++); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page); loads = 0;
    console.log(`${w}: сборка ${await page.evaluate(() => document.querySelector('link[href*="v.css"]').getAttribute('href'))}`);
    for (const id of ['o-klinike', 'uslugi', 'vrachi', 'oborudovanie', 'otzyvy', 'kontakty']) { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await still(page);
      if (menu) { await page.click('.burger'); await page.waitForTimeout(150); await page.click(`#menu a[data-nav="${id}"]`); } else await page.click(`.nav a[data-nav="${id}"]`);
      await still(page); await page.waitForTimeout(200);
      const r = await page.evaluate((id) => { const t = document.getElementById(id); const hd = t.querySelector('h2') || t; const hb = document.querySelector('.hdr').getBoundingClientRect().bottom; return { headTop: Math.round(hd.getBoundingClientRect().top), hdrBottom: Math.round(hb), menuHidden: document.getElementById('menu').hidden, lock: document.documentElement.classList.contains('is-menu') }; }, id);
      console.log(`   ${id.padEnd(13)} заголовок на ${r.headTop}px, шапка до ${r.hdrBottom}px → ${r.headTop >= r.hdrBottom ? 'виден' : 'СПРЯТАН'}; шторка закрыта: ${r.menuHidden}; перезагрузок страницы: ${loads}`); }
    await ctx.close(); }
  await b.close(); })();
