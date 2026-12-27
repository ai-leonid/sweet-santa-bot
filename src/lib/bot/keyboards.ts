import { InlineKeyboard } from 'grammy';
import { buildChatInviteLink, readBotPublicNames } from '@/lib/bot/invite-link';

export function openAppKeyboard(): InlineKeyboard {
  const keyboard = new InlineKeyboard();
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

export function yesNoKeyboard(action: string): InlineKeyboard {
  return new InlineKeyboard()
    .text('Да', `cfm:${action}:1`)
    .text('Нет', `cfm:${action}:0`);
}

export function hideGiftKeyboard(): InlineKeyboard {
  return new InlineKeyboard().text('Спрятать', 'hidegift');
}

export function gamePickKeyboard(count: number): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  for (let index = 1; index <= count; index += 1) {
    keyboard.text(String(index), `pickg:${index}`);
    if (index % 5 === 0) keyboard.row();
  }
  return keyboard;
}

export function participantPickKeyboard(
  prefix: 'ren' | 'kick' | 'og',
  count: number,
): InlineKeyboard {
  const keyboard = new InlineKeyboard();
  for (let index = 1; index <= count; index += 1) {
    keyboard.text(String(index), `${prefix}:${index}`);
    if (index % 5 === 0) keyboard.row();
  }
  return keyboard;
}

export function inviteLinksKeyboard(inviteCode: string): InlineKeyboard {
  const { botName, shortName } = readBotPublicNames();
  const miniApp = shortName
    ? `https://t.me/${botName}/${shortName}?startapp=${inviteCode}`
    : `https://t.me/${botName}?startapp=${inviteCode}`;
  return new InlineKeyboard()
    .url('Mini App', miniApp)
    .url('Чат с ботом', buildChatInviteLink({ botName, inviteCode }));
}
