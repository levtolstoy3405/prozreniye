// 3. Шапка, якоря из меню, меню-шторка.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const still = async (page) => { let last = -1; for (let i = 0; i < 60; i++) { const y = await page.evaluate(() => Math.round(scrollY)); if (y === last) return y; last = y; await page.waitForTimeout(120); } return last; };
const anchorInfo = (href) => {
  const t = document.querySelector(href); const h = t.querySelector('h2, h1') || t; const hb = h.getBoundingClientRect(); const hdr = document.querySelector('.hdr').getBoundingClientRect(); const tag = t.querySelector('.tag');
  return { href, y: Math.round(scrollY), maxY: Math.round(document.documentElement.scrollHeight - innerHeight), secTop: Math.round(t.getBoundingClientRect().top), hdrBottom: Math.round(hdr.bottom), headTop: Math.round(hb.top), headBottom: Math.round(hb.bottom), tagTop: tag ? Math.round(tag.getBoundingClientRect().top) : null, headText: h.textContent.trim().slice(0, 28), hidden: hb.top < hdr.bottom, belowFold: hb.bottom > innerHeight, solid: document.querySelector('.hdr').classList.contains('is-solid') };
};
(async () => {
  const b = await chromium.launch();
  // --- ширина шапки на узких экранах и границах
  console.log('— шапка: помещается ли содержимое');
  for (const w of [320, 344, 360, 375, 390, 412, 720, 721, 960, 961, 1024, 1100, 1240, 1241, 1366]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 700 } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => { const vis = (e) => e && getComputedStyle(e).display !== 'none'; const R = (s) => { const e = document.querySelector(s); if (!vis(e)) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
      const nav = document.querySelector('.nav'); const navVis = vis(nav); const logo = R('.logo'), n = navVis ? R('.nav') : null, tel = R('.hdr__tel'), btn = R('.hdr__btn'), bur = R('.burger');
      const items = [logo, n, tel, btn, bur].filter(Boolean); let minGap = 999; for (let i = 1; i < items.length; i++) minGap = Math.min(minGap, items[i][0] - items[i - 1][1]);
      return { logo, nav: n, tel, btn, burger: bur, minGap, rightOverflow: Math.max(...items.map((i) => i[1])) - innerWidth, navWrap: navVis ? new Set([...nav.children].map((a) => Math.round(a.getBoundingClientRect().top))).size : 0 }; });
    console.log(String(w).padStart(5), JSON.stringify(r)); await ctx.close();
  }
  // --- 1440: прозрачная → плотная, якоря
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const st = async () => page.evaluate(() => { const c = getComputedStyle(document.querySelector('.hdr')); return { bg: c.backgroundColor, color: c.color, solid: document.querySelector('.hdr').classList.contains('is-solid') }; });
    console.log('— 1440 шапка вверху', JSON.stringify(await st()));
    await page.mouse.wheel(0, 30); await page.waitForTimeout(400); console.log('  после 30px', JSON.stringify(await st()));
    await page.evaluate(() => scrollTo(0, 0)); await still(page);
    console.log('— 1440 якоря из шапки');
    const hrefs = await page.$$eval('.nav a', (a) => a.map((x) => x.getAttribute('href')));
    for (const h of [...hrefs, '#zapis']) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await still(page);
      await page.click(h === '#zapis' ? '.hdr__btn' : `.nav a[href$="${h}"]`); await still(page); await page.waitForTimeout(250);
      const r = await page.evaluate(anchorInfo, h); console.log('  ', JSON.stringify(r));
      await page.mouse.move(700, 500);
      await page.screenshot({ path: path.join(SHOTS, `anchor-1440-${h.slice(1)}.png`) });
    }
    await ctx.close();
  }
  // --- 1366×657 (ноутбук с панелями браузера): якоря
  {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 657 } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    console.log('— 1366×657 якоря');
    for (const h of ['#o-klinike', '#uslugi', '#vrachi', '#oborudovanie', '#otzyvy', '#kontakty', '#zapis']) { await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await still(page); await page.click(h === '#zapis' ? '.hdr__btn' : `.nav a[href$="${h}"]`); await still(page); await page.waitForTimeout(200); console.log('  ', JSON.stringify(await page.evaluate(anchorInfo, h))); }
    await ctx.close();
  }
  // --- 375: шторка
  for (const [w, h] of [[375, 700], [320, 568], [768, 1024], [667, 375]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    console.log(`— шторка ${w}×${h}`);
    const burgerBox = await page.locator('.burger').boundingBox(); console.log('   кнопка меню', JSON.stringify(burgerBox), 'в экране:', burgerBox && burgerBox.x + burgerBox.width <= w);
    await page.evaluate(() => scrollTo(0, 900)); await still(page);
    try { await page.locator('.burger').click({ timeout: 3000 }); } catch (e) { console.log('   НЕ НАЖИМАЕТСЯ кнопка меню: ' + String(e).split('\n')[0]); await page.evaluate(() => document.querySelector('.burger').click()); }
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => { const m = document.getElementById('menu'); const last = m.querySelector('.split').getBoundingClientRect(); return { open: !m.hidden, focus: document.activeElement.textContent.trim().slice(0, 20), aria: document.querySelector('.burger').getAttribute('aria-expanded'), scrollH: m.scrollHeight, clientH: m.clientHeight, lastBottom: Math.round(last.bottom), vh: innerHeight, htmlOverflow: getComputedStyle(document.documentElement).overflow, y: Math.round(scrollY), role: m.getAttribute('role'), modal: m.getAttribute('aria-modal') }; });
    console.log('   открыта', JSON.stringify(m));
    await page.screenshot({ path: path.join(SHOTS, `menu-${w}x${h}-open.png`) });
    // блокировка прокрутки страницы под шторкой
    const y0 = m.y; await page.mouse.wheel(0, 600); await page.waitForTimeout(300); const y1 = await page.evaluate(() => Math.round(scrollY)); console.log(`   прокрутка страницы под шторкой: было ${y0}, стало ${y1} (${y0 === y1 ? 'заблокирована' : 'ЕДЕТ'})`);
    // всё ли достижимо прокруткой шторки
    await page.evaluate(() => { const m = document.getElementById('menu'); m.scrollTop = m.scrollHeight; }); await page.waitForTimeout(200);
    const m2 = await page.evaluate(() => { const m = document.getElementById('menu'); const last = m.querySelector('.split').getBoundingClientRect(); const first = m.querySelector('a').getBoundingClientRect(); const hdr = document.querySelector('.hdr__in').getBoundingClientRect(); return { scrollTop: Math.round(m.scrollTop), lastBottom: Math.round(last.bottom), vh: innerHeight, reachable: last.bottom <= innerHeight + 1, firstTopAfterScroll: Math.round(first.top), hdrBottom: Math.round(hdr.bottom), hdrBg: getComputedStyle(document.querySelector('.hdr')).backgroundColor }; });
    console.log('   прокрутили шторку до конца', JSON.stringify(m2));
    await page.screenshot({ path: path.join(SHOTS, `menu-${w}x${h}-scrolled.png`) });
    // Esc
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    console.log('   Esc:', JSON.stringify(await page.evaluate(() => ({ hidden: document.getElementById('menu').hidden, focus: document.activeElement.className, y: Math.round(scrollY), lock: document.documentElement.classList.contains('is-menu') }))));
    // по ссылкам
    for (const href of ['#o-klinike', '#uslugi', '#vrachi', '#oborudovanie', '#otzyvy', '#kontakty', '#zapis']) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await still(page);
      await page.evaluate(() => document.querySelector('.burger').click()); await page.waitForTimeout(150);
      await page.evaluate((href) => { const a = document.querySelector(`#menu a[href$="${href}"]`); a.scrollIntoView({ block: 'center' }); }, href);
      await page.locator(`#menu a[href$="${href}"]`).click(); await still(page); await page.waitForTimeout(250);
      const r = await page.evaluate(anchorInfo, href); const closed = await page.evaluate(() => document.getElementById('menu').hidden);
      console.log('   ', closed ? 'закрылась' : 'НЕ ЗАКРЫЛАСЬ', JSON.stringify(r));
      if (w === 375) await page.screenshot({ path: path.join(SHOTS, `anchor-375-${href.slice(1)}.png`) });
    }
    await ctx.close();
  }
  await b.close();
})();
