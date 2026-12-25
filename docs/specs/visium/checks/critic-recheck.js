// Перепроверка находок финального критика (25.12.2026): узкие телефоны, меню, форма, без скриптов, контраст.
// Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node critic-recheck.js
const { chromium } = require('playwright');
const B = 'http://127.0.0.1:4520/sait/v/', OUT = '../shots/etap2/recheck/';
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); }; const ok = (m) => console.log('ok  ', m);
(async () => {
  const b = await chromium.launch();
  // 1. кнопка меню целиком в экране на узких телефонах
  for (const w of [320, 344, 360, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 640 } });
    await p.goto(B + 'index.html', { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => { const x = document.querySelector('.burger').getBoundingClientRect(); return { right: Math.round(x.right), left: Math.round(x.left), over: document.documentElement.scrollWidth - innerWidth, btn: Math.round(document.querySelector('.hdr__btn').getBoundingClientRect().right) }; });
    r.right <= w && r.left >= r.btn && !r.over ? ok(`${w}: кнопка меню в экране (правый край ${r.right})`) : bad(`${w}: кнопка меню ${JSON.stringify(r)}`);
    if (w === 320) await p.screenshot({ path: OUT + 'hdr-320.png' });
    await p.close();
  }
  // 2. длинное меню не заезжает под шапку
  for (const [w, h] of [[320, 568], [667, 375]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(B + 'index.html', { waitUntil: 'networkidle' });
    await p.click('.burger'); await p.waitForTimeout(250);
    await p.evaluate(() => { const m = document.getElementById('menu'); m.scrollTop = 120; });
    await p.waitForTimeout(100);
    const r = await p.evaluate(() => { const m = document.getElementById('menu').getBoundingClientRect(), hd = document.querySelector('.hdr').getBoundingClientRect(); return { menuTop: Math.round(m.top), hdrBottom: Math.round(hd.bottom), bg: getComputedStyle(document.querySelector('.hdr')).backgroundColor }; });
    r.menuTop >= r.hdrBottom && r.bg !== 'rgba(0, 0, 0, 0)' ? ok(`${w}×${h}: шторка под шапкой (${r.menuTop} ≥ ${r.hdrBottom}), шапка залита`) : bad(`${w}×${h}: ${JSON.stringify(r)}`);
    await p.screenshot({ path: OUT + `menu-${w}x${h}.png` });
    await p.close();
  }
  // 3. форма: номера
  const p = await b.newPage({ viewport: { width: 375, height: 667 } });
  await p.goto(B + 'index.html#zapis', { waitUntil: 'networkidle' });
  const tryTel = async (v) => { await p.fill('#zapis [name="tel"]', v); await p.click('#zapis button[type="submit"]'); await p.waitForTimeout(120); return p.evaluate(() => document.querySelector('#zapis [name="tel"]').getAttribute('aria-invalid') === 'true'); };
  for (const v of ['', '123', '+7 989 660 87 8', '1111111111', '+1 202 555 0143', '+7 989 660-87-88 доб. 123']) (await tryTel(v)) ? ok(`«${v}» — ошибка`) : bad(`«${v}» принято`);
  for (const v of ['89896608788', '+7 (989) 660-87-88', '9896608788']) (await tryTel(v)) ? bad(`«${v}» отклонено`) : ok(`«${v}» — принято`);
  // 4. сообщение об ошибке рядом с полем телефона
  await tryTel('123');
  const d = await p.evaluate(() => { const t = document.querySelector('#zapis [name="tel"]').getBoundingClientRect(), s = document.querySelector('#zapis .zapis__st').getBoundingClientRect(); return Math.round(s.top - t.bottom); });
  d >= 0 && d <= 40 ? ok(`375: сообщение об ошибке в ${d}px под полем телефона`) : bad(`375: сообщение в ${d}px от поля`);
  await p.locator('#zapis form').screenshot({ path: OUT + 'form-375-err.png' });
  await p.close();
  // 5. без скриптов
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const n = await ctx.newPage();
  await n.goto(B + 'index.html', { waitUntil: 'load' });
  const r = await n.evaluate ? null : null;
  await n.screenshot({ path: OUT + 'nojs-1440.png' });
  await ctx.close();
  const ctx2 = await b.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 667 } });
  const n2 = await ctx2.newPage();
  await n2.goto(B + 'index.html', { waitUntil: 'load' });
  const burger = await n2.locator('.burger').isVisible(), form = await n2.locator('#zapis form').isVisible();
  !burger && !form ? ok('без скриптов: нерабочие кнопка меню и форма скрыты') : bad(`без скриптов: меню ${burger}, форма ${form}`);
  await n2.screenshot({ path: OUT + 'nojs-375.png' });
  await ctx2.close();
  await b.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
