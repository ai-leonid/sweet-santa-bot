export type BotGameRef = {
  id: string;
  archivedAt: Date | string | null;
};

export type BotGameSelectResult =
  | { kind: 'game'; gameId: string }
  | { kind: 'need-select' }
  | { kind: 'empty' }
  | { kind: 'bad-index' };

export function resolveBotCurrentGame(input: {
  games: BotGameRef[];
  currentGameId?: string;
  listedGameIds?: string[];
  requestedIndex?: number;
}): BotGameSelectResult {
  if (input.games.length === 0) return { kind: 'empty' };

  const knownIds = new Set(input.games.map((game) => game.id));

  if (input.requestedIndex !== undefined) {
    const listed = input.listedGameIds?.length
      ? input.listedGameIds
      : input.games.map((game) => game.id);
    const gameId = listed[input.requestedIndex - 1];
    if (!gameId || !knownIds.has(gameId)) return { kind: 'bad-index' };
    return { kind: 'game', gameId };
  }

  if (input.currentGameId && knownIds.has(input.currentGameId)) {
    return { kind: 'game', gameId: input.currentGameId };
  }

  const active = input.games.filter((game) => !game.archivedAt);
  if (active.length === 1 && active[0]) {
    return { kind: 'game', gameId: active[0].id };
  }
  if (input.games.length === 1 && input.games[0]) {
    return { kind: 'game', gameId: input.games[0].id };
  }

  return { kind: 'need-select' };
}
