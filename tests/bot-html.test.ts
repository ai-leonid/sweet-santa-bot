import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escapeHtml, spoilerHtml } from '../src/lib/bot/html';

describe('escapeHtml', () => {
  it('escapes tags in a participant name', () => {
    assert.equal(escapeHtml('A <b> & C'), 'A &lt;b&gt; &amp; C');
  });
});

describe('spoilerHtml', () => {
  it('wraps an escaped name in a spoiler', () => {
    assert.equal(spoilerHtml('Вася <3'), '<tg-spoiler>Вася &lt;3</tg-spoiler>');
  });
});
