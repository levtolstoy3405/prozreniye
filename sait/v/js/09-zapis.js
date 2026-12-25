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
