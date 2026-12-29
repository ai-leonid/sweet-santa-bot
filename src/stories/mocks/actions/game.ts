import { getCurrentMockUser } from '../session';
import {
  addMockOfflineParticipant,
  createMockGame,
  getMockGameDetails,
  getMockUserGames,
  removeMockOfflineParticipant,
  setMockGameArchived,
  updateMockGameTitle,
  updateMockParticipantName,
} from '../store';

function requireUser() {
  return getCurrentMockUser();
}

export async function createGame(initData: string, title: string) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return createMockGame(user, title);
}

export async function getUserGames(initData: string) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return getMockUserGames(user.id);
}

export async function joinGame() {
  return { success: false as const, error: 'Storybook join is not used' };
}

export async function getGameDetails(initData: string, gameId: string) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return getMockGameDetails(user.id, gameId);
}

export async function addOfflineParticipant(initData: string, gameId: string, name: string) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return addMockOfflineParticipant(user.id, gameId, name);
}

export async function updateOfflineParticipant(
  initData: string,
  gameId: string,
  participantId: string,
  name: string,
) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return updateMockParticipantName(user.id, gameId, participantId, name);
}

export async function removeOfflineParticipant(
  initData: string,
  gameId: string,
  participantId: string,
) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return removeMockOfflineParticipant(user.id, gameId, participantId);
}

export async function updateGameTitle(initData: string, gameId: string, title: string) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return updateMockGameTitle(user.id, gameId, title);
}

export async function setGameArchived(initData: string, gameId: string, archived: boolean) {
  const user = requireUser();
  if (!initData || !user) return { success: false as const, error: 'Unauthorized' };
  return setMockGameArchived(user.id, gameId, archived);
}
