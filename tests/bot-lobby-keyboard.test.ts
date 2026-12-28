import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { NAV_BACK_DATA, NAV_HOME_DATA } from '../src/lib/bot/nav';
import { lobbyActionsKeyboard } from '../src/lib/bot/keyboards';

function callbackData(button: { text: string } | undefined) {
  if (!button || !('callback_data' in button)) return undefined;
  return button.callback_data;
}

function lobbyButtons(actions: Parameters<typeof lobbyActionsKeyboard>[0]) {
  return lobbyActionsKeyboard(actions).inline_keyboard.flat();
}

describe('lobbyActionsKeyboard', () => {
  it('always ends with Back and Home even when there are no game actions', () => {
    const buttons = lobbyButtons([]);
    assert.equal(callbackData(buttons[0]), NAV_BACK_DATA);
    assert.equal(callbackData(buttons[1]), NAV_HOME_DATA);
  });

  it('keeps creator draft actions and still ends with Back and Home', () => {
    const buttons = lobbyButtons(['invite', 'offline', 'stop', 'draw']);
    assert.deepEqual(buttons.slice(0, 4).map((button) => button.text), [
      'Пригласить',
      'Добавить оффлайн',
      'Стоп-листы',
      'Жеребьевка',
    ]);
    assert.equal(callbackData(buttons.at(-2)), NAV_BACK_DATA);
    assert.equal(callbackData(buttons.at(-1)), NAV_HOME_DATA);
  });

  it('keeps the gift button and still ends with Back and Home', () => {
    const buttons = lobbyButtons(['gift']);
    assert.equal(buttons[0]?.text, 'Открыть подарок');
    assert.equal(callbackData(buttons.at(-2)), NAV_BACK_DATA);
    assert.equal(callbackData(buttons.at(-1)), NAV_HOME_DATA);
  });
});
