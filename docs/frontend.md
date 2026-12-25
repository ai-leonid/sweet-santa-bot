# Frontend (Next.js App Router)

- Страницы сейчас client-first: `'use client'`, данные через Server Actions и `useTelegram()`. Не переводить экран на Server Components без нужды - initData есть только в Telegram WebApp на клиенте.
- Server Actions вызывать с `webApp.initData`. Не класть bot token на клиент.
- UI: shadcn из `@/components/ui`, `cn()` из `@/lib/utils`, toasts через `sonner`, иконки `lucide-react`.
- Игровые виджеты: `@/components/game/*`. Провайдер Telegram: `@/components/providers/telegram-provider`.
- Алиас `@/` -> `src/`.
- Тексты интерфейса на русском.

## Current routes

```text
src/app/page.tsx              # мои игры, создание, автоjoin по startParam
src/app/game/[id]/page.tsx    # лобби, шаринг, жеребьевка, результаты
src/app/layout.tsx            # TelegramProvider, Toaster
```

## UI rules

- Лоадер на auth / join / загрузке игры.
- Создатель в `DRAFT`: пригласить, добавить оффлайн, стоп-лист у участника, начать жеребьевку.
- После жеребьевки: свой результат под спойлером. Создатель отдельно открывает результаты оффлайн-игроков.
- Ошибки показывать через `toast.error`, не `alert`, кроме уже существующего confirm перед жеребьевкой.
- Ширина контента как сейчас: `max-w-md`, Mini App на телефоне.

## New screens

Если появится новый крупный экран, держать рядом:
- `page.tsx` - маршрут
- `components/game/` или локальные компоненты страницы - UI
- вызовы - существующие Server Actions, новые actions только если нужна новая серверная операция
