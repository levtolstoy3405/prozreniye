# Состояние работ (обновлено 25.12.2026)

Ветка `blizko-glavnaya` (GitHub levtolstoy3405/prozreniye), последний коммит — см. `git log -1`.

## Вариант «V» (по образцу Visium) — `sait/v/` — все 20 страниц собраны и доведены 26.12.2026, этапы 2–7 ждут «принято»
- Что это: ещё один вариант сайта, параллельно старым (старые не тронуты). Образец — снимок лендинга Visium: сетка 4 колонки с линиями,
  «рельс» слева с меткой в скобках, один шрифт Jost без жирного, почти прямые углы. Цвет — фирменный синий (вариант B, выбор владельца).
- Страницы (те же 20, что у Z): главная; `uslugi` + 8 услуг; `vrachi` + 4 врача; `o-klinike`, `ceny`, `kontakty`, `zapis`, `politika`.
  Тексты внутренних страниц — дословно из варианта Z. Шапка, подвал и все ссылки ведут внутрь V; ссылок на `../z/` нет.
- Документы: `docs/specs/visium/SPEC.md`, разбор `docs/specs/visium/razbor/`, план и «как вышло» — `docs/plans/visium.md`.
- Сборка: `cd sait/v && python3 -I build.py` — склеивает `css/*.css` → `v.css`, `js/*.js` → `v.js`, `src/<страница>/NN-*.html` → `<страница>.html`
  (`v.css`, `v.js` и `sait/v/*.html` руками не править). Заголовок страницы и пункт меню берутся из первой строки `sait/z/src/<страница>.html`.
  Общий блок записи — `partials/zapis.html` (`{{INC:zapis}}`). Части шаблона: `css/20-inner.css` (внутренняя), `21-op.css` (схема операции),
  `22-vrach.css` (врач), `30–34` (о клинике, цены, контакты, запись, политика).
- Проверка (сервер `python3 -m http.server 4520 --bind 127.0.0.1` из корня; `cd docs/specs/visium/checks`,
  `NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules`): `node check1.js ../../../../sait/v` (главная), `node check2.js ../../../../sait/v <страницы>`
  (внутренние: 5 ширин, ссылки, клавиатура, форма), `form-check.js`, `op-check.js`, `critic-recheck.js`, `zapis-page-check.js`,
  `python3 -I text-check.py <страница>` (сверка текста с Z), снимки — `node shot.js <папка> [селектор] [ширины] [страница]`.
  Последний прогон 25.12.2026: всё прошло.
- 26.12.2026 — доводка (этап 7 плана): фото на первых экранах пяти страниц (источники и лицензии — в SPEC, раздел «Фото не из клиники»),
  своя схема проезда на «Контактах» (`docs/specs/visium/karta/make.py` → `partials/karta.html`, виджета Яндекса больше нет),
  правки по замечаниям критика на 14 страницах. Проверки после доводки — всё прошло.
- Выложено на Vercel 26.12.2026 по просьбе владельца отдельным проектом `prozreniye-v`: https://prozreniye-v.vercel.app (корень = главная V).
  Привязка — `sait/v/.vercel/`; выкладываются только готовые страницы, `v.css`, `v.js`, `img/`, `fonts/` (`sait/v/.vercelignore` убирает
  `src`, `partials`, `css`, `js`, `build.py`, `.env*`); все ответы с `X-Robots-Tag: noindex` (`sait/v/vercel.json`).
  Повторная выкладка — только по просьбе: `cd sait/v && python3 -I build.py && <vercel> deploy --prod --yes`
  (`<vercel>` = `~/.npm/_npx/*/node_modules/.bin/vercel`), затем проверить: страницы 200, `/.env.local`, `/build.py`, `/src/…` — 404.
  Старый адрес prozreniye.vercel.app (обзор вариантов и «Близко к оригиналу») не менялся, V там нет.
- Дальше: «принято» владельца по этапам 2–5; ответы на вопросы владельцу и клинике (`docs/BACKLOG.md`, разделы «Вариант V»);
  замечания сквозной проверки, которые не чинили, — там же.

## Вариант «Близко к оригиналу» — `sait/blizko/`
- Готово и проверено: главная + 10 внутренних страниц. Снимки 375/1440 без вылезания и ошибок JS, ссылки между страницами целы, ревизор дизайна пройден, его ошибки исправлены (коммит 3b69c53).
- Сборка: `cd sait/blizko && python3 -I build.py` (исходники `src/*.html`, общие `partials/`, стили `blizko.css` + `pages/*.css`).
- Выложено на Vercel 16.12 по просьбе владельца: https://prozreniye.vercel.app/sait/blizko/index.html (noindex, `.env*`/`docs`/исходники не выкладываются). Повторная выкладка — только по просьбе.
- Ждут ответа владельца: фото «врачей» на vrachi (люди не из клиники); раскладка верха профиля Алиева; остальное — `docs/BACKLOG.md`.

## Вариант «Z» (по шаблону zcliniceg.com) — `sait/z/`
- Разбор образца: `docs/specs/zclinic/razbor/01–04`, SPEC и план: `docs/specs/zclinic/SPEC.md`, `docs/plans/zclinic.md`.
- Этап 1 (главная) сделан 16.12: проверен критиком (fable) и design-reviewer, их блокеры исправлены. Ждёт «принято».
- Сборка: `cd sait/z && python3 -I build.py`. Внутренние ссылки пока ведут на `../blizko/*.html` (страницы Z — этапы 2–3).
- Владелец 16.12 попросил весь сайт в стиле Z: карта страниц и 7 этапов — `docs/plans/zclinic.md`.
- Этап 2 (Врачи) сделан 16.12: `vrachi.html` + `vrach-aliev|zakieva|nurudinov|kazieva.html`; меню, подвал, главная ведут на них. Факты — `razbor/05-vrachi-fakty.md` (сверено с живым сайтом). Проверен reviewer (факты) и design-reviewer, их ошибки исправлены. Снимки — `docs/specs/zclinic/shots/etap2/`. Ждёт «принято».
- Вопрос владельцу (в BACKLOG): на странице врача крупно ФИО или должность, как у образца.
- Этапы 1–2 приняты владельцем 16.12.
- Этап 3 (Лазерная коррекция и Катаракта) сделан 16.12: `lazernaya-korrekciya.html`, `katarakta.html`; меню, подвал, главная ведут на них. Факты — `razbor/06-lkz-katarakta-fakty.md`. Проверен reviewer (факты) и design-reviewer, их замечания исправлены (кроме: видео и «Восстановление» на катаракте — у клиники нет материала). Принят владельцем 16.12.
- Проверка: `docs/specs/zclinic/checks/check3.js` (сервер `python3 -m http.server 4510` из корня, playwright), снимки частями — `parts.js`.
- Этап 4 (Услуги) сделан 16.12: хаб `uslugi.html` + `diagnostika`, `detskaya-oftalmologiya`, `implantaciya-iol`, `presbiopiya`, `vtorichnaya-katarakta`, `krosslinking`. Все ссылки на услуги в меню, подвале и главной ведут на Z. Исправлена двойная форма записи на страницах услуг (форма — только в `partials/footer.html`; 4-е поле метастроки выбирает услугу в форме). Проверен reviewer (факты) и design-reviewer, замечания исправлены. Проверка — `docs/specs/zclinic/checks/check4.js` (аргументы: папка снимков, `sait/z`, `price.txt` с живого /price/). Принят владельцем 16.12.
- Этап 5 сделан 16.12: `o-klinike` (Т9: орбита, 01–05, Алиев, 25 приборов, лицензия), `kontakty` (Т13, Яндекс-карта клиники), `ceny` (весь прайс аккордеоном), `zapis` (Т14: выбор услуги → WhatsApp с готовым сообщением, `zapis.html?u=<услуга>`), `politika` (дословно с /privacy/). Шапка «Записаться» → `zapis.html`. На «Записи» и «Политике» нет блока записи внизу (флаг `noform` в 5-м поле метастроки). Факты — `razbor/07-etap5-fakty.md`. Проверка — `checks/check5.js <sait/z> <папка live>` + check4 + check3, все прошли. Проверен reviewer и design-reviewer, ошибки исправлены. Принят владельцем 16.12.
- Следующий шаг: этап 6 — Пациентам (отзывы, вопросы, 3 статьи, 15 заболеваний); последняя ссылка на `../blizko/` — «Отзывы».

## «Пациентам» и схемы операций
- SPEC согласован: `docs/specs/patsientam/SPEC.md` (чат = поиск по готовым ответам + WhatsApp; схемы для лазерной коррекции и катаракты; тексты только с сайта клиники — `docs/specs/patsientam/clinic-content.md`; стиль A «чертёж», образец `sait/blizko/_shemy-varianty.html`).
- План: `docs/plans/patsientam.md`, этап 1 — схемы на страницах услуг, этап 2 — страница `patsientam.html`.
- Этап 1 (схемы) сделан 16.12 в варианте Z: `lazernaya-korrekciya` (новый блок #operaciya, 5 шагов) и `katarakta` (#etapy стал схемой, 8 шагов). Проверка — `docs/specs/zclinic/checks/check6-shemy.js <папка снимков>`. Ждёт «принято». По просьбе владельца 16.12 рисунки заменены на анимированный глаз со «Спокойствия» (`sait/src/index-v2.html`, #eye): капли, вращающийся лазер, пульс ультразвука, раскрытие линзы; подписей на рисунках нет. Каталог всех вариантов и страниц — `vse-stranicy.html`. Финальная проверка check3–6 пройдена; вариант Z выложен на Vercel 16.12: https://prozreniye.vercel.app/sait/z/index.html (повторная выкладка — только по просьбе). Следующий шаг — этап 2, страница «Пациентам».

## Проверка картинок
Playwright лежит в scratchpad прошлой сессии (может пропасть); браузер: `~/Library/Caches/ms-playwright/chromium_headless_shell-1255/.../chrome-headless-shell`. Локальный просмотр: `python3 -m http.server 4500 --bind 127.0.0.1` из корня проекта.
