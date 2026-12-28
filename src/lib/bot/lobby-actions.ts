export type LobbyAction = 'invite' | 'offline' | 'draw' | 'gift';

export const LOBBY_ACTION_LABELS: Record<LobbyAction, string> = {
  invite: 'Пригласить',
  offline: 'Добавить оффлайн',
  draw: 'Жеребьевка',
  gift: 'Открыть подарок',
};

export function lobbyActions(input: { isCreator: boolean; status: string }): LobbyAction[] {
  if (input.status === 'COMPLETED') return ['gift'];
  if (input.status === 'DRAFT' && input.isCreator) return ['invite', 'offline', 'draw'];
  return [];
}
