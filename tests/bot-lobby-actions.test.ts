import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lobbyActions } from '../src/lib/bot/lobby-actions';

describe('lobbyActions', () => {
  it('gives the creator draft next steps', () => {
    assert.deepEqual(lobbyActions({ isCreator: true, status: 'DRAFT' }), [
      'invite',
      'offline',
      'stop',
      'draw',
    ]);
  });

  it('gives a regular draft member no action buttons', () => {
    assert.deepEqual(lobbyActions({ isCreator: false, status: 'DRAFT' }), []);
  });

  it('gives every completed member the gift button', () => {
    assert.deepEqual(lobbyActions({ isCreator: true, status: 'COMPLETED' }), ['gift']);
    assert.deepEqual(lobbyActions({ isCreator: false, status: 'COMPLETED' }), ['gift']);
  });
});
