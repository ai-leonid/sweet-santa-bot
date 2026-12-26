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
  it('держит большой словарь уникальных названий до 80 символов', () => {
    assert.equal(TITLE_SUGGESTIONS.length >= 24, true);
    assert.equal(new Set(TITLE_SUGGESTIONS).size, TITLE_SUGGESTIONS.length);
    for (const title of TITLE_SUGGESTIONS) {
      assert.equal(title.length >= 1 && title.length <= 80, true);
    }
  });

  it('предлагает другое название при повторном клике', () => {
    const first = nextTitleSuggestion('');
    const second = nextTitleSuggestion(first);
    assert.equal(TITLE_SUGGESTIONS.includes(first as typeof TITLE_SUGGESTIONS[number]), true);
    assert.notEqual(first, second);
  });

  it('выбирает название по переданному random и не повторяет текущее', () => {
    const first = nextTitleSuggestion('нет такого', () => 0);
    const last = nextTitleSuggestion('нет такого', () => 0.999);
    assert.equal(first, TITLE_SUGGESTIONS[0]);
    assert.equal(last, TITLE_SUGGESTIONS[TITLE_SUGGESTIONS.length - 1]);

    const current = TITLE_SUGGESTIONS[0];
    const next = nextTitleSuggestion(current, () => 0);
    assert.notEqual(next, current);
    assert.equal(TITLE_SUGGESTIONS.includes(next as typeof TITLE_SUGGESTIONS[number]), true);
  });
});
