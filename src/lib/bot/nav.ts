export const NAV_BACK_LABEL = '⬅️ Назад';
export const NAV_HOME_LABEL = '🏠 Домой';
export const NAV_BACK_DATA = 'nav:back';
export const NAV_HOME_DATA = 'nav:home';

export type BotNavScreen =
  | 'home'
  | 'games'
  | 'help'
  | 'create'
  | 'join'
  | 'lobby'
  | 'invite'
  | 'offline_name'
  | 'game_title'
  | 'rename_pick'
  | 'rename_name'
  | 'kick_pick'
  | 'kick_confirm'
  | 'draw_confirm'
  | 'gift_confirm'
  | 'gift_shown'
  | 'offline_gifts'
  | 'offline_gift_confirm'
  | 'archive_confirm'
  | 'stop_who'
  | 'stop_menu'
  | 'stop_add'
  | 'stop_remove'
  | 'stop_mutual';

const PARENT_SCREEN: Record<BotNavScreen, BotNavScreen> = {
  home: 'home',
  games: 'home',
  help: 'home',
  create: 'home',
  join: 'home',
  lobby: 'games',
  invite: 'lobby',
  offline_name: 'lobby',
  game_title: 'lobby',
  rename_pick: 'lobby',
  rename_name: 'rename_pick',
  kick_pick: 'lobby',
  kick_confirm: 'kick_pick',
  draw_confirm: 'lobby',
  gift_confirm: 'lobby',
  gift_shown: 'lobby',
  offline_gifts: 'lobby',
  offline_gift_confirm: 'offline_gifts',
  archive_confirm: 'lobby',
  stop_who: 'lobby',
  stop_menu: 'stop_who',
  stop_add: 'stop_menu',
  stop_remove: 'stop_menu',
  stop_mutual: 'stop_add',
};

export function parentNavScreen(screen: BotNavScreen): BotNavScreen {
  return PARENT_SCREEN[screen];
}
