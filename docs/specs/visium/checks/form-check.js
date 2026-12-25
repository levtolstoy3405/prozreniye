// Проверка формы записи варианта «V» (сервер на 4520). Запуск: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules node form-check.js
// Заодно снимает блок с ошибкой и успехом на 375 и 1440 и меряет контраст текста ошибки с фоном под ним.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, '../shots/etap1/zapis');
const lum = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);

// самый светлый пиксель фона под строкой (текст на время снимка скрыт)
async function worstContrast(page) {
  const st = page.locator('#zapis .zapis__st');
  await st.evaluate((el) => { el.style.color = 'transparent'; });
  const png = (await st.screenshot()).toString('base64');
  await st.evaluate((el) => { el.style.color = ''; });
  const bg = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = new OffscreenCanvas(img.width, img.height).getContext('2d');
    c.drawImage(img, 0, 0);
    const d = c.getImageData(0, 0, img.width, img.height).data;
    let best = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > best[0] + best[1] + best[2]) best = [d[i], d[i + 1], d[i + 2]];
    return best;
  }, png);
  const fg = (await st.evaluate((el) => getComputedStyle(el).color)).match(/\d+/g).slice(0, 3).map(Number);
  return (lum(fg) + 0.05) / (lum(bg) + 0.05);
}

(async () => {
  const b = await chromium.launch();
  let fail = 0;
  const check = (ok, name) => { if (!ok) fail++; console.log(ok ? 'ok  ' : 'FAIL', name); };
  for (const w of [1440, 375]) {
    const page = await b.newPage({ viewport: { width: w, height: w < 500 ? 760 : 900 } });
    await page.goto('http://127.0.0.1:4520/sait/v/index.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: '.hdr,.skip{display:none!important}' });
    const block = page.locator('#zapis');
    const tel = block.locator('[name="tel"]');
    const st = block.locator('[role="status"]');
    const send = () => block.locator('button[type="submit"]').click();
    const isErr = async () => (await tel.getAttribute('aria-invalid')) === 'true' && (await st.textContent()).startsWith('Введите номер телефона полностью');

    await send();
    check(await isErr(), `${w} пустая отправка: ошибка и aria-invalid`);
    await tel.fill('123');
    await send();
    check(await isErr(), `${w} «123»: ошибка`);
    await block.screenshot({ path: path.join(out, `state-error-${w}.png`) });
    const k = await worstContrast(page);
    check(k >= 4.5, `${w} контраст текста ошибки ${k.toFixed(2)} (нужно от 4.5)`);
    await tel.fill('+7 989 660-87-88');
    await send();
    check((await st.textContent()).includes('демонстрационная версия') && (await tel.getAttribute('aria-invalid')) === null, `${w} верный номер: «демонстрационная версия»`);
    await block.screenshot({ path: path.join(out, `state-ok-${w}.png`) });
    await tel.fill('');
    await send();
    await tel.press('7');
    check((await tel.getAttribute('aria-invalid')) === null && (await st.textContent()) === '', `${w} ввод после ошибки снимает aria-invalid`);
    await page.close();
  }
  await b.close();
  process.exit(fail ? 1 : 0);
})();
