// Узкие телефоны в режиме настоящего мобильного браузера (isMobile): не уменьшается ли вся страница из-за шапки.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[320, 568], [344, 882], [360, 800], [375, 667], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const r = await page.evaluate(() => { const bb = document.querySelector('.burger').getBoundingClientRect(); return { innerWidth, vvWidth: Math.round(visualViewport.width), scale: +visualViewport.scale.toFixed(3), docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, burger: [Math.round(bb.left), Math.round(bb.right)], h1font: getComputedStyle(document.querySelector('.hero__t')).fontSize }; });
    console.log(`${w}×${h}`, JSON.stringify(r), r.innerWidth !== w ? `← страница шире экрана: браузер уменьшает её до ${(w / r.innerWidth * 100).toFixed(0)}%` : 'ок');
    await page.screenshot({ path: path.join(SHOTS, `narrow-${w}-mobile.png`) });
    await ctx.close();
  }
  await b.close();
})();
