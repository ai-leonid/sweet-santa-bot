import { parseHolidaySyncPayload } from '@/lib/holiday/progress';
import { getCurrentMockUser } from '../session';
import { getMockHolidayProgress, saveMockHolidayProgress } from '../store';

export async function getHolidayProgress(initData: string, season: string) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  if (!/^\d{4}$/.test(season)) return { success: false as const, error: 'Некорректный сезон' };
  return { success: true as const, progress: getMockHolidayProgress() };
}

export async function saveHolidayProgress(initData: string, season: string, payload: unknown) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  if (!/^\d{4}$/.test(season)) return { success: false as const, error: 'Некорректный сезон' };
  const parsed = parseHolidaySyncPayload(payload);
  if (!parsed) return { success: false as const, error: 'Некорректный прогресс' };
  return { success: true as const, progress: saveMockHolidayProgress(parsed) };
}
