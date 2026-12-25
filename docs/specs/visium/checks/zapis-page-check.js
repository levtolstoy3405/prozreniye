// Выбор услуги на zapis.html: клавиатура, ссылка WhatsApp, ?u=, видимый фокус, без JS.
// Запуск (сервер на 4520): NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node zapis-page-check.js
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:4520/sait/v/zapis.html';
let fail = 0; const check = (c, m) => { if (!c) fail++; console.log(c ? 'ok  ' : 'FAIL', m); };
const text = async (p) => new URL(await p.getAttribute('#zp-send', 'href')).searchParams.get('text');

(async () => {
  const b = await chromium.launch();
  for (const w of [1440, 375]) {
    const p = await b.newPage({ viewport: { width: w, height: 800 } });
    const errs = [];
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(U, { waitUntil: 'networkidle' });
    check((await text(p)).includes('Диагностика зрения'), `${w}: по умолчанию — диагностика`);
    await p.focus('.zp input:checked');
    await p.keyboard.press('ArrowDown');
    check((await text(p)).includes('Лазерная коррекция зрения'), `${w}: стрелкой выбрана другая услуга, она в ссылке`);
    const f = await p.evaluate(() => { const c = getComputedStyle(document.activeElement); return { v: document.activeElement.value, o: c.outlineStyle !== 'none' && c.boxShadow !== 'none', h: document.activeElement.closest('label').getBoundingClientRect().height }; });
    check(f.v === 'Лазерная коррекция зрения' && f.o, `${w}: фокус на радио виден`);
    check(f.h >= 44, `${w}: строка ${Math.round(f.h)}px (не меньше 44)`);
    await p.goto(U + '?u=' + encodeURIComponent('Пресбиопия'), { waitUntil: 'networkidle' });
    check(await p.isChecked('input[value="Пресбиопия"]') && (await text(p)).includes('Пресбиопия'), `${w}: ?u= выбирает услугу`);
    await p.goto(U + '?u=нет-такой', { waitUntil: 'networkidle' });
    check(await p.isChecked('input[value="Диагностика зрения"]'), `${w}: неизвестное ?u= — остаётся первая`);
    check(!errs.length, `${w}: ошибок консоли нет ${errs.join(' | ')}`);
    await p.close();
  }
  const p = await b.newPage({ javaScriptEnabled: false });
  await p.goto(U);
  check((await p.getAttribute('#zp-send', 'href')).startsWith('https://wa.me/79896608788?text='), 'без JS ссылка ведёт в WhatsApp');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
