import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatParticipantsCount,
  gameStatusLabel,
  giftVariantIndex,
  nextTitleSuggestion,
  TITLE_SUGGESTIONS,
} from '../src/lib/holiday/game-style';

describe('giftVariantIndex', () => {
  it('держит один вариант упаковки для одного id', () => {
    const first = giftVariantIndex('game-42');
    const second = giftVariantIndex('game-42');
    assert.equal(first, second);
    assert.equal(first >= 0 && first <= 3, true);
  });

  it('не зависит от порядка списка', () => {
    const ids = ['aaa', 'bbb', 'ccc'];
    const forward = ids.map(giftVariantIndex);
    const reverse = [...ids].reverse().map(giftVariantIndex).reverse();
    assert.deepEqual(forward, reverse);
  });

  it('использует больше одного варианта упаковки', () => {
    const variants = new Set(
      ['gift-1', 'gift-2', 'gift-3', 'gift-4', 'gift-5', 'gift-6', 'gift-7', 'gift-8'].map(giftVariantIndex),
    );
    assert.equal(variants.size > 1, true);
  });
});

describe('gameStatusLabel', () => {
  it('переводит статусы без обещания врученных подарков', () => {
    assert.equal(gameStatusLabel('DRAFT'), 'Собираем компанию');
    assert.equal(gameStatusLabel('COMPLETED'), 'Жеребьевка прошла');
    assert.equal(gameStatusLabel('STARTED'), 'STARTED');
  });
});

describe('formatParticipantsCount', () => {
  it('склоняет число участников', () => {
    assert.equal(formatParticipantsCount(1), '1 участник');
    assert.equal(formatParticipantsCount(2), '2 участника');
    assert.equal(formatParticipantsCount(5), '5 участников');
    assert.equal(formatParticipantsCount(21), '21 участник');
  });
});

describe('nextTitleSuggestion', () => {
  it('предлагает другое название при повторном клике', () => {
    const first = nextTitleSuggestion('');
    const second = nextTitleSuggestion(first);
    assert.equal(TITLE_SUGGESTIONS.includes(first), true);
    assert.notEqual(first, second);
  });
});
