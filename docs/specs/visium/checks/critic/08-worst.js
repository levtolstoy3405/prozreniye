// 7. Худшие случаи: масштаб 200% и 150%, без анимаций, без JavaScript.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, BLOCKS, settle, audit } = require('./lib');
(async () => {
  const b = await chromium.launch();
  // масштаб страницы: 1280 при 200% = 640 CSS-пикселей, 1440 при 150% = 960; высота окна тоже делится
  for (const [name, w, h, dsf] of [['zoom200-1280', 640, 360, 2], ['zoom150-1440', 960, 600, 1.5], ['zoom200-1440', 720, 450, 2], ['zoom200-1366', 683, 329, 2]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const r = await page.evaluate(audit); const real = r.out.filter((o) => o.kind !== 'цель');
    const hero = await page.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(); const btn = q('.hero .split'), hero = q('.hero'), t = q('.hero__t'), hdr = q('.hdr__in'); return { heroH: Math.round(hero.height), vh: innerHeight, h1: [Math.round(t.top), Math.round(t.bottom)], btnBottom: Math.round(btn.bottom), btnBelowFold: Math.round(btn.bottom - innerHeight), hdrShare: Math.round(hdr.height / innerHeight * 100) }; });
    console.log(`\n=== ${name}: окно ${w}×${h} CSS-пикс.; вбок ${r.over}px; находок ${real.length}; первый экран ${JSON.stringify(hero)}`);
    real.forEach((o) => console.log(`   [${o.kind}] ${String(o.block).split(' ').pop()} — ${o.msg}`));
    await page.screenshot({ path: path.join(SHOTS, `${name}-first.png`) });
    // липкая шапка и липкое превью съедают экран?
    await page.evaluate(() => { const s = document.querySelector('#uslugi'); scrollTo({ top: s.offsetTop + 300, behavior: 'instant' }); }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `${name}-uslugi.png`) });
    await page.evaluate(() => { const s = document.querySelector('#zapis'); scrollTo({ top: s.offsetTop + 120, behavior: 'instant' }); }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `${name}-zapis.png`) });
    // меню при масштабе
    const burger = await page.locator('.burger').isVisible(); if (burger) { await page.locator('.burger').click(); await page.waitForTimeout(250); const m = await page.evaluate(() => { const m = document.getElementById('menu'); return { scrollH: m.scrollHeight, clientH: m.clientHeight }; }); console.log('   шторка при масштабе:', JSON.stringify(m), m.scrollH > m.clientH ? '— прокручивается, ссылки уезжают под логотип' : ''); await page.screenshot({ path: path.join(SHOTS, `${name}-menu.png`) }); }
    await ctx.close();
  }
  // без анимаций
  for (const w of [1440, 375]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const r = await page.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('*')) { for (const pseudo of [null, '::before', '::after']) { const c = getComputedStyle(e, pseudo); const dur = (c.transitionDuration || '0s').split(',').some((d) => parseFloat(d) > 0); const an = c.animationName && c.animationName !== 'none'; if (dur || an) bad.push((e.className || e.tagName) + (pseudo || '')); } } return { withMotion: bad.slice(0, 8), n: bad.length, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior, running: document.getAnimations().length }; });
    await page.hover(w === 1440 ? '.usl__row' : '.hdr__btn').catch(() => {}); const run2 = await page.evaluate(() => document.getAnimations().length);
    // якорь: мгновенно?
    const t0 = Date.now(); await page.evaluate(() => { location.hash = '#vrachi'; }); await page.waitForTimeout(60); const y = await page.evaluate(() => Math.round(document.querySelector('#vrachi').getBoundingClientRect().top));
    console.log(`\n=== reduced-motion ${w}: элементов с переходами/анимациями ${r.n} ${JSON.stringify(r.withMotion)}; scroll-behavior ${r.scrollBehavior}; идущих анимаций ${r.running}, после наведения ${run2}; переход по якорю за 60мс: верх блока на ${y}px`);
    await ctx.close();
  }
  // без JavaScript
  for (const [w, h] of [[1440, 900], [375, 700]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: false, deviceScaleFactor: w < 500 ? 2 : 1 }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(800);
    console.log(`\n=== без JavaScript ${w}×${h}`);
    await page.screenshot({ path: path.join(SHOTS, `nojs-${w}-top.png`) });
    if (w === 1440) { for (const hsh of ['#o-klinike', '#uslugi', '#vrachi', '#zapis']) { await page.goto(URL, { waitUntil: 'load' }); await page.click(`.nav a[href$="${hsh}"], .hdr__btn[href$="${hsh}"]`); await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOTS, `nojs-${w}-${hsh.slice(1)}.png`), clip: { x: 0, y: 0, width: w, height: 330 } }); console.log('   якорь', hsh, '→ url', page.url().split('/').pop()); } }
    else { await page.goto(URL + '#uslugi', { waitUntil: 'load' }); await page.waitForTimeout(600); await page.screenshot({ path: path.join(SHOTS, `nojs-${w}-uslugi.png`) }); const bur = await page.locator('.burger').isVisible(); await page.locator('.burger').click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(200); const menuShown = await page.locator('#menu').isVisible(); console.log(`   кнопка меню видна: ${bur}; после нажатия меню открылось: ${menuShown}`); }
    // форма
    await page.goto(URL + '#zapis', { waitUntil: 'load' }); await page.waitForTimeout(500);
    await page.fill('.zapis__form input', '+7 989 660-87-88'); await page.locator('.zapis__form button').click(); await page.waitForTimeout(900);
    const scr = await ctx.newPage(); // прокрутку без JS не спросить — смотрим по снимку
    await scr.close();
    console.log('   форма отправлена без JS → url:', page.url().replace(/^.*\/sait\/v\//, ''));
    await page.screenshot({ path: path.join(SHOTS, `nojs-${w}-after-submit.png`) });
    await ctx.close();
  }
  await b.close();
})();
