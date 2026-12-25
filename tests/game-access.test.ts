import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canManageExclusions,
  canViewParticipantResult,
  resolveJoinAction,
  toLobbyGame,
} from '../src/lib/game-access';

describe('canViewParticipantResult', () => {
  it('rejects a participant from another game', () => {
    const allowed = canViewParticipantResult({
      actorUserId: 'user-1',
      creatorId: 'user-1',
      participantUserId: null,
      participantGameId: 'game-other',
      gameId: 'game-1',
      isOffline: true,
    });
    assert.equal(allowed, false);
  });

  it('allows a player to see their own result', () => {
    const allowed = canViewParticipantResult({
      actorUserId: 'user-1',
      creatorId: 'user-2',
      participantUserId: 'user-1',
      participantGameId: 'game-1',
      gameId: 'game-1',
      isOffline: false,
    });
    assert.equal(allowed, true);
  });

  it('allows creator to see an offline result from the same game', () => {
    const allowed = canViewParticipantResult({
      actorUserId: 'user-1',
      creatorId: 'user-1',
      participantUserId: null,
      participantGameId: 'game-1',
      gameId: 'game-1',
      isOffline: true,
    });
    assert.equal(allowed, true);
  });
});

describe('toLobbyGame', () => {
  const participants = [
    {
      id: 'p1',
      gameId: 'g1',
      userId: 'u1',
      name: 'Ann',
      isOffline: false,
      receiverId: 'p2',
    },
  ];

  it('never exposes receiverId', () => {
    const lobby = toLobbyGame({
      game: {
        id: 'g1',
        title: 'Office',
        creatorId: 'u1',
        status: 'COMPLETED',
        createdAt: new Date('2026-12-01'),
        inviteCode: 'ABCD1234',
      },
      participants,
      actorUserId: 'u1',
    });

    assert.equal('receiverId' in lobby.participants[0]!, false);
  });

  it('gives inviteCode only to creator in DRAFT', () => {
    const draftForCreator = toLobbyGame({
      game: {
        id: 'g1',
        title: 'Office',
        creatorId: 'u1',
        status: 'DRAFT',
        createdAt: new Date('2026-12-01'),
        inviteCode: 'ABCD1234',
      },
      participants,
      actorUserId: 'u1',
    });
    const draftForMember = toLobbyGame({
      game: {
        id: 'g1',
        title: 'Office',
        creatorId: 'u1',
        status: 'DRAFT',
        createdAt: new Date('2026-12-01'),
        inviteCode: 'ABCD1234',
      },
      participants,
      actorUserId: 'u2',
    });

    assert.equal(draftForCreator.inviteCode, 'ABCD1234');
    assert.equal(draftForMember.inviteCode, null);
  });
});

describe('resolveJoinAction', () => {
  it('lets an existing member reopen a completed game', () => {
    assert.equal(
      resolveJoinAction({ isExistingParticipant: true, status: 'COMPLETED' }),
      'return-existing',
    );
  });

  it('rejects a new user after the draw', () => {
    assert.equal(
      resolveJoinAction({ isExistingParticipant: false, status: 'COMPLETED' }),
      'reject-started',
    );
  });

  it('creates a participant for a new user in draft', () => {
    assert.equal(
      resolveJoinAction({ isExistingParticipant: false, status: 'DRAFT' }),
      'create',
    );
  });
});

describe('canManageExclusions', () => {
  it('allows only the creator', () => {
    assert.equal(canManageExclusions(true), true);
    assert.equal(canManageExclusions(false), false);
  });
});
