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
