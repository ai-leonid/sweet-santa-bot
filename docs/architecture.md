# Architecture

## Stack
- **App**: Next.js 16 App Router, React 19, монолит. Node.js 20+
- **Backend**: Server Actions (`src/app/actions`), Prisma 7, PostgreSQL
- **UI**: shadcn/ui (new-york), Tailwind CSS 4, lucide-react, sonner
- **Auth**: Telegram WebApp `initData`, HMAC-проверка на сервере
- **Package manager**: npm

## Layout

```text
src/
├── app/
│   ├── layout.tsx              # root layout + TelegramProvider + HolidayProvider + Toaster
│   ├── page.tsx                # список игр, создание, join по startParam
│   ├── game/[id]/page.tsx      # лобби / результаты игры
│   ├── actions/                # Server Actions: auth, game, exclusion, draw, holiday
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
    ├── holiday/                # календарь, motion, елка, жеребьевка, подарок, секреты, прогресс, звук и награды
    └── utils.ts                # cn()

prisma/
├── schema.prisma
└── migrations/
```

## Domain

- **User** - Telegram-пользователь (`telegramId` уникален)
- **Game** - комната жеребьевки: `DRAFT`, после жеребьевки `COMPLETED`. `inviteCode` для deep-link. `archivedAt` ставит создатель после жеребьевки, список у всех участников делится на активные и архив
- **Participant** - участник игры. `userId = null` и `isOffline = true` для оффлайн-игрока. `receiverId` - кому дарит этот участник. `createdAt` - время входа в игру. Unique `(gameId, userId)`
- **Exclusion** - стоп-лист: `who` не дарит `whom`. Unique `(whoId, whomId)`. Меняет только создатель
- **HolidayProgress** - косметический прогресс секретов на пользователя и сезон. Не связан с парами, приглашениями и конкретными играми

Создатель игры автоматически становится участником. Приглашение: `https://t.me/<bot>?startapp=<inviteCode>`. Telegram передает `start_param` в `initDataUnsafe`.

## Game flow

1. Пользователь открывает Mini App, клиент шлет `initData` в `getCurrentUser`.
2. Создает игру или входит по invite, пока статус `DRAFT`. Уже вступивший участник по той же ссылке открывает игру и после `COMPLETED`. Новый человек после старта не входит.
3. Создатель добавляет оффлайн-игроков и стоп-листы. До жеребьевки он может переименовать или удалить оффлайн-участника. Название игры создатель может изменить в любой момент. Обычный участник стоп-лист не меняет.
4. Создатель запускает `runDraw` при >= 3 участниках после явного подтверждения. Клиентская сцена мешка не вызывает жеребьевку сама. Алгоритм ищет перестановку с учетом стоп-листов, пишет `receiverId` в транзакции, ставит `COMPLETED`. Стоп-лист никогда не нарушается. Один общий круг не обязателен.
5. Онлайн-участник открывает свой подарок отдельным кликом. Создатель может открыть результаты оффлайн-игроков. `getGameDetails` не отдает `receiverId`. `inviteCode` в лобби видит только создатель в `DRAFT`.
6. После `COMPLETED` создатель может отправить игру в архив. У всех участников она уходит из основного списка в блок "Архив". Из архива игру можно открыть и вернуть.

## Env

- `DATABASE_URL` - Postgres
- `TELEGRAM_BOT_TOKEN` / `TELEGRAM_BOT_TOKENS` - проверка initData (несколько токенов через запятую)
- `ALLOW_DEV_NO_TELEGRAM_AUTH=true` - локальная разработка без валидной подписи Telegram
- `NEXT_PUBLIC_TELEGRAM_BOT_NAME`, `NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME` - сборка invite-ссылки. Для Docker их надо передать на этапе `next build` (build args), иначе в клиент попадет пустое или дефолтное значение.

## Deploy

Dockerfile: `node:20-bookworm`, multi-stage, `prisma generate` + `next build`, runner только с prod-зависимостями и пользователем `nextjs`. Alpine не используем: на Dokploy `apk` падал на TLS к CDN Alpine. На старте `prisma migrate deploy` и `next start` на порту 3000. `DATABASE_URL` и токены бота задавать runtime env. `NEXT_PUBLIC_*` задавать как build args, одного runtime env мало.
