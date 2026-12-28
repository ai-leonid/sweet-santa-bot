# AGENTS.md - Sweet Santa Bot

Entry point for AI coding agents (Cursor, Claude Code, Codex, opencode). Shared across tools so behavior stays consistent.

## Instruction Priority

Follow instructions in this order:

`AGENTS.local.md` -> `AGENTS.md` -> `docs/*.md`

If [`AGENTS.local.md`](./AGENTS.local.md) exists, read it after this file and **prioritize** its instructions over any conflicting rules here (`AGENTS.md`) or in `docs/`.

## Load Relevant Docs

Before making changes, load:

- [`docs/base.md`](./docs/base.md) - always.
- [`docs/architecture.md`](./docs/architecture.md) - for app structure, domain model, and Telegram Mini App flow.
- [`docs/backend.md`](./docs/backend.md) - for Server Actions, Prisma, auth, and game logic.
- [`docs/frontend.md`](./docs/frontend.md) - for Next.js, UI, Telegram WebApp, and server actions from the client.

Human-facing setup stays in [`README.md`](./README.md). Historical notes: [`DOCS.MD`](./DOCS.MD), [`PLAN.md`](./PLAN.md).

## Extra instructions
- always use context7 when I need code generation, setup or configuration steps, or library/API documentation. This means you should automatically use the Context7 MCP tools to resolve library id and get library docs without me having to explicitly ask.

### ТРЕБОВАНИЯ ПО ВЗАИМОДЕЙСТВИЮ С LLM:
- не создавай git-ветки для фичей, они создаются только вручную
- не запускай lint и build без причины. Запускай build, если менялись типы, зависимости, Next.js, Docker или прод-сборка.
- Дизайн и эталонные скрины в масштабе 1. Если в проекте появится TEMP zoom в globals.css - перед сверкой с макетом/скриншотами временно ставь zoom: 1, сверяй 1:1, затем верни исходный zoom. Не сравнивай макеты при включенном масштабе.
- результат выполнения skill superpowers складывай не в docs/superpowers а в specs/superpowers
- скриншоты от puppeteer, которые не надо коммитить складывай в specs/puppeteer
- создай (дополняй предыдущий отчёт, если мы в рамках текущего чата уже работали над этой фичой) файл DONE-*YYYY-MM-DD-HH-MM*-*название действия короткое*.MD (напр. исправили дизайн главной страницы -> DONE-2026-09-17-14-43-edit-homepage-design.md) в папке specs в корне проекта после окончания работы с задачей, распиши что сделано - каждый пункт чтобы контролировать выполнение и общий контекст задачи чтобы потом я мог указать этот файл как контекст в другом чате с llm и сразу продолжить с ней работу на том на чём мы остановились в текущем диалоге пошагово
- в описаниях и комментариях избегай не-ASCII символов. Используй замены: — -> -, «/» -> ", × -> *
- комментарии в коде пиши на русском, при написании пиши в человекоподобном виде, без лишней воды, иногда с маленькой буквы начинать, сокращать слова
