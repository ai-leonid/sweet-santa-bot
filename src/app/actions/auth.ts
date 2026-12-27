'use server'

import { validateTelegramWebAppData } from '@/lib/telegram-auth';
import { upsertTelegramUser } from '@/lib/user-service';
import type { User } from '@/app/generated/prisma/client';

export type AuthResult = {
  success: boolean;
  user?: User;
  error?: string;
};

export async function getCurrentUser(initData: string): Promise<AuthResult> {
  try {
    const validatedData = validateTelegramWebAppData(initData);

    if (!validatedData) {
      return { success: false, error: 'Invalid Telegram data' };
    }

    const { user: telegramUser } = validatedData;
    const user = await upsertTelegramUser({
      telegramId: telegramUser.id.toString(),
      username: telegramUser.username,
      firstName: telegramUser.first_name,
      lastName: telegramUser.last_name,
    });

    return { success: true, user };
  } catch (error) {
    console.error('Auth error:', error);
    return { success: false, error: 'Internal server error' };
  }
}
