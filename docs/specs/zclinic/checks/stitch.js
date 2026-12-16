// склейка телефонных снимков по 4 в ряд: node stitch.js <папка> <страница>
const { chromium } = require('playwright'); const fs = require('fs');
const [dir, p] = process.argv.slice(2);
(async () => {
  const br = await chromium.launch({ executablePath: '/Users/muhammadarbukhan/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell' });
  const fsx = fs.readdirSync(dir).filter(f => f.startsWith(p + '-375-')).sort();
  for (let k = 0; k < fsx.length; k += 4) {
    const pg = await br.newPage({ viewport: { width: 1520, height: 820 } });
    await pg.setContent('<body style="margin:0;display:flex;gap:10px;background:#888">' + fsx.slice(k, k + 4).map(f => `<img src="data:image/png;base64,${fs.readFileSync(dir + '/' + f).toString('base64')}" style="width:375px">`).join('') + '</body>');
    await pg.screenshot({ path: `${dir}/m-${p}-${k / 4}.png` }); await pg.close();
  }
  await br.close();
})();
