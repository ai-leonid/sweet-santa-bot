export type AutoWebhookEnv = {
  NODE_ENV?: string;
  TELEGRAM_WEBHOOK_URL?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
};

export type AutoWebhookConfig = {
  url: string;
  secret: string;
};

export type SyncTelegramWebhookDeps = {
  env: AutoWebhookEnv;
  setWebhook: (url: string, secret: string) => Promise<void>;
};

export function readAutoWebhookConfig(env: AutoWebhookEnv): AutoWebhookConfig | null {
  if (env.NODE_ENV !== 'production') return null;

  const url = env.TELEGRAM_WEBHOOK_URL?.trim() ?? '';
  const secret = env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? '';
  if (!url || !secret) return null;
  if (!url.startsWith('https://')) return null;

  return { url, secret };
}

export async function syncTelegramWebhook(
  deps: SyncTelegramWebhookDeps,
): Promise<'set' | 'skipped'> {
  const config = readAutoWebhookConfig(deps.env);
  if (!config) return 'skipped';

  // повторный setWebhook с тем же url безопасен: telegram просто перезаписывает настройку
  await deps.setWebhook(config.url, config.secret);
  return 'set';
}
