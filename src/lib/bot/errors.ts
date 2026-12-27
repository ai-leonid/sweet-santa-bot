const ERROR_MAP: Record<string, string> = {
  Unauthorized: 'Нужно открыть личный чат с ботом заново',
  'Invalid game title': 'Название должно быть от 1 до 80 символов',
  'Invalid participant name': 'Имя должно быть от 1 до 80 символов',
  'Invalid invite code': 'Код приглашения выглядит неверно',
  'Invalid id': 'Некорректный идентификатор',
  'Game not found': 'Игра не найдена',
  'Game already started or completed': 'Игра уже началась, новый участник войти не может',
  'Failed to join game': 'Не удалось войти в игру',
  'Failed to create game': 'Не удалось создать игру',
  'Failed to fetch games': 'Не удалось загрузить список игр',
  'Failed to fetch game details': 'Не удалось загрузить игру',
  'You are not a participant of this game': 'Вы не участник этой игры',
  'Only creator can add offline participants': 'Оффлайн-игроков добавляет только создатель',
  'Game already started': 'Игра уже началась',
  'Failed to add participant': 'Не удалось добавить участника',
  'Нельзя изменить этого участника': 'Нельзя изменить этого участника',
  'Failed to update participant': 'Не удалось изменить участника',
  'Нельзя удалить этого участника': 'Нельзя удалить этого участника',
  'Failed to remove participant': 'Не удалось удалить участника',
  'Только создатель может менять название': 'Только создатель может менять название',
  'Failed to update game title': 'Не удалось изменить название',
  'Archive only after the draw': 'В архив можно отправить только после жеребьевки',
  'Only creator can archive the game': 'Архив доступен только создателю',
  'Failed to update archive': 'Не удалось обновить архив',
  'Only creator can start the draw': 'Жеребьевку запускает только создатель',
  'Game is not in DRAFT status': 'Жеребьевка уже проведена',
  'Need at least 3 participants to play': 'Для жеребьевки нужно минимум 3 участника',
  'Could not find a valid assignment matching all exclusions. Try removing some restrictions.':
    'Не удалось подобрать пары. Проверьте стоп-листы в Mini App',
  'Failed to save results': 'Не удалось сохранить жеребьевку',
  'Failed to run draw': 'Не удалось провести жеребьевку',
  'Game not completed yet': 'Сначала нужно провести жеребьевку',
  'Participant not found': 'Участник не найден',
  'Permission denied': 'Недостаточно прав',
  'No giftee assigned (Error)': 'Пара еще не назначена',
  'Failed to fetch result': 'Не удалось открыть подарок',
};

export function toBotError(error: string | undefined, fallback: string): string {
  if (!error) return fallback;
  return ERROR_MAP[error] ?? error;
}
