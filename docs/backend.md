# Backend (Server Actions + Prisma)

- Applies to: `src/app/actions/*`, `src/lib/*`, `prisma/schema.prisma`.
- Server Actions живут в `src/app/actions/` с `'use server'`. Один файл - одна область: `auth`, `game`, `exclusion`, `draw`.
- Из `'use server'` файла наружу отдавать только async functions. Типы не реэкспортировать через `export type { ... }`: Next 16.1 регистрирует такой экспорт как action, и в рантайме будет `ReferenceError`. Типы для клиента брать из `src/lib/*`.
- Клиент передает `initData` первым аргументом. На сервере всегда вызывать `getCurrentUser(initData)` и проверять права. UI-проверки недостаточно.
- Игровые операции вынесены в `src/lib/game-service.ts`, `src/lib/draw-service.ts` и `src/lib/exclusion-service.ts`. Они принимают `userId` / пользователя, а не `initData`. Actions Mini App и команды бота вызывают один и тот же сервис.
- Возвращать `{ success, error?, ...data }`, не бросать пользователю сырые исключения.
- Бизнес-правила игры держать в сервисах / helper-функциях. Не размазывать жеребьевку и стоп-листы по UI.
- Prisma только через singleton из [`src/lib/prisma.ts`](../src/lib/prisma.ts). Сгенерированный клиент: `@/app/generated/prisma/client`. Не править `src/app/generated/`.
- Сохранение результатов жеребьевки - в `prisma.$transaction`.
- Секреты только из env. Не логировать bot token и полный initData.
- Праздничный прогресс: `getHolidayProgress` и `saveHolidayProgress` в `src/app/actions/holiday.ts`. Пользователь берется только из `getCurrentUser(initData)`. Запись на пару userId+season. Клиент не передает userId. Найденные ID фильтруются по известному каталогу, мандарины режутся в 0-10. Повторная запись не суммирует счетчик.

## Auth

- Проверка подписи: [`src/lib/telegram-auth.ts`](../src/lib/telegram-auth.ts).
- Поиск/создание пользователя: [`src/app/actions/auth.ts`](../src/app/actions/auth.ts) и [`src/lib/user-service.ts`](../src/lib/user-service.ts).
- Чат-бот не использует `initData`. После проверки webhook пользователь берется из `message.from` / `callback_query.from` и пишется через `upsertTelegramUser`.
- `ALLOW_DEV_NO_TELEGRAM_AUTH` обходит подпись только при `NODE_ENV === 'development'`. В проде флаг не действует.
- После успешной подписи проверяется свежесть `auth_date` (не старше 86400 секунд). Hash сравнивается через `timingSafeEqual`.

## Chat bot

- Webhook: `POST /api/telegram/webhook`, адаптер grammY `std/http`. `bot.start()` при webhook не вызывать.
- Проверка `TELEGRAM_WEBHOOK_SECRET`. Без секрета маршрут отвечает 503, с неверным заголовком - 401.
- Первая версия обрабатывает только личный чат. Группы игнорируются.
- Сессия диалога хранится в таблице `bot_sessions`, не в памяти процесса.
- Локально: `npm run bot:poll`. На проде при `next start` сервер сам вызывает `setWebhook`, если заданы `TELEGRAM_WEBHOOK_URL` и `TELEGRAM_WEBHOOK_SECRET`. Повторный старт контейнера просто ставит тот же webhook еще раз. Webhook и polling вместе нельзя.
- Исходящие запросы к Bot API идут через `TELEGRAM_HTTP_PROXY`, если переменная задана. Список через запятую, выбирается первый прокси, который отвечает. Пустой список или молчащие прокси дают прямое соединение.
- `/gift` и `/offlinegifts` сначала спрашивают подтверждение, затем шлют имя со спойлером и `protect_content`. Имя подопечного не попадает в `/games` и `/game`.
- `/start` без кода открывает главное меню с кнопками. `/help` печатает полный список команд.
- Лобби в чате дает кнопки следующих шагов по роли и статусу. Команды остаются запасным входом.
- На всех экранах чата, кроме главного меню, внизу кнопки "Назад" и "Домой". Назад ведет на предыдущий раздел, Домой открывает главное меню. Из "Мои игры" Назад тоже возвращает в главное меню.
- Стоп-листы создатель открывает кнопкой в лобби или `/stop`. Добавление, взаимный запрет и удаление идут кнопками. Правила те же, что в Mini App.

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
src/app/actions/game.ts        # тонкая обертка над game-service
src/app/actions/exclusion.ts   # тонкая обертка над exclusion-service
src/app/actions/draw.ts        # тонкая обертка над draw-service
src/app/actions/holiday.ts     # локальный прогресс секретов между устройствами
src/app/api/telegram/webhook/route.ts
src/instrumentation.ts         # production: setWebhook при старте Next.js
src/lib/telegram-auth.ts
src/lib/user-service.ts
src/lib/game-service.ts
src/lib/draw-service.ts
src/lib/exclusion-service.ts
src/lib/bot/                   # grammY bot, команды, сессии, HTTP proxy, auto webhook
src/lib/prisma.ts
src/lib/draw-assignment.ts
src/lib/game-access.ts
src/lib/validation.ts
prisma/schema.prisma
```
