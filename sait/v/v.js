/* ==== 00-base.js ==== */
/* Шапка: плотная после прокрутки; меню-шторка на телефоне и планшете */
(() => {
  const hdr = document.querySelector('[data-hdr]');
  if (!hdr) return;
  const onScroll = () => hdr.classList.toggle('is-solid', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const burger = hdr.querySelector('.burger');
  const menu = document.getElementById('menu');
  if (!burger || !menu) return;
  const setOpen = (open, returnFocus) => {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.documentElement.classList.toggle('is-menu', open);
    if (open) menu.querySelector('a').focus();
    else if (returnFocus) burger.focus();
  };
  burger.addEventListener('click', () => setOpen(menu.hidden, true));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false, false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setOpen(false, true); });
  /* клавиатура не уходит под шторку: с последней ссылки меню — на кнопку закрытия, и обратно */
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const links = menu.querySelectorAll('a');
    if (!e.shiftKey && document.activeElement === links[links.length - 1]) { e.preventDefault(); burger.focus(); }
    if (e.shiftKey && document.activeElement === links[0]) { e.preventDefault(); burger.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) setOpen(false, false); });
})();

/* ==== 05-uslugi.js ==== */
// Услуги: фото в рельсе следует за строкой под курсором или в фокусе
(() => {
  const pics = document.querySelectorAll('.usl__pv img');
  document.querySelectorAll('.usl__row').forEach((row, i) => {
    const show = () => pics.forEach((p, j) => p.classList.toggle('on', i === j));
    row.addEventListener('mouseenter', show);
    row.addEventListener('focus', show);
  });
})();

/* ==== 09-zapis.js ==== */
(() => {
  document.querySelectorAll('[data-demo-form]').forEach((f) => {
    const tel = f.querySelector('[name="tel"]');
    const st = f.querySelector('[role="status"]');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const digits = tel.value.replace(/\D/g, '');
      st.classList.remove('is-err');
      /* российский номер: 11 цифр с 7 или 8 в начале либо 10 цифр без них */
      const full = /^[78]/.test(digits) ? digits.length === 11 : digits.length === 10;
      if (!full || /^(\d)\1+$/.test(digits)) {
        tel.setAttribute('aria-invalid', 'true');
        st.classList.add('is-err');
        st.textContent = 'Введите номер телефона полностью, например +7 989 660-87-88';
        tel.focus();
        return;
      }
      tel.removeAttribute('aria-invalid');
      st.textContent = 'Это демонстрационная версия сайта: заявка не отправлена. Чтобы записаться, позвоните +7\u00a0(989)\u00a0660-87-88.';
    });
    tel.addEventListener('input', () => { if (tel.getAttribute('aria-invalid')) { tel.removeAttribute('aria-invalid'); st.textContent = ''; } });
  });
})();

/* ==== 21-op.js ==== */
/* Схема операции: на широком экране без reduced-motion один рисунок глаза закреплён, его детали
   (data-on — номера шагов) появляются по мере прокрутки. Иначе (и без JS) — все шаги списком, у каждого свой рисунок. */
(() => {
  const ops = document.querySelectorAll('[data-op]');
  if (!ops.length) return;
  const wide = matchMedia('(min-width: 1101px)');
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  ops.forEach((op) => {
    const steps = [...op.querySelectorAll('.op__step')];
    const parts = [...op.querySelectorAll('.op__art [data-on]')];
    const num = op.querySelector('.op__num b');
    const bar = op.querySelector('.op__bar');
    const dashes = steps.map(() => bar.appendChild(document.createElement('i')));
    const set = (i) => {
      const n = String(i + 1);
      op.dataset.cur = n;
      num.textContent = n;
      [steps, dashes].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
      parts.forEach((g) => {
        g.classList.toggle('show', g.dataset.on.split(' ').includes(n));
        if (g.dataset.open) g.classList.toggle('is-open', g.dataset.open.split(' ').includes(n));
      });
    };
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) set(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -55% 0px' });
    const mode = () => {
      const live = wide.matches && !rm.matches;
      op.classList.toggle('is-live', live);
      io.disconnect();
      if (live) { set(0); steps.forEach((s) => io.observe(s)); }
    };
    wide.addEventListener('change', mode);
    rm.addEventListener('change', mode);
    mode();
  });
})();

/* ==== 33-zapis-page.js ==== */
/* Страница «Запись»: выбранная услуга подставляется в сообщение WhatsApp; zapis.html?u=<услуга> выбирает её заранее */
(() => {
  const send = document.getElementById('zp-send');
  if (!send) return;
  const radios = [...document.querySelectorAll('.zp input[name="usluga"]')];
  const pre = new URLSearchParams(location.search).get('u');
  const hit = pre && radios.find((r) => r.value === pre);
  if (hit) hit.checked = true;
  const update = () => {
    const cur = radios.find((r) => r.checked);
    const msg = 'Здравствуйте, я пишу с сайта. Хочу записаться: ' + (cur ? cur.value : 'консультация') + '.';
    send.href = send.dataset.waBase + '?text=' + encodeURIComponent(msg);
  };
  radios.forEach((r) => r.addEventListener('change', update));
  update();
})();

