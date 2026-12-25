import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SECRET_IDS,
  TAP_GAP_MS,
  canReplaceScene,
  createSecretsEngine,
  isRandomBlocked,
  isSecretId,
  reduceSecrets,
  registerTap,
  resetTapSeries,
  shouldDecideScheduledAppearance,
  type SceneBlockers,
  type SecretsEngineState,
} from '../src/lib/holiday/secrets';
import { emptyProgress } from '../src/lib/holiday/progress';

function openBlockers(): SceneBlockers {
  return {
    hasError: false,
    isFormOpen: false,
    isDrawOrResult: false,
    isLoading: false,
    isTyping: false,
    isBackground: false,
  };
}

function boot(now = 1_000): SecretsEngineState {
  return reduceSecrets(createSecretsEngine(), {
    type: 'auth',
    userId: 'user-1',
    now,
    progress: emptyProgress(),
  }).state;
}

describe('secret ids', () => {
  it('держит постоянные ID для всех десяти секретов', () => {
    assert.deepEqual(SECRET_IDS, [
      'santa',
      'blizzard',
      'sleigh',
      'mandarin',
      'disco',
      'cookie',
      'title',
      'golden-flake',
      'deer',
      'postcard',
    ]);
    assert.equal(isSecretId('santa'), true);
    assert.equal(isSecretId('hack'), false);
  });
});

describe('scheduled appearance', () => {
  it('решает случайное появление один раз и берет roll параметром', () => {
    assert.equal(shouldDecideScheduledAppearance(false, 0.2), true);
    assert.equal(shouldDecideScheduledAppearance(true, 0.2), false);
  });
});

describe('tap series', () => {
  it('считает касания одного элемента с паузой не больше секунды', () => {
    let series = resetTapSeries();
    let triggered = false;
    for (let index = 0; index < 5; index += 1) {
      const next = registerTap(series, 'santa', 1_000 + index * 400, 5);
      series = next.series;
      triggered = next.triggered;
    }
    assert.equal(triggered, true);
    assert.equal(series.count, 0);
  });

  it('сбрасывает серию при паузе больше секунды или смене цели', () => {
    let series = registerTap(resetTapSeries(), 'santa', 1_000, 5).series;
    series = registerTap(series, 'santa', 1_000 + TAP_GAP_MS + 1, 5).series;
    assert.equal(series.count, 1);

    series = registerTap(series, 'snowflake', 2_200, 3).series;
    assert.equal(series.target, 'snowflake');
    assert.equal(series.count, 1);
  });
});

describe('scene blockers', () => {
  it('запрещает случайные появления при модальном окне и других помехах', () => {
    assert.equal(isRandomBlocked(openBlockers()), false);
    assert.equal(isRandomBlocked({ ...openBlockers(), isFormOpen: true }), true);
    assert.equal(isRandomBlocked({ ...openBlockers(), hasError: true }), true);
    assert.equal(isRandomBlocked({ ...openBlockers(), isDrawOrResult: true }), true);
    assert.equal(isRandomBlocked({ ...openBlockers(), isLoading: true }), true);
    assert.equal(isRandomBlocked({ ...openBlockers(), isTyping: true }), true);
    assert.equal(isRandomBlocked({ ...openBlockers(), isBackground: true }), true);
  });

  it('держит приоритет сцен и не дает случайному декору перебить ручную пасхалку', () => {
    assert.equal(canReplaceScene(null, 'random'), true);
    assert.equal(canReplaceScene('random', 'manual'), true);
    assert.equal(canReplaceScene('manual', 'calendar'), true);
    assert.equal(canReplaceScene('calendar', 'draw-or-result'), true);
    assert.equal(canReplaceScene('draw-or-result', 'error-or-form'), true);
    assert.equal(canReplaceScene('manual', 'random'), false);
    assert.equal(canReplaceScene('error-or-form', 'manual'), false);
  });
});

describe('secrets engine', () => {
  it('не выбирает случайное событие повторно на следующем тике', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'schedule-random', now: 0, roll: 0.2 }).state;
    assert.equal(state.randomDecided, true);
    const firstKind = state.occupant?.kind ?? null;

    state = reduceSecrets(state, { type: 'schedule-random', now: 250, roll: 0.01 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 500 }).state;
    assert.equal(state.occupant?.kind ?? null, firstKind);
  });

  it('не запускает случайное появление при открытом диалоге и не копит очередь', () => {
    let state = reduceSecrets(boot(0), {
      type: 'blockers',
      now: 0,
      blockers: { ...openBlockers(), isFormOpen: true },
    }).state;
    state = reduceSecrets(state, { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'schedule-random', now: 0, roll: 0.05 }).state;
    assert.equal(state.occupant, null);
    assert.equal(state.overlay, null);

    state = reduceSecrets(state, { type: 'tick', now: 20_000 }).state;
    state = reduceSecrets(state, { type: 'blockers', now: 20_100, blockers: openBlockers() }).state;
    assert.equal(state.occupant, null);
    assert.equal(state.overlay, null);
  });

  it('не показывает две специальные сцены сразу', () => {
    let state = reduceSecrets(boot(), { type: 'manual-scene', now: 1_000, id: 'santa' }).state;
    assert.equal(state.overlay?.id, 'santa');

    state = reduceSecrets(state, { type: 'occupy', now: 1_100, kind: 'sleigh' }).state;
    assert.equal(state.overlay?.id, 'santa');
    assert.equal(state.occupant, null);
  });

  it('ставит мандарин через 8 секунд просмотра и не дублирует сбор', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 7_999 }).state;
    assert.equal(state.occupant, null);

    state = reduceSecrets(state, { type: 'tick', now: 8_000 }).state;
    assert.equal(state.occupant?.kind, 'mandarin');
    const appearanceId = state.occupant?.kind === 'mandarin' ? state.occupant.appearanceId : '';

    state = reduceSecrets(state, { type: 'collect', now: 8_100, appearanceId }).state;
    assert.equal(state.progress.mandarins, 1);
    const again = reduceSecrets(state, { type: 'collect', now: 8_150, appearanceId });
    assert.equal(again.state.progress.mandarins, 1);
  });

  it('начинает отсчет мандарина после освобождения места', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'occupy', now: 0, kind: 'sleigh' }).state;
    state = reduceSecrets(state, { type: 'tick', now: 8_000 }).state;
    assert.equal(state.occupant?.kind, 'sleigh');

    state = reduceSecrets(state, { type: 'release', now: 9_000 }).state;
    assert.equal(state.occupant, null);
    state = reduceSecrets(state, { type: 'tick', now: 16_999 }).state;
    assert.equal(state.occupant, null);
    state = reduceSecrets(state, { type: 'tick', now: 17_000 }).state;
    assert.equal(state.occupant?.kind, 'mandarin');
  });

  it('убирает несобранный мандарин и печенье через 15 секунд без прогресса', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 8_000 }).state;
    assert.equal(state.occupant?.kind, 'mandarin');
    state = reduceSecrets(state, { type: 'tick', now: 23_000 }).state;
    assert.equal(state.occupant, null);
    assert.equal(state.progress.mandarins, 0);

    state = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    state = reduceSecrets(state, { type: 'occupy', now: 0, kind: 'cookie' }).state;
    state = reduceSecrets(state, { type: 'tick', now: 15_000 }).state;
    assert.equal(state.occupant, null);
    assert.equal(state.progress.found.includes('cookie'), false);
  });

  it('считает простой оленя по действиям пользователя, не по декору', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'occupy', now: 1_000, kind: 'golden-flake' }).state;
    state = reduceSecrets(state, { type: 'tick', now: 45_000 }).state;
    assert.equal(state.occupant?.kind, 'golden-flake');

    state = reduceSecrets(state, { type: 'release', now: 45_100 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 45_200 }).state;
    assert.equal(state.occupant?.kind, 'deer');

    state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 8_000 }).state;
    state = reduceSecrets(state, { type: 'activity', now: 10_000 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 23_000 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 45_000 }).state;
    assert.notEqual(state.occupant?.kind, 'deer');
    state = reduceSecrets(state, { type: 'tick', now: 55_000 }).state;
    assert.equal(state.occupant?.kind, 'deer');
  });

  it('после сворачивания начинает отсчет оленя заново', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 8_000 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 23_000 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 30_000 }).state;
    state = reduceSecrets(state, { type: 'background', now: 30_100 }).state;
    state = reduceSecrets(state, { type: 'blockers', now: 30_200, blockers: openBlockers() }).state;
    state = reduceSecrets(state, { type: 'tick', now: 60_000 }).state;
    assert.notEqual(state.occupant?.kind, 'deer');
    state = reduceSecrets(state, { type: 'tick', now: 75_200 }).state;
    assert.equal(state.occupant?.kind, 'deer');
  });

  it('сбрасывает сцены и касания при смене пользователя', () => {
    let state = reduceSecrets(boot(), { type: 'page', page: 'home', now: 1_000 }).state;
    state = reduceSecrets(state, { type: 'tap-target', target: 'santa', now: 1_100 }).state;
    state = reduceSecrets(state, { type: 'manual-scene', now: 1_150, id: 'postcard' }).state;
    state = reduceSecrets(state, {
      type: 'auth',
      userId: 'user-2',
      now: 1_200,
      progress: emptyProgress(),
    }).state;
    assert.equal(state.tap.count, 0);
    assert.equal(state.overlay, null);
    assert.equal(state.occupant, null);
    assert.equal(state.userId, 'user-2');
    assert.deepEqual(state.progress.found, []);
  });

  it('до авторизации не держит чужой прогресс', () => {
    const saved = emptyProgress();
    saved.found = ['santa'];
    let state = reduceSecrets(createSecretsEngine(), {
      type: 'auth',
      userId: 'user-1',
      now: 1_000,
      progress: saved,
    }).state;
    assert.deepEqual(state.progress.found, ['santa']);

    state = reduceSecrets(state, {
      type: 'auth',
      userId: null,
      now: 1_100,
      progress: saved,
    }).state;
    assert.equal(state.userId, null);
    assert.deepEqual(state.progress.found, []);
    assert.equal(state.overlay, null);
  });
});
