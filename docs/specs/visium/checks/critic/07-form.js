// 6. Форма записи: варианты ввода, сообщение, прыжки страницы, шрифт полей, список услуг.
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const CASES = ['', '123', '89896608788', '+7 (989) 660-87-88', 'абвгд', '1111111111', '9896608788', '+7 989 660 87 8', '8 (989) 660-87-88 доб. 123', '0000000000', '+1 202 555 0143', '12345678901234'];
(async () => {
  const b = await chromium.launch();
  for (const [w, h, mob] of [[375, 667, true], [1440, 900, false], [320, 568, true]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mob, hasTouch: mob }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    console.log(`\n=== форма ${w}×${h}`);
    const st0 = await page.evaluate(() => { const f = document.querySelector('.zapis__form'); const i = f.querySelector('input'), s = f.querySelector('select'), btn = f.querySelector('button'); const ci = getComputedStyle(i), cs = getComputedStyle(s); return { inputFont: ci.fontSize, selectFont: cs.fontSize, inputH: Math.round(i.getBoundingClientRect().height), btn: [Math.round(btn.getBoundingClientRect().width), Math.round(btn.getBoundingClientRect().height)], optionColor: getComputedStyle(s.options[1]).color, optionBg: getComputedStyle(s.options[1]).backgroundColor, selectColor: cs.color, selW: Math.round(s.getBoundingClientRect().width), labelFor: !!i.closest('label'), type: i.type, inputmode: i.inputMode, autocomplete: i.autocomplete, required: i.required, ariaRequired: i.getAttribute('aria-required'), action: f.getAttribute('action'), method: f.method }; });
    console.log('  поля:', JSON.stringify(st0));
    for (const v of CASES) {
      await page.locator('.zapis__form').scrollIntoViewIfNeeded(); await page.evaluate(() => { const f = document.querySelector('.zapis__form'); const r = f.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - 140, behavior: 'instant' }); }); await page.waitForTimeout(150);
      await page.fill('.zapis__form input', v);
      const before = await page.evaluate(() => ({ y: Math.round(scrollY), docH: document.documentElement.scrollHeight, formH: Math.round(document.querySelector('.zapis__form').getBoundingClientRect().height), btnTop: Math.round(document.querySelector('.zapis__form button').getBoundingClientRect().top) }));
      await page.locator('.zapis__form button').click(); await page.waitForTimeout(500);
      const r = await page.evaluate(() => { const f = document.querySelector('.zapis__form'); const st = f.querySelector('[role=status]'); const i = f.querySelector('input'); const sb = st.getBoundingClientRect(); const ib = i.getBoundingClientRect(); const cs = getComputedStyle(st); return { y: Math.round(scrollY), docH: document.documentElement.scrollHeight, formH: Math.round(f.getBoundingClientRect().height), btnTop: Math.round(f.querySelector('button').getBoundingClientRect().top), msg: st.textContent, err: st.classList.contains('is-err'), invalid: i.getAttribute('aria-invalid'), focus: document.activeElement.tagName, value: i.value, stRect: [Math.round(sb.left), Math.round(sb.top), Math.round(sb.right), Math.round(sb.bottom)], stInView: sb.top >= 0 && sb.bottom <= innerHeight, stFont: cs.fontSize, stColor: cs.color, stBg: cs.backgroundColor, inputToMsgBottom: Math.round(sb.bottom - ib.top), url: location.href.split('/').pop() }; });
      const verdict = r.err ? 'ОШИБКА' : r.msg ? 'принято(демо)' : 'НЕТ СООБЩЕНИЯ';
      console.log(`  «${v}» → ${verdict}; прыжок страницы ${r.y - before.y}px; форма выросла на ${r.formH - before.formH}px (документ ${r.docH - before.docH}); кнопка сдвинулась ${r.btnTop - before.btnTop}px; фокус ${r.focus}; сообщение в экране: ${r.stInView}; от верха поля до низа сообщения ${r.inputToMsgBottom}px`);
      if (v === '' || v === '123' || v === '+7 (989) 660-87-88') { await page.screenshot({ path: path.join(SHOTS, `form-${w}-${v === '' ? 'empty' : v === '123' ? '123' : 'ok'}.png`) }); if (v !== '123') console.log('     текст:', r.msg, '| шрифт', r.stFont, 'цвет', r.stColor, 'фон', r.stBg, 'рамка', JSON.stringify(r.stRect)); }
      await page.fill('.zapis__form input', ''); await page.waitForTimeout(80);
      if (v === '123') { const cleared = await page.evaluate(() => document.querySelector('.zapis__form [role=status]').textContent); console.log('     после правки поля сообщение об ошибке', cleared ? 'ОСТАЛОСЬ' : 'убрано'); }
    }
    // успех, затем снова ошибка: остаётся ли старое «принято»
    await page.fill('.zapis__form input', '+7 989 660-87-88'); await page.locator('.zapis__form button').click(); await page.waitForTimeout(200);
    await page.fill('.zapis__form input', '+7 989 660-87-8'); await page.waitForTimeout(100);
    console.log('  после успеха меняю номер на неполный, не отправляя → сообщение:', JSON.stringify(await page.evaluate(() => document.querySelector('.zapis__form [role=status]').textContent.slice(0, 50))));
    // Enter в поле отправляет
    await page.fill('.zapis__form input', ''); await page.focus('.zapis__form input'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    console.log('  Enter в пустом поле →', JSON.stringify(await page.evaluate(() => document.querySelector('.zapis__form [role=status]').textContent.slice(0, 40))));
    // список услуг: самое длинное значение
    await page.selectOption('.zapis__form select', { index: 9 }); await page.waitForTimeout(100);
    const sel = await page.evaluate(() => { const s = document.querySelector('.zapis__form select'); const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(s); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const tw = c.measureText(s.options[s.selectedIndex].text).width; return { text: s.options[s.selectedIndex].text, textW: Math.round(tw), room: Math.round(s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), cut: tw > s.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }; });
    console.log('  выбранная услуга в поле:', JSON.stringify(sel));
    await page.locator('.zapis__form select').scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(SHOTS, `form-${w}-select-long.png`) });
    // масштаб на телефоне
    if (mob) { await page.locator('.zapis__form input').tap(); await page.waitForTimeout(300); console.log('  масштаб после нажатия на поле:', await page.evaluate(() => visualViewport.scale)); }
    await ctx.close();
  }
  await b.close();
})();
