import type { Context, SessionFlavor } from 'grammy';
import type { User } from '@/app/generated/prisma/client';
import type { BotSessionData } from '@/lib/bot/session';

export type BotContext = Context &
  SessionFlavor<BotSessionData> & {
    dbUser: User;
  };
