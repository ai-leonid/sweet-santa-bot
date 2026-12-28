import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  parseBareInviteCode,
  parseBotCommand,
  parseGameIndex,
  parseStartPayload,
} from '../src/lib/bot/command-parse';

describe('parseBotCommand', () => {
  it('reads a command and the rest of the line', () => {
    const parsed = parseBotCommand('/new Office party');
    assert.deepEqual(parsed, { command: 'new', args: 'Office party' });
  });

  it('strips the bot username from a command', () => {
    const parsed = parseBotCommand('/join@sweet_santa_bot abcd1234');
    assert.deepEqual(parsed, { command: 'join', args: 'abcd1234' });
  });

  it('returns null for plain text', () => {
    assert.equal(parseBotCommand('Office party'), null);
  });
});

describe('parseStartPayload', () => {
  it('treats an 8-char hex payload as an invite code', () => {
    assert.deepEqual(parseStartPayload('ab12cd34'), {
      kind: 'invite',
      inviteCode: 'AB12CD34',
    });
  });

  it('treats an empty payload as a plain start', () => {
    assert.deepEqual(parseStartPayload(''), { kind: 'plain' });
    assert.deepEqual(parseStartPayload(undefined), { kind: 'plain' });
  });
});

describe('parseBareInviteCode', () => {
  it('accepts an 8-char hex code and uppercases it', () => {
    assert.equal(parseBareInviteCode('ab12cd34'), 'AB12CD34');
    assert.equal(parseBareInviteCode('  AB12CD34  '), 'AB12CD34');
  });

  it('rejects titles, short codes and commands', () => {
    assert.equal(parseBareInviteCode('Office'), null);
    assert.equal(parseBareInviteCode('AB12CD3'), null);
    assert.equal(parseBareInviteCode('/join AB12CD34'), null);
    assert.equal(parseBareInviteCode(''), null);
  });
});

describe('parseGameIndex', () => {
  it('parses a 1-based game number', () => {
    assert.equal(parseGameIndex('2'), 2);
  });

  it('rejects zero and garbage', () => {
    assert.equal(parseGameIndex('0'), null);
    assert.equal(parseGameIndex('два'), null);
    assert.equal(parseGameIndex(''), null);
  });
});
