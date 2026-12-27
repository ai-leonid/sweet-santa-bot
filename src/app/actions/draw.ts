'use server'

import { getCurrentUser } from './auth';
import {
  getParticipantResultForUser,
  runDrawForUser,
  type DrawResult,
  type GetResultResponse,
} from '@/lib/draw-service';

export type { DrawResult, GetResultResponse };

async function requireUser(initData: string) {
  const auth = await getCurrentUser(initData);
  if (!auth.success || !auth.user) return null;
  return auth.user;
}

export async function runDraw(initData: string, gameId: string): Promise<DrawResult> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return runDrawForUser(user.id, gameId);
}

export async function getParticipantResult(
  initData: string,
  gameId: string,
  participantId: string,
): Promise<GetResultResponse> {
  const user = await requireUser(initData);
  if (!user) return { success: false, error: 'Unauthorized' };
  return getParticipantResultForUser(user.id, gameId, participantId);
}
