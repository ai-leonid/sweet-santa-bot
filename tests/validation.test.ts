import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseInviteCode, parseOfflineName, parseTitle } from '../src/lib/validation';

describe('validation', () => {
  it('rejects an empty title', () => {
    const result = parseTitle('   ');
    assert.equal(result.ok, false);
  });

  it('trims a valid title', () => {
    const result = parseTitle('  Office  ');
    assert.deepEqual(result, { ok: true, value: 'Office' });
  });

  it('rejects a too long offline name', () => {
    const result = parseOfflineName('a'.repeat(41));
    assert.equal(result.ok, false);
  });

  it('normalizes invite code', () => {
    const result = parseInviteCode('  abcd1234 ');
    assert.deepEqual(result, { ok: true, value: 'ABCD1234' });
  });
});
