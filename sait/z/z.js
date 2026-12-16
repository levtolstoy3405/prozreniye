/* «Прозрение» — вариант «Z»: слайдер, меню, появление блоков, демо-форма. Без библиотек. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktop = matchMedia('(min-width: 1101px)');

  /* ---------- шапка: тень при прокрутке (видна, когда шапка липкая — на узких экранах) ---------- */
  const hdr = document.getElementById('hdr');
  const onScroll = () => hdr && hdr.classList.toggle('is-scrolled', scrollY > 12);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- бургер ---------- */
  const burger = document.querySelector('.burger');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    if (!burger) return;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    document.documentElement.classList.toggle('menu-open', open);
  };
  burger && burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  nav && nav.addEventListener('click', (e) => { if (e.target.closest('a') && !desktop.matches) setMenu(false); });
  document.addEventListener('click', (e) => { if (burger && !e.target.closest('.hdr')) setMenu(false); });
  desktop.addEventListener('change', () => setMenu(false));

  /* ---------- мегаменю «Услуги»: наведение, фокус, Esc ---------- */
  const mega = document.querySelector('[data-mega]');
  if (mega) {
    const trig = mega.querySelector('[data-mega-trigger]');
    let t, suppress = false;
    const open = () => { if (!desktop.matches || suppress) return; clearTimeout(t); mega.classList.add('is-open'); trig.setAttribute('aria-expanded', 'true'); };
    const close = (now) => { clearTimeout(t); const f = () => { mega.classList.remove('is-open'); trig.setAttribute('aria-expanded', 'false'); }; now ? f() : (t = setTimeout(f, 260)); };
    mega.addEventListener('mouseenter', open);
    mega.addEventListener('mouseleave', () => close());
    mega.addEventListener('focusin', open);
    mega.addEventListener('focusout', (e) => { if (!mega.contains(e.relatedTarget)) close(true); });
    mega.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(true); suppress = true; trig.focus(); suppress = false; }
    });
    // сенсорный экран шире 1100: первое касание открывает меню, второе — переходит
    trig.addEventListener('click', (e) => {
      if (desktop.matches && matchMedia('(hover: none)').matches && !mega.classList.contains('is-open')) { e.preventDefault(); open(); }
    });
    document.addEventListener('touchstart', (e) => { if (!mega.contains(e.target)) close(true); }, { passive: true });
    const cats = mega.querySelectorAll('[data-cat]');
    const subs = mega.querySelectorAll('[data-sub]');
    const pick = (c) => {
      cats.forEach((x) => x.classList.toggle('is-on', x === c));
      subs.forEach((s) => s.classList.toggle('is-on', s.dataset.sub === c.dataset.cat));
    };
    cats.forEach((c) => { c.addEventListener('mouseenter', () => pick(c)); c.addEventListener('focus', () => pick(c)); });
    // клавиатура: Tab с категории ведёт в её подпункты, с последнего подпункта — к следующей категории
    const catList = [...cats];
    mega.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const cat = e.target.closest('[data-cat]');
      const sub = e.target.closest('[data-sub]');
      if (cat && !e.shiftKey) {
        const first = mega.querySelector(`[data-sub="${cat.dataset.cat}"] a`);
        if (first) { e.preventDefault(); first.focus(); }
      } else if (sub) {
        const links = [...sub.querySelectorAll('a')];
        const k = catList.findIndex((x) => x.dataset.cat === sub.dataset.sub);
        if (!e.shiftKey && e.target === links[links.length - 1] && catList[k + 1]) { e.preventDefault(); catList[k + 1].focus(); }
        if (e.shiftKey && e.target === links[0]) { e.preventDefault(); catList[k].focus(); }
      }
    });
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav && nav.classList.contains('is-open')) { setMenu(false); burger.focus(); } });

  /* ---------- герой-слайдер: 6 с, кроссфейд, стрелки, точки, свайп, пауза ---------- */
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const slides = [...hero.querySelectorAll('[data-slide]')];
    const dotsBox = hero.querySelector('[data-dots]');
    let i = 0, timer = null, paused = false;
    const dots = slides.map((s, k) => {
      s.setAttribute('role', 'group');
      s.setAttribute('aria-roledescription', 'слайд');
      s.setAttribute('aria-label', `${k + 1} из ${slides.length}`);
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'hero__dot';
      d.setAttribute('aria-label', `Слайд ${k + 1}`);
      d.addEventListener('click', () => { go(k); restart(); });
      dotsBox.appendChild(d);
      return d;
    });
    const go = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => {
        const on = k === i;
        s.classList.toggle('is-on', on);
        s.toggleAttribute('inert', !on);
        s.setAttribute('aria-hidden', !on);
        if (on) s.querySelectorAll('img[loading="lazy"]').forEach((im) => im.removeAttribute('loading'));
      });
      dots.forEach((d, k) => d.setAttribute('aria-current', k === i));
    };
    const tick = () => { if (!paused && !document.hidden) go(i + 1); };
    const restart = () => { clearInterval(timer); if (!reduce) timer = setInterval(tick, 6000); };
    hero.querySelector('[data-prev]').addEventListener('click', () => { go(i - 1); restart(); });
    hero.querySelector('[data-next]').addEventListener('click', () => { go(i + 1); restart(); });
    hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paused = true; });
    hero.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') paused = false; });
    hero.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) paused = true; });
    hero.addEventListener('focusout', (e) => { if (!hero.contains(e.relatedTarget)) paused = false; });
    let x0 = null;
    hero.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { go(i + (dx < 0 ? 1 : -1)); restart(); }
    });
    // соседний слайд подгружаем заранее, чтобы смена не мигала
    addEventListener('load', () => slides.forEach((s) => s.querySelectorAll('img[loading="lazy"]').forEach((im) => im.removeAttribute('loading'))));
    go(0); restart();
  }

  /* ---------- лента наград/курсов: кнопки «назад / вперёд», без автопрокрутки ---------- */
  document.querySelectorAll('[data-rail]').forEach((r) => {
    const t = r.querySelector('[data-rail-track]');
    const prev = r.querySelector('[data-rail-prev]');
    const next = r.querySelector('[data-rail-next]');
    const step = () => t.firstElementChild.getBoundingClientRect().width + (parseFloat(getComputedStyle(t).columnGap) || 0);
    const upd = () => {
      prev.disabled = t.scrollLeft <= 2;
      next.disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 2;
      r.querySelector('.rail__nav').hidden = prev.disabled && next.disabled;
    };
    prev.addEventListener('click', () => t.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    next.addEventListener('click', () => t.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    t.addEventListener('scroll', upd, { passive: true });
    addEventListener('resize', upd); upd();
  });

  /* ---------- появление при прокрутке: 22px + прозрачность, 0.7 с, соседи по 70 мс ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const sel = '.kicker, .motto__t, .motto__p, .scard, .doctor__panel, .tcard, .why__intro, .wrow, .study__card, .rcard, .consult__panel, .intro, .sci, .edu__item, .recog__card, .dfact, .std__card';
    const els = document.querySelectorAll(sel);
    document.documentElement.classList.add('reveal-on');
    els.forEach((el) => {
      el.setAttribute('data-reveal', '');
      const sibs = [...el.parentElement.children].filter((c) => c.matches(sel));
      el.style.setProperty('--d', Math.min(sibs.indexOf(el), 6) * 70 + 'ms');
    });
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- плавающая WhatsApp: появляется после первого экрана ---------- */
  const wa = document.querySelector('.wa-float');
  if (wa) {
    const upd = () => wa.classList.toggle('is-shown', scrollY > innerHeight * 0.8);
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* ---------- демо-форма: проверяет телефон, ничего не отправляет ---------- */
  document.querySelectorAll('[data-demo-form]').forEach((f) => {
    const tel = f.querySelector('[name="tel"]');
    const st = f.querySelector('[role="status"]');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const digits = tel.value.replace(/\D/g, '');
      st.classList.remove('is-err', 'is-ok');
      if (digits.length < 10 || digits.length > 12 || /^(\d)\1+$/.test(digits)) {
        tel.setAttribute('aria-invalid', 'true');
        st.classList.add('is-err');
        st.textContent = 'Введите номер телефона полностью, например +7 989 660-87-88';
        tel.focus();
        return;
      }
      tel.removeAttribute('aria-invalid');
      st.classList.add('is-ok');
      st.textContent = 'Это демонстрационная версия сайта: заявка не отправлена. Чтобы записаться, позвоните +7 (989) 660-87-88.';
    });
    tel.addEventListener('input', () => { if (tel.getAttribute('aria-invalid')) { tel.removeAttribute('aria-invalid'); st.textContent = ''; } });
  });
})();

/* раскрывающийся раздел (<details id="…">) открывается по ссылке-якорю: «Цены» → ceny.html#katarakta */
(() => {
  const openFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const el = a && document.getElementById(a.getAttribute('href').slice(1));
    if (el && el.tagName === 'DETAILS') el.open = true;
  });
})();

/* «Запись»: выбранная услуга подставляется в сообщение WhatsApp; zapis.html?u=<услуга> выбирает её заранее */
(() => {
  const send = document.getElementById('zsend');
  if (!send) return;
  const radios = [...document.querySelectorAll('.zsel input[name="usluga"]')];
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
