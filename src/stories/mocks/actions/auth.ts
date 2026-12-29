import { getCurrentMockUser } from '../session';

export async function getCurrentUser(initData: string) {
  if (!initData) return { success: false as const, error: 'Invalid Telegram data' };
  const user = getCurrentMockUser();
  if (!user) return { success: false as const, error: 'Invalid Telegram data' };
  return { success: true as const, user };
}
