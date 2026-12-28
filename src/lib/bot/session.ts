import type { StorageAdapter } from 'grammy';
import type { BotNavScreen } from '@/lib/bot/nav';
import { prisma } from '@/lib/prisma';

export type BotPending =
  | { type: 'create_title' }
  | { type: 'join_code' }
  | { type: 'offline_name' }
  | { type: 'game_title' }
  | { type: 'rename_pick' }
  | { type: 'rename_name'; participantId: string }
  | { type: 'kick_pick' }
  | { type: 'confirm_draw' }
  | { type: 'confirm_gift' }
  | { type: 'confirm_archive'; archived: boolean }
  | { type: 'confirm_kick'; participantId: string }
  | { type: 'confirm_offline_gift'; participantId: string }
  | { type: 'stop_who' }
  | { type: 'stop_menu'; whoId: string }
  | { type: 'stop_add'; whoId: string }
  | { type: 'stop_remove'; whoId: string }
  | { type: 'confirm_stop_mutual'; whoId: string; whomId: string };

export type BotSessionData = {
  currentGameId?: string;
  listedGameIds?: string[];
  listedParticipantIds?: string[];
  listedExclusionIds?: string[];
  pending?: BotPending;
  navScreen?: BotNavScreen;
  navWhoId?: string;
};

export function emptyBotSession(): BotSessionData {
  return {};
}

export const prismaSessionStorage: StorageAdapter<BotSessionData> = {
  async read(key) {
    const row = await prisma.botSession.findUnique({ where: { key } });
    if (!row) return undefined;
    try {
      return JSON.parse(row.value) as BotSessionData;
    } catch {
      return emptyBotSession();
    }
  },
  async write(key, value) {
    const payload = JSON.stringify(value);
    await prisma.botSession.upsert({
      where: { key },
      create: { key, value: payload },
      update: { value: payload },
    });
  },
  async delete(key) {
    await prisma.botSession.deleteMany({ where: { key } });
  },
};
