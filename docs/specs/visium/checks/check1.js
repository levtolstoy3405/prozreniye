// Проверка этапа 1 варианта «V»: главная целиком (критерии из docs/specs/visium/SPEC.md).
// Сервер из корня проекта: python3 -m http.server 4520 --bind 127.0.0.1
// Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node check1.js <папка sait/v>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const dir = process.argv[2];
const B = 'http://127.0.0.1:4520/sait/v/';
const widths = [375, 768, 1024, 1280, 1440];
const BLOCKS = ['.hdr', '.hero', '.why', '#o-klinike', '#uslugi', '#vrachi', '#oborudovanie', '#otzyvy', '#zapis', 'footer#kontakty'];
const FACTS = ['23 700+', '12 500+', '+7 (989) 660-87-88', 'проспект Имама Шамиля, 18д', 'Имеются противопоказания'];
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); }; const ok = (m) => console.log('ok  ', m);

(async () => {
  if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) { console.log('FAIL нет sait/v/index.html'); process.exit(1); }
  const b = await chromium.launch();

  // 1. блоки, ошибки, картинки, ширины
  for (const w of widths) {
    const page = await b.newPage({ viewport: { width: w, height: w < 500 ? 760 : 900 } });
    const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('requestfailed', (r) => errs.push('не загрузилось: ' + r.url()));
    await page.goto(B + 'index.html', { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } window.scrollTo(0, 0); });
    await page.waitForLoadState('networkidle');
    // ленивые картинки: ждём те, что видны на этой ширине (скрытые на телефоне превью браузер не грузит — это не ошибка)
    await page.evaluate(() => Promise.all([...document.images].filter((i) => i.offsetParent !== null && !i.complete).map((i) => { i.loading = 'eager'; return new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); })));
    const r = await page.evaluate((BLOCKS) => ({
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      missing: BLOCKS.filter((s) => !document.querySelector(s)),
      broken: [...document.images].filter((i) => i.offsetParent !== null && !i.naturalWidth).map((i) => i.getAttribute('src')),
      // элементы, вылезающие за правый край экрана (кроме скрытых)
      wide: [...document.querySelectorAll('main *, footer *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 5).map((e) => e.className || e.tagName),
      small: [...document.querySelectorAll('main p, main li, main a, main span, footer p, footer li')].filter((e) => e.children.length === 0 && e.textContent.trim() && !e.closest('.sr') && parseFloat(getComputedStyle(e).fontSize) < 13).slice(0, 5).map((e) => e.textContent.trim().slice(0, 30)),
    }), BLOCKS);
    if (r.over) bad(`${w}: горизонтальная прокрутка ${r.over}px`);
    if (r.missing.length) bad(`${w}: нет блоков ${r.missing}`);
    if (r.broken.length) bad(`${w}: не загрузились картинки ${r.broken}`);
    if (r.wide.length) bad(`${w}: вылезает за экран: ${r.wide}`);
    if (r.small.length) bad(`${w}: текст мельче 13px: ${r.small}`);
    if (errs.length) bad(`${w}: ошибки ${errs.join(' | ')}`);
    if (!r.over && !r.missing.length && !r.broken.length && !r.wide.length && !r.small.length && !errs.length) ok(`${w}: 10 блоков, без прокрутки вбок, картинки и консоль чистые`);
    await page.close();
  }

  const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(B + 'index.html', { waitUntil: 'networkidle' });

  // 2. ссылки: файлы существуют, якоря есть на странице
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')));
  const ids = new Set(await page.evaluate(() => [...document.querySelectorAll('[id]')].map((e) => e.id)));
  let badLinks = 0;
  for (const h of new Set(links)) {
    if (/^(https?:|tel:|mailto:)/.test(h)) continue;
    if (h.startsWith('#')) { if (!ids.has(h.slice(1))) { bad(`якорь без цели: ${h}`); badLinks++; } continue; }
    const f = path.join(dir, h.split('#')[0].split('?')[0]);
    if (!fs.existsSync(f)) { bad(`ссылка в никуда: ${h}`); badLinks++; }
  }
  if (!badLinks) ok(`ссылки: ${new Set(links).size} разных, все ведут на существующие страницы и якоря`);
  const ext = [...new Set(links)].filter((h) => /^https?:/.test(h));
  const noRel = await page.evaluate(() => [...document.querySelectorAll('a[target="_blank"]')].filter((a) => !/noopener/.test(a.rel)).length);
  noRel ? bad(`внешние ссылки без rel=noopener: ${noRel}`) : ok(`внешние ссылки (${ext.length}) с rel=noopener`);

  // 3. ключевые факты на месте
  const text = (await page.evaluate(() => document.body.innerText)).replace(/\u00a0/g, ' ');
  for (const f of FACTS) text.includes(f) ? ok(`факт на месте: ${f}`) : bad(`нет текста: ${f}`);
  const counts = await page.evaluate(() => ({ usl: document.querySelectorAll('#uslugi a[href*="../z/"]:not(.more)').length, vr: document.querySelectorAll('#vrachi a[href*="vrach-"]').length, vid: document.querySelectorAll('#otzyvy a[href*="youtu"]').length, h1: document.querySelectorAll('h1').length }));
  counts.usl === 8 ? ok('услуг 8') : bad(`услуг ${counts.usl}, а не 8`);
  counts.vr === 4 ? ok('врачей 4') : bad(`врачей ${counts.vr}, а не 4`);
  counts.vid === 3 ? ok('видео 3') : bad(`видео ${counts.vid}, а не 3`);
  counts.h1 === 1 ? ok('один заголовок первого уровня') : bad(`h1: ${counts.h1}`);

  // 4. клавиатура: у каждого элемента, куда попадает Tab, видимый фокус
  let noFocus = [], n = 0;
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const s = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const c = getComputedStyle(e); return { t: (e.textContent || e.getAttribute('aria-label') || e.name || e.tagName).trim().slice(0, 30), vis: (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2) || c.boxShadow !== 'none' }; });
    if (!s) break; n++;
    if (!s.vis) noFocus.push(s.t);
  }
  noFocus.length ? bad(`нет видимого фокуса: ${noFocus.slice(0, 6)}`) : ok(`клавиатура: ${n} остановок, у всех видимый фокус`);

  // 5. шапка после прокрутки и «Записаться» ведёт к форме
  await page.evaluate(() => window.scrollTo(0, 800)); await page.waitForTimeout(300);
  (await page.evaluate(() => document.querySelector('.hdr').classList.contains('is-solid'))) ? ok('шапка после прокрутки плотная') : bad('шапка после прокрутки не стала плотной');
  await page.click('.hdr__btn'); await page.waitForTimeout(1200);
  const top = await page.evaluate(() => Math.round(document.getElementById('zapis').getBoundingClientRect().top));
  top >= 0 && top < 200 ? ok(`«Записаться» в шапке ведёт к форме (блок на ${top}px от верха)`) : bad(`«Записаться» не довело до формы: ${top}px`);

  // 6. форма: ошибка и честное «демо»
  await page.click('#zapis button[type="submit"]'); await page.waitForTimeout(150);
  const e1 = await page.evaluate(() => ({ inv: document.querySelector('#zapis [name="tel"]').getAttribute('aria-invalid'), st: document.querySelector('#zapis [role="status"]').textContent }));
  e1.inv === 'true' && /полностью/.test(e1.st) ? ok('форма: пустой телефон — понятная подсказка') : bad(`форма: пустой телефон — ${JSON.stringify(e1)}`);
  await page.fill('#zapis [name="tel"]', '+7 989 660-87-88'); await page.click('#zapis button[type="submit"]'); await page.waitForTimeout(150);
  const e2 = await page.evaluate(() => document.querySelector('#zapis [role="status"]').textContent);
  /демонстрационная/.test(e2) ? ok('форма: после отправки — честное «демо»') : bad(`форма: после отправки — «${e2}»`);

  // 7. меню на телефоне
  const m = await b.newPage({ viewport: { width: 375, height: 760 } });
  await m.goto(B + 'index.html', { waitUntil: 'networkidle' });
  await m.click('.burger'); await m.waitForTimeout(200);
  const open = await m.evaluate(() => !document.getElementById('menu').hidden && document.activeElement.closest('#menu') !== null);
  await m.keyboard.press('Escape');
  const closed = await m.evaluate(() => document.getElementById('menu').hidden);
  open && closed ? ok('меню на телефоне открывается, фокус внутри, Esc закрывает') : bad(`меню на телефоне: открыто ${open}, закрыто ${closed}`);

  await b.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
