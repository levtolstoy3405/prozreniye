// Проверка этапа 5 варианта «Z»: О клинике, Контакты, Цены, Запись, Политика.
// node check5.js <папка sait/z> <папка live — тексты живых страниц: price.txt, equipments.txt, privacy.txt>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [dir, live] = process.argv.slice(2);
const B = 'http://127.0.0.1:4510/sait/z/';
const NEW = ['o-klinike.html', 'kontakty.html', 'ceny.html', 'zapis.html', 'politika.html'];
const NOFORM = ['zapis.html', 'politika.html']; // как у образца: на «Консультации» и юр. странице нет баннера с формой
const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
const widths = [375, 768, 1024, 1280, 1440];
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); return false; };
const ok = (m) => console.log('ok  ', m);
const norm = (s) => s.replace(/&nbsp;| /g, ' ').replace(/[«»"“”]/g, '"').replace(/ё/g, 'е').replace(/\s+/g, ' ').toLowerCase();
const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const read = (p) => fs.readFileSync(path.join(dir, p), 'utf8');
const L = (f) => fs.readFileSync(path.join(live, f), 'utf8');

(async () => {
  for (const p of NEW) if (!pages.includes(p)) bad(`нет файла ${p}`);
  if (fail) { console.log(`ИТОГ: ${fail} ошибок`); process.exit(1); }
  ok(`страниц Z: ${pages.length}`);

  // 1. ссылки и меню на всех страницах
  for (const p of pages) {
    const html = read(p);
    const old = [...html.matchAll(/\.\.\/blizko\/([\w-]+\.html)/g)].map(m => m[1]).filter(f => f !== 'otzyvy.html');
    if (old.length) bad(`${p}: ссылки на старый вариант: ${[...new Set(old)].join(', ')}`);
    for (const [, u] of html.matchAll(/(?:href|src)="([^"#:?]+)(?:[?#][^"]*)?"/g)) if (!fs.existsSync(path.join(dir, u))) bad(`${p}: битая ссылка ${u}`);
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) if (!html.includes(`id="${id}"`)) bad(`${p}: нет якоря #${id}`);
    for (const [, f, id] of html.matchAll(/href="([\w-]+\.html)#([\w-]+)"/g)) { if (!fs.existsSync(path.join(dir, f))) continue; if (!read(f).includes(`id="${id}"`)) bad(`${p}: нет якоря ${f}#${id}`); }
    const nz = (html.match(/id="zapis"/g) || []).length, nm = (html.match(/<\/main>/g) || []).length;
    const want = NOFORM.includes(p) ? 0 : 1;
    if (nz !== want || nm !== 1) bad(`${p}: форм записи ${nz} (нужно ${want}), </main> ${nm}`);
    for (const [name, href] of [['О клинике', 'o-klinike.html'], ['Цены', 'ceny.html'], ['Контакты', 'kontakty.html']])
      if (!new RegExp(`class="nav__link" href="${href}"[^>]*>${name}<`).test(html)) bad(`${p}: пункт меню «${name}» не ведёт на ${href}`);
    if (!/class="pill pill--dark pill--hdr" href="zapis\.html"/.test(html)) bad(`${p}: кнопка «Записаться» в шапке не ведёт на zapis.html`);
    if (!/href="politika\.html"/.test(html)) bad(`${p}: нет ссылки на политику`);
  }
  ok('ссылки, якоря, меню и кнопка записи проверены на всех страницах');

  // 2. цены: каждая сумма на страницах Z — из прайса; на «Ценах» — весь прайс в том же порядке
  const price = L('price.txt').replace(/\s+/g, ' ');
  const livePr = [...price.matchAll(/(\d{1,3}(?: \d{3})*) ₽/g)].map(m => m[1]);
  for (const p of pages) for (const [, n] of text(read(p)).matchAll(/(\d{1,3}(?: \d{3})*) ?₽/g)) if (!livePr.includes(n)) bad(`${p}: цены ${n} ₽ нет в прайсе клиники`);
  const cenyPr = [...read('ceny.html').matchAll(/class="ptable__p"[^>]*>(?:от )?([\d  &nbsp;;]+?)(?:&nbsp;| | )₽/g)].map(m => m[1].replace(/&nbsp;| /g, ' ').trim());
  cenyPr.join('|') === livePr.join('|') ? ok(`«Цены»: ${cenyPr.length} позиций, суммы и порядок как на /price/`) : bad(`«Цены»: ${cenyPr.length} сумм, на сайте ${livePr.length}\n  у нас: ${cenyPr.join(', ')}\n  сайт:  ${livePr.join(', ')}`);

  // 3. О клинике: всё оборудование с сайта, 3 страницы лицензии, цифры с сайта
  const eq = L('equipments.txt').split('\n'); const ai = eq.findIndex(l => l.includes('ALLEGRETTO'));
  const names = []; for (let i = ai; i < eq.length && !eq[i].startsWith('Оставить заявку'); i += 2) names.push(eq[i].trim());
  const ab = norm(text(read('o-klinike.html')));
  const miss = names.filter(n => !ab.includes(norm(n).replace('факоэмульсифактор', 'факоэмульсификатор')));
  miss.length ? bad(`«О клинике»: нет приборов: ${miss.join('; ')}`) : ok(`«О клинике»: все ${names.length} приборов с сайта`);
  const descMiss = names.filter((n, k) => !ab.includes(norm(eq[ai + 2 * k + 1]).slice(0, 40)));
  descMiss.length ? bad(`«О клинике»: описания не как на сайте: ${descMiss.join('; ')}`) : ok('описания приборов — дословно с сайта');
  const lic = (read('o-klinike.html').match(/licenziya-[123]\.jpg/g) || []); new Set(lic).size === 3 ? ok('лицензия: 3 страницы') : bad('лицензия: страниц ' + new Set(lic).size);
  for (const f of ['23 700+', '12 500+']) if (!ab.includes(f)) bad(`«О клинике»: нет цифры ${f}`);

  // 4. Контакты
  const k = read('kontakty.html'); const kt = norm(text(k));
  for (const s of ['+7 (989) 660-87-88', 'prozrenie05@mail.ru', 'проспект имама шамиля', '18д', '09:00', '19:00', '10:00', '18:00', 'ооо "про-зрение"', '04.04.2014'])
    if (!kt.includes(s)) bad(`«Контакты»: нет «${s}»`);
  /<iframe[^>]+src="https:\/\/yandex\.ru\/map-widget\/v1\/\?[^"]*oid=180307226056/.test(k) ? ok('«Контакты»: карта клиники (та же организация, что на сайте)') : bad('«Контакты»: нет карты клиники');
  /href="tel:\+79896608788"/.test(k) && /href="mailto:prozrenie05@mail\.ru"/.test(k) && /wa\.me\/79896608788/.test(k) ? ok('«Контакты»: телефон, почта и WhatsApp кликабельны') : bad('«Контакты»: телефон/почта/WhatsApp не ссылки');

  // 5. Политика: текст с сайта клиники
  const pl = norm(text(read('politika.html')));
  const pall = L('privacy.txt').split('\n').map(norm); const pa = pall.indexOf('1. общие положения'), pb = pall.findIndex(l => l.includes('prozrenie-clinic.ru/privacy'));
  const pv = pall.slice(pa, pb + 1).map(l => l.replace(/^– /, '')).filter(l => l.length > 20);
  const pm = pv.filter(l => !pl.includes(l.slice(0, 60)));
  pm.length === 0 ? ok(`«Политика»: ${pv.length - pm.length} из ${pv.length} абзацев сайта на месте`) : bad(`«Политика»: нет ${pm.length} абзацев, напр. «${pm.slice(0, 3).join('» / «')}»`);

  const br = await chromium.launch({ executablePath: '/Users/muhammadarbukhan/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });

  // 6. вёрстка всех страниц Z на 5 ширинах (внешнюю карту не грузим — проверяем свою вёрстку)
  for (const w of widths) for (const p of pages) {
    const ctx = await br.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await ctx.route(/yandex\.ru/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push('js: ' + e.message));
    pg.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()));
    pg.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    await pg.goto(B + p, { waitUntil: 'networkidle' });
    await pg.evaluate(() => document.querySelectorAll('details').forEach(d => d.open = true));
    const ov = await pg.evaluate(() => {
      const W = document.documentElement.clientWidth; const o = [];
      document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.right > W + 1 && !el.closest('.rail__track, .ticker, .orn, .hero, .wa-float')) o.push(el.className || el.tagName); });
      return { sw: document.documentElement.scrollWidth, W, o: [...new Set(o)].slice(0, 5) };
    });
    if (ov.sw > ov.W) bad(`${p}@${w} scrollWidth ${ov.sw}>${ov.W}`);
    if (ov.o.length) bad(`${p}@${w} вылезает: ${ov.o.join(', ')}`);
    if (errs.length) bad(`${p}@${w} ${errs.join(' | ')}`);
    await ctx.close();
  }
  ok(`вёрстка ${pages.length} страниц на 375/768/1024/1280/1440 проверена`);

  // 7. сценарии
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(/yandex\.ru/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
  const pg = await ctx.newPage();
  for (const [name, href] of [['О клинике', 'o-klinike.html'], ['Цены', 'ceny.html'], ['Контакты', 'kontakty.html']]) {
    await pg.goto(B + 'index.html'); await pg.click(`#nav a.nav__link[href="${href}"]`); await pg.waitForLoadState();
    const cur = await pg.getAttribute(`#nav a.nav__link[href="${href}"]`, 'aria-current');
    pg.url().endsWith(href) && (href === 'kontakty.html' || cur === 'page') ? ok(`меню «${name}» → ${href}`) : bad(`меню «${name}» → ${pg.url()} (подсветка ${cur})`);
  }
  await pg.goto(B + 'katarakta.html'); await pg.click('.pill--hdr'); await pg.waitForLoadState();
  pg.url().endsWith('zapis.html') ? ok('шапка «Записаться» → zapis.html') : bad('шапка «Записаться» → ' + pg.url());
  // запись: выбор услуги меняет сообщение в WhatsApp; по умолчанию выбрана первая
  const n = await pg.$$eval('.zsel input[type=radio][name=usluga]', a => a.length);
  n >= 8 ? ok(`запись: ${n} карточек услуг`) : bad(`запись: карточек ${n}`);
  const first = await pg.$eval('.zsel input[type=radio]:checked', i => i.value).catch(() => null);
  first ? ok(`запись: по умолчанию выбрано «${first}»`) : bad('запись: ничего не выбрано по умолчанию');
  await pg.click('.zsel label:has(input[value="Хирургия катаракты"])');
  let wa = await pg.getAttribute('#zsend', 'href');
  wa && wa.startsWith('https://wa.me/79896608788?text=') && decodeURIComponent(wa.split('text=')[1]).includes('Хирургия катаракты') ? ok('запись: «Хирургия катаракты» → сообщение в WhatsApp') : bad('запись: ссылка WhatsApp ' + wa);
  await pg.focus('.zsel input:checked'); await pg.keyboard.press('ArrowRight');
  const kb = await pg.$eval('.zsel input:checked', i => i.value);
  wa = decodeURIComponent((await pg.getAttribute('#zsend', 'href')).split('text=')[1]);
  kb !== 'Хирургия катаракты' && wa.includes(kb) ? ok(`запись: клавиатурой стрелкой → «${kb}»`) : bad(`запись: стрелка → ${kb}, сообщение «${wa}»`);
  (await pg.getAttribute('#zsend', 'target')) === '_blank' ? ok('запись: WhatsApp в новой вкладке') : bad('запись: WhatsApp не в новой вкладке');
  // услуга со страницы услуги передаётся в запись: zapis.html?u=...
  await pg.goto(B + 'zapis.html?u=' + encodeURIComponent('Детская офтальмология'));
  (await pg.$eval('.zsel input:checked', i => i.value)) === 'Детская офтальмология' ? ok('запись: ?u= выбирает услугу') : bad('запись: ?u= не работает');
  // цены: аккордеон, ссылка-чип открывает и прокручивает нужный раздел
  await pg.goto(B + 'ceny.html');
  const opened = await pg.$$eval('.ceny details', ds => ds.map(d => d.open));
  opened.length === 5 ? ok(`цены: 5 разделов, открыт ${opened.filter(Boolean).length}`) : bad(`цены: разделов ${opened.length}`);
  await pg.click('.ceny__nav a[href="#hirurgiya"]'); await pg.waitForTimeout(300);
  (await pg.$eval('#hirurgiya', d => d.open)) ? ok('цены: «Хирургическое лечение» открывается по ссылке') : bad('цены: раздел по ссылке не открылся');
  await pg.goto(B + 'ceny.html#katarakta'); await pg.waitForTimeout(300);
  (await pg.$eval('#katarakta', d => d.open)) ? ok('цены: ceny.html#katarakta открывает раздел') : bad('цены: #katarakta не открыт');
  // телефон: кнопки на всю ширину
  const m = await br.newContext({ viewport: { width: 375, height: 800 } }); const mp = await m.newPage();
  await m.route(/yandex\.ru/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
  for (const [p, sel] of [['zapis.html', '#zsend'], ['o-klinike.html', '.phero .pill'], ['ceny.html', '.phero .pill']]) {
    await mp.goto(B + p); const bw = await mp.$eval(sel, b => Math.round(b.getBoundingClientRect().width)).catch(() => 0);
    bw >= 300 ? ok(`375 ${p}: кнопка ${bw}px`) : bad(`375 ${p}: кнопка ${bw}px`);
  }
  await br.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
