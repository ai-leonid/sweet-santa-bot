# Architecture

## Stack
- **App**: Next.js 16 App Router, React 19, монолит. Node.js 20+
- **Backend**: Server Actions (`src/app/actions`), Prisma 7, PostgreSQL
- **UI**: shadcn/ui (new-york), Tailwind CSS 4, lucide-react, sonner
- **Auth**: Telegram WebApp `initData`, HMAC-проверка на сервере. Личный чат с ботом - пользователь из апдейта после проверки webhook
- **Package manager**: npm

## Layout

```text
src/
├── instrumentation.ts          # production: setWebhook при старте Next.js
├── app/
│   ├── layout.tsx              # root layout + TelegramProvider + HolidayProvider + Toaster
│   ├── page.tsx                # список игр, создание, join по startParam
│   ├── game/[id]/page.tsx      # лобби / результаты игры
│   ├── actions/                # Server Actions: auth, game, exclusion, draw, holiday
│   ├── api/telegram/webhook/   # прием апдейтов бота
│   ├── generated/prisma/       # Prisma client (не править руками)
│   └── globals.css
├── components/
│   ├── ui/                     # shadcn
│   ├── game/                   # лобби, елка, жеребьевка, подарок
│   ├── holiday/                # снег, шапка, настройки, каталог пасхалок
│   └── providers/              # TelegramProvider, HolidayProvider
└── lib/
    ├── prisma.ts
    ├── telegram-auth.ts
    ├── user-service.ts         # upsert по telegramId без initData
    ├── game-service.ts         # игровые операции по userId
    ├── draw-service.ts         # жеребьевка и выдача подарка по userId
    ├── exclusion-service.ts    # стоп-листы по userId
    ├── bot/                    # grammY: команды, сессии, webhook helpers
    ├── holiday/                # календарь, motion, елка, жеребьевка, подарок, секреты, прогресс, звук и награды
    └── utils.ts                # cn()

prisma/
├── schema.prisma
└── migrations/
```

## Domain

- **User** - Telegram-пользователь (`telegramId` уникален). `telegramChatId` - личный чат с ботом, если человек уже писал боту
- **BotSession** - JSON-сессия чат-бота: выбранная игра и шаг диалога
- **Game** - комната жеребьевки: `DRAFT`, после жеребьевки `COMPLETED`. `inviteCode` для deep-link. `archivedAt` ставит создатель после жеребьевки, список у всех участников делится на активные и архив
- **Participant** - участник игры. `userId = null` и `isOffline = true` для оффлайн-игрока. `receiverId` - кому дарит этот участник. `createdAt` - время входа в игру. Unique `(gameId, userId)`
- **Exclusion** - стоп-лист: `who` не дарит `whom`. Unique `(whoId, whomId)`. Меняет только создатель
- **HolidayProgress** - косметический прогресс секретов на пользователя и сезон. Не связан с парами, приглашениями и конкретными играми

Создатель игры автоматически становится участником. Приглашение Mini App: `https://t.me/<bot>?startapp=<inviteCode>`. Telegram передает `start_param` в `initDataUnsafe`. Для чата есть вторая ссылка: `https://t.me/<bot>?start=<inviteCode>`, она открывает личку и сразу входит по коду.

## Game flow

1. Пользователь открывает Mini App, клиент шлет `initData` в `getCurrentUser`. Тот же цикл можно пройти в личном чате кнопками `/start` или командами `/new`, `/join`, `/game`, `/stop`, `/draw`, `/gift`.
2. Создает игру или входит по invite, пока статус `DRAFT`. Уже вступивший участник по той же ссылке открывает игру и после `COMPLETED`. Новый человек после старта не входит.
3. Создатель добавляет оффлайн-игроков и стоп-листы. Стоп-листы можно править в Mini App и в личном чате кнопкой или `/stop`. До жеребьевки он может переименовать или удалить оффлайн-участника. Название игры создатель может изменить в любой момент. Обычный участник стоп-лист не меняет.
4. Создатель запускает `runDraw` при >= 3 участниках после явного подтверждения. Клиентская сцена мешка не вызывает жеребьевку сама. Алгоритм ищет перестановку с учетом стоп-листов, пишет `receiverId` в транзакции, ставит `COMPLETED`. Стоп-лист никогда не нарушается. Один общий круг не обязателен.
5. Онлайн-участник открывает свой подарок отдельным кликом. Создатель может открыть результаты оффлайн-игроков. `getGameDetails` не отдает `receiverId`. `inviteCode` в лобби видит только создатель в `DRAFT`.
6. После `COMPLETED` создатель может отправить игру в архив. У всех участников она уходит из основного списка в блок "Архив". Из архива игру можно открыть и вернуть.

## Env

- `DATABASE_URL` - Postgres
- `TELEGRAM_BOT_TOKEN` / `TELEGRAM_BOT_TOKENS` - проверка initData (несколько токенов через запятую). Для ответов бота берется первый токен
- `TELEGRAM_WEBHOOK_SECRET` - секрет заголовка `X-Telegram-Bot-Api-Secret-Token`
- `TELEGRAM_WEBHOOK_URL` - полный HTTPS URL `.../api/telegram/webhook`. В production Next.js ставит webhook при старте контейнера
- `TELEGRAM_HTTP_PROXY` - необязательный список HTTP-прокси для Bot API через запятую. Берется первый рабочий. Если список пустой или ни один прокси не отвечает, запросы идут напрямую
- `APP_URL` / `NEXT_PUBLIC_APP_URL` - HTTPS Mini App для кнопки "Открыть приложение". Если нет, кнопка ведет на `t.me/<bot>?startapp`
- `ALLOW_DEV_NO_TELEGRAM_AUTH=true` - локальная разработка без валидной подписи Telegram
- `NEXT_PUBLIC_TELEGRAM_BOT_NAME`, `NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME` - сборка invite-ссылки. Для Docker их надо передать на этапе `next build` (build args), иначе в клиент попадет пустое или дефолтное значение.

## Deploy

Dockerfile: `node:20-bookworm`, multi-stage, `prisma generate` + `next build`, runner только с prod-зависимостями и пользователем `nextjs`. Alpine не используем: на Dokploy `apk` падал на TLS к CDN Alpine. На старте `prisma migrate deploy` и `next start` на порту 3000. В production процесс сам вызывает `setWebhook`, если заданы HTTPS `TELEGRAM_WEBHOOK_URL` и `TELEGRAM_WEBHOOK_SECRET`. `DATABASE_URL` и токены бота задавать runtime env. `NEXT_PUBLIC_*` задавать как build args, одного runtime env мало.
