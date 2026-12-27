export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { syncTelegramWebhook } = await import('@/lib/bot/auto-webhook');

  try {
    const result = await syncTelegramWebhook({
      env: process.env,
      setWebhook: async (url, secret) => {
        const { ensureBotReady } = await import('@/lib/bot/bot');
        const bot = await ensureBotReady();
        await bot.api.setWebhook(url, {
          secret_token: secret,
          allowed_updates: ['message', 'callback_query'],
        });
      },
    });

    if (result === 'set') {
      console.log('Telegram webhook set');
    }
  } catch (error) {
    // mini app должен подняться даже если telegram сейчас недоступен
    console.error('Failed to set Telegram webhook:', error);
  }
}
