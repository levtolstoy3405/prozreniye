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
