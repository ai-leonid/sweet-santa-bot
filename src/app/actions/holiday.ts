'use server'

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';
import {
  isSecretId,
  mergeHolidayProgress,
  parseHolidaySyncPayload,
  toHolidaySyncPayload,
  emptyProgress,
  type HolidaySyncPayload,
  type SecretId,
} from '@/lib/holiday/progress';

export type HolidayProgressResult = {
  success: boolean;
  progress?: HolidaySyncPayload;
  error?: string;
};

function isSeasonKey(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}$/.test(value);
}

function foundFromDb(values: string[]): SecretId[] {
  const found: SecretId[] = [];
  for (const value of values) {
    if (isSecretId(value) && !found.includes(value)) found.push(value);
  }
  return found;
}

export async function getHolidayProgress(initData: string, season: string): Promise<HolidayProgressResult> {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) {
    return { success: false, error: 'Unauthorized' };
  }
  if (!isSeasonKey(season)) {
    return { success: false, error: 'Некорректный сезон' };
  }

  try {
    const row = await prisma.holidayProgress.findUnique({
      where: { userId_season: { userId: auth.user.id, season } },
    });
    if (!row) {
      return { success: true, progress: toHolidaySyncPayload(emptyProgress()) };
    }
    return {
      success: true,
      progress: {
        found: foundFromDb(row.found),
        mandarins: Math.min(10, Math.max(0, row.mandarins)),
      },
    };
  } catch (error) {
    console.error('Holiday progress read error:', error);
    return { success: false, error: 'Не удалось загрузить прогресс' };
  }
}

export async function saveHolidayProgress(
  initData: string,
  season: string,
  payload: unknown,
): Promise<HolidayProgressResult> {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) {
    return { success: false, error: 'Unauthorized' };
  }
  if (!isSeasonKey(season)) {
    return { success: false, error: 'Некорректный сезон' };
  }

  const parsed = parseHolidaySyncPayload(payload);
  if (!parsed) {
    return { success: false, error: 'Некорректный прогресс' };
  }

  try {
    const current = await prisma.holidayProgress.findUnique({
      where: { userId_season: { userId: auth.user.id, season } },
    });
    const merged = mergeHolidayProgress(
      {
        ...emptyProgress(),
        found: current ? foundFromDb(current.found) : [],
        mandarins: current?.mandarins ?? 0,
      },
      {
        ...emptyProgress(),
        found: parsed.found,
        mandarins: parsed.mandarins,
      },
    );
    const saved = toHolidaySyncPayload(merged);

    await prisma.holidayProgress.upsert({
      where: { userId_season: { userId: auth.user.id, season } },
      create: {
        userId: auth.user.id,
        season,
        found: saved.found,
        mandarins: saved.mandarins,
      },
      update: {
        found: saved.found,
        mandarins: saved.mandarins,
      },
    });

    return { success: true, progress: saved };
  } catch (error) {
    console.error('Holiday progress write error:', error);
    return { success: false, error: 'Не удалось сохранить прогресс' };
  }
}
