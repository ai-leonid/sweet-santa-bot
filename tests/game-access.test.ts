import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canArchiveGame,
  canManageExclusions,
  canManageOfflineParticipant,
  canRenameGame,
  canRenameParticipant,
  canViewParticipantResult,
  resolveJoinAction,
  splitGamesByArchive,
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
      handle: '@ann',
      joinedAt: new Date('2026-12-01'),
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
        archivedAt: null,
      },
      participants,
      actorUserId: 'u1',
    });

    assert.equal('receiverId' in lobby.participants[0]!, false);
    assert.equal(lobby.participants[0]?.handle, '@ann');
    assert.equal(lobby.archivedAt, null);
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
        archivedAt: null,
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
        archivedAt: null,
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

describe('canManageOfflineParticipant', () => {
  it('разрешает правку и удаление только создателю для оффлайн в DRAFT', () => {
    assert.equal(
      canManageOfflineParticipant({ isCreator: true, status: 'DRAFT', isOffline: true }),
      true,
    );
    assert.equal(
      canManageOfflineParticipant({ isCreator: false, status: 'DRAFT', isOffline: true }),
      false,
    );
    assert.equal(
      canManageOfflineParticipant({ isCreator: true, status: 'COMPLETED', isOffline: true }),
      false,
    );
    assert.equal(
      canManageOfflineParticipant({ isCreator: true, status: 'DRAFT', isOffline: false }),
      false,
    );
  });
});

describe('canRenameParticipant', () => {
  it('разрешает создателю менять имя любого участника в DRAFT', () => {
    assert.equal(
      canRenameParticipant({ isCreator: true, status: 'DRAFT' }),
      true,
    );
    assert.equal(
      canRenameParticipant({ isCreator: false, status: 'DRAFT' }),
      false,
    );
    assert.equal(
      canRenameParticipant({ isCreator: true, status: 'COMPLETED' }),
      false,
    );
  });
});

describe('canRenameGame', () => {
  it('разрешает переименование только создателю', () => {
    assert.equal(canRenameGame(true), true);
    assert.equal(canRenameGame(false), false);
  });
});

describe('canArchiveGame', () => {
  it('разрешает архив только создателю после жеребьевки', () => {
    assert.equal(canArchiveGame({ isCreator: true, status: 'COMPLETED' }), true);
    assert.equal(canArchiveGame({ isCreator: false, status: 'COMPLETED' }), false);
    assert.equal(canArchiveGame({ isCreator: true, status: 'DRAFT' }), false);
    assert.equal(canArchiveGame({ isCreator: true, status: 'STARTED' }), false);
  });
});

describe('splitGamesByArchive', () => {
  it('делит активные и архивные игры, сохраняя порядок', () => {
    const games = [
      { id: 'a', archivedAt: null },
      { id: 'b', archivedAt: new Date('2026-12-20') },
      { id: 'c', archivedAt: null },
    ];
    const split = splitGamesByArchive(games);
    assert.deepEqual(split.active.map((game) => game.id), ['a', 'c']);
    assert.deepEqual(split.archived.map((game) => game.id), ['b']);
  });
});
