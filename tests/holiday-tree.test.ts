import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  TREE_TOY_SLOT_COUNT,
  findNewParticipantIds,
  getToyPlacement,
  getTreeState,
  toyBadgeIndex,
} from '../src/lib/holiday/tree';

describe('getTreeState', () => {
  it('для пустого состава не вешает гирлянду, звезду и подарки', () => {
    assert.deepEqual(getTreeState(0, 'DRAFT'), {
      hasLights: false,
      hasStar: false,
      hasGifts: false,
    });
  });

  it('для одного участника оставляет заснеженную ель без огней', () => {
    assert.deepEqual(getTreeState(1, 'DRAFT'), {
      hasLights: false,
      hasStar: false,
      hasGifts: false,
    });
  });

  it('с двумя участниками зажигает гирлянду без звезды', () => {
    assert.deepEqual(getTreeState(2, 'DRAFT'), {
      hasLights: true,
      hasStar: false,
      hasGifts: false,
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
});

describe('getToyPlacement', () => {
  it('первые шесть игрушек стоят на прежних местах без сдвига', () => {
    assert.equal(TREE_TOY_SLOT_COUNT, 6);
    assert.deepEqual(getToyPlacement(0), { left: '34%', top: '40%' });
    assert.deepEqual(getToyPlacement(1), { left: '66%', top: '40%' });
    assert.deepEqual(getToyPlacement(2), { left: '24%', top: '58%' });
    assert.deepEqual(getToyPlacement(3), { left: '76%', top: '58%' });
    assert.deepEqual(getToyPlacement(4), { left: '38%', top: '74%' });
    assert.deepEqual(getToyPlacement(5), { left: '62%', top: '74%' });
  });

  it('седьмая и дальше висят поверх первых слотов со сдвигом', () => {
    const first = getToyPlacement(0);
    const seventh = getToyPlacement(6);
    assert.notDeepEqual(seventh, first);
    assert.equal(seventh.top, '43%');
    assert.equal(getToyPlacement(7).top, '43%');
    assert.equal(getToyPlacement(12).top, '46%');
  });

  it('для любого числа участников дает место каждой игрушке', () => {
    const places = Array.from({ length: 18 }, (_, index) => getToyPlacement(index));
    assert.equal(places.length, 18);
    assert.equal(new Set(places.map((place) => `${place.left}:${place.top}`)).size >= 6, true);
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
