// Услуги: фото в рельсе следует за строкой под курсором или в фокусе
(() => {
  const pics = document.querySelectorAll('.usl__pv img');
  document.querySelectorAll('.usl__row').forEach((row, i) => {
    const show = () => pics.forEach((p, j) => p.classList.toggle('on', i === j));
    row.addEventListener('mouseenter', show);
    row.addEventListener('focus', show);
  });
})();
