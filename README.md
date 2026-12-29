# Sweet Santa Bot — Telegram Mini App

Коротко: Telegram Mini App для проведения игры "Тайный Санта". Пользователи создают игры, приглашают друзей по ссылке, создатель настраивает стоп-листы и запускает жеребьевку. После старта каждый видит своего подопечного под спойлером; оффлайн-игроки доступны создателю игры в отдельном интерфейсе. Свой участник может открыть игру по старой ссылке и после старта. Тот же игровой цикл доступен командами в личном чате с ботом. Mini App остается основным входом. Стоп-листы создатель может править и в чате.

## Технологии
- Next.js (App Router), монолит с Server Actions
- PostgreSQL + Prisma ORM
- UI: shadcn/ui + Tailwind CSS
- Telegram WebApp SDK (@twa-dev/sdk)
- Валидация initData Telegram на сервере
- grammY: webhook и текстовые команды в личном чате

## Как это работает
- Создание игры и приглашение по уникальному invite‑коду.
- Участники: онлайн (Telegram пользователи) и оффлайн (без Telegram).
- Стоп-листы: запрет "КТО не дарит КОМУ", поддержка взаимного исключения. Меняет только создатель. Стоп-лист никогда не нарушается.
- Жеребьевка: поиск любой валидной перестановки с учетом стоп-листов, один общий круг не обязателен. Результат пишется в БД, статус игры меняется на COMPLETED.
- Просмотр результатов: игрок видит только свой результат под спойлером; создатель дополнительно открывает результаты оффлайн-игроков. Полную карту не видит никто.
- Лобби (`getGameDetails`) не отдает `receiverId`. `inviteCode` видит только создатель в `DRAFT`.

Ключевые места в коде:
- Провайдер Telegram: [telegram-provider.tsx](src/components/providers/telegram-provider.tsx)
- Авторизация и создание пользователя: [auth.ts](src/app/actions/auth.ts)
- Валидация initData: [telegram-auth.ts](src/lib/telegram-auth.ts)
- Prisma клиент/подключение: [prisma.ts](src/lib/prisma.ts), схема БД: [schema.prisma](prisma/schema.prisma)

## Быстрый старт (локально)
Требования: Node.js 20+, PostgreSQL, npm.

1. Установка зависимостей
   ```bash
   npm ci
   # или
   npm install
   ```
2. Настройка окружения (.env). Шаблон: [`.env.example`](.env.example)
   ```bash
   # строка подключения к PostgreSQL
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/sweet_santa?schema=public
   # токен(ы) бота для проверки initData (можно через запятую)
   TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
   TELEGRAM_BOT_TOKENS=123456:ABC-DEF...,654321:XYZ-...
   # режим разработки без Telegram (опционально)
   ALLOW_DEV_NO_TELEGRAM_AUTH=true
   # секрет webhook, нужен только для прод-приема апдейтов
   TELEGRAM_WEBHOOK_SECRET=replace-me
   TELEGRAM_WEBHOOK_URL=https://example.com/api/telegram/webhook
   # необязательные HTTP-прокси для Bot API, через запятую
   # TELEGRAM_HTTP_PROXY=http://127.0.0.1:8080,http://user:pass@10.0.0.2:3128
   ```
3. Генерация клиента Prisma и миграции
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```
4. Запуск dev‑сервера
   ```bash
   npm run dev
   ```
   Открыть http://localhost:3000

## Основные команды
- Запуск в разработке: `npm run dev`
- Локальный Storybook без Telegram: `npm run storybook`, открыть `http://localhost:6006`
- Сборка: `npm run build`
- Продакшн‑старт: `npm run start`
- Линт: `npm run lint`
- Тесты: `npm test`
- Локальный бот через long polling: `npm run bot:poll`
- Выставить webhook вручную: `npm run bot:webhook`. На проде это делает сам `next start`

## Docker
В репозитории есть Dockerfile. Сборка и запуск:
```bash
docker build -t sweet-santa \
  --build-arg NEXT_PUBLIC_TELEGRAM_BOT_NAME=sweet_santa_bot \
  .
docker run --rm -p 3000:3000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/db?schema=public" \
  -e TELEGRAM_BOT_TOKEN=123456:ABC-DEF... \
  -e TELEGRAM_WEBHOOK_SECRET=replace-me \
  -e TELEGRAM_WEBHOOK_URL=https://example.com/api/telegram/webhook \
  -e NEXT_PUBLIC_TELEGRAM_BOT_NAME=sweet_santa_bot \
  sweet-santa
```
Контейнер на старте применяет миграции (`prisma migrate deploy`) и запускает сервер на порту 3000. `NEXT_PUBLIC_*` нужно передать на `docker build`, иначе Next.js вшьет дефолт на этапе сборки.

## Настройка Telegram Mini App
- Создать/настроить бота в BotFather.
- Установить Menu Button → Web App, указать URL деплоя.
- Для инвайтов используется `start_param` в `initDataUnsafe` (deeplink `tg://resolve...startapp=...`).
- Чат-бот: `POST /api/telegram/webhook` и `setWebhook` с `secret_token`. На проде контейнер ставит webhook сам при старте, если заданы `TELEGRAM_WEBHOOK_URL` и `TELEGRAM_WEBHOOK_SECRET`. Локально webhook не нужен, достаточно `npm run bot:poll`.
- Если задан `TELEGRAM_HTTP_PROXY`, бот ходит в Bot API через первый рабочий прокси из списка. Пустой или недоступный список оставляет прямое соединение.
- Команды: `/start`, `/help`, `/games`, `/join`, `/game`, `/gift`, `/new`, `/invite`, `/title`, `/offline`, `/rename`, `/kickoffline`, `/stop`, `/draw`, `/offlinegifts`, `/archive`, `/unarchive`, `/cancel`.
- `/start` без кода показывает кнопки: создать игру, войти по коду, мои игры, открыть приложение. Полный список команд остается в `/help`.
- Код из 8 символов можно прислать без `/join`, если бот не ждет другой ввод.
- В лобби создатель до жеребьевки видит кнопки пригласить, добавить оффлайн, стоп-листы и провести жеребьевку. После жеребьевки участник открывает подарок кнопкой. Команды продолжают работать.
- Стоп-листы создатель открывает кнопкой в лобби или командой `/stop`. Дальше выбор участника, добавление, взаимный запрет и удаление идут кнопками.
- Ссылка в чат: `https://t.me/<bot>?start=<inviteCode>`. Старая ссылка Mini App `?startapp=` продолжает работать.

## Структура проекта
- `src/app` — маршруты и Server Actions (Next.js App Router)
- `src/components` — UI‑компоненты (shadcn/ui)
- `prisma/schema.prisma` — схема БД и миграции
- `src/lib` — утилиты, игровые сервисы и чат-бот
- `src/app/api/telegram/webhook` — прием апдейтов Telegram

## Документация для агентов

- [`AGENTS.md`](AGENTS.md) - входная точка для AI-агентов
- [`docs/base.md`](docs/base.md) - общие требования к коду
- [`docs/architecture.md`](docs/architecture.md) - стек, домен, флоу игры
- [`docs/backend.md`](docs/backend.md) - Server Actions, Prisma, auth
- [`docs/frontend.md`](docs/frontend.md) - Next.js / UI
- [`docs/codereview.md`](docs/codereview.md) - правила ревью
- [`STYLEGUIDE.md`](STYLEGUIDE.md) - нейминг и стиль

Отчеты по задачам: `specs/DONE-*.md`. Планы и спеки superpowers: `specs/superpowers/`. Скриншоты puppeteer: `specs/puppeteer/`.

Исторический контекст продукта: [DOCS.MD](DOCS.MD), план первой реализации: [PLAN.md](PLAN.md).
