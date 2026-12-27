import 'dotenv/config';
import { ensureBotReady } from '../src/lib/bot/bot';

async function main() {
  const bot = await ensureBotReady();
  // webhook и long polling вместе нельзя
  await bot.api.deleteWebhook({ drop_pending_updates: false });
  console.log('Sweet Santa bot polling started');
  await bot.start({
    allowed_updates: ['message', 'callback_query'],
    onStart: (info) => {
      console.log(`Logged in as @${info.username}`);
    },
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
