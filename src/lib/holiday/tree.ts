import type { LobbyGame } from '@/lib/game-access';

export const TREE_PAGE_SIZE = 6;
export const TOY_BADGE_COUNT = 4;

export function getTreeState(count: number, status: LobbyGame['status']) {
  const safeCount = Math.max(0, count);
  return {
    hasLights: safeCount >= 2,
    hasStar: safeCount >= 3,
    hasGifts: status === 'COMPLETED',
    pageCount: safeCount === 0 ? 0 : Math.ceil(safeCount / TREE_PAGE_SIZE),
  };
}

export function getTreePageItems<T>(items: T[], page: number): T[] {
  if (page < 0) return [];
  const start = page * TREE_PAGE_SIZE;
  return items.slice(start, start + TREE_PAGE_SIZE);
}

export function formatTreePageLabel(page: number, count: number): string {
  if (count <= 0) return '0 из 0';
  const from = page * TREE_PAGE_SIZE + 1;
  const to = Math.min(count, (page + 1) * TREE_PAGE_SIZE);
  return `${from}-${to} из ${count}`;
}

export function findNewParticipantIds(
  previousIds: string[] | null,
  nextIds: string[],
): string[] {
  if (previousIds === null) return [];
  const previous = new Set(previousIds);
  return nextIds.filter((id) => !previous.has(id));
}

export function toyBadgeIndex(participantId: string): number {
  let hash = 0;
  for (let index = 0; index < participantId.length; index += 1) {
    hash = (hash * 31 + participantId.charCodeAt(index)) >>> 0;
  }
  return hash % TOY_BADGE_COUNT;
}

export function clampTreePage(page: number, pageCount: number): number {
  if (pageCount <= 0) return 0;
  if (page < 0) return 0;
  if (page >= pageCount) return pageCount - 1;
  return page;
}
