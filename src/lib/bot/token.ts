export function getTelegramBotToken(): string {
  const raw = process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKENS || '';
  const token = raw
    .split(',')
    .map((item) => item.trim())
    .find(Boolean);
  return token ?? '';
}
