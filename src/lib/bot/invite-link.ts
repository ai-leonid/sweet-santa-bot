function cleanBotName(botName: string): string {
  const trimmed = botName.trim().replace(/^@/, '');
  if (!trimmed || trimmed === 'NEXT_PUBLIC_TELEGRAM_BOT_NAME') return 'sweet_santa_bot';
  return trimmed;
}

function cleanShortName(shortName: string | undefined): string {
  const trimmed = shortName?.trim() ?? '';
  if (!trimmed || trimmed === 'NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME') return '';
  return trimmed;
}

export function buildMiniAppInviteLink(input: {
  botName: string;
  shortName?: string;
  inviteCode: string;
}): string {
  const botName = cleanBotName(input.botName);
  const shortName = cleanShortName(input.shortName);
  const path = shortName ? `${botName}/${shortName}` : botName;
  return `https://t.me/${path}?startapp=${input.inviteCode}`;
}

export function buildChatInviteLink(input: {
  botName: string;
  inviteCode: string;
}): string {
  return `https://t.me/${cleanBotName(input.botName)}?start=${input.inviteCode}`;
}

export function readBotPublicNames(): { botName: string; shortName: string } {
  return {
    botName: cleanBotName(process.env.NEXT_PUBLIC_TELEGRAM_BOT_NAME ?? ''),
    shortName: cleanShortName(process.env.NEXT_PUBLIC_TELEGRAM_MINI_APP_SHORT_NAME),
  };
}
