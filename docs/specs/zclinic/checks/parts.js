// Снимки страницы частями: node parts.js <страница> <ширина> <папка>
const { chromium } = require('playwright');
const [p, w, out] = process.argv.slice(2);
(async () => {
  const br = await chromium.launch({ executablePath: '/Users/muhammadarbukhan/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });
  const pg = await br.newPage({ viewport: { width: +w, height: +w > 500 ? 1000 : 800 } });
  await pg.emulateMedia({ reducedMotion: 'reduce' });
  await pg.goto('http://127.0.0.1:4510/sait/z/' + p, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'));
  await pg.waitForTimeout(500);
  const H = await pg.evaluate(() => document.documentElement.scrollHeight);
  const vh = +w > 500 ? 1000 : 800; let i = 0;
  for (let y = 0; y < H; y += vh) { await pg.evaluate(y => window.scrollTo(0, y), y); await pg.waitForTimeout(250); await pg.screenshot({ path: `${out}/${p.replace('.html', '')}-${w}-${String(i++).padStart(2, '0')}.png` }); }
  console.log(p, w, 'частей', i); await br.close();
})();
