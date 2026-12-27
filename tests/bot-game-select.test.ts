import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveBotCurrentGame } from '../src/lib/bot/game-select';

const games = [
  { id: 'g1', archivedAt: null },
  { id: 'g2', archivedAt: null },
  { id: 'g3', archivedAt: new Date('2026-12-01') },
];

describe('resolveBotCurrentGame', () => {
  it('uses the only active game when nothing is selected', () => {
    const result = resolveBotCurrentGame({
      games: [{ id: 'g1', archivedAt: null }],
      currentGameId: undefined,
    });
    assert.deepEqual(result, { kind: 'game', gameId: 'g1' });
  });

  it('asks to pick when there are several active games and no context', () => {
    const result = resolveBotCurrentGame({
      games,
      currentGameId: undefined,
    });
    assert.equal(result.kind, 'need-select');
  });

  it('keeps the last selected game if the user still belongs to it', () => {
    const result = resolveBotCurrentGame({
      games,
      currentGameId: 'g2',
    });
    assert.deepEqual(result, { kind: 'game', gameId: 'g2' });
  });

  it('selects by 1-based index from the last listed games', () => {
    const result = resolveBotCurrentGame({
      games,
      currentGameId: undefined,
      listedGameIds: ['g1', 'g2', 'g3'],
      requestedIndex: 3,
    });
    assert.deepEqual(result, { kind: 'game', gameId: 'g3' });
  });

  it('rejects an index outside the list', () => {
    const result = resolveBotCurrentGame({
      games,
      listedGameIds: ['g1', 'g2'],
      requestedIndex: 5,
    });
    assert.equal(result.kind, 'bad-index');
  });

  it('returns empty when the user has no games', () => {
    const result = resolveBotCurrentGame({
      games: [],
      currentGameId: undefined,
    });
    assert.equal(result.kind, 'empty');
  });
});
