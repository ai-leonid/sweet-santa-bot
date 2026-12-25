import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  TREE_PAGE_SIZE,
  findNewParticipantIds,
  formatTreePageLabel,
  getTreePageItems,
  getTreeState,
  toyBadgeIndex,
} from '../src/lib/holiday/tree';

describe('getTreeState', () => {
  it('для пустого состава не вешает гирлянду, звезду и подарки', () => {
    assert.deepEqual(getTreeState(0, 'DRAFT'), {
      hasLights: false,
      hasStar: false,
      hasGifts: false,
      pageCount: 0,
    });
  });

  it('для одного участника оставляет заснеженную ель без огней', () => {
    assert.deepEqual(getTreeState(1, 'DRAFT'), {
      hasLights: false,
      hasStar: false,
      hasGifts: false,
      pageCount: 1,
    });
  });

  it('с двумя участниками зажигает гирлянду без звезды', () => {
    assert.deepEqual(getTreeState(2, 'DRAFT'), {
      hasLights: true,
      hasStar: false,
      hasGifts: false,
      pageCount: 1,
    });
  });

  it('с тремя и более участниками показывает сияющую звезду', () => {
    assert.equal(getTreeState(3, 'DRAFT').hasStar, true);
    assert.equal(getTreeState(4, 'DRAFT').hasStar, true);
    assert.equal(getTreeState(3, 'DRAFT').hasLights, true);
  });

  it('после жеребьевки кладет коробки под елку', () => {
    assert.equal(getTreeState(4, 'COMPLETED').hasGifts, true);
    assert.equal(getTreeState(4, 'DRAFT').hasGifts, false);
    assert.equal(getTreeState(4, 'STARTED').hasGifts, false);
  });

  it('делит игрушки на страницы по 6, не ограничивая число игроков', () => {
    assert.equal(TREE_PAGE_SIZE, 6);
    assert.equal(getTreeState(6, 'DRAFT').pageCount, 1);
    assert.equal(getTreeState(7, 'DRAFT').pageCount, 2);
    assert.equal(getTreeState(12, 'DRAFT').pageCount, 2);
    assert.equal(getTreeState(30, 'DRAFT').pageCount, 5);
  });
});

describe('getTreePageItems', () => {
  it('сохраняет исходный порядок и отдает не больше шести игрушек', () => {
    const ids = Array.from({ length: 18 }, (_, index) => `p${index + 1}`);
    assert.deepEqual(getTreePageItems(ids, 0), ids.slice(0, 6));
    assert.deepEqual(getTreePageItems(ids, 1), ids.slice(6, 12));
    assert.deepEqual(getTreePageItems(ids, 2), ids.slice(12, 18));
  });

  it('на неизвестной странице возвращает пустой набор', () => {
    assert.deepEqual(getTreePageItems(['a', 'b'], 3), []);
  });
});

describe('formatTreePageLabel', () => {
  it('подписывает набор как 1-6 из 18', () => {
    assert.equal(formatTreePageLabel(0, 18), '1-6 из 18');
    assert.equal(formatTreePageLabel(1, 18), '7-12 из 18');
    assert.equal(formatTreePageLabel(2, 18), '13-18 из 18');
    assert.equal(formatTreePageLabel(0, 4), '1-4 из 4');
  });
});

describe('findNewParticipantIds', () => {
  it('на первом ответе не подсвечивает никого', () => {
    assert.deepEqual(findNewParticipantIds(null, ['a', 'b']), []);
  });

  it('на следующем ответе той же игры находит новые id', () => {
    assert.deepEqual(findNewParticipantIds(['a', 'b'], ['a', 'b', 'c']), ['c']);
  });

  it('не считает старых участников новыми при смене порядка', () => {
    assert.deepEqual(findNewParticipantIds(['a', 'b'], ['b', 'a']), []);
  });
});

describe('toyBadgeIndex', () => {
  it('дает один и тот же значок одному участнику', () => {
    assert.equal(toyBadgeIndex('part-42'), toyBadgeIndex('part-42'));
    assert.equal(toyBadgeIndex('part-42') >= 0 && toyBadgeIndex('part-42') <= 3, true);
  });
});
