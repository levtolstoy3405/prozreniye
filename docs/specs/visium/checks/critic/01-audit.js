// 1. Вёрстка на всех ширинах: снимок каждого блока + автоматический поиск наложений, обрезаний, висячих слов, перекосов.
// Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node 01-audit.js [ширины через запятую]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { URL, SHOTS, BLOCKS, hFor, settle, audit } = require('./lib');
const widths = (process.argv[2] ? process.argv[2].split(',').map(Number) : [320, 360, 375, 414, 720, 721, 768, 834, 899, 900, 960, 961, 1024, 1100, 1101, 1180, 1240, 1241, 1280, 1366, 1440, 1920]);

(async () => {
  const b = await chromium.launch();
  const summary = [];
  for (const w of widths) {
    const ctx = await b.newContext({ viewport: { width: w, height: hFor(w) }, deviceScaleFactor: w < 500 ? 2 : 1 });
    const page = await ctx.newPage(); const errs = [];
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const r = await page.evaluate(audit);
    await page.screenshot({ path: path.join(SHOTS, `w${w}-00-first.png`) });
    await page.addStyleTag({ content: '.hdr,.skip{visibility:hidden!important}' });
    for (const [name, s] of BLOCKS.slice(1)) { const el = page.locator(s).first(); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(120); await el.screenshot({ path: path.join(SHOTS, `w${w}-${name}.png`) }); }
    const by = {}; r.out.forEach((o) => (by[o.kind] = (by[o.kind] || 0) + 1));
    summary.push({ w, n: r.out.length, over: r.over, h: r.h, by, errs: errs.length });
    console.log(`\n=== ${w}×${hFor(w)}  высота страницы ${r.h}  вбок ${r.over}px  ошибок консоли ${errs.length}  находок ${r.out.length} ${JSON.stringify(by)}`);
    console.log('   блоки: ' + r.blocks.join('  '));
    r.out.forEach((o) => console.log(`   [${o.kind}] ${String(o.block).split(' ').pop()} — ${o.msg}`));
    errs.forEach((e) => console.log('   [консоль] ' + e));
    await ctx.close();
  }
  console.log('\nширина → находок'); summary.forEach((s) => console.log(`${String(s.w).padStart(5)} → ${s.n}  ${JSON.stringify(s.by)}`));
  fs.writeFileSync(path.join(__dirname, 'audit.json'), JSON.stringify(summary, null, 1));
  await b.close();
})();
