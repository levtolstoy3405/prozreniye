// Перепроверка клавиатуры с ожиданием конца плавной прокрутки: виден ли элемент в фокусе и не прячется ли под шапку (вперёд и назад).
const { chromium } = require('playwright'); const { URL, settle } = require('./lib');
const still = async (page) => { let last = -1; for (let i = 0; i < 40; i++) { const y = await page.evaluate(() => Math.round(scrollY)); if (y === last) return; last = y; await page.waitForTimeout(110); } };
const st = () => { const e = document.activeElement; if (!e || e === document.body) return null; const b = e.getBoundingClientRect(); const hb = document.querySelector('.hdr').getBoundingClientRect().bottom; const inHdr = !!e.closest('.hdr, .skip'); return { t: (e.getAttribute('aria-label') || e.textContent || e.name || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 28), top: Math.round(b.top), bottom: Math.round(b.bottom), h: Math.round(b.height), under: !inHdr && b.top < hb - 1, off: b.bottom > innerHeight + 1 || b.top < -1, fully: b.height <= innerHeight - hb }; };
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [1366, 657], [375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    let n = 0; const bad = [];
    for (const dir of ['Tab', 'Shift+Tab']) { for (let i = 0; i < 60; i++) { await page.keyboard.press(dir); await still(page); const s = await page.evaluate(st); if (!s) break; n++; if (s.under || (s.off && s.fully)) bad.push(`${dir === 'Tab' ? '→' : '←'} ${s.t}: верх ${s.top}, низ ${s.bottom}${s.under ? ' ПОД ШАПКОЙ' : ' ЗА КРАЕМ ЭКРАНА'}`); } }
    console.log(`${w}×${h}: остановок ${n} (вперёд и назад), скрытых под шапкой или за краем: ${bad.length}`); bad.slice(0, 12).forEach((x) => console.log('   ' + x));
    await ctx.close();
  }
  await b.close();
})();
