// Проверка этапа 3 варианта «Z»: лазерная коррекция и катаракта.
// node check3.js <папка снимков> <папка sait/z> <текст живой страницы катаракты>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [out, dir, liveKat] = process.argv.slice(2);
const B = 'http://127.0.0.1:4510/sait/z/';
const pages = ['index.html', 'vrachi.html', 'vrach-aliev.html', 'vrach-zakieva.html', 'vrach-nurudinov.html', 'vrach-kazieva.html',
  'lazernaya-korrekciya.html', 'katarakta.html'];
const NEW = ['lazernaya-korrekciya.html', 'katarakta.html'];
const widths = [375, 768, 1024, 1280, 1440];
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); return false; };
const ok = (m) => console.log('ok  ', m);

(async () => {
  // 1. файлы собраны
  for (const p of NEW) if (!fs.existsSync(path.join(dir, p))) bad(`нет файла ${p}`);
  if (fail) { console.log(`ИТОГ: ${fail} ошибок`); process.exit(1); }

  // 2. ни одна страница Z не ведёт на старые страницы лазера/катаракты
  for (const p of pages) {
    const html = fs.readFileSync(path.join(dir, p), 'utf8');
    const old = html.match(/\.\.\/blizko\/(lazernaya-korrekciya|katarakta)\.html/g);
    if (old) bad(`${p}: ещё ${old.length} ссылок на blizko (${[...new Set(old)].join(', ')})`);
    for (const [, u] of html.matchAll(/(?:href|src)="([^"#:?]+)(?:[?#][^"]*)?"/g)) if (!fs.existsSync(path.join(dir, u))) bad(`${p}: битая ссылка ${u}`);
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) if (!html.includes(`id="${id}"`)) bad(`${p}: нет якоря #${id}`);
  }
  ok('ссылки и якоря проверены');

  // 3. цены катаракты совпадают с живой страницей клиники (название + цена, все 8)
  const live = fs.readFileSync(liveKat, 'utf8').split('\n');
  const livePrices = [];
  for (let i = 0; i < live.length - 1; i++) if (/^ФЭМ катаракты/.test(live[i]) && /₽$/.test(live[i + 1])) livePrices.push([live[i], live[i + 1].replace(/\s+/g, " ")]);
  const kat = fs.readFileSync(path.join(dir, 'katarakta.html'), 'utf8').replace(/&nbsp;| /g, ' ');
  const katText = kat.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (livePrices.length !== 8) bad(`на живой странице найдено ${livePrices.length} цен, ожидалось 8`);
  for (const [n, pr] of livePrices) {
    const lens = n.replace(/^ФЭМ катаракты (со|с|c) /, '').trim();
    // падеж в таблице другой («стандартная» вместо «со стандартной»): сверяем основу типа, марку линзы и цену
    const [type, brand] = lens.split(' ИОЛ ');
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const row = new RegExp(esc(type.slice(0, type.length - 3)) + '\\S* ИОЛ ' + esc(brand) + '\\s+' + pr.replace(' ₽', '').replace(/ /g, '\\s?') + '\\s?₽', 'i');
    if (!row.test(katText)) bad(`катаракта: нет строки «${lens} — ${pr}»`);
  }
  ok(`цены катаракты: ${livePrices.length} строк сверены с сайтом клиники`);

  const br = await chromium.launch({ executablePath: '/Users/muhammadarbukhan/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });

  // 4. вёрстка: нет вылезания, ошибок JS и 404 на 5 ширинах
  for (const w of widths) for (const p of pages) {
    const ctx = await br.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push('js: ' + e.message));
    pg.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
    pg.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    await pg.goto(B + p, { waitUntil: 'networkidle' });
    // раскрыть все аккордеоны, чтобы проверить и их содержимое
    await pg.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    const ov = await pg.evaluate(() => {
      const W = document.documentElement.clientWidth; const o = [];
      document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1 && !el.closest('.rail__track, .ticker, .orn, .hero, .wa-float')) o.push(el.className || el.tagName); });
      return { sw: document.documentElement.scrollWidth, W, o: [...new Set(o)].slice(0, 5) };
    });
    if (ov.sw > ov.W) bad(`${p}@${w} scrollWidth ${ov.sw}>${ov.W}`);
    if (ov.o.length) bad(`${p}@${w} вылезает: ${ov.o.join(', ')}`);
    if (errs.length) bad(`${p}@${w} ${errs.join(' | ')}`);
    if ((w === 375 || w === 1440) && NEW.includes(p)) {
      await pg.evaluate(() => { document.querySelectorAll('details').forEach((d, i) => d.open = d.hasAttribute('data-open')); document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: `${out}/${p.replace('.html', '')}-${w}.png`, fullPage: true });
    }
    await ctx.close();
  }
  ok('вёрстка на 375/768/1024/1280/1440 проверена');

  // 5. сценарии
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  await pg.goto(B + 'index.html');
  await pg.click('.services a.scard[href="lazernaya-korrekciya.html"]'); await pg.waitForLoadState();
  const h1 = (await pg.textContent('h1')).trim();
  pg.url().endsWith('lazernaya-korrekciya.html') && /лазерная коррекция/i.test(h1) ? ok(`главная → плитка → «${h1}»`) : bad('плитка лазера: ' + pg.url());
  if (!(await pg.textContent('main')).replace(/\u00a0/g, ' ').includes('40 000 ₽')) bad('лазер: нет цены 40 000 ₽');
  const stepsL = await pg.locator('#etapy .step').count();
  stepsL === 7 ? ok('лазер: 7 этапов') : bad(`лазер: этапов ${stepsL}, нужно 7`);

  // аккордеоны: «Главное» открыт, остальные закрыты; открываются несколько сразу
  const st = await pg.$$eval('.acc details', ds => ds.map(d => d.open));
  st[0] === true && st.slice(1).every(x => !x) ? ok(`аккордеон: открыт первый из ${st.length}`) : bad('аккордеон, начальное состояние ' + JSON.stringify(st));
  const sums = pg.locator('.acc details > summary');
  await sums.nth(1).click(); await sums.nth(2).click();
  const st2 = await pg.$$eval('.acc details', ds => ds.map(d => d.open));
  st2[0] && st2[1] && st2[2] ? ok('аккордеон: открыто сразу три') : bad('аккордеон после кликов ' + JSON.stringify(st2));
  const faqN = await pg.locator('.faq details').count();
  faqN >= 6 ? ok(`лазер: вопросов ${faqN}`) : bad(`лазер: вопросов ${faqN}`);
  await pg.locator('.faq details > summary').first().click();
  (await pg.locator('.faq details').first().evaluate(d => d.open)) ? ok('вопрос раскрывается') : bad('вопрос не раскрылся');

  // кнопка героя ведёт к этапам
  await pg.click('.shero a[href="#etapy"]'); await pg.waitForTimeout(900);
  const top = await pg.locator('#etapy').evaluate(e => e.getBoundingClientRect().top);
  top < 300 ? ok('кнопка «как проходит» прокручивает к этапам') : bad('прокрутка к этапам, top=' + top);

  // меню «Услуги» → «Хирургия катаракты»
  await pg.hover('[data-mega-trigger]'); await pg.waitForTimeout(400);
  await pg.click('.mega__cat[href="katarakta.html"]'); await pg.waitForLoadState();
  const h1k = (await pg.textContent('h1')).trim();
  pg.url().endsWith('katarakta.html') && /катаракт/i.test(h1k) ? ok(`меню → «${h1k}»`) : bad('меню → катаракта: ' + pg.url());
  const stepsK = await pg.locator('#etapy .op__step').count(); // этап 1 «Пациентам»: этапы катаракты стали схемой
  stepsK === 8 ? ok('катаракта: 8 этапов') : bad(`катаракта: этапов ${stepsK}, нужно 8`);
  const rows = await pg.locator('.ptable tbody tr').count();
  rows === 8 ? ok('катаракта: таблица из 8 линз') : bad(`катаракта: строк в таблице ${rows}`);
  await pg.click('.doctor a[href="vrach-nurudinov.html"]'); await pg.waitForLoadState();
  pg.url().endsWith('vrach-nurudinov.html') ? ok('катаракта → карточка врача → Нурудинов') : bad('врач на катаракте: ' + pg.url());

  // телефон: кнопки героя на всю ширину, таблица цен читается
  const m = await br.newContext({ viewport: { width: 375, height: 800 } }); const mp = await m.newPage();
  await mp.goto(B + 'katarakta.html');
  const bw = await mp.$$eval('.shero .pill', bs => bs.map(b => Math.round(b.getBoundingClientRect().width)));
  bw.every(x => x >= 330) ? ok('375: кнопки героя на всю ширину ' + bw) : bad('375: кнопки героя ' + bw);

  await br.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
