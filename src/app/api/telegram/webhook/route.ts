import { webhookCallback } from 'grammy';
import { ensureBotReady } from '@/lib/bot/bot';
import { isWebhookSecretValid } from '@/lib/bot/webhook-secret';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? '';
  if (!secret) {
    return new Response('Webhook is not configured', { status: 503 });
  }

  const header = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
  if (!isWebhookSecretValid(header, secret)) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const bot = await ensureBotReady();
    const handleUpdate = webhookCallback(bot, 'std/http', { secretToken: secret });
    return await handleUpdate(request);
  } catch (error) {
    console.error('Telegram webhook error:', error);
    return new Response('Webhook handler failed', { status: 500 });
  }
}
