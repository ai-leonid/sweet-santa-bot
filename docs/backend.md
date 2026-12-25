# Backend (Server Actions + Prisma)

- Applies to: `src/app/actions/*`, `src/lib/*`, `prisma/schema.prisma`.
- Server Actions живут в `src/app/actions/` с `'use server'`. Один файл - одна область: `auth`, `game`, `exclusion`, `draw`.
- Клиент передает `initData` первым аргументом. На сервере всегда вызывать `getCurrentUser(initData)` и проверять права. UI-проверки недостаточно.
- Возвращать `{ success, error?, ...data }`, не бросать пользователю сырые исключения.
- Бизнес-правила игры держать в actions / рядом лежащих helper-функциях. Не размазывать жеребьевку и стоп-листы по UI.
- Prisma только через singleton из [`src/lib/prisma.ts`](../src/lib/prisma.ts). Сгенерированный клиент: `@/app/generated/prisma/client`. Не править `src/app/generated/`.
- Сохранение результатов жеребьевки - в `prisma.$transaction`.
- Секреты только из env. Не логировать bot token и полный initData.

## Auth

- Проверка подписи: [`src/lib/telegram-auth.ts`](../src/lib/telegram-auth.ts).
- Поиск/создание пользователя: [`src/app/actions/auth.ts`](../src/app/actions/auth.ts).
- `ALLOW_DEV_NO_TELEGRAM_AUTH` только для локальной разработки. В проде выключен.

## Access rules

- Игру видит только участник.
- Добавлять оффлайн-игроков и запускать жеребьевку может только создатель, статус `DRAFT`.
- Стоп-лист: создатель для любого участника, обычный игрок - только для себя. После старта менять нельзя.
- Результат: свой участник, либо создатель для оффлайн-игрока.
- Join только в `DRAFT`. Минимум 3 участника на жеребьевку. Участник не может дарить сам себе.

## Prisma

- Таблицы через `@@map`, модели в PascalCase.
- Связи Game -> Participant / Exclusion с `onDelete: Cascade` где уже так заведено.
- После изменения схемы: миграция + `prisma generate`.

## File map

```text
src/app/actions/auth.ts        # getCurrentUser
src/app/actions/game.ts        # create/join/list/details/offline
src/app/actions/exclusion.ts   # стоп-лист
src/app/actions/draw.ts        # runDraw, getParticipantResult
src/lib/telegram-auth.ts
src/lib/prisma.ts
prisma/schema.prisma
```
