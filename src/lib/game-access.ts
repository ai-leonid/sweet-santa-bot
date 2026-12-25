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
  isOffline: boolean;
};

export type LobbyGame = {
  id: string;
  title: string;
  creatorId: string;
  status: 'DRAFT' | 'STARTED' | 'COMPLETED';
  createdAt: Date;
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
    inviteCode: canSeeInvite ? input.game.inviteCode : null,
    participants: input.participants.map((participant) => ({
      id: participant.id,
      gameId: participant.gameId,
      userId: participant.userId,
      name: participant.name,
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
