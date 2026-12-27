import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildChatInviteLink, buildMiniAppInviteLink } from '../src/lib/bot/invite-link';

describe('invite links', () => {
  it('builds a Mini App startapp link', () => {
    assert.equal(
      buildMiniAppInviteLink({ botName: 'sweet_santa_bot', shortName: '', inviteCode: 'ABCD1234' }),
      'https://t.me/sweet_santa_bot?startapp=ABCD1234',
    );
  });

  it('builds a private chat start link', () => {
    assert.equal(
      buildChatInviteLink({ botName: 'sweet_santa_bot', inviteCode: 'ABCD1234' }),
      'https://t.me/sweet_santa_bot?start=ABCD1234',
    );
  });
});
