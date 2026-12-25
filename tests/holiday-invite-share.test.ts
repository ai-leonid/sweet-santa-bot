import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { inviteShareText } from '../src/lib/holiday/copy';

describe('inviteShareText', () => {
  it('сохраняет спецсимволы названия до кодирования ссылки', () => {
    const title = 'Операция Мандарин & снег #1';
    const text = inviteShareText(title);
    assert.equal(text.includes(title), true);
    const encoded = encodeURIComponent(text);
    assert.equal(encoded.includes('%26'), true);
    assert.equal(encoded.includes('%23'), true);
    assert.equal(decodeURIComponent(encoded), text);
  });
});
