import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACHIEVEMENTS,
  SECRET_CATALOG,
  canOpenSecretsGallery,
  foundSecretCount,
  listAchievementStates,
  listSecretCards,
} from '../src/lib/holiday/achievements';
import { emptyProgress, recordFind, type SecretId } from '../src/lib/holiday/progress';

describe('holiday achievements', () => {
  it('открывает витрину только после первой находки', () => {
    assert.equal(canOpenSecretsGallery(emptyProgress()), false);
    assert.equal(canOpenSecretsGallery(recordFind(emptyProgress(), 'santa').progress), true);
  });

  it('считает уникальные секреты и вместо вопросов дает намеки закрытых карточек', () => {
    const emptyCards = listSecretCards(emptyProgress());
    assert.equal(emptyCards.length, 10);
    assert.equal(foundSecretCount(emptyProgress()), 0);
    assert.equal(emptyCards.every((card) => card.title !== '???'), true);
    assert.equal(emptyCards.every((card) => card.found === false), true);
    assert.equal(emptyCards.every((card) => card.title.length > 8), true);
    assert.equal(emptyCards.some((card) => card.title === SECRET_CATALOG.santa), false);

    const one = recordFind(emptyProgress(), 'santa').progress;
    const cards = listSecretCards(one);
    const santa = cards.find((card) => card.id === 'santa');
    const blizzard = cards.find((card) => card.id === 'blizzard');
    assert.equal(foundSecretCount(one), 1);
    assert.equal(santa?.found, true);
    assert.equal(santa?.title, SECRET_CATALOG.santa);
    assert.equal(santa?.reveal?.includes('шапк'), true);
    assert.equal(blizzard?.found, false);
    assert.equal(blizzard?.title.includes('снежинк'), true);
    assert.equal(blizzard?.reveal, null);
  });

  it('не считает дубли находок и отделяет награды от счетчика секретов', () => {
    let progress = emptyProgress();
    progress = recordFind(progress, 'sleigh').progress;
    progress = recordFind(progress, 'sleigh').progress;
    progress = recordFind(progress, 'blizzard').progress;
    progress = { ...progress, mandarins: 9 };

    assert.equal(foundSecretCount(progress), 2);
    const awards = listAchievementStates(progress);
    assert.equal(awards.length, ACHIEVEMENTS.length);
    assert.equal(awards.find((item) => item.id === 'deer-hunter')?.unlocked, true);
    assert.equal(awards.find((item) => item.id === 'blizzard-lord')?.unlocked, true);
    assert.equal(awards.find((item) => item.id === 'mandarin-magnate')?.unlocked, false);
    assert.equal(awards.find((item) => item.id === 'chief-wizard')?.unlocked, false);
    assert.equal(awards.find((item) => item.id === 'mandarin-magnate')?.title, 'Мандариновый магнат');
    assert.equal(awards.every((item) => item.title !== '???'), true);
    assert.equal(awards.find((item) => item.id === 'mandarin-magnate')?.hint.includes('10'), true);
  });

  it('открывает мандаринового магната на 10 и главного волшебника на 10 секретах', () => {
    const almost = { ...emptyProgress(), mandarins: 9, found: ['santa'] as SecretId[] };
    assert.equal(listAchievementStates(almost).find((item) => item.id === 'mandarin-magnate')?.unlocked, false);

    const magnate = { ...emptyProgress(), mandarins: 10, found: ['mandarin'] as SecretId[] };
    assert.equal(listAchievementStates(magnate).find((item) => item.id === 'mandarin-magnate')?.unlocked, true);

    const nineSecrets = {
      ...emptyProgress(),
      found: ['santa', 'blizzard', 'sleigh', 'mandarin', 'disco', 'cookie', 'title', 'golden-flake', 'deer'] as SecretId[],
    };
    assert.equal(listAchievementStates(nineSecrets).find((item) => item.id === 'chief-wizard')?.unlocked, false);

    const tenSecrets = {
      ...emptyProgress(),
      found: ['santa', 'blizzard', 'sleigh', 'mandarin', 'disco', 'cookie', 'title', 'golden-flake', 'deer', 'postcard'] as SecretId[],
    };
    assert.equal(foundSecretCount(tenSecrets), 10);
    assert.equal(listAchievementStates(tenSecrets).find((item) => item.id === 'chief-wizard')?.unlocked, true);
  });
});
