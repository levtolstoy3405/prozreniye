// 2. Первый экран на шести размерах: что видно без прокрутки, где кнопка записи, не перекрыт ли заголовок.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const sizes = [[1366, 768], [1440, 900], [1920, 1080], [375, 667], [414, 896], [768, 1024], [320, 568], [1024, 768], [1280, 720], [1366, 657], [1536, 730], [2560, 1300]];
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 });
    const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const r = await page.evaluate(() => {
      const q = (s) => document.querySelector(s).getBoundingClientRect(); const R = (b) => [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)];
      const t = q('.hero__t'), team = q('.hero__team'), btn = q('.hero .split'), p = q('.hero__p'), hero = q('.hero'), hdr = q('.hdr__in');
      const cut = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0;
      const tl = document.createRange(); tl.selectNodeContents(document.querySelector('.hero__t')); const lines = new Set([...tl.getClientRects()].map((x) => Math.round(x.top))).size;
      return { hero: Math.round(hero.height), h1: R(t), h1lines: lines, h1font: getComputedStyle(document.querySelector('.hero__t')).fontSize, team: R(team), p: R(p), btn: R(btn), btnVisible: btn.bottom <= innerHeight, btnBelowFold: Math.round(btn.bottom - innerHeight), h1xTeam: cut(t, team), teamxP: cut(team, p), h1xP: cut(t, p), gapH1Team: Math.round(team.left - t.right), gapTeamFoot: Math.round(p.top - team.bottom), gapH1Foot: Math.round(p.top - t.bottom), heroBelowFold: Math.round(hero.bottom - innerHeight) };
    });
    console.log(`${w}×${h}`, JSON.stringify(r));
    await page.screenshot({ path: path.join(SHOTS, `first-${w}x${h}.png`) });
    await ctx.close();
  }
  await b.close();
})();
