# Οδύσσεια A2 — греческий до A2 + культура Кипра

Игровое приложение для подготовки к экзамену по греческому (A2) и экзамену по культуре Кипра.
Работает как Telegram Mini App, в обычном браузере и как артефакт claude.ai.

## Что внутри

| Путь | Что это |
|---|---|
| `index.html`, `config.js` | Готовое приложение для GitHub Pages / Telegram |
| `src/topics.js` | Уроки и банки вопросов (сюда добавляются новые уроки) |
| `src/ach.js` | Древо навыков |
| `src/app.js`, `src/shell.html`, `src/extra.css` | Код и дизайн |
| `build.py` | Сборка: `python3 build.py` → `index.html` и `dist/artifact.html` |
| `worker/` | Прокси для ИИ (Cloudflare Worker): письмо, диалоги, «Оракул» |

Прогресс в Telegram хранится в облаке Telegram (CloudStorage) и привязан к вашему аккаунту.
Перенос между claude.ai и Telegram: вкладка «Кодекс» → «Перенос прогресса».

## Шаг 1. GitHub Pages

1. Settings → Pages → Source: **Deploy from a branch**, ветка `main`, папка `/ (root)`.
2. Через минуту приложение будет по адресу `https://<логин>.github.io/<репозиторий>/`.

## Шаг 2. Бот в Telegram

1. Напишите [@BotFather](https://t.me/BotFather) → `/newbot` → придумайте имя. Сохраните **токен бота**.
2. `/mybots` → ваш бот → **Bot Settings → Menu Button** → вставьте адрес из шага 1.
   (Или `/newapp`, чтобы получить ссылку вида `t.me/<бот>/<app>`.)
3. Откройте бота и нажмите кнопку меню — приложение запустится.

Тесты, аудирование, чтение, древо, ачивки и экзамены работают уже на этом шаге.

## Шаг 3. ИИ (письмо, диалоги, «Оракул»)

Нужен ключ Anthropic API ([platform.claude.com](https://platform.claude.com)) и бесплатный аккаунт Cloudflare.

```bash
cd worker
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY
npx wrangler secret put BOT_TOKEN
npx wrangler deploy
```

1. `wrangler deploy` выведет адрес вида `https://greek-ai.<аккаунт>.workers.dev` — впишите его в `config.js` (`aiUrl`).
2. Откройте приложение в Telegram и запустите «Письмо»: ошибка покажет ваш Telegram ID.
   Впишите его в `worker/wrangler.toml` → `ALLOWED_USER_IDS` и снова выполните `npx wrangler deploy`.

Прокси проверяет подпись Telegram, поэтому чужие люди не смогут тратить ваш ключ.
Модель по умолчанию — `claude-opus-5-5` с `EFFORT = "low"`. Дешевле — `claude-sonnet-5-5` или `claude-haiku-5-5` в `wrangler.toml`.

## Обновление уроков

Новые уроки добавляются в `src/topics.js` (массивы `LESSONS` и `TOPICS`) и `src/ach.js`, затем `python3 build.py`.
Существующие `id` тем и порядок вопросов не меняйте — на них ссылается история ответов; новые вопросы добавляйте в конец.

## Напоминания в Telegram

Бот пишет в выбранный час, если сегодня ещё не было тренировки, и в 23:00, если серия под угрозой.
Время выбирается в окне «Ударный режим» (кнопка «Проверить» присылает тестовое сообщение).

Настройка в Cloudflare (один раз):
1. **Storage & Databases → KV → Create** — namespace `greek-remind`.
2. Воркер → **Settings → Bindings → Add → KV namespace**: имя переменной `REMIND`, namespace `greek-remind`.
3. Воркер → **Settings → Triggers → Cron Triggers → Add**: `0 * * * *` (раз в час).
4. Воркер → **Edit code** → вставить `worker/worker.js` → **Deploy**.

## Лига друзей

Недельный рейтинг по очкам (10 за верный ответ + 15 за тренировку, обнуляется в понедельник).
Создать лигу и позвать друга — в «Кампании» или в окне «Ударный режим». Друг вступает по ссылке-приглашению или по коду.
Бот пишет, если тебя обогнали (не чаще 2 раз в день), и присылает итоги недели в понедельник в 10:00.
Лига и напоминания работают для любого пользователя бота, ИИ — только для `ALLOWED_USER_IDS`.
Нужна та же KV-привязка `REMIND` и Cron Trigger, что и для напоминаний.
