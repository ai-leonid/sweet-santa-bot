import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lobbyActionsKeyboard } from '../src/lib/bot/keyboards';

function lobbyButtons(actions: Parameters<typeof lobbyActionsKeyboard>[0]) {
  const keyboard = lobbyActionsKeyboard(actions);
  assert.ok(keyboard);
  return keyboard.inline_keyboard.flat();
}

describe('lobbyActionsKeyboard', () => {
  it('always ends with My games even when there are no game actions', () => {
    const buttons = lobbyButtons([]);
    const last = buttons[buttons.length - 1];
    assert.ok(last);
    assert.equal(last.text, 'Мои игры');
    assert.equal('callback_data' in last ? last.callback_data : undefined, 'home:games');
  });

  it('keeps creator draft actions and still ends with My games', () => {
    const labels = lobbyButtons(['invite', 'offline', 'stop', 'draw']).map((button) => button.text);
    assert.deepEqual(labels, [
      'Пригласить',
      'Добавить оффлайн',
      'Стоп-листы',
      'Жеребьевка',
      'Мои игры',
    ]);
  });

  it('keeps the gift button and still ends with My games', () => {
    const labels = lobbyButtons(['gift']).map((button) => button.text);
    assert.deepEqual(labels, ['Открыть подарок', 'Мои игры']);
  });
});
