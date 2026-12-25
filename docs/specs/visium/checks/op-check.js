// Схема операции: живой режим на 1440, список на 375 и при reduced-motion, консоль.
// NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node op-check.js [папка снимков]
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2];
let fail = 0;
const check = (ok, msg) => { if (!ok) fail++; console.log(ok ? 'ok  ' : 'FAIL', msg); };
(async () => {
  const b = await chromium.launch();
  for (const [pg, n] of [['lazernaya-korrekciya', 5], ['katarakta', 8]]) {
    for (const [w, h, motion] of [[1440, 900, 'no-preference'], [1101, 700, 'no-preference'], [1440, 900, 'reduce'], [375, 760, 'no-preference']]) {
      const page = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: motion });
      const errs = [];
      page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
      page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(`http://127.0.0.1:4520/sait/v/${pg}.html`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: 'html{scroll-behavior:auto!important}' });
      const tag = `${pg} ${w}${motion === 'reduce' ? ' reduce' : ''}`;
      const live = w > 1100 && motion !== 'reduce';
      check(await page.locator('.op__step').count() === n, `${tag}: шагов ${n}`);
      check(await page.locator('.op.is-live').count() === (live ? 1 : 0), `${tag}: живой режим ${live ? 'включён' : 'выключен'}`);
      if (live) {
        for (const i of [1, 3, n, 1]) {
          await page.locator('.op__step').nth(i - 1).evaluate((el) => { const r = el.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight * .45); });
          await page.waitForTimeout(900);
          const s = await page.evaluate(() => {
            const op = document.querySelector('[data-op]');
            const parts = [...op.querySelectorAll('.op__art [data-on]')];
            const st = op.querySelector('.op__stage').getBoundingClientRect();
            return {
              cur: op.dataset.cur, num: op.querySelector('.op__num b').textContent,
              on: [...op.querySelectorAll('.op__bar i')].findIndex((e) => e.classList.contains('is-on')) + 1,
              good: parts.every((g) => (getComputedStyle(g).opacity === '1') === g.dataset.on.split(' ').includes(op.dataset.cur)),
              top: Math.round(st.top), bottom: Math.round(st.bottom), hdr: document.querySelector('[data-hdr]').offsetHeight,
            };
          });
          check(s.cur === String(i) && s.num === String(i) && s.on === i, `${tag}: шаг ${i} — data-cur ${s.cur}, счётчик «Шаг ${s.num} из ${n}», чёрточка ${s.on}`);
          check(s.good, `${tag}: шаг ${i} — видны только детали этого шага`);
          check(s.top >= s.hdr && s.bottom <= h, `${tag}: шаг ${i} — рисунок целиком на экране (${s.top}–${s.bottom}, шапка ${s.hdr})`);
          if (out) await page.screenshot({ path: path.join(out, `live-${pg}-${w}-${i}.png`) });
        }
      } else {
        check(!(await page.locator('.op__stage').isVisible()), `${tag}: закреплённой сцены нет`);
        const figs = await page.evaluate(() => [...document.querySelectorAll('.op__step .op__fig')].filter((f) => f.offsetHeight > 100 && [...f.querySelectorAll('[data-on]')].some((g) => getComputedStyle(g).opacity === '1')).length);
        check(figs === n, `${tag}: у каждого шага виден свой рисунок (${figs}/${n})`);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(over === 0, `${tag}: прокрутка вбок ${over}`);
      }
      check(!errs.length, `${tag}: консоль чистая ${errs.join(' | ')}`);
      await page.close();
    }
  }
  await b.close();
  console.log(fail ? `FAIL: ${fail}` : 'ok: всё прошло');
  process.exit(fail ? 1 : 0);
})();
