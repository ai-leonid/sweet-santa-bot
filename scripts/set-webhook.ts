import 'dotenv/config';
import { syncTelegramWebhook } from '../src/lib/bot/auto-webhook';
import { ensureBotReady } from '../src/lib/bot/bot';

async function main() {
  const result = await syncTelegramWebhook({
    env: {
      NODE_ENV: 'production',
      TELEGRAM_WEBHOOK_URL: process.env.TELEGRAM_WEBHOOK_URL,
      TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET,
    },
    setWebhook: async (url, secret) => {
      const bot = await ensureBotReady();
      await bot.api.setWebhook(url, {
        secret_token: secret,
        allowed_updates: ['message', 'callback_query'],
      });
    },
  });

  if (result === 'skipped') {
    throw new Error('TELEGRAM_WEBHOOK_URL or TELEGRAM_WEBHOOK_SECRET is missing');
  }

  console.log('Webhook set');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
