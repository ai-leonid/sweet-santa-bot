# syntax=docker/dockerfile:1

# bookworm, не slim: в slim нет openssl, Prisma 7 без него плохо детектит libssl
FROM node:20-bookworm AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# полная установка, нужна для prisma generate и next build
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# prisma generate читает DATABASE_URL из prisma.config.ts, живая БД на сборке не нужна
ENV DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/sweet_santa"

# NEXT_PUBLIC_* вшиваются в клиент на next build
ARG NEXT_PUBLIC_TELEGRAM_BOT_NAME=sweet_santa_bot
ARG NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME=
ENV NEXT_PUBLIC_TELEGRAM_BOT_NAME=${NEXT_PUBLIC_TELEGRAM_BOT_NAME}
ENV NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME=${NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME}
ENV NODE_ENV=production

RUN npx prisma generate
RUN npm run build

# только prod-зависимости, без eslint
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --gid 1001 nodejs \
  && useradd --uid 1001 --gid nodejs --no-create-home --shell /usr/sbin/nologin nextjs

COPY --from=prod-deps --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/next.config.ts ./next.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts

USER nextjs
EXPOSE 3000

# DATABASE_URL и токены приходят только из runtime env Dokploy
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && npm run start -- -p 3000"]
