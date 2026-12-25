// 9. Вес страницы, картинки, сдвиги вёрстки при загрузке (CLS), самая крупная отрисовка (LCP).
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS } = require('./lib');
const obs = () => { window.__cls = 0; window.__shifts = []; window.__lcp = null;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).slice(0, 3).map((s) => (s.node && s.node.nodeType === 1 ? (s.node.className || s.node.tagName) : s.node ? 'текст:' + (s.node.parentElement ? s.node.parentElement.className : '') : '?') + ` ${Math.round(s.previousRect.top)}→${Math.round(s.currentRect.top)}`) }); } } }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().pop(); window.__lcp = { t: Math.round(e.startTime), size: e.size, el: e.element ? (e.element.className || e.element.tagName) : '?', url: (e.url || '').split('/').pop() }; }).observe({ type: 'largest-contentful-paint', buffered: true }); };
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, dsf, mob, slow] of [['375 телефон', 375, 667, 2, true, false], ['375 телефон, медленная сеть', 375, 667, 2, true, true], ['1440', 1440, 900, 1, false, false], ['1440, медленная сеть', 1440, 900, 1, false, true], ['1440 чёткий экран ×2', 1440, 900, 2, false, false]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, isMobile: mob, hasTouch: mob }); const page = await ctx.newPage(); await page.addInitScript(obs);
    if (slow) { const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); }
    const reqs = []; page.on('response', async (r) => { try { const body = await r.body(); reqs.push({ url: r.url().replace(/^.*\/sait\/v\//, '').replace(/\?.*$/, ''), type: r.request().resourceType(), size: body.length, phase: phase }); } catch (e) {} }); let phase = 'загрузка';
    await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(slow ? 6000 : 1500);
    const load = await page.evaluate(() => ({ cls: +window.__cls.toFixed(4), shifts: window.__shifts, lcp: window.__lcp, dcl: Math.round(performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart), loadT: Math.round(performance.timing.loadEventEnd - performance.timing.navigationStart) }));
    phase = 'прокрутка';
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } }); await page.waitForTimeout(slow ? 5000 : 1200);
    const scr = await page.evaluate(() => ({ cls: +window.__cls.toFixed(4), shifts: window.__shifts }));
    const sum = (f) => reqs.filter(f).reduce((a, r) => a + r.size, 0); const kb = (n) => (n / 1024).toFixed(0) + ' КБ';
    const imgs = reqs.filter((r) => r.type === 'image').sort((a, c) => c.size - a.size);
    console.log(`\n=== ${name}`);
    console.log(`  запросов ${reqs.length}; всего ${kb(sum(() => true))}: при загрузке ${kb(sum((r) => r.phase === 'загрузка'))}, при прокрутке ещё ${kb(sum((r) => r.phase === 'прокрутка'))}`);
    console.log(`  картинки ${imgs.length} шт., ${kb(sum((r) => r.type === 'image'))}; шрифты ${kb(sum((r) => r.type === 'font'))}; стили ${kb(sum((r) => r.type === 'stylesheet'))}; скрипты ${kb(sum((r) => r.type === 'script'))}; страница ${kb(sum((r) => r.type === 'document'))}`);
    console.log('  самые тяжёлые: ' + imgs.slice(0, 5).map((r) => `${r.url.split('/').pop()} ${kb(r.size)} (${r.phase})`).join(', '));
    console.log(`  LCP ${JSON.stringify(load.lcp)}; DOMContentLoaded ${load.dcl}мс, load ${load.loadT}мс`);
    console.log(`  CLS при загрузке ${load.cls}; после прокрутки всей страницы ${scr.cls}`);
    scr.shifts.filter((s) => s.v >= 0.001).forEach((s) => console.log(`     сдвиг ${s.v} на ${s.t}мс: ${s.src.join(' | ')}`));
    if (name === '1440') { const noSize = await page.evaluate(() => [...document.images].filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => `${i.getAttribute('src').split('/').pop()}${getComputedStyle(i).position === 'absolute' || i.closest('.hero__team') ? ' (рамка задана стилями)' : ''}`)); console.log('  картинки без width/height в разметке:', noSize.join(', ') || 'нет');
      const over = await page.evaluate(() => [...document.images].filter((i) => i.naturalWidth && i.getBoundingClientRect().width > 0).map((i) => ({ f: i.getAttribute('src').split('/').pop(), k: +(i.naturalWidth / (i.getBoundingClientRect().width * devicePixelRatio)).toFixed(1), nat: i.naturalWidth, shown: Math.round(i.getBoundingClientRect().width) })).filter((x) => x.k >= 2.5)); console.log('  файлы намного крупнее показа (в разы):', over.map((o) => `${o.f} ${o.nat}px → ${o.shown}px (×${o.k})`).join(', ') || 'нет');
      const wrong = await page.evaluate(() => [...document.images].filter((i) => i.naturalWidth && i.getAttribute('width')).filter((i) => Math.abs(i.naturalWidth / i.naturalHeight - i.getAttribute('width') / i.getAttribute('height')) > 0.02 || +i.getAttribute('width') !== i.naturalWidth).map((i) => `${i.getAttribute('src').split('/').pop()}: в разметке ${i.getAttribute('width')}×${i.getAttribute('height')}, файл ${i.naturalWidth}×${i.naturalHeight}`)); console.log('  размеры в разметке не совпадают с файлом:', wrong.join('; ') || 'нет'); }
    await ctx.close();
  }
  await b.close();
})();
