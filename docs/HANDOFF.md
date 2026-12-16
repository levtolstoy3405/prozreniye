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
- Следующий шаг: этап 2 — «Лазерная коррекция» и «Катаракта» по шаблону HD-липо (`razbor/03-vnutrennie.md`).

## «Пациентам» и схемы операций
- SPEC согласован: `docs/specs/patsientam/SPEC.md` (чат = поиск по готовым ответам + WhatsApp; схемы для лазерной коррекции и катаракты; тексты только с сайта клиники — `docs/specs/patsientam/clinic-content.md`; стиль A «чертёж», образец `sait/blizko/_shemy-varianty.html`).
- План: `docs/plans/patsientam.md`, этап 1 — схемы на страницах услуг, этап 2 — страница `patsientam.html`.
- **Следующий шаг:** этап 1 — блок «Как проходит операция» со схемой в стиле A на `lazernaya-korrekciya` и `katarakta` (рисунок закреплён, шаги меняются при прокрутке; телефон и reduced-motion — списком).

## Проверка картинок
Playwright лежит в scratchpad прошлой сессии (может пропасть); браузер: `~/Library/Caches/ms-playwright/chromium_headless_shell-1255/.../chrome-headless-shell`. Локальный просмотр: `python3 -m http.server 4500 --bind 127.0.0.1` из корня проекта.
