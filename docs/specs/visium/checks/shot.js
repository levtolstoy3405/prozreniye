// Снимки страницы варианта «V». Нужен локальный сервер из корня проекта: python3 -m http.server 4520 --bind 127.0.0.1
// Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node shot.js <папка снимков> [селектор блока] [ширины через запятую] [страница]
// Без селектора снимает страницу целиком; с селектором (например "#uslugi") — только этот блок.
// Печатает для каждой ширины: горизонтальную прокрутку (должна быть 0) и ошибки консоли.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [out = '.', sel = '', ws = '375,768,1024,1280,1440', pg = 'index.html'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  let fail = 0;
  for (const w of ws.split(',').map(Number)) {
    const page = await b.newPage({ viewport: { width: w, height: w < 500 ? 760 : 900 } });
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('requestfailed', (r) => errs.push('не загрузилось: ' + r.url()));
    await page.goto('http://127.0.0.1:4520/sait/v/' + pg, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    // прогрузить ленивые картинки
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } window.scrollTo(0, 0); });
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => Promise.all([...document.images].filter((i) => i.offsetParent !== null && !i.complete).map((i) => { i.loading = 'eager'; return new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); })));
    await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
    // на длинном снимке закреплённая шапка и ссылка «К содержимому» не должны висеть посреди страницы
    await page.addStyleTag({ content: '.hdr{position:absolute!important}.skip{display:none!important}' });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const name = (sel ? sel.replace(/[^a-z0-9]+/gi, '') : 'full') + '-' + w + '.png';
    if (sel) {
      const el = page.locator(sel).first();
      if (!(await el.count())) { console.log('FAIL', w, 'нет элемента', sel); fail++; await page.close(); continue; }
      await el.scrollIntoViewIfNeeded();
      await el.screenshot({ path: path.join(out, name) });
    } else await page.screenshot({ path: path.join(out, name), fullPage: true });
    if (over || errs.length) fail++;
    console.log(over || errs.length ? 'FAIL' : 'ok  ', w, 'прокрутка вбок:', over, errs.length ? 'ошибки: ' + errs.join(' | ') : '', '->', name);
    await page.close();
  }
  await b.close();
  process.exit(fail ? 1 : 0);
})();
