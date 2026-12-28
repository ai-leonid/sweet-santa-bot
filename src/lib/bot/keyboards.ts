import { InlineKeyboard } from 'grammy';
import { buildChatInviteLink, readBotPublicNames } from '@/lib/bot/invite-link';
import { LOBBY_ACTION_LABELS, type LobbyAction } from '@/lib/bot/lobby-actions';
import {
  NAV_BACK_DATA,
  NAV_BACK_LABEL,
  NAV_HOME_DATA,
  NAV_HOME_LABEL,
} from '@/lib/bot/nav';

function addOpenAppButton(keyboard: InlineKeyboard): InlineKeyboard {
  const appUrl = process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) {
    keyboard.webApp('Открыть приложение', appUrl);
    return keyboard;
  }

  const { botName, shortName } = readBotPublicNames();
  const path = shortName ? `${botName}/${shortName}` : botName;
  keyboard.url('Открыть приложение', `https://t.me/${path}?startapp`);
  return keyboard;
}

export function withNav(keyboard: InlineKeyboard): InlineKeyboard {
  keyboard.row().text(NAV_BACK_LABEL, NAV_BACK_DATA).text(NAV_HOME_LABEL, NAV_HOME_DATA);
  return keyboard;
}

export function navKeyboard(): InlineKeyboard {
  return withNav(new InlineKeyboard());
}

export function openAppKeyboard(): InlineKeyboard {
  return addOpenAppButton(new InlineKeyboard());
}

export function helpKeyboard(): InlineKeyboard {
  return withNav(openAppKeyboard());
}

export function homeKeyboard(): InlineKeyboard {
  const keyboard = new InlineKeyboard()
    .text('Создать игру', 'home:new')
    .row()
    .text('Войти по коду', 'home:join')
    .row()
    .text('Мои игры', 'home:games')
    .row();
  return addOpenAppButton(keyboard);
}

export function emptyGamesKeyboard(): InlineKeyboard {
  return withNav(
    new InlineKeyboard()
      .text('Создать игру', 'home:new')
      .row()
      .text('Войти по коду', 'home:join'),
  );
}

export function lobbyActionsKeyboard(actions: LobbyAction[]): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  for (const action of actions) {
    keyboard.text(LOBBY_ACTION_LABELS[action], `act:${action}`).row();
  }
  return withNav(keyboard);
}

export function yesNoKeyboard(action: string): InlineKeyboard {
  return withNav(
    new InlineKeyboard()
      .text('Да', `cfm:${action}:1`)
      .text('Нет', `cfm:${action}:0`),
  );
}

export function hideGiftKeyboard(): InlineKeyboard {
  return withNav(new InlineKeyboard().text('Спрятать', 'hidegift'));
}

export function gamePickKeyboard(count: number): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  for (let index = 1; index <= count; index += 1) {
    keyboard.text(String(index), `pickg:${index}`);
    if (index % 5 === 0) keyboard.row();
  }
  return withNav(keyboard);
}

export function participantPickKeyboard(
  prefix: 'ren' | 'kick' | 'og' | 'stw' | 'sta' | 'str',
  count: number,
): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  for (let index = 1; index <= count; index += 1) {
    keyboard.text(String(index), `${prefix}:${index}`);
    if (index % 5 === 0) keyboard.row();
  }
  return withNav(keyboard);
}

export function stopMenuKeyboard(hasItems: boolean): InlineKeyboard {
  const keyboard = new InlineKeyboard().text('Добавить', 'stm:add').row();
  if (hasItems) keyboard.text('Удалить', 'stm:del').row();
  keyboard.text('К списку', 'stm:who').row();
  keyboard.text('В лобби', 'stm:lobby');
  return withNav(keyboard);
}

export function inviteLinksKeyboard(inviteCode: string): InlineKeyboard {
  const { botName, shortName } = readBotPublicNames();
  const miniApp = shortName
    ? `https://t.me/${botName}/${shortName}?startapp=${inviteCode}`
    : `https://t.me/${botName}?startapp=${inviteCode}`;
  return withNav(
    new InlineKeyboard()
      .url('Mini App', miniApp)
      .url('Чат с ботом', buildChatInviteLink({ botName, inviteCode })),
  );
}
