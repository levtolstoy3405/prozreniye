# Состояние работ (обновлено 16.12.2026)

Ветка `blizko-glavnaya` (GitHub levtolstoy3405/prozreniye), последний коммит — см. `git log -1`.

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
