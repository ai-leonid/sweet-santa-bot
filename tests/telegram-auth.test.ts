import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import { validateTelegramWebAppData } from '../src/lib/telegram-auth';

const TOKEN = '123456:TEST-TOKEN';

function signInitData(fields: Record<string, string>): string {
  const params = new URLSearchParams(fields);
  const pairs: string[] = [];
  for (const [key, value] of params.entries()) {
    pairs.push(`${key}=${value}`);
  }
  pairs.sort();
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(pairs.join('\n')).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

describe('validateTelegramWebAppData', () => {
  it('rejects expired auth_date', () => {
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    process.env.ALLOW_DEV_NO_TELEGRAM_AUTH = 'false';
    const initData = signInitData({
      auth_date: String(Math.floor(Date.now() / 1000) - 90000),
      user: JSON.stringify({ id: 1, first_name: 'Ann' }),
    });
    assert.equal(validateTelegramWebAppData(initData), null);
  });

  it('accepts a fresh signed payload', () => {
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    const initData = signInitData({
      auth_date: String(Math.floor(Date.now() / 1000)),
      user: JSON.stringify({ id: 1, first_name: 'Ann' }),
    });
    const result = validateTelegramWebAppData(initData);
    assert.ok(result);
    assert.equal(result.user.first_name, 'Ann');
  });

  it('does not bypass signature in production', () => {
    const previous = process.env.NODE_ENV;
    Reflect.set(process.env, 'NODE_ENV', 'production');
    process.env.ALLOW_DEV_NO_TELEGRAM_AUTH = 'true';
    process.env.TELEGRAM_BOT_TOKEN = TOKEN;
    const initData = 'auth_date=1&user=%7B%22id%22%3A1%2C%22first_name%22%3A%22Ann%22%7D&hash=00';
    try {
      assert.equal(validateTelegramWebAppData(initData), null);
    } finally {
      Reflect.set(process.env, 'NODE_ENV', previous);
    }
  });
});
