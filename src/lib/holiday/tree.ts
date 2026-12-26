import type { LobbyGame } from '@/lib/game-access';

export const TREE_TOY_SLOT_COUNT = 6;
export const TOY_BADGE_COUNT = 4;
export const TOY_COLOR_COUNT = 8;
export const TOY_COLORS = [
  'var(--holiday-toy-cranberry)',
  'var(--holiday-toy-gold)',
  'var(--holiday-toy-fir)',
  'var(--holiday-toy-sky)',
  'var(--holiday-toy-violet)',
  'var(--holiday-toy-orange)',
  'var(--holiday-toy-berry)',
  'var(--holiday-toy-silver)',
] as const;

const TOY_SLOTS = [
  { left: 34, top: 40 },
  { left: 66, top: 40 },
  { left: 24, top: 58 },
  { left: 76, top: 58 },
  { left: 38, top: 74 },
  { left: 62, top: 74 },
] as const;

const TOY_STACK_SHIFT_X = 6;
const TOY_STACK_SHIFT_Y = 3;

function clampToyPercent(value: number): number {
  return Math.min(88, Math.max(12, value));
}

export function getTreeState(count: number, status: LobbyGame['status']) {
  const safeCount = Math.max(0, count);
  return {
    hasLights: safeCount >= 2,
    hasStar: safeCount >= 3,
    hasGifts: status === 'COMPLETED',
  };
}

export function getToyPlacement(index: number): { left: string; top: string } {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0;
  const slot = TOY_SLOTS[safeIndex % TREE_TOY_SLOT_COUNT];
  if (!slot) return { left: '50%', top: '50%' };
  const stack = Math.floor(safeIndex / TREE_TOY_SLOT_COUNT);
  // лишние шары сдвигаем к центру, чтобы они выглядывали из-под соседей
  const towardCenter = slot.left < 50 ? 1 : -1;
  const left = clampToyPercent(slot.left + stack * TOY_STACK_SHIFT_X * towardCenter);
  const top = clampToyPercent(slot.top + stack * TOY_STACK_SHIFT_Y);
  return { left: `${left}%`, top: `${top}%` };
}

export function findNewParticipantIds(
  previousIds: string[] | null,
  nextIds: string[],
): string[] {
  if (previousIds === null) return [];
  const previous = new Set(previousIds);
  return nextIds.filter((id) => !previous.has(id));
}

function participantHash(participantId: string): number {
  let hash = 0;
  for (let index = 0; index < participantId.length; index += 1) {
    hash = (hash * 31 + participantId.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function toyBadgeIndex(participantId: string): number {
  return participantHash(participantId) % TOY_BADGE_COUNT;
}

export function toyColorIndex(participantId: string): number {
  return participantHash(participantId) % TOY_COLOR_COUNT;
}
