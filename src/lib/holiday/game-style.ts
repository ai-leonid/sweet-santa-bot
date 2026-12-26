import { formatPlural } from './calendar';

export const TITLE_SUGGESTIONS = [
  'Операция Мандарин',
  'Тайное общество оленей',
  'Корпоратив у Санты',
  'Банда снежных эльфов',
  'Министерство новогодних чудес',
  'Хо-хо-хо и компания',
  'Северный штаб подарков',
  'Мандариновый заговор',
  'Елка строгого режима',
  'Почта Деда Мороза',
  'Ночная смена снеговиков',
  'Клуб любителей оливье',
  'Тайна красного мешка',
  'Штаб зимних чудес',
  'Олени на минималках',
  'Гирлянда особого назначения',
  'Снежный спецназ',
  'Печенье и секретность',
  'Полярная вечеринка',
  'Чудеса без свидетелей',
  'Варежки и конспирация',
  'Зимний кружок анонимов',
  'Сани дальнего следования',
  'Отдел новогодних писем',
  'Миссия под елкой',
  'Хвойный переполох',
  'Команда тихого Санты',
  'Сюрприз из сугроба',
  'Пряничный штаб',
  'Полночь и мандарины',
  'Список хороших детей',
  'Заговор у камина',
  'Елочный комитет',
  'Тихая ночь подарков',
  'Санта на удаленке',
  'Шишки, снег и секреты',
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

export function nextTitleSuggestion(
  current: string,
  random: () => number = Math.random,
): string {
  const pool = TITLE_SUGGESTIONS.filter((title) => title !== current);
  const source = pool.length > 0 ? pool : [...TITLE_SUGGESTIONS];
  const roll = random();
  const safeRoll = Number.isFinite(roll) ? Math.min(0.999999, Math.max(0, roll)) : 0;
  const index = Math.min(source.length - 1, Math.floor(safeRoll * source.length));
  return source[index] ?? TITLE_SUGGESTIONS[0];
}
