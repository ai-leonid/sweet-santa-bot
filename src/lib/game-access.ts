export function canViewParticipantResult(input: {
  actorUserId: string;
  creatorId: string;
  participantUserId: string | null;
  participantGameId: string;
  gameId: string;
  isOffline: boolean;
}): boolean {
  if (input.participantGameId !== input.gameId) return false;
  if (input.participantUserId === input.actorUserId) return true;
  if (input.creatorId === input.actorUserId && input.isOffline) return true;
  return false;
}

export type LobbyParticipant = {
  id: string;
  gameId: string;
  userId: string | null;
  name: string;
  handle: string;
  joinedAt: Date | string;
  isOffline: boolean;
};

export type LobbyGame = {
  id: string;
  title: string;
  creatorId: string;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
  createdAt: Date;
  archivedAt: Date | null;
  inviteCode: string | null;
  participants: LobbyParticipant[];
};

export function toLobbyGame(input: {
  game: {
    id: string;
    title: string;
    creatorId: string;
    status: 'DRAFT' | 'STARTED' | 'COMPLETED';
    createdAt: Date;
    inviteCode: string;
    archivedAt: Date | null;
  };
  participants: Array<LobbyParticipant & { receiverId?: string | null }>;
  actorUserId: string;
}): LobbyGame {
  const isCreator = input.game.creatorId === input.actorUserId;
  const canSeeInvite = isCreator && input.game.status === 'DRAFT';

  return {
    id: input.game.id,
    title: input.game.title,
    creatorId: input.game.creatorId,
    status: input.game.status,
    createdAt: input.game.createdAt,
    archivedAt: input.game.archivedAt,
    inviteCode: canSeeInvite ? input.game.inviteCode : null,
    participants: input.participants.map((participant) => ({
      id: participant.id,
      gameId: participant.gameId,
      userId: participant.userId,
      name: participant.name,
      handle: participant.handle,
      joinedAt: participant.joinedAt,
      isOffline: participant.isOffline,
    })),
  };
}

export function resolveJoinAction(input: {
  isExistingParticipant: boolean;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
}): 'return-existing' | 'create' | 'reject-started' {
  if (input.isExistingParticipant) return 'return-existing';
  if (input.status !== 'DRAFT') return 'reject-started';
  return 'create';
}

export function normalizeInviteCode(inviteCode: string): string {
  return inviteCode.trim().toUpperCase();
}

export function canManageExclusions(isCreator: boolean): boolean {
  return isCreator;
}

export function canManageOfflineParticipant(input: {
  isCreator: boolean;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
  isOffline: boolean;
}): boolean {
  return input.isCreator && input.status === 'DRAFT' && input.isOffline;
}

export function canRenameParticipant(input: {
  isCreator: boolean;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
}): boolean {
  return input.isCreator && input.status === 'DRAFT';
}

export function canRenameGame(isCreator: boolean): boolean {
  return isCreator;
}

export function canArchiveGame(input: {
  isCreator: boolean;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
}): boolean {
  return input.isCreator && input.status === 'COMPLETED';
}

export function splitGamesByArchive<T extends { archivedAt: Date | string | null }>(games: T[]): {
  active: T[];
  archived: T[];
} {
  const active: T[] = [];
  const archived: T[] = [];
  for (const game of games) {
    if (game.archivedAt) archived.push(game);
    else active.push(game);
  }
  return { active, archived };
}
