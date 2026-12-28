import { prisma } from '@/lib/prisma';
import type { Exclusion } from '@/app/generated/prisma/client';
import { canManageExclusions } from '@/lib/game-access';
import {
  participantCaption,
  participantHandle,
  resolveParticipantDisplayName,
} from '@/lib/participant-display';
import { parseId } from '@/lib/validation';

export type AddExclusionResult = {
  success: boolean;
  exclusion?: Exclusion;
  mutualExclusion?: Exclusion;
  error?: string;
};

export type RemoveExclusionResult = {
  success: boolean;
  error?: string;
};

export type ExclusionListItem = Exclusion & {
  whom: { name: string };
};

export type GetExclusionsResult = {
  success: boolean;
  exclusions?: ExclusionListItem[];
  error?: string;
};

export async function addExclusionForUser(
  userId: string,
  gameId: string,
  whoId: string,
  whomId: string,
  mutual = false,
): Promise<AddExclusionResult> {
  const parsedGameId = parseId(gameId);
  if (!parsedGameId.ok) {
    return { success: false, error: parsedGameId.error };
  }
  const parsedWhoId = parseId(whoId);
  if (!parsedWhoId.ok) {
    return { success: false, error: parsedWhoId.error };
  }
  const parsedWhomId = parseId(whomId);
  if (!parsedWhomId.ok) {
    return { success: false, error: parsedWhomId.error };
  }

  if (parsedWhoId.value === parsedWhomId.value) {
    return { success: false, error: 'Cannot exclude yourself' };
  }

  try {
    const game = await prisma.game.findUnique({
      where: { id: parsedGameId.value },
      include: { participants: true },
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    if (game.status !== 'DRAFT') {
      return { success: false, error: 'Game already started' };
    }

    const who = game.participants.find((participant) => participant.id === parsedWhoId.value);
    const whom = game.participants.find((participant) => participant.id === parsedWhomId.value);

    if (!who || !whom) {
      return { success: false, error: 'Participants not found in this game' };
    }

    const isCreator = game.creatorId === userId;
    if (!canManageExclusions(isCreator)) {
      return { success: false, error: 'Permission denied' };
    }

    const existing = await prisma.exclusion.findFirst({
      where: {
        gameId: parsedGameId.value,
        whoId: parsedWhoId.value,
        whomId: parsedWhomId.value,
      },
    });

    if (existing) {
      return { success: false, error: 'Exclusion already exists' };
    }

    const exclusion = await prisma.exclusion.create({
      data: {
        gameId: parsedGameId.value,
        whoId: parsedWhoId.value,
        whomId: parsedWhomId.value,
      },
    });

    let mutualExclusion: Exclusion | undefined;

    if (mutual) {
      const reverseExisting = await prisma.exclusion.findFirst({
        where: {
          gameId: parsedGameId.value,
          whoId: parsedWhomId.value,
          whomId: parsedWhoId.value,
        },
      });

      if (!reverseExisting) {
        mutualExclusion = await prisma.exclusion.create({
          data: {
            gameId: parsedGameId.value,
            whoId: parsedWhomId.value,
            whomId: parsedWhoId.value,
          },
        });
      }
    }

    return { success: true, exclusion, mutualExclusion };
  } catch (error) {
    console.error('Add exclusion error:', error);
    return { success: false, error: 'Failed to add exclusion' };
  }
}

export async function removeExclusionForUser(
  userId: string,
  exclusionId: string,
): Promise<RemoveExclusionResult> {
  const parsedExclusionId = parseId(exclusionId);
  if (!parsedExclusionId.ok) {
    return { success: false, error: parsedExclusionId.error };
  }

  try {
    const exclusion = await prisma.exclusion.findUnique({
      where: { id: parsedExclusionId.value },
      include: { game: true },
    });

    if (!exclusion) {
      return { success: false, error: 'Exclusion not found' };
    }

    if (exclusion.game.status !== 'DRAFT') {
      return { success: false, error: 'Game already started' };
    }

    const isCreator = exclusion.game.creatorId === userId;
    if (!canManageExclusions(isCreator)) {
      return { success: false, error: 'Permission denied' };
    }

    await prisma.exclusion.delete({
      where: { id: parsedExclusionId.value },
    });

    return { success: true };
  } catch (error) {
    console.error('Remove exclusion error:', error);
    return { success: false, error: 'Failed to remove exclusion' };
  }
}

export async function getExclusionsForUser(
  userId: string,
  gameId: string,
  participantId: string,
): Promise<GetExclusionsResult> {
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

    const participant = await prisma.participant.findUnique({
      where: { id: parsedParticipantId.value },
    });
    if (!participant) return { success: false, error: 'Participant not found' };

    if (participant.gameId !== parsedGameId.value) {
      return { success: false, error: 'Participant not found' };
    }
    const isCreator = game.creatorId === userId;
    if (!canManageExclusions(isCreator)) {
      return { success: false, error: 'Permission denied' };
    }

    const exclusions = await prisma.exclusion.findMany({
      where: {
        gameId: parsedGameId.value,
        whoId: parsedParticipantId.value,
      },
      include: {
        whom: {
          select: {
            id: true,
            name: true,
            isOffline: true,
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

    return {
      success: true,
      exclusions: exclusions.map((exclusion) => ({
        ...exclusion,
        whom: {
          name: participantCaption(
            resolveParticipantDisplayName({
              storedName: exclusion.whom.name,
              firstName: exclusion.whom.user?.firstName,
              lastName: exclusion.whom.user?.lastName,
              username: exclusion.whom.user?.username,
              telegramId: exclusion.whom.user?.telegramId,
              isOffline: exclusion.whom.isOffline,
              participantId: exclusion.whom.id,
            }),
            participantHandle({
              username: exclusion.whom.user?.username,
              telegramId: exclusion.whom.user?.telegramId,
              participantId: exclusion.whom.id,
              isOffline: exclusion.whom.isOffline,
            }),
          ),
        },
      })),
    };
  } catch (error) {
    console.error('Get exclusions error:', error);
    return { success: false, error: 'Failed to fetch exclusions' };
  }
}
