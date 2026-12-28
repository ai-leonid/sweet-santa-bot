import type { LobbyGame } from '@/lib/game-access';

export const TREE_TOY_SLOT_COUNT = 6;
export const TOY_BADGE_COUNT = 4;
export const TOY_COLOR_COUNT = 16;
export const TOY_COLORS = [
  'var(--holiday-toy-cranberry)',
  'var(--holiday-toy-orange)',
  'var(--holiday-toy-gold)',
  'var(--holiday-toy-lime)',
  'var(--holiday-toy-fir)',
  'var(--holiday-toy-teal)',
  'var(--holiday-toy-cyan)',
  'var(--holiday-toy-sky)',
  'var(--holiday-toy-indigo)',
  'var(--holiday-toy-violet)',
  'var(--holiday-toy-magenta)',
  'var(--holiday-toy-berry)',
  'var(--holiday-toy-silver)',
  'var(--holiday-toy-copper)',
  'var(--holiday-toy-navy)',
  'var(--holiday-toy-wine)',
] as const;

const TOY_SLOTS = [
  { left: 32, top: 43 },
  { left: 67, top: 42 },
  { left: 19, top: 62 },
  { left: 78, top: 63 },
  { left: 30, top: 78 },
  { left: 69, top: 79 },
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
  // fnv-1a: соседние cuid меньше слипаются, чем на hash * 31
  let hash = 2166136261;
  for (let index = 0; index < participantId.length; index += 1) {
    hash ^= participantId.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function toyBadgeIndex(participantId: string): number {
  return participantHash(participantId) % TOY_BADGE_COUNT;
}

export function toyColorIndex(participantId: string): number {
  return participantHash(participantId) % TOY_COLOR_COUNT;
}

export function assignToyColorIndexes(participantIds: string[]): number[] {
  const used = new Set<number>();
  return participantIds.map((participantId) => {
    const preferred = toyColorIndex(participantId);
    if (used.size >= TOY_COLOR_COUNT) {
      return preferred;
    }
    let color = preferred;
    for (let step = 0; step < TOY_COLOR_COUNT; step += 1) {
      const candidate = (preferred + step) % TOY_COLOR_COUNT;
      if (!used.has(candidate)) {
        color = candidate;
        break;
      }
    }
    used.add(color);
    return color;
  });
}
