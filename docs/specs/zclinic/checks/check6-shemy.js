// Проверка этапа 1 плана «Пациентам» (docs/plans/patsientam.md): схемы операций на страницах Z.
// node check6-shemy.js <папка снимков>   (сервер: python3 -m http.server 4510 из корня проекта)
// Критерии SPEC п.2, п.3: рисунок закреплён, шаги меняются при прокрутке; на телефоне и при reduced-motion — все шаги списком с рисунками.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [shots] = process.argv.slice(2);
const B = 'http://127.0.0.1:4510/sait/z/';
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); }; const ok = (m) => console.log('ok  ', m);

const PAGES = {
  'lazernaya-korrekciya.html': ['Обезболивание каплями', 'Лоскут роговицы', 'Лазер меняет форму роговицы', 'Лоскут на место', 'Готово'],
  'katarakta.html': ['Обезболивание', 'Микропрокол', 'Факоэмульсификация', 'Имплантация ИОЛ', 'Раскрытие линзы', 'Фиксация линзы', 'Завершение', 'Результат'],
};

(async () => {
  fs.mkdirSync(shots, { recursive: true });
  const br = await chromium.launch();
  for (const [p, titles] of Object.entries(PAGES)) {
    const modes = [['1440', 1440, 900, 'no-preference'], ['1440-rm', 1440, 900, 'reduce'], ['375', 375, 812, 'no-preference']];
    for (const [tag, w, h, rm] of modes) {
      const ctx = await br.newContext({ viewport: { width: w, height: h }, reducedMotion: rm });
      const pg = await ctx.newPage(); const errs = [];
      pg.on('pageerror', (e) => errs.push(e.message));
      pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      await pg.goto(B + p, { waitUntil: 'networkidle' });
      const op = pg.locator('[data-op]');
      if (await op.count() !== 1) { bad(`${p}: блоков схемы ${await op.count()}, нужен 1`); await ctx.close(); continue; }
      const got = (await op.locator('.op__t').allTextContents()).map((s) => s.trim());
      JSON.stringify(got) === JSON.stringify(titles) ? (tag === '1440' && ok(`${p}: ${got.length} шагов, названия совпадают`)) : bad(`${p}: шаги ${JSON.stringify(got)}`);
      const svgs = await op.locator('.op__step .op__fig svg').count();
      if (svgs !== titles.length) bad(`${p}: рисунков у шагов ${svgs}, нужно ${titles.length}`);
      const live = await op.evaluate((e) => e.classList.contains('is-live'));
      const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) bad(`${p} ${tag}: страница шире экрана на ${over}px`);

      if (tag === '1440') {
        live ? ok(`${p} 1440: живой режим включён`) : bad(`${p} 1440: живой режим не включился`);
        const seen = [];
        const steps = op.locator('.op__step');
        for (let i = 0; i < titles.length; i++) {
          await steps.nth(i).evaluate((e) => { const r = e.getBoundingClientRect(); scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); });
          await pg.waitForTimeout(500);
          const st = await op.evaluate((e) => {
            const art = e.querySelector('.op__art').getBoundingClientRect();
            const n = String(+e.dataset.cur), parts = [...e.querySelectorAll('.op__art [data-on]')];
            const on = parts.length && parts.every((g) => g.classList.contains('show') === g.dataset.on.split(' ').includes(n)) && parts.some((g) => g.classList.contains('show')) ? +n - 1 : -1;
            return { cur: +e.dataset.cur, on, num: e.querySelector('.op__num b').textContent.trim(), top: art.top, bottom: art.bottom };
          });
          seen.push(st.cur);
          if (st.on !== i || st.num !== String(i + 1)) bad(`${p}: на шаге ${i + 1} детали рисунка не совпадают с шагом (cur ${st.cur}), номер ${st.num}`);
          if (st.top < 0 || st.bottom > 900) bad(`${p}: на шаге ${i + 1} рисунок не на экране (top ${Math.round(st.top)}, bottom ${Math.round(st.bottom)})`);
          if (i === 2) await pg.screenshot({ path: path.join(shots, `${p.replace('.html', '')}-1440-shag3.png`) });
        }
        seen.join() === titles.map((_, i) => i + 1).join() ? ok(`${p}: при прокрутке шаги 1→${titles.length} сменяются, рисунок закреплён на экране`) : bad(`${p}: смена шагов ${seen.join()}`);
      } else {
        !live ? ok(`${p} ${tag}: без анимации, списком`) : bad(`${p} ${tag}: живой режим не должен включаться`);
        const vis = await op.evaluate((e) => [...e.querySelectorAll('.op__step')].map((s) => {
          const f = s.querySelector('.op__fig').getBoundingClientRect(), t = s.querySelector('.op__t').getBoundingClientRect();
          return f.width > 100 && f.height > 60 && t.height > 0 && getComputedStyle(s).opacity === '1';
        }));
        vis.every(Boolean) ? ok(`${p} ${tag}: видны все ${vis.length} шагов с рисунками`) : bad(`${p} ${tag}: не видны шаги ${vis.map((v, i) => v ? '' : i + 1).filter(Boolean).join(',')}`);
        await op.screenshot({ path: path.join(shots, `${p.replace('.html', '')}-${tag}.png`) });
      }
      errs.length ? bad(`${p} ${tag}: ошибки JS: ${errs.join(' | ')}`) : null;
      await ctx.close();
    }
  }
  await br.close();
  console.log(fail ? `ИТОГ: ${fail} ошибок` : 'ИТОГ: всё прошло');
  process.exit(fail ? 1 : 0);
})();
