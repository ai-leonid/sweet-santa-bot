'use server'

import { getCurrentUser } from './auth';
import {
  addOfflineParticipantForUser,
  createGameForUser,
  getGameDetailsForUser,
  getUserGamesForUser,
  joinGameForUser,
  removeOfflineParticipantForUser,
  setGameArchivedForUser,
  updateGameTitleForUser,
  updateParticipantNameForUser,
  type CreateGameResult,
  type GetGameDetailsResult,
  type GetGamesResult,
  type JoinGameResult,
  type SetGameArchivedResult,
} from '@/lib/game-service';

export type {
  CreateGameResult,
  GetGameDetailsResult,
  GetGamesResult,
  JoinGameResult,
  SetGameArchivedResult,
};

async function requireUser(initData: string) {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) return null;
  return auth.user;
}

export async function createGame(initData: string, title: string): Promise<CreateGameResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return createGameForUser(user, title);
}

export async function getUserGames(initData: string): Promise<GetGamesResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return getUserGamesForUser(user.id);
}

export async function joinGame(initData: string, inviteCode: string): Promise<JoinGameResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return joinGameForUser(user, inviteCode);
}

export async function getGameDetails(initData: string, gameId: string): Promise<GetGameDetailsResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return getGameDetailsForUser(user.id, gameId);
}

export async function addOfflineParticipant(initData: string, gameId: string, name: string) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return addOfflineParticipantForUser(user.id, gameId, name);
}

export async function updateOfflineParticipant(
  initData: string,
  gameId: string,
  participantId: string,
  name: string,
) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return updateParticipantNameForUser(user.id, gameId, participantId, name);
}

export async function removeOfflineParticipant(
  initData: string,
  gameId: string,
  participantId: string,
) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return removeOfflineParticipantForUser(user.id, gameId, participantId);
}

export async function updateGameTitle(
  initData: string,
  gameId: string,
  title: string,
) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return updateGameTitleForUser(user.id, gameId, title);
}

export async function setGameArchived(
  initData: string,
  gameId: string,
  archived: boolean,
): Promise<SetGameArchivedResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return setGameArchivedForUser(user.id, gameId, archived);
}
