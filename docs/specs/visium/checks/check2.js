// Проверка внутренних страниц варианта «V» (этапы 2+ плана docs/plans/visium.md).
// Сервер из корня проекта: python3 -m http.server 4520 --bind 127.0.0.1
// Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node check2.js <папка sait/v> страница1.html [страница2.html …]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [dir, ...pages] = process.argv.slice(2);
const B = 'http://127.0.0.1:4520/sait/v/';
const widths = [375, 768, 1024, 1280, 1440];
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); }; const ok = (m) => console.log('ok  ', m);

(async () => {
  if (!dir || !pages.length) { console.log('FAIL нужны папка и страницы'); process.exit(1); }
  const b = await chromium.launch();
  for (const pg of pages) {
    console.log('—', pg);
    if (!fs.existsSync(path.join(dir, pg))) { bad(`${pg}: файла нет`); continue; }

    // 1. ширины: прокрутка вбок, картинки, мелкий текст, консоль
    for (const w of widths) {
      const page = await b.newPage({ viewport: { width: w, height: w < 500 ? 760 : 900 } });
      const errs = [];
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('pageerror', (e) => errs.push(String(e)));
      // чужие виджеты (карта Яндекса) обрывают свои запросы сами — считаем только файлы сайта
      page.on('requestfailed', (r) => { if (r.url().startsWith(B)) errs.push('не загрузилось: ' + r.url()); });
      await page.goto(B + pg, { waitUntil: 'networkidle' });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
      await page.evaluate(() => Promise.all([...document.images].filter((i) => i.offsetParent !== null && !i.complete).map((i) => { i.loading = 'eager'; return new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); })));
      // раскрываем все строки, чтобы проверить и спрятанный текст
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      const r = await page.evaluate(() => ({
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        broken: [...document.images].filter((i) => i.offsetParent !== null && !i.naturalWidth).map((i) => i.getAttribute('src')),
        wide: [...document.querySelectorAll('main *, footer *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed' && !e.closest('svg'); }).slice(0, 5).map((e) => e.className || e.tagName),
        small: [...document.querySelectorAll('main p, main li, main a, main span, main dt, main dd, main summary, footer p, footer li')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('.sr') && e.offsetParent !== null && parseFloat(getComputedStyle(e).fontSize) < 13).slice(0, 5).map((e) => e.textContent.trim().slice(0, 30)),
        bold: [...document.querySelectorAll('main *')].filter((e) => e.children.length === 0 && e.textContent.trim() && parseInt(getComputedStyle(e).fontWeight, 10) > 400 && !e.closest('svg')).slice(0, 5).map((e) => e.textContent.trim().slice(0, 30)),
      }));
      const prob = [];
      if (r.over) prob.push(`прокрутка вбок ${r.over}px`);
      if (r.broken.length) prob.push(`не загрузились картинки ${r.broken}`);
      if (r.wide.length) prob.push(`вылезает за экран: ${r.wide}`);
      if (r.small.length) prob.push(`текст мельче 13px: ${r.small}`);
      if (r.bold.length) prob.push(`жирный текст (в системе только 400): ${r.bold}`);
      if (errs.length) prob.push(`ошибки ${errs.join(' | ')}`);
      prob.length ? bad(`${pg} ${w}: ${prob.join('; ')}`) : ok(`${w}: без прокрутки вбок, картинки, размер текста и консоль в порядке`);
      await page.close();
    }

    const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(B + pg, { waitUntil: 'networkidle' });

    // 2. каркас страницы
    const s = await page.evaluate(() => ({
      h1: document.querySelectorAll('h1').length, title: document.title, crumbs: !!document.querySelector('.crumbs [aria-current="page"]'),
      zapis: !!document.querySelector('#zapis form'), ftr: !!document.querySelector('footer#kontakty'), cur: document.querySelectorAll('.nav [aria-current]').length,
      secs: [...document.querySelectorAll('main > section')].map((e) => e.classList.contains('sec--white') ? 'W' : e.classList.contains('sec--color') ? 'C' : e.classList.contains('sec--deep') || e.classList.contains('phero') ? 'D' : 'P').join(''),
      noLabel: [...document.querySelectorAll('main > section')].filter((e) => !e.getAttribute('aria-labelledby') || !document.getElementById(e.getAttribute('aria-labelledby'))).length,
    }));
    s.h1 === 1 ? ok('один заголовок первого уровня') : bad(`${pg}: h1 — ${s.h1}`);
    s.title && !/\{\{/.test(s.title) ? ok(`заголовок вкладки: ${s.title.slice(0, 60)}`) : bad(`${pg}: нет заголовка вкладки`);
    // на странице записи и в политике общей формы нет по замыслу (там свой блок с id="zapis"); «Цены», «Запись», «Политика» не входят в меню шапки
    const noForm = ['zapis.html', 'politika.html'].includes(pg), noNav = ['ceny.html', 'zapis.html', 'politika.html'].includes(pg);
    s.crumbs && (s.zapis || noForm) && s.ftr ? ok('крошки, блок записи и подвал на месте') : bad(`${pg}: крошки ${s.crumbs}, запись ${s.zapis}, подвал ${s.ftr}`);
    s.cur === (noNav ? 0 : 1) ? ok(noNav ? 'страница вне меню шапки — пункт не подсвечен' : 'пункт меню подсвечен') : bad(`${pg}: подсвечено пунктов меню — ${s.cur}`);
    /(WW|CC|DD|PP)/.test(s.secs) ? bad(`${pg}: два одинаковых фона подряд: ${s.secs}`) : ok(`фоны блоков чередуются: ${s.secs}`);
    s.noLabel ? bad(`${pg}: блоков без заголовка-подписи — ${s.noLabel}`) : ok('у каждого блока есть заголовок');

    // 3. ссылки
    const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
    const ids = new Set(await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id)));
    let badLinks = 0;
    for (const h of new Set(links)) {
      if (/^(https?:|tel:|mailto:)/.test(h)) continue;
      if (h.startsWith('#')) { if (!ids.has(h.slice(1))) { bad(`${pg}: якорь без цели: ${h}`); badLinks++; } continue; }
      const [file, hash] = h.split('#');
      const f = path.join(dir, file.split('?')[0]);
      if (!fs.existsSync(f)) { bad(`${pg}: ссылка в никуда: ${h}`); badLinks++; continue; }
      if (hash && !new RegExp(`id="${hash}"`).test(fs.readFileSync(f, 'utf8'))) { bad(`${pg}: на странице ${file} нет якоря #${hash}`); badLinks++; }
    }
    if (!badLinks) ok(`ссылки: ${new Set(links).size} разных, все ведут на существующие страницы и якоря`);
    const noRel = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).length);
    noRel ? bad(`${pg}: внешние ссылки без rel=noopener: ${noRel}`) : ok('внешние ссылки с rel=noopener');

    // 4. клавиатура: видимый фокус; раскрывающаяся строка открывается с клавиатуры
    let noFocus = [], n = 0;
    for (let i = 0; i < 120; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; if (e.tagName === 'IFRAME') return { t: 'IFRAME', vis: true }; /* фокус внутри чужой карты снаружи не виден */ const c = getComputedStyle(e); return { t: (e.textContent || e.getAttribute('aria-label') || e.name || e.tagName).trim().slice(0, 30), vis: (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || c.boxShadow !== 'none' }; });
      if (!f) break; n++;
      if (!f.vis) noFocus.push(f.t);
    }
    noFocus.length ? bad(`${pg}: нет видимого фокуса: ${noFocus.slice(0, 6)}`) : ok(`клавиатура: ${n} остановок, у всех видимый фокус`);
    const closed = await page.$('details:not([open]) > summary');
    if (closed) {
      await closed.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
      (await closed.evaluate((e) => e.parentElement.open)) ? ok('раскрывающаяся строка открывается с клавиатуры') : bad(`${pg}: строка не открылась по Enter`);
    }

    // 5. «Записаться» в шапке ведёт к форме
    await page.evaluate(() => window.scrollTo(0, 600)); await page.waitForTimeout(200);
    await page.click('.hdr__btn'); await page.waitForTimeout(1500);
    const top = await page.evaluate(() => Math.round(document.getElementById('zapis').getBoundingClientRect().top));
    top >= 0 && top < 200 ? ok(`«Записаться» в шапке ведёт к форме (блок на ${top}px от верха)`) : bad(`${pg}: «Записаться» не довело до формы: ${top}px`);
    await page.close();
  }
  await b.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
