# Backend (Server Actions + Prisma)

- Applies to: `src/app/actions/*`, `src/lib/*`, `prisma/schema.prisma`.
- Server Actions живут в `src/app/actions/` с `'use server'`. Один файл - одна область: `auth`, `game`, `exclusion`, `draw`.
- Клиент передает `initData` первым аргументом. На сервере всегда вызывать `getCurrentUser(initData)` и проверять права. UI-проверки недостаточно.
- Возвращать `{ success, error?, ...data }`, не бросать пользователю сырые исключения.
- Бизнес-правила игры держать в actions / рядом лежащих helper-функциях. Не размазывать жеребьевку и стоп-листы по UI.
- Prisma только через singleton из [`src/lib/prisma.ts`](../src/lib/prisma.ts). Сгенерированный клиент: `@/app/generated/prisma/client`. Не править `src/app/generated/`.
- Сохранение результатов жеребьевки - в `prisma.$transaction`.
- Секреты только из env. Не логировать bot token и полный initData.
- Праздничный прогресс: `getHolidayProgress` и `saveHolidayProgress` в `src/app/actions/holiday.ts`. Пользователь берется только из `getCurrentUser(initData)`. Запись на пару userId+season. Клиент не передает userId. Найденные ID фильтруются по известному каталогу, мандарины режутся в 0-10. Повторная запись не суммирует счетчик.

## Auth

- Проверка подписи: [`src/lib/telegram-auth.ts`](../src/lib/telegram-auth.ts).
- Поиск/создание пользователя: [`src/app/actions/auth.ts`](../src/app/actions/auth.ts).
- `ALLOW_DEV_NO_TELEGRAM_AUTH` обходит подпись только при `NODE_ENV === 'development'`. В проде флаг не действует.
- После успешной подписи проверяется свежесть `auth_date` (не старше 86400 секунд). Hash сравнивается через `timingSafeEqual`.

## Access rules

- Игру видит только участник.
- Добавлять и удалять оффлайн-игроков может только создатель, статус `DRAFT`. Переименовать в `DRAFT` создатель может любого участника. Вместе с оффлайн-участником каскадом удаляются его стоп-листы.
- Название игры меняет только создатель, и до жеребьевки, и после.
- Стоп-лист меняет только создатель. Обычный игрок свой список больше не правит. После старта менять нельзя.
- Результат: свой участник, либо создатель для оффлайн-игрока. `getParticipantResult` сверяет `participant.gameId`.
- Новый участник входит только в `DRAFT`. Уже вступивший по invite открывает игру и после `COMPLETED`. Минимум 3 участника на жеребьевку. Участник не может дарить сам себе.
- Жеребьевка ищет любую валидную перестановку. Стоп-лист никогда не нарушается. Статус после жеребьевки `COMPLETED`.
- Архив ставит только создатель и только для `COMPLETED`. `archivedAt` общий для всех участников. Вернуть из архива тоже может только создатель. Игра в архиве открывается по прямой ссылке.
- `getGameDetails` не отдает `receiverId` никому. `inviteCode` только создателю в `DRAFT`, иначе `null`.
- Входные title, имена и id проверяются через `src/lib/validation.ts`.

## Prisma

- Таблицы через `@@map`, модели в PascalCase.
- Связи Game -> Participant / Exclusion с `onDelete: Cascade` где уже так заведено.
- После изменения схемы: миграция + `prisma generate`.

## File map

```text
src/app/actions/auth.ts        # getCurrentUser
src/app/actions/game.ts        # create/join/list/details/offline/rename/archive
src/app/actions/exclusion.ts   # стоп-лист
src/app/actions/draw.ts        # runDraw, getParticipantResult
src/app/actions/holiday.ts     # локальный прогресс секретов между устройствами
src/lib/telegram-auth.ts
src/lib/prisma.ts
src/lib/draw-assignment.ts
src/lib/game-access.ts
src/lib/validation.ts
prisma/schema.prisma
```
