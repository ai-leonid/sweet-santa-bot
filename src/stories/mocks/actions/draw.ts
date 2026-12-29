import { getCurrentMockUser } from '../session';
import { getMockParticipantResult, runMockDraw } from '../store';

export async function runDraw(initData: string, gameId: string) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return runMockDraw(user.id, gameId);
}

export async function getParticipantResult(initData: string, gameId: string, participantId: string) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return getMockParticipantResult(user.id, gameId, participantId);
}
