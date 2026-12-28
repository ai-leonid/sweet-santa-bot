'use server'

import { getCurrentUser } from './auth';
import {
  addExclusionForUser,
  getExclusionsForUser,
  removeExclusionForUser,
} from '@/lib/exclusion-service';

async function requireUser(initData: string) {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) return null;
  return auth.user;
}

export async function addExclusion(
  initData: string,
  gameId: string,
  whoId: string,
  whomId: string,
  mutual: boolean = false,
) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return addExclusionForUser(user.id, gameId, whoId, whomId, mutual);
}

export async function removeExclusion(initData: string, exclusionId: string) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return removeExclusionForUser(user.id, exclusionId);
}

export async function getExclusions(initData: string, gameId: string, participantId: string) {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return getExclusionsForUser(user.id, gameId, participantId);
}
