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
      if (digits.length < 10 || digits.length > 12 || /^(\d)\1+$/.test(digits)) {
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

