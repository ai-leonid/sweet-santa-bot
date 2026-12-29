import { getCurrentMockUser } from '../session';
import { addMockExclusion, getMockExclusions, removeMockExclusion } from '../store';

export async function addExclusion(
  initData: string,
  gameId: string,
  whoId: string,
  whomId: string,
  mutual = false,
) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return addMockExclusion(user.id, gameId, whoId, whomId, mutual);
}

export async function removeExclusion(initData: string, exclusionId: string) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return removeMockExclusion(user.id, exclusionId);
}

export async function getExclusions(initData: string, gameId: string, participantId: string) {
  const user = getCurrentMockUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return getMockExclusions(user.id, gameId, participantId);
}
