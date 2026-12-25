// 8. Контраст текста: фон берём пикселями со снимка без текста, рядом с каждой строкой.
// Запуск: node 09-contrast.js [ширина высота]
const { chromium } = require('playwright'); const path = require('path');
const { URL, SHOTS, settle } = require('./lib');
const collect = (bandTop, bandH, withHeader) => {
  const shown = (e) => { for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const c = getComputedStyle(n); if (c.display === 'none' || c.visibility === 'hidden') return false; } return !e.closest('.sr, .skip, [hidden]'); };
  const res = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!shown(el)) continue; const inHdr = !!el.closest('.hdr'); if (inHdr !== withHeader) continue;
    const r = document.createRange(); r.selectNodeContents(n); const c = getComputedStyle(el); let op = 1; for (let a = el; a && a !== document.documentElement; a = a.parentElement) op *= +getComputedStyle(a).opacity;
    for (const b of r.getClientRects()) { if (b.width < 2 || b.height < 2) continue; const cy = (b.top + b.bottom) / 2; if (cy < 0 || cy >= bandH) continue;
      const sec = el.closest('section, footer, header'); res.push({ text: n.nodeValue.trim().replace(/\s+/g, ' ').slice(0, 30), cls: el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName.toLowerCase(), sec: sec ? (sec.id || sec.className.split(' ').pop()) : '?', color: c.color, op, size: parseFloat(c.fontSize), weight: +c.fontWeight, x: b.left, y: b.top, w: b.width, h: b.height }); }
  }
  // подсказка в поле и текст в полях
  for (const i of document.querySelectorAll('input, select')) { if (!shown(i) || withHeader) continue; const b = i.getBoundingClientRect(); const cy = (b.top + b.bottom) / 2; if (cy < 0 || cy >= bandH) continue; const c = getComputedStyle(i, i.tagName === 'INPUT' ? '::placeholder' : null); res.push({ text: i.tagName === 'INPUT' ? 'подсказка: ' + i.placeholder : 'поле: ' + i.options[i.selectedIndex].text, cls: i.tagName.toLowerCase(), sec: 'zapis', color: c.color, op: 1, size: parseFloat(c.fontSize), weight: 400, x: b.left + 16, y: b.top + 14, w: Math.min(180, b.width - 70), h: b.height - 28 }); }
  return res;
};
// в отдельной странице: пиксели снимка
const sample = async (tool, png, rects, dsf) => tool.evaluate(async ({ b64, rects, dsf }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
  const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  return rects.map((q) => { const x0 = Math.max(0, Math.floor(q.x * dsf)), y0 = Math.max(0, Math.floor(q.y * dsf)), w = Math.max(1, Math.min(cv.width - x0, Math.ceil(q.w * dsf))), h = Math.max(1, Math.min(cv.height - y0, Math.ceil(q.h * dsf))); const d = cx.getImageData(x0, y0, w, h).data; const px = []; const step = Math.max(1, Math.floor(Math.sqrt(w * h / 1500)));
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) { const i = (yy * w + xx) * 4; px.push([d[i], d[i + 1], d[i + 2], lum(d[i], d[i + 1], d[i + 2])]); }
    px.sort((a, b) => a[3] - b[3]); return { dark: px[Math.floor(px.length * 0.03)], mid: px[Math.floor(px.length * 0.5)], light: px[Math.floor(px.length * 0.97)] }; });
}, { b64: png.toString('base64'), rects, dsf });
const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (fg, bg) => { const a = lum(...fg), b = lum(...bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
(async () => {
  const b = await chromium.launch(); const tool = await (await b.newContext()).newPage(); await tool.goto('about:blank');
  const sizes = process.argv[2] ? [[+process.argv[2], +process.argv[3]]] : [[1440, 900], [1366, 768], [1024, 768], [768, 1024], [375, 667], [414, 896], [1920, 1080]];
  for (const [w, h] of sizes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); const page = await ctx.newPage(); await page.goto(URL, { waitUntil: 'networkidle' }); await settle(page);
    const docH = await page.evaluate(() => document.documentElement.scrollHeight); const all = [];
    const pass = async (y, withHeader) => {
      await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await page.waitForTimeout(260); const realY = await page.evaluate(() => scrollY); const bandH = withHeader ? h : Math.min(h, docH - realY);
      const items = await page.evaluate(([a, b2, c]) => (window.__collect || (window.__collect = eval('(' + c.fn + ')')))(a, b2, c.wh), [realY, bandH, { fn: collect.toString(), wh: withHeader }]);
      const st = await page.addStyleTag({ content: `*, *::before, *::after, ::placeholder { color: transparent !important; text-decoration-color: transparent !important; caret-color: transparent !important; transition: none !important } ${withHeader ? '' : '.hdr{visibility:hidden!important}'} .hdr .logo img{opacity:0!important}` });
      await page.waitForTimeout(120); const png = await page.screenshot(); await st.evaluate((n) => n.remove());
      const px = await sample(tool, png, items, 1);
      items.forEach((it, i) => { const m = it.color.match(/[\d.]+/g).map(Number); const al = (m[3] === undefined ? 1 : m[3]) * it.op; const light = lum(m[0], m[1], m[2]) > 0.4; const worstBg = light ? px[i].light : px[i].dark; const mix = (bg) => [0, 1, 2].map((k) => m[k] * al + bg[k] * (1 - al)); const large = it.size >= 24 || (it.size >= 18.66 && it.weight >= 700);
        all.push({ ...it, state: withHeader ? (y === 0 ? 'шапка вверху' : 'шапка плотная') : '', worst: +ratio(mix(worstBg), worstBg).toFixed(2), mid: +ratio(mix(px[i].mid), px[i].mid).toFixed(2), need: large ? 3 : 4.5, bg: worstBg.slice(0, 3).join(','), pageY: Math.round(it.y + realY) }); });
    };
    await pass(0, true);
    for (let y = 0; y < docH; y += h) await pass(y, false);
    await pass(Math.min(1300, docH - h), true);
    // сводка по поверхностям
    const groups = {}; all.forEach((a) => { const k = a.state || a.sec; (groups[k] = groups[k] || []).push(a); });
    console.log(`\n=== контраст ${w}×${h}: строк текста ${all.length}`);
    for (const [k, arr] of Object.entries(groups)) { const fails = arr.filter((a) => a.worst < a.need); const small = arr.filter((a) => a.need === 4.5), big = arr.filter((a) => a.need === 3); const mn = (x) => x.length ? Math.min(...x.map((a) => a.worst)).toFixed(2) : '—';
      console.log(`  ${k.padEnd(14)} строк ${String(arr.length).padStart(3)}  мин. мелкий ${mn(small)}  мин. крупный ${mn(big)}  ниже нормы: ${fails.length}`);
      const seen = new Set(); fails.sort((a, b2) => a.worst - b2.worst).forEach((f) => { const key = f.cls + f.text; if (seen.has(key) || seen.size >= 6) return; seen.add(key); console.log(`       ✗ ${f.worst} (в среднем по строке ${f.mid}, надо ${f.need}) .${f.cls} «${f.text}» ${f.size}px цвет ${f.color}${f.op < 1 ? ' ×' + f.op : ''} на фоне rgb(${f.bg}) y=${f.pageY}`); }); }
    await ctx.close();
  }
  await b.close();
})();
