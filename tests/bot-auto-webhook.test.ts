import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  readAutoWebhookConfig,
  syncTelegramWebhook,
} from '../src/lib/bot/auto-webhook';

describe('readAutoWebhookConfig', () => {
  it('returns url and secret in production when both are set', () => {
    assert.deepEqual(
      readAutoWebhookConfig({
        NODE_ENV: 'production',
        TELEGRAM_WEBHOOK_URL: 'https://example.com/api/telegram/webhook',
        TELEGRAM_WEBHOOK_SECRET: 'replace-me',
      }),
      {
        url: 'https://example.com/api/telegram/webhook',
        secret: 'replace-me',
      },
    );
  });

  it('skips development even if webhook env is present', () => {
    assert.equal(
      readAutoWebhookConfig({
        NODE_ENV: 'development',
        TELEGRAM_WEBHOOK_URL: 'https://example.com/api/telegram/webhook',
        TELEGRAM_WEBHOOK_SECRET: 'replace-me',
      }),
      null,
    );
  });

  it('skips production when url or secret is missing', () => {
    assert.equal(
      readAutoWebhookConfig({
        NODE_ENV: 'production',
        TELEGRAM_WEBHOOK_SECRET: 'replace-me',
      }),
      null,
    );
    assert.equal(
      readAutoWebhookConfig({
        NODE_ENV: 'production',
        TELEGRAM_WEBHOOK_URL: 'https://example.com/api/telegram/webhook',
      }),
      null,
    );
  });

  it('skips a non-https webhook url', () => {
    assert.equal(
      readAutoWebhookConfig({
        NODE_ENV: 'production',
        TELEGRAM_WEBHOOK_URL: 'http://example.com/api/telegram/webhook',
        TELEGRAM_WEBHOOK_SECRET: 'replace-me',
      }),
      null,
    );
  });
});

describe('syncTelegramWebhook', () => {
  it('does nothing when config is missing', async () => {
    let calls = 0;
    const result = await syncTelegramWebhook({
      env: { NODE_ENV: 'production' },
      setWebhook: async () => {
        calls += 1;
      },
    });
    assert.equal(result, 'skipped');
    assert.equal(calls, 0);
  });

  it('sets the same webhook again on restart', async () => {
    const calls: Array<{ url: string; secret: string }> = [];
    const env = {
      NODE_ENV: 'production',
      TELEGRAM_WEBHOOK_URL: 'https://example.com/api/telegram/webhook',
      TELEGRAM_WEBHOOK_SECRET: 'replace-me',
    };

    const first = await syncTelegramWebhook({
      env,
      setWebhook: async (url, secret) => {
        calls.push({ url, secret });
      },
    });
    const second = await syncTelegramWebhook({
      env,
      setWebhook: async (url, secret) => {
        calls.push({ url, secret });
      },
    });

    assert.equal(first, 'set');
    assert.equal(second, 'set');
    assert.deepEqual(calls, [
      {
        url: 'https://example.com/api/telegram/webhook',
        secret: 'replace-me',
      },
      {
        url: 'https://example.com/api/telegram/webhook',
        secret: 'replace-me',
      },
    ]);
  });
});
