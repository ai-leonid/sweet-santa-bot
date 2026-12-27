import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatGamesList, formatLobbyText } from '../src/lib/bot/copy';

describe('formatGamesList', () => {
  it('numbers games and never prints a gift receiver', () => {
    const text = formatGamesList([
      {
        id: 'g1',
        title: 'Office',
        status: 'COMPLETED',
        archivedAt: null,
        participantCount: 4,
      },
    ]);
    assert.equal(text.includes('1. Office'), true);
    assert.equal(text.includes('Жеребьевка прошла'), true);
    assert.equal(/подопечн|дарит|receiver/i.test(text), false);
  });
});

describe('formatLobbyText', () => {
  it('hides invite code from a regular member', () => {
    const text = formatLobbyText({
      title: 'Office',
      status: 'DRAFT',
      isCreator: false,
      inviteCode: null,
      participants: [
        { name: 'Анна', handle: '@anna', isOffline: false },
      ],
    });
    assert.equal(text.includes('ABCD1234'), false);
    assert.equal(text.includes('1. Анна'), true);
  });

  it('shows invite code to the creator in draft', () => {
    const text = formatLobbyText({
      title: 'Office',
      status: 'DRAFT',
      isCreator: true,
      inviteCode: 'ABCD1234',
      participants: [
        { name: 'Анна', handle: '@anna', isOffline: false },
      ],
    });
    assert.equal(text.includes('ABCD1234'), true);
  });
});
