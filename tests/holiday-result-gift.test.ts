import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  GIFT_OPEN_ERROR,
  createGiftViewState,
  reduceGiftView,
  shouldRenderReceiverName,
} from '../src/lib/holiday/result-gift';

describe('reduceGiftView', () => {
  it('до клика держит коробку закрытой без имени', () => {
    const start = createGiftViewState();
    assert.equal(start.phase, 'closed');
    assert.equal(start.receiverName, null);
    assert.equal(shouldRenderReceiverName(start), false);
  });

  it('клик из closed начинает загрузку и не шлет второй запрос', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' });
    assert.equal(loading.state.phase, 'loading');
    assert.equal(loading.effect, 'fetch-result');
    const again = reduceGiftView(loading.state, { type: 'open' });
    assert.equal(again.state.phase, 'loading');
    assert.equal(again.effect, 'none');
  });

  it('успех открывает открытку с именем', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' }).state;
    const next = reduceGiftView(loading, { type: 'success', receiverName: 'Мария' });
    assert.equal(next.state.phase, 'open');
    assert.equal(next.state.receiverName, 'Мария');
    assert.equal(shouldRenderReceiverName(next.state), true);
  });

  it('скрытие убирает имя из показа, повтор открывает из памяти', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' }).state;
    const open = reduceGiftView(loading, { type: 'success', receiverName: 'Мария' }).state;
    const hidden = reduceGiftView(open, { type: 'hide' });
    assert.equal(hidden.state.phase, 'hidden');
    assert.equal(shouldRenderReceiverName(hidden.state), false);
    const shown = reduceGiftView(hidden.state, { type: 'open' });
    assert.equal(shown.state.phase, 'open');
    assert.equal(shown.effect, 'none');
    assert.equal(shown.state.receiverName, 'Мария');
  });

  it('ошибка оставляет коробку закрытой и дает повторить', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' }).state;
    const failed = reduceGiftView(loading, { type: 'failure' });
    assert.equal(failed.state.phase, 'error');
    assert.equal(failed.state.receiverName, null);
    assert.equal(failed.state.message, GIFT_OPEN_ERROR);
    const retry = reduceGiftView(failed.state, { type: 'open' });
    assert.equal(retry.effect, 'fetch-result');
  });

  it('сворачивание прячет открытку и не раскрывает ее запоздалым ответом', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' }).state;
    const background = reduceGiftView(loading, { type: 'background' });
    assert.equal(background.state.phase, 'closed');
    const late = reduceGiftView(background.state, { type: 'success', receiverName: 'Мария' });
    assert.equal(late.state.phase, 'closed');
    assert.equal(shouldRenderReceiverName(late.state), false);

    const open = reduceGiftView(
      reduceGiftView(createGiftViewState(), { type: 'open' }).state,
      { type: 'success', receiverName: 'Мария' },
    ).state;
    const hiddenByBackground = reduceGiftView(open, { type: 'background' });
    assert.equal(hiddenByBackground.state.phase, 'hidden');
    assert.equal(shouldRenderReceiverName(hiddenByBackground.state), false);
  });

  it('смена участника сбрасывает результат', () => {
    const loading = reduceGiftView(createGiftViewState(), { type: 'open' }).state;
    const open = reduceGiftView(loading, { type: 'success', receiverName: 'Мария' }).state;
    const reset = reduceGiftView(open, { type: 'reset' });
    assert.equal(reset.state.phase, 'closed');
    assert.equal(reset.state.receiverName, null);
  });
});
