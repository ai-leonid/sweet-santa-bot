import { formatPlural } from './calendar';

export const TITLE_SUGGESTIONS = [
  'Операция Мандарин',
  'Тайное общество оленей',
  'Корпоратив у Санты',
  'Банда снежных эльфов',
  'Министерство новогодних чудес',
  'Хо-хо-хо и компания',
] as const;

export function giftVariantIndex(gameId: string): number {
  let hash = 0;
  for (let index = 0; index < gameId.length; index += 1) {
    hash = (hash * 31 + gameId.charCodeAt(index)) >>> 0;
  }
  return hash % 4;
}

export function gameStatusLabel(status: string): string {
  if (status === 'DRAFT') return 'Собираем компанию';
  if (status === 'COMPLETED') return 'Жеребьевка прошла';
  return status;
}

export function formatParticipantsCount(count: number): string {
  return formatPlural(count, 'участник', 'участника', 'участников');
}

export function nextTitleSuggestion(current: string): string {
  const index = TITLE_SUGGESTIONS.findIndex((title) => title === current);
  const nextIndex = index === -1 ? 0 : (index + 1) % TITLE_SUGGESTIONS.length;
  return TITLE_SUGGESTIONS[nextIndex];
}
