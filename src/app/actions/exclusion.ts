'use server'

import { prisma } from '@/lib/prisma';
import { getCurrentUser } from './auth';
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
  mutualExclusion?: Exclusion; // If mutual was requested
  error?: string;
};

export async function addExclusion(
  initData: string, 
  gameId: string, 
  whoId: string, 
  whomId: string, 
  mutual: boolean = false
): Promise<AddExclusionResult> {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) {
    return { success: false, error: 'Unauthorized' };
  }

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
      include: { participants: true }
    });

    if (!game) {
      return { success: false, error: 'Game not found' };
    }

    if (game.status !== 'DRAFT') {
        return { success: false, error: 'Game already started' };
    }

    // Verify participants exist in this game
    const who = game.participants.find(p => p.id === parsedWhoId.value);
    const whom = game.participants.find(p => p.id === parsedWhomId.value);

    if (!who || !whom) {
        return { success: false, error: 'Participants not found in this game' };
    }

    const isCreator = game.creatorId === auth.user.id;
    if (!canManageExclusions(isCreator)) {
      return { success: false, error: 'Permission denied' };
    }

    // Check if exclusion already exists
    const existing = await prisma.exclusion.findFirst({
        where: {
            gameId: parsedGameId.value,
            whoId: parsedWhoId.value,
            whomId: parsedWhomId.value
        }
    });

    if (existing) {
        return { success: false, error: 'Exclusion already exists' };
    }

    // Create exclusion
    const exclusion = await prisma.exclusion.create({
      data: {
        gameId: parsedGameId.value,
        whoId: parsedWhoId.value,
        whomId: parsedWhomId.value
      }
    });

    let mutualExclusion: Exclusion | undefined;

    if (mutual) {
        // Check if reverse exists
        const reverseExisting = await prisma.exclusion.findFirst({
            where: {
                gameId: parsedGameId.value,
                whoId: parsedWhomId.value,
                whomId: parsedWhoId.value
            }
        });

        if (!reverseExisting) {
            mutualExclusion = await prisma.exclusion.create({
                data: {
                    gameId: parsedGameId.value,
                    whoId: parsedWhomId.value,
                    whomId: parsedWhoId.value
                }
            });
        }
    }

    return { success: true, exclusion, mutualExclusion };
  } catch (error) {
    console.error('Add exclusion error:', error);
    return { success: false, error: 'Failed to add exclusion' };
  }
}

export type RemoveExclusionResult = {
  success: boolean;
  error?: string;
};

export async function removeExclusion(initData: string, exclusionId: string): Promise<RemoveExclusionResult> {
    const auth = await getCurrentUser(initData);
    if (!auth.success || !auth.user) {
      return { success: false, error: 'Unauthorized' };
    }

    const parsedExclusionId = parseId(exclusionId);
    if (!parsedExclusionId.ok) {
      return { success: false, error: parsedExclusionId.error };
    }
  
    try {
      const exclusion = await prisma.exclusion.findUnique({
        where: { id: parsedExclusionId.value },
        include: { game: true, who: true }
      });
  
      if (!exclusion) {
        return { success: false, error: 'Exclusion not found' };
      }

      if (exclusion.game.status !== 'DRAFT') {
        return { success: false, error: 'Game already started' };
    }
  
      const isCreator = exclusion.game.creatorId === auth.user.id;
      if (!canManageExclusions(isCreator)) {
          return { success: false, error: 'Permission denied' };
      }
  
      await prisma.exclusion.delete({
        where: { id: parsedExclusionId.value }
      });
  
      return { success: true };
    } catch (error) {
      console.error('Remove exclusion error:', error);
      return { success: false, error: 'Failed to remove exclusion' };
    }
}

export type GetExclusionsResult = {
  success: boolean;
  exclusions?: (Exclusion & { whom: { name: string } })[];
  error?: string;
};

export async function getExclusions(initData: string, gameId: string, participantId: string): Promise<GetExclusionsResult> {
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

        const participant = await prisma.participant.findUnique({ where: { id: parsedParticipantId.value } });
        if (!participant) return { success: false, error: 'Participant not found' };

        if (participant.gameId !== parsedGameId.value) {
          return { success: false, error: 'Participant not found' };
        }
        const isCreator = game.creatorId === auth.user.id;
        if (!canManageExclusions(isCreator)) {
          return { success: false, error: 'Permission denied' };
        }

        const exclusions = await prisma.exclusion.findMany({
            where: {
                gameId: parsedGameId.value,
                whoId: parsedParticipantId.value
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
                }
            }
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
