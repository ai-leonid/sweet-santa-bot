import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isWebhookSecretValid } from '../src/lib/bot/webhook-secret';

describe('isWebhookSecretValid', () => {
  it('accepts an exact match', () => {
    assert.equal(isWebhookSecretValid('secret-token', 'secret-token'), true);
  });

  it('rejects a missing header', () => {
    assert.equal(isWebhookSecretValid(undefined, 'secret-token'), false);
    assert.equal(isWebhookSecretValid(null, 'secret-token'), false);
  });

  it('rejects a wrong secret', () => {
    assert.equal(isWebhookSecretValid('other', 'secret-token'), false);
  });

  it('rejects when the expected secret is empty', () => {
    assert.equal(isWebhookSecretValid('secret-token', ''), false);
  });
});
