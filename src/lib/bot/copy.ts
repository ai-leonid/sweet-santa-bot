import { formatParticipantsCount, gameStatusLabel } from '@/lib/holiday/game-style';

export const HOME_TEXT = [
  'Sweet Santa - Тайный Санта в личном чате.',
  '',
  'Создайте игру или войдите по коду. Кнопки ниже, список команд - /help.',
].join('\n');

export const UNKNOWN_TEXT = 'Можно создать игру, войти по коду или открыть список игр.';

export const HELP_TEXT = [
  'Sweet Santa - Тайный Санта в личном чате.',
  '',
  'Игрок:',
  '/start - главное меню и вход по коду',
  '/help - список команд',
  '/games - мои игры',
  '/join КОД - войти в игру',
  '/game - текущая игра',
  '/gift - свой подарок',
  '/cancel - отменить ввод',
  '',
  'Создатель:',
  '/new - создать игру',
  '/invite - код и ссылки',
  '/title - новое название',
  '/offline Имя - добавить оффлайн-игрока',
  '/rename - переименовать участника',
  '/kickoffline - удалить оффлайн-игрока',
  '/draw - жеребьевка',
  '/offlinegifts - подарки оффлайн-игроков',
  '/archive - в архив',
  '/unarchive - вернуть из архива',
  '',
  'Стоп-листы пока удобнее в Mini App.',
].join('\n');

export type GamesListItem = {
  id: string;
  title: string;
  status: string;
  archivedAt: Date | string | null;
  participantCount: number;
};

export function formatGamesList(games: GamesListItem[]): string {
  if (games.length === 0) {
    return 'Игр пока нет. Создайте игру или войдите по коду.';
  }

  const lines = ['Ваши игры:'];
  games.forEach((game, index) => {
    const archive = game.archivedAt ? ', в архиве' : '';
    lines.push(
      `${index + 1}. ${game.title} - ${gameStatusLabel(game.status)}${archive}, ${formatParticipantsCount(game.participantCount)}`,
    );
  });
  lines.push('');
  lines.push('Чтобы открыть игру, отправьте /game и номер, например /game 1');
  return lines.join('\n');
}

export function formatLobbyText(input: {
  title: string;
  status: string;
  isCreator: boolean;
  inviteCode: string | null;
  participants: Array<{ name: string; handle: string; isOffline: boolean }>;
}): string {
  const role = input.isCreator ? 'создатель' : 'участник';
  const lines = [
    input.title,
    `Статус: ${gameStatusLabel(input.status)}`,
    `Ваша роль: ${role}`,
    '',
    'Состав:',
  ];

  input.participants.forEach((participant, index) => {
    const offline = participant.isOffline ? ', оффлайн' : '';
    lines.push(`${index + 1}. ${participant.name} · ${participant.handle}${offline}`);
  });

  if (input.isCreator && input.inviteCode) {
    lines.push('');
    lines.push(`Код приглашения: ${input.inviteCode}`);
  }

  return lines.join('\n');
}
