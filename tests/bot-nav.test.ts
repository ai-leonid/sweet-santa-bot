import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  NAV_BACK_DATA,
  NAV_BACK_LABEL,
  NAV_HOME_DATA,
  NAV_HOME_LABEL,
  parentNavScreen,
} from '../src/lib/bot/nav';
import {
  emptyGamesKeyboard,
  gamePickKeyboard,
  helpKeyboard,
  lobbyActionsKeyboard,
  navKeyboard,
  participantPickKeyboard,
  stopMenuKeyboard,
  yesNoKeyboard,
} from '../src/lib/bot/keyboards';

function lastRow(keyboard: { inline_keyboard: Array<Array<{ text: string; callback_data?: string }>> }) {
  const row = keyboard.inline_keyboard[keyboard.inline_keyboard.length - 1];
  assert.ok(row);
  return row;
}

describe('parentNavScreen', () => {
  it('returns games list from lobby and home from games list', () => {
    assert.equal(parentNavScreen('lobby'), 'games');
    assert.equal(parentNavScreen('games'), 'home');
    assert.equal(parentNavScreen('create'), 'home');
    assert.equal(parentNavScreen('join'), 'home');
    assert.equal(parentNavScreen('help'), 'home');
  });

  it('returns lobby from game actions and stop-list root', () => {
    assert.equal(parentNavScreen('invite'), 'lobby');
    assert.equal(parentNavScreen('offline_name'), 'lobby');
    assert.equal(parentNavScreen('draw_confirm'), 'lobby');
    assert.equal(parentNavScreen('stop_who'), 'lobby');
  });

  it('walks nested stop-list and confirm screens one step back', () => {
    assert.equal(parentNavScreen('stop_menu'), 'stop_who');
    assert.equal(parentNavScreen('stop_add'), 'stop_menu');
    assert.equal(parentNavScreen('stop_mutual'), 'stop_add');
    assert.equal(parentNavScreen('rename_name'), 'rename_pick');
    assert.equal(parentNavScreen('kick_confirm'), 'kick_pick');
  });
});

describe('nav buttons', () => {
  it('puts icon Back and Home on a bare nav keyboard', () => {
    const row = lastRow(navKeyboard());
    assert.equal(row[0]?.text, NAV_BACK_LABEL);
    assert.equal(row[0]?.callback_data, NAV_BACK_DATA);
    assert.equal(row[1]?.text, NAV_HOME_LABEL);
    assert.equal(row[1]?.callback_data, NAV_HOME_DATA);
  });

  it('adds Back and Home to games, lobby, confirms and stop lists', () => {
    const keyboards = [
      emptyGamesKeyboard(),
      gamePickKeyboard(2),
      lobbyActionsKeyboard([]),
      lobbyActionsKeyboard(['gift']),
      yesNoKeyboard('draw'),
      participantPickKeyboard('stw', 3),
      stopMenuKeyboard(true),
      helpKeyboard(),
    ];

    for (const keyboard of keyboards) {
      const row = lastRow(keyboard);
      assert.equal(row[0]?.callback_data, NAV_BACK_DATA);
      assert.equal(row[1]?.callback_data, NAV_HOME_DATA);
    }
  });
});
