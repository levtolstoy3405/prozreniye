// Сводные листы из готовых кадров (чтобы смотреть состояния рядом). Запуск: node 12-sheet.js имя шаблон-регэксп [масштаб]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { SHOTS } = require('./lib');
(async () => {
  const [name, re, scale = '0.5', width = '1500'] = process.argv.slice(2); const files = fs.readdirSync(SHOTS).filter((f) => new RegExp(re).test(f) && !f.startsWith('sheet-')).sort();
  const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: +width, height: 900 } });
  const html = `<body style="margin:0;padding:12px;background:#888;font:12px Arial;display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">` + files.map((f) => `<figure style="margin:0;background:#fff;padding:4px"><img src="data:image/png;base64,${fs.readFileSync(path.join(SHOTS, f)).toString('base64')}" style="display:block;zoom:${scale}"><figcaption style="padding:3px 0 0">${f.replace('.png', '')}</figcaption></figure>`).join('') + '</body>';
  await page.setContent(html); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `sheet-${name}.png`), fullPage: true }); console.log(files.length, 'кадров → sheet-' + name + '.png'); await b.close();
})();
