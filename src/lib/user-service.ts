import { prisma } from '@/lib/prisma';
import type { User } from '@/app/generated/prisma/client';

export type TelegramProfile = {
  telegramId: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  telegramChatId?: string | null;
};

export async function upsertTelegramUser(profile: TelegramProfile): Promise<User> {
  const telegramId = profile.telegramId;
  const username = profile.username ?? null;
  const firstName = profile.firstName ?? null;
  const lastName = profile.lastName ?? null;

  let user = await prisma.user.findUnique({
    where: { telegramId },
  });

  if (!user) {
    return prisma.user.create({
      data: {
        telegramId,
        username,
        firstName,
        lastName,
        telegramChatId: profile.telegramChatId ?? null,
      },
    });
  }

  // если поле не пришло, не затираем уже сохраненное имя или chatId
  const nextUsername = profile.username === undefined ? user.username : username;
  const nextFirstName = profile.firstName === undefined ? user.firstName : firstName;
  const nextLastName = profile.lastName === undefined ? user.lastName : lastName;
  const nextChatId = profile.telegramChatId ?? user.telegramChatId;
  const isSameProfile =
    user.username === nextUsername &&
    user.firstName === nextFirstName &&
    user.lastName === nextLastName &&
    user.telegramChatId === nextChatId;

  if (isSameProfile) return user;

  return prisma.user.update({
    where: { id: user.id },
    data: {
      username: nextUsername,
      firstName: nextFirstName,
      lastName: nextLastName,
      telegramChatId: nextChatId,
    },
  });
}
