# Frontend (Next.js App Router)

- Страницы сейчас client-first: `'use client'`, данные через Server Actions и `useTelegram()`. Не переводить экран на Server Components без нужды - initData есть только в Telegram WebApp на клиенте.
- Server Actions вызывать с `webApp.initData`. Не класть bot token на клиент.
- UI: shadcn из `@/components/ui`, `cn()` из `@/lib/utils`, toasts через `sonner`, иконки `lucide-react`.
- Игровые виджеты: `@/components/game/*`. Провайдер Telegram: `@/components/providers/telegram-provider`. Праздничная оболочка: `@/components/providers/holiday-provider`, `@/components/holiday/*`.
- Алиас `@/` -> `src/`.
- Тексты интерфейса на русском.

## Current routes

```text
src/app/page.tsx              # мои игры, создание, автоjoin по startParam
src/app/game/[id]/page.tsx    # лобби, шаринг, жеребьевка, результаты
src/app/layout.tsx            # TelegramProvider, HolidayProvider, Toaster
```

## UI rules

- Лоадер на auth / join / загрузке игры.
- Если TelegramProvider вернул `error`, главная показывает ошибку, без пустого "Игр пока нет".
- Создатель в `DRAFT`: пригласить по `inviteCode`, добавить оффлайн, стоп-лист у участника, начать жеребьевку. Обычный участник кнопку стоп-листа не видит.
- После жеребьевки: свой результат под спойлером. Создатель отдельно открывает результаты оффлайн-игроков. Полную карту UI не показывает.
- Лобби читает `LobbyGame` без `receiverId`. Если `inviteCode` равен `null`, шаринг не строится.
- Повторный вход своим по `startParam` после старта открывает игру, тост: "Открываем игру...".
- Ошибки показывать через `toast.error`, не `alert`, кроме уже существующего confirm перед жеребьевкой.
- Ширина контента как сейчас: `max-w-md`, Mini App на телефоне.
- `html lang="ru"`.
- Тема берется из Telegram `colorScheme` и события `themeChanged`. Без Telegram используется системная `prefers-color-scheme`. Класс `.dark` ставится на `html`, `Toaster` читает ту же схему.
- Режим эффектов: компактный список "Все эффекты", "Меньше эффектов", "Без движения" в шапке, не на всю ширину экрана. До загрузки настроек интерфейс статичный. Выбор хранится в `localStorage` по ключу `sweet-santa:holiday:motion:v1:{user.id}`. Системное сокращение движения и скрытая вкладка дают режим `off`.
- Декор (снег, гирлянда, ветки) не перехватывает нажатия и не показывается на лоадере, join и ошибке входа.
- Статусы на карточках: `DRAFT` - "Собираем компанию", `COMPLETED` - "Жеребьевка прошла".
- Ошибка загрузки списка не показывается как пустой успешный список.

## New screens

Если появится новый крупный экран, держать рядом:
- `page.tsx` - маршрут
- `components/game/` или локальные компоненты страницы - UI
- вызовы - существующие Server Actions, новые actions только если нужна новая серверная операция
