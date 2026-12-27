import { randomBytes } from 'crypto';
import { prisma } from '@/lib/prisma';
import type { Game, User } from '@/app/generated/prisma/client';
import {
  canArchiveGame,
  canManageOfflineParticipant,
  canRenameGame,
  canRenameParticipant,
  resolveJoinAction,
  toLobbyGame,
  type LobbyGame,
  type LobbyParticipant,
} from '@/lib/game-access';
import {
  telegramFullName,
  toLobbyParticipantView,
} from '@/lib/participant-display';
import { parseId, parseInviteCode, parseOfflineName, parseTitle } from '@/lib/validation';

export type ActorUser = Pick<User, 'id' | 'telegramId' | 'username' | 'firstName' | 'lastName'>;

export type CreateGameResult = {
  success: boolean;
  game?: Game;
  error?: string;
};

export type GetGamesResult = {
  success: boolean;
  games?: (Game & { _count: { participants: number } })[];
  error?: string;
};

export type JoinGameResult = {
  success: boolean;
  game?: Game;
  participant?: LobbyParticipant;
  error?: string;
};

export type GetGameDetailsResult = {
  success: boolean;
  game?: LobbyGame;
  error?: string;
  isCreator?: boolean;
};

export type SetGameArchivedResult = {
  success: boolean;
  archivedAt?: Date | null;
  error?: string;
};

function generateInviteCode(): string {
  return randomBytes(4).toString('hex').toUpperCase();
}

function actorDisplayName(user: ActorUser, fallback: string): string {
  return telegramFullName(user.firstName, user.lastName) || user.username || fallback;
}

function toJoinParticipant(
  participant: {
    id: string;
    gameId: string;
    userId: string | null;
    name: string;
    isOffline: boolean;
    createdAt: Date;
  },
  user?: {
    firstName: string | null;
    lastName: string | null;
    username: string | null;
    telegramId: string;
  } | null,
): LobbyParticipant {
  return toLobbyParticipantView({ ...participant, user });
}

function toJoinGame(game: Game & { participants?: unknown }): Game {
  const { participants: _participants, ...publicGame } = game;
  return publicGame;
}

export async function createGameForUser(user: ActorUser, title: string): Promise<CreateGameResult> {
  const parsedTitle = parseTitle(title);
  if (!parsedTitle.ok) {
    return { success: false, error: parsedTitle.error };
  }

  try {
    const inviteCode = generateInviteCode();
    const game = await prisma.game.create({
      data: {
        title: parsedTitle.value,
        creatorId: user.id,
        inviteCode,
        status: 'DRAFT',
        participants: {
          create: {
            userId: user.id,
            name: actorDisplayName(user, 'Anonymous'),
            isOffline: false,
          },
        },
      },
    });

    return { success: true, game };
  } catch (error) {
    console.error('Create game error:', error);
    return { success: false, error: 'Failed to create game' };
  }
}

export async function getUserGamesForUser(userId: string): Promise<GetGamesResult> {
  try {
    const games = await prisma.game.findMany({
      where: {
        participants: {
          some: {
            userId,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        _count: {
          select: { participants: true },
        },
      },
    });

    return { success: true, games };
  } catch (error) {
    console.error('Get games error:', error);
    return { success: false, error: 'Failed to fetch games' };
  }
}

export async function joinGameForUser(user: ActorUser, inviteCode: string): Promise<JoinGameResult> {
  const actorId = user.id;
  const actorName = actorDisplayName(user, 'Player');
  const parsedCode = parseInviteCode(inviteCode);
  if (!parsedCode.ok) {
    return { success: false, error: parsedCode.error };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { inviteCode: parsedCode.value },
      include: { participants: true },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    const existingParticipant = game.participants.find((p) => p.userId === actorId);
    const action = resolveJoinAction({
      isExistingParticipant: Boolean(existingParticipant),
      status: game.status,
    });

    if (action === 'return-existing' && existingParticipant) {
      return {
        success: true,
        game: toJoinGame(game),
        participant: toJoinParticipant(existingParticipant, user),
      };
    }

    if (action === 'reject-started') {
      return { success: false, error: 'Game already started or completed' };
    }

    try {
      const participant = await prisma.$transaction(async (tx) => {
        const fresh = await tx.game.findUnique({
          where: { id: game.id },
          include: { participants: true },
        });
        if (!fresh || fresh.status !== 'DRAFT') {
          throw new Error('NOT_DRAFT');
        }

        const already = fresh.participants.find((p) => p.userId === actorId);
        if (already) return already;

        return tx.participant.create({
          data: {
            gameId: fresh.id,
            userId: actorId,
            name: actorName,
            isOffline: false,
          },
        });
      });

      return {
        success: true,
        game: toJoinGame(game),
        participant: toJoinParticipant(participant, user),
      };
    } catch (error) {
      if (error instanceof Error && error.message === 'NOT_DRAFT') {
        return { success: false, error: 'Game already started or completed' };
      }

      const isUniqueConflict =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002';

      if (!isUniqueConflict) {
        throw error;
      }

      const raced = await prisma.participant.findFirst({
        where: { gameId: game.id, userId: actorId },
      });
      if (!raced) {
        return { success: false, error: 'Failed to join game' };
      }
      return {
        success: true,
        game: toJoinGame(game),
        participant: toJoinParticipant(raced),
      };
    }
  } catch (error) {
    console.error('Join game error:', error);
    return { success: false, error: 'Failed to join game' };
  }
}

export async function getGameDetailsForUser(
  userId: string,
  gameId: string,
): Promise<GetGameDetailsResult> {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsedGameId.value },
      include: {
        participants: {
          orderBy: { name: 'asc' },
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                username: true,
                telegramId: true,
              },
            },
          },
        },
      },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    const isParticipant = game.participants.some((p) => p.userId === userId);
    if (!isParticipant) {
      return { success: false, error: 'You are not a participant of this game' };
    }

    return {
      success: true,
      game: toLobbyGame({
        game,
        participants: game.participants.map((participant) => toLobbyParticipantView(participant)),
        actorUserId: userId,
      }),
      isCreator: game.creatorId === userId,
    };
  } catch (error) {
    console.error('Get game details error:', error);
    return { success: false, error: 'Failed to fetch game details' };
  }
}

export async function addOfflineParticipantForUser(
  userId: string,
  gameId: string,
  name: string,
) {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedName = parseOfflineName(name);
  if (!parsedName.ok) {
    return { success: false, error: parsedName.error };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsedGameId.value },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    if (game.creatorId !== userId) {
      return { success: false, error: 'Only creator can add offline participants' };
    }

    if (game.status !== 'DRAFT') {
      return { success: false, error: 'Game already started' };
    }

    const participant = await prisma.participant.create({
      data: {
        gameId: parsedGameId.value,
        name: parsedName.value,
        isOffline: true,
      },
    });

    return { success: true, participant };
  } catch (error) {
    console.error('Add offline participant error:', error);
    return { success: false, error: 'Failed to add participant' };
  }
}

export async function updateParticipantNameForUser(
  userId: string,
  gameId: string,
  participantId: string,
  name: string,
) {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedParticipantId = parseId(participantId);
  if (!parsedParticipantId.ok) {
    return { success: false, error: parsedParticipantId.error };
  }
  const parsedName = parseOfflineName(name);
  if (!parsedName.ok) {
    return { success: false, error: parsedName.error };
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const game = await tx.game.findUnique({
        where: { id: parsedGameId.value },
      });
      if (!game) return { ok: false as const, error: 'Game not found' };

      const participant = await tx.participant.findUnique({
        where: { id: parsedParticipantId.value },
      });
      if (!participant || participant.gameId !== game.id) {
        return { ok: false as const, error: 'Participant not found' };
      }

      if (!canRenameParticipant({
        isCreator: game.creatorId === userId,
        status: game.status,
      })) {
        return { ok: false as const, error: 'Нельзя изменить этого участника' };
      }

      await tx.participant.update({
        where: { id: participant.id },
        data: { name: parsedName.value },
      });
      return { ok: true as const };
    });

    if (!updated.ok) {
      return { success: false, error: updated.error };
    }
    return { success: true };
  } catch (error) {
    console.error('Update offline participant error:', error);
    return { success: false, error: 'Failed to update participant' };
  }
}

export async function removeOfflineParticipantForUser(
  userId: string,
  gameId: string,
  participantId: string,
) {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedParticipantId = parseId(participantId);
  if (!parsedParticipantId.ok) {
    return { success: false, error: parsedParticipantId.error };
  }

  try {
    const removed = await prisma.$transaction(async (tx) => {
      const game = await tx.game.findUnique({
        where: { id: parsedGameId.value },
      });
      if (!game) return { ok: false as const, error: 'Game not found' };

      const participant = await tx.participant.findUnique({
        where: { id: parsedParticipantId.value },
      });
      if (!participant || participant.gameId !== game.id) {
        return { ok: false as const, error: 'Participant not found' };
      }

      if (!canManageOfflineParticipant({
        isCreator: game.creatorId === userId,
        status: game.status,
        isOffline: participant.isOffline,
      })) {
        return { ok: false as const, error: 'Нельзя удалить этого участника' };
      }

      // стоп-листы уходят каскадом вместе с участником
      await tx.participant.delete({
        where: { id: participant.id },
      });
      return { ok: true as const };
    });

    if (!removed.ok) {
      return { success: false, error: removed.error };
    }
    return { success: true };
  } catch (error) {
    console.error('Remove offline participant error:', error);
    return { success: false, error: 'Failed to remove participant' };
  }
}

export async function updateGameTitleForUser(
  userId: string,
  gameId: string,
  title: string,
) {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedTitle = parseTitle(title);
  if (!parsedTitle.ok) {
    return { success: false, error: parsedTitle.error };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsedGameId.value },
    });
    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    if (!canRenameGame(game.creatorId === userId)) {
      return { success: false, error: 'Только создатель может менять название' };
    }

    await prisma.game.update({
      where: { id: game.id },
      data: { title: parsedTitle.value },
    });

    return { success: true };
  } catch (error) {
    console.error('Update game title error:', error);
    return { success: false, error: 'Failed to update game title' };
  }
}

export async function setGameArchivedForUser(
  userId: string,
  gameId: string,
  archived: boolean,
): Promise<SetGameArchivedResult> {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsedGameId.value },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    const isCreator = game.creatorId === userId;
    if (!canArchiveGame({ isCreator, status: game.status })) {
      return {
        success: false,
        error: isCreator ? 'Archive only after the draw' : 'Only creator can archive the game',
      };
    }

    // повторный архив не двигает дату, чтобы список не прыгал
    const archivedAt = archived ? (game.archivedAt ?? new Date()) : null;
    const updated = await prisma.game.update({
      where: { id: game.id },
      data: { archivedAt },
    });

    return { success: true, archivedAt: updated.archivedAt };
  } catch (error) {
    console.error('Set game archived error:', error);
    return { success: false, error: 'Failed to update archive' };
  }
}

export async function getActorParticipant(userId: string, gameId: string) {
  return prisma.participant.findFirst({
    where: { gameId, userId },
  });
}
