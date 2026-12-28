import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatGamesList,
  formatLobbyText,
  formatStopListText,
  formatStopWhoText,
  HELP_TEXT,
  HOME_TEXT,
  STOP_MUTUAL_PROMPT,
  STOP_WHO_PROMPT,
  UNKNOWN_TEXT,
} from '../src/lib/bot/copy';

describe('HOME_TEXT', () => {
  it('does not dump the command list', () => {
    assert.equal(HOME_TEXT.includes('/new'), false);
    assert.equal(HOME_TEXT.includes('/draw'), false);
    assert.equal(HOME_TEXT.includes('/help'), true);
    assert.equal(HOME_TEXT.includes('Тайный Санта'), true);
  });
});

describe('UNKNOWN_TEXT', () => {
  it('points to create, join or games without a command dump', () => {
    assert.equal(UNKNOWN_TEXT.includes('/new'), false);
    assert.equal(/создать|войти|список/i.test(UNKNOWN_TEXT), true);
  });
});

describe('HELP_TEXT', () => {
  it('keeps the full command list and describes /start as the home menu', () => {
    assert.equal(HELP_TEXT.includes('/start - главное меню'), true);
    assert.equal(HELP_TEXT.includes('/draw'), true);
    assert.equal(HELP_TEXT.includes('/offlinegifts'), true);
  });

  it('lists /stop and does not mention /ban', () => {
    assert.equal(HELP_TEXT.includes('/stop'), true);
    assert.equal(HELP_TEXT.includes('/ban'), false);
    assert.equal(HELP_TEXT.includes('Стоп-листы пока удобнее в Mini App'), false);
  });
});

describe('formatGamesList empty', () => {
  it('does not require slash commands when there are no games', () => {
    const text = formatGamesList([]);
    assert.equal(text.includes('/new'), false);
    assert.equal(text.includes('/join'), false);
    assert.equal(/игр пока нет/i.test(text), true);
  });
});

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

  it('does not print an offline participant id', () => {
    const text = formatLobbyText({
      title: 'Office',
      status: 'DRAFT',
      isCreator: true,
      inviteCode: 'ABCD1234',
      participants: [
        { name: 'Передача', handle: '', isOffline: true },
      ],
    });
    assert.equal(text.includes('1. Передача, оффлайн'), true);
    assert.equal(text.includes('id '), false);
  });
});

describe('formatStopWhoText', () => {
  it('asks whose stop list to open and numbers the roster', () => {
    const text = formatStopWhoText([
      { name: 'Анна', handle: '@anna' },
      { name: 'Борис', handle: '@boris' },
    ]);
    assert.equal(text.includes(STOP_WHO_PROMPT), true);
    assert.equal(text.includes('1. Анна · @anna'), true);
    assert.equal(text.includes('2. Борис · @boris'), true);
  });

  it('lists an offline participant by name only', () => {
    const text = formatStopWhoText([
      { name: 'Передача', handle: '' },
    ]);
    assert.equal(text.includes('1. Передача'), true);
    assert.equal(text.includes(' · '), false);
  });
});

describe('formatStopListText', () => {
  it('says the list is empty', () => {
    const text = formatStopListText({ whoName: 'Анна', items: [] });
    assert.equal(text.includes('Анна'), true);
    assert.equal(/стоп-лист пуст/i.test(text), true);
  });

  it('lists who the participant must not gift', () => {
    const text = formatStopListText({
      whoName: 'Анна',
      items: [{ name: 'Борис' }],
    });
    assert.equal(text.includes('1. Борис'), true);
    assert.equal(/подопечн|receiver/i.test(text), false);
  });
});

describe('STOP_MUTUAL_PROMPT', () => {
  it('asks about a mutual restriction', () => {
    assert.equal(STOP_MUTUAL_PROMPT, 'Запретить взаимно?');
  });
});
