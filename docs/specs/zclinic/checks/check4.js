// Проверка этапа 4 варианта «Z»: хаб «Услуги» + 6 страниц услуг (Т6).
// node check4.js <папка снимков> <папка sait/z> <price.txt — текст живой страницы /price/>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [out, dir, priceTxt] = process.argv.slice(2);
const B = 'http://127.0.0.1:4510/sait/z/';
const T6 = ['diagnostika.html', 'detskaya-oftalmologiya.html', 'implantaciya-iol.html', 'presbiopiya.html', 'vtorichnaya-katarakta.html', 'krosslinking.html'];
const NEW = ['uslugi.html', ...T6];
const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
const widths = [375, 768, 1024, 1280, 1440];
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); return false; };
const ok = (m) => console.log('ok  ', m);
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');

(async () => {
  for (const p of NEW) if (!pages.includes(p)) bad(`нет файла ${p}`);
  if (fail) { console.log(`ИТОГ: ${fail} ошибок`); process.exit(1); }
  ok(`страниц Z: ${pages.length}`);

  // 1. ссылки: ни одна страница Z не ведёт на старые страницы услуг; все файлы и якоря существуют
  for (const p of pages) {
    const html = fs.readFileSync(path.join(dir, p), 'utf8');
    const old = html.match(/\.\.\/blizko\/(lazernaya-korrekciya|katarakta|diagnostika|detskaya-oftalmologiya)\.html/g);
    if (old) bad(`${p}: ссылки на старые страницы услуг: ${[...new Set(old)].join(', ')}`);
    for (const [, u] of html.matchAll(/(?:href|src)="([^"#:?]+)(?:[?#][^"]*)?"/g)) if (!fs.existsSync(path.join(dir, u))) bad(`${p}: битая ссылка ${u}`);
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) if (!html.includes(`id="${id}"`)) bad(`${p}: нет якоря #${id}`);
    // якорь на другой странице Z
    for (const [, f, id] of html.matchAll(/href="([\w-]+\.html)#([\w-]+)"/g)) { const h2 = fs.readFileSync(path.join(dir, f), 'utf8'); if (!h2.includes(`id="${id}"`)) bad(`${p}: нет якоря ${f}#${id}`); }
    const nz = (html.match(/id="zapis"/g) || []).length, nm = (html.match(/<\/main>/g) || []).length;
    if ((nz !== (['zapis.html', 'politika.html'].includes(p) ? 0 : 1)) || nm !== 1) bad(`${p}: форм записи ${nz}, </main> ${nm} — должно быть по одной`);
    if (!/href="uslugi\.html"[^>]*data-mega-trigger/.test(html)) bad(`${p}: пункт меню «Услуги» не ведёт на uslugi.html`);
  }
  ok('ссылки, якоря, пункт меню «Услуги» проверены');

  // 2. цены: каждая сумма «N ₽» на страницах Z есть в прайсе клиники
  const live = fs.readFileSync(priceTxt, 'utf8').replace(/\s+/g, ' ');
  const livePr = new Set([...live.matchAll(/(\d{1,3}(?: \d{3})*) ₽/g)].map(m => m[1]));
  for (const p of pages) {
    const t = text(fs.readFileSync(path.join(dir, p), 'utf8'));
    for (const [, n] of t.matchAll(/(\d{1,3}(?: \d{3})*) ?₽/g)) if (!livePr.has(n)) bad(`${p}: цены ${n} ₽ нет в прайсе клиники`);
  }
  ok(`цены сверены с прайсом клиники (${livePr.size} разных сумм)`);

  // 3. каркас Т6 на каждой странице услуги
  for (const p of T6) {
    const html = fs.readFileSync(path.join(dir, p), 'utf8');
    const crumbs = /class="crumbs[\s\S]*?href="index\.html"[\s\S]*?href="uslugi\.html"[\s\S]*?aria-current="page"/.test(html);
    const nums = [...html.matchAll(/class="usec__n"[^>]*>(\d\d)</g)].map(m => m[1]);
    const sim = [...html.matchAll(/class="simcard" href="([^"]+)"/g)].map(m => m[1]);
    const okp = crumbs && /class="uhero/.test(html) && /<h1/.test(html) && nums.length >= 4 && nums[0] === '01' && sim.length === 3 && !sim.includes(p) && /id="zapis"/.test(html);
    okp ? ok(`${p}: крошки, герой, разделы ${nums.join('–')}, похожие: ${sim.join(', ')}`) : bad(`${p}: каркас Т6 (крошки ${crumbs}, разделов ${nums.length}, похожих ${sim.length})`);
  }

  const br = await chromium.launch({ executablePath: '/Users/muhammadarbukhan/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });

  // 4. вёрстка всех страниц Z на 5 ширинах
  for (const w of widths) for (const p of pages) {
    const ctx = await br.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await ctx.route(/yandex\.ru/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' })); // внешняя карта — не наша вёрстка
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

  // 5. сценарии
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  await pg.goto(B + 'index.html');
  await pg.click('#nav a.nav__link[data-mega-trigger]'); await pg.waitForLoadState();
  pg.url().endsWith('uslugi.html') ? ok('меню «Услуги» → хаб') : bad('меню «Услуги» → ' + pg.url());
  const cards = await pg.$$eval('.hub a.scard', as => as.map(a => a.getAttribute('href')));
  cards.length === 8 ? ok(`хаб: 8 карточек`) : bad(`хаб: карточек ${cards.length}`);
  for (const href of cards) {
    await pg.goto(B + 'uslugi.html'); await pg.click(`.hub a.scard[href="${href}"]`); await pg.waitForLoadState();
    const h1 = (await pg.textContent('h1')).trim();
    pg.url().endsWith(href) && h1 ? ok(`хаб → ${href}: «${h1}»`) : bad(`хаб → ${href}`);
  }
  // меню-подпункты
  await pg.goto(B + 'index.html');
  await pg.hover('[data-mega-trigger]'); await pg.waitForTimeout(400);
  await pg.click('.mega__cat[href="diagnostika.html"]'); await pg.waitForLoadState();
  pg.url().endsWith('diagnostika.html') ? ok('меню → Диагностика') : bad('меню → Диагностика: ' + pg.url());
  // похожая услуга ведёт дальше
  const s0 = await pg.getAttribute('.simcard >> nth=0', 'href');
  await pg.click('.simcard >> nth=0'); await pg.waitForLoadState();
  pg.url().endsWith(s0) ? ok(`«Похожие услуги» → ${s0}`) : bad('похожие услуги: ' + pg.url());
  // телефон: кнопка героя на всю ширину, разделы читаются
  const m = await br.newContext({ viewport: { width: 375, height: 800 } }); const mp = await m.newPage();
  for (const p of T6) {
    await mp.goto(B + p);
    const bw = await mp.$eval('.uhero .pill', b => Math.round(b.getBoundingClientRect().width));
    if (bw < 300) bad(`375 ${p}: кнопка героя ${bw}px`);
    await mp.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'));
  }
  ok('375: кнопки героя на всю ширину на 6 страницах');
  // карточки «Похожие услуги» и плитки хаба — с одинаковой пропорцией фото (вертикальное фото не растягивает карточку)
  for (const p of [...T6, 'uslugi.html']) {
    await pg.goto(B + p);
    const r = await pg.$$eval('.simcard__ph, .scard__ph', es => es.map(e => e.getBoundingClientRect().height / e.getBoundingClientRect().width));
    if (r.some(x => x > 1)) bad(`${p}: фото в карточке выше, чем шире: ${r.map(x => x.toFixed(2))}`);
  }
  ok('пропорции фото в карточках проверены');

  await br.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
