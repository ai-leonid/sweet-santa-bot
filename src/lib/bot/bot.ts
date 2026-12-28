import { Bot, session, type ApiClientOptions } from 'grammy';
import { upsertTelegramUser } from '@/lib/user-service';
import type { BotContext } from '@/lib/bot/context';
import { BOT_COMMANDS } from '@/lib/bot/commands';
import { registerBotHandlers } from '@/lib/bot/handlers';
import { emptyBotSession, prismaSessionStorage } from '@/lib/bot/session';
import { createTelegramApiFetch, type TelegramApiFetch } from '@/lib/bot/telegram-proxy';
import { getTelegramBotToken } from '@/lib/bot/token';

type GrammyFetch = NonNullable<ApiClientOptions['fetch']>;

function asGrammyFetch(telegramFetch: TelegramApiFetch): GrammyFetch {
  // grammY в Node типизирует fetch как node-fetch со статическими полями
  // нам нужна только вызываемая функция, runtime их не читает
  return telegramFetch as unknown as GrammyFetch;
}

const globalForBot = globalThis as unknown as {
  sweetSantaBot?: Bot<BotContext>;
  sweetSantaBotReady?: Promise<void>;
};

function createBot(): Bot<BotContext> {
  const token = getTelegramBotToken();
  if (!token) {
    throw new Error('TELEGRAM_BOT_TOKEN is missing');
  }

  const bot = new Bot<BotContext>(token, {
    client: {
      fetch: asGrammyFetch(createTelegramApiFetch()),
    },
  });

  bot.use(async (ctx, next) => {
    if (ctx.chat && ctx.chat.type !== 'private') {
      if (ctx.callbackQuery) {
        try {
          await ctx.answerCallbackQuery();
        } catch {
          // группам игровой ответ не нужен
        }
      }
      return;
    }
    if (!ctx.from || ctx.from.is_bot) return;

    const chatId = ctx.chat?.id !== undefined ? String(ctx.chat.id) : undefined;
    ctx.dbUser = await upsertTelegramUser({
      telegramId: String(ctx.from.id),
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name,
      telegramChatId: chatId,
    });
    await next();
  });

  bot.use(session({
    initial: emptyBotSession,
    storage: prismaSessionStorage,
    getSessionKey: (ctx) => ctx.from?.id.toString(),
  }));

  registerBotHandlers(bot);

  bot.catch((error) => {
    console.error('Bot error:', error.error);
  });

  return bot;
}

export function getBot(): Bot<BotContext> {
  if (!globalForBot.sweetSantaBot) {
    globalForBot.sweetSantaBot = createBot();
  }
  return globalForBot.sweetSantaBot;
}

export async function ensureBotReady(): Promise<Bot<BotContext>> {
  const bot = getBot();
  if (!globalForBot.sweetSantaBotReady) {
    globalForBot.sweetSantaBotReady = (async () => {
      await bot.init();
      await bot.api.setMyCommands([...BOT_COMMANDS]);
    })();
  }
  await globalForBot.sweetSantaBotReady;
  return bot;
}
