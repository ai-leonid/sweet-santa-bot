'use server'

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';
import { findDrawAssignment } from '@/lib/draw-assignment';
import { canViewParticipantResult } from '@/lib/game-access';
import { resolveParticipantDisplayName } from '@/lib/participant-display';
import { parseId } from '@/lib/validation';

export type DrawResult = {
  success: boolean;
  error?: string;
};

export async function runDraw(initData: string, gameId: string): Promise<DrawResult> {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const actorId = auth.user.id;
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const safeGameId = parsedGameId.value;

  try {
    const game = await prisma.game.findUnique({
      where: { id: safeGameId },
      include: {
        participants: true,
        exclusions: true,
      },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    if (game.creatorId !== actorId) {
      return { success: false, error: 'Only creator can start the draw' };
    }

    if (game.status !== 'DRAFT') {
      return { success: false, error: 'Game is not in DRAFT status' };
    }

    if (game.participants.length < 3) {
      return { success: false, error: 'Need at least 3 participants to play' };
    }

    try {
      await prisma.$transaction(async (tx) => {
        const fresh = await tx.game.findUnique({
          where: { id: safeGameId },
          include: { participants: true, exclusions: true },
        });

        if (!fresh) {
          throw new Error('GAME_NOT_FOUND');
        }
        if (fresh.creatorId !== actorId) {
          throw new Error('NOT_CREATOR');
        }
        if (fresh.status !== 'DRAFT') {
          throw new Error('NOT_DRAFT');
        }
        if (fresh.participants.length < 3) {
          throw new Error('TOO_FEW');
        }

        // считаем раздачу по свежему составу, иначе join во время draw оставит нового игрока без пары
        const assignment = findDrawAssignment(fresh.participants, fresh.exclusions);
        if (!assignment) {
          throw new Error('NO_ASSIGNMENT');
        }

        for (const row of assignment) {
          await tx.participant.update({
            where: { id: row.giverId },
            data: { receiverId: row.receiverId },
          });
        }

        await tx.game.update({
          where: { id: safeGameId },
          data: { status: 'COMPLETED' },
        });
      });

      return { success: true };
    } catch (e) {
      console.error('Transaction failed', e);
      if (e instanceof Error && e.message === 'NO_ASSIGNMENT') {
        return {
          success: false,
          error: 'Could not find a valid assignment matching all exclusions. Try removing some restrictions.',
        };
      }
      if (e instanceof Error && e.message === 'NOT_DRAFT') {
        return { success: false, error: 'Game is not in DRAFT status' };
      }
      return { success: false, error: 'Failed to save results' };
    }
  } catch (error) {
    console.error('Draw error:', error);
    return { success: false, error: 'Failed to run draw' };
  }
}

export type GetResultResponse = {
  success: boolean;
  receiver?: { name: string };
  error?: string;
};

export async function getParticipantResult(
  initData: string,
  gameId: string,
  participantId: string,
): Promise<GetResultResponse> {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) {
    return { success: false, error: 'Unauthorized' };
  }

  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedParticipantId = parseId(participantId);
  if (!parsedParticipantId.ok) {
    return { success: false, error: parsedParticipantId.error };
  }

  try {
    const game = await prisma.game.findUnique({ where: { id: parsedGameId.value } });
    if (!game) return { success: false, error: 'Game not found' };

    if (game.status !== 'COMPLETED') {
      return { success: false, error: 'Game not completed yet' };
    }

    const participant = await prisma.participant.findUnique({
      where: { id: parsedParticipantId.value },
      include: {
        receiver: {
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

    if (!participant) return { success: false, error: 'Participant not found' };

    const allowed = canViewParticipantResult({
      actorUserId: auth.user.id,
      creatorId: game.creatorId,
      participantUserId: participant.userId,
      participantGameId: participant.gameId,
      gameId: parsedGameId.value,
      isOffline: participant.isOffline,
    });

    if (!allowed) {
      return { success: false, error: 'Permission denied' };
    }

    if (!participant.receiver) {
      return { success: false, error: 'No giftee assigned (Error)' };
    }

    return {
      success: true,
      receiver: {
        name: resolveParticipantDisplayName({
          storedName: participant.receiver.name,
          firstName: participant.receiver.user?.firstName,
          lastName: participant.receiver.user?.lastName,
          username: participant.receiver.user?.username,
          telegramId: participant.receiver.user?.telegramId,
          isOffline: participant.receiver.isOffline,
          participantId: participant.receiver.id,
        }),
      },
    };
  } catch (error) {
    console.error('Get result error:', error);
    return { success: false, error: 'Failed to fetch result' };
  }
}
