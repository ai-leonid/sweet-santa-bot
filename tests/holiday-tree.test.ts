import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  TOY_COLORS,
  TOY_COLOR_COUNT,
  TREE_TOY_SLOT_COUNT,
  findNewParticipantIds,
  getToyPlacement,
  getTreeState,
  toyBadgeIndex,
  toyColorIndex,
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

describe('toyColorIndex', () => {
  it('палитра игрушек содержит 8 разных цветов', () => {
    assert.equal(TOY_COLOR_COUNT, 8);
    assert.equal(TOY_COLORS.length, 8);
    assert.equal(new Set(TOY_COLORS).size, 8);
  });

  it('дает один и тот же цвет одному участнику', () => {
    assert.equal(toyColorIndex('part-42'), toyColorIndex('part-42'));
    const index = toyColorIndex('part-42');
    assert.equal(index >= 0 && index < TOY_COLOR_COUNT, true);
  });

  it('на большой выборке id встречаются все 8 цветов', () => {
    const seen = new Set<number>();
    for (let index = 0; index < 200; index += 1) {
      seen.add(toyColorIndex(`part-${index}`));
    }
    assert.equal(seen.size, 8);
  });
});
