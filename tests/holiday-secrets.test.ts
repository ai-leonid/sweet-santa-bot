import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BLIZZARD_MS,
  COOKIE_EAT_MS,
  DISCO_MS,
  MANUAL_REPEAT_MS,
  SANTA_PEEK_MS,
  SCENE_FADE_MS,
  SECRET_IDS,
  SLEIGH_TOTAL_MS,
  TAP_GAP_MS,
  TAP_NEEDED,
  canReplaceScene,
  chooseRareScene,
  createSecretsEngine,
  isRandomBlocked,
  isSecretId,
  matchSecretTitle,
  reduceSecrets,
  registerTap,
  resetTapSeries,
  shouldDecideScheduledAppearance,
  shouldShowCookie,
  type SceneBlockers,
  type SecretsEngineState,
} from '../src/lib/holiday/secrets';
import { emptyProgress } from '../src/lib/holiday/progress';
import { secretSceneText } from '../src/lib/holiday/copy';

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
    today: '2026-12-26',
    progress: emptyProgress(),
  }).state;
}

function tapSecret(
  state: SecretsEngineState,
  target: keyof typeof TAP_NEEDED,
  now: number,
  participantCount?: number,
): SecretsEngineState {
  return reduceSecrets(state, {
    type: 'tap-secret',
    now,
    target,
    participantCount,
  }).state;
}

function tapTimes(
  state: SecretsEngineState,
  target: keyof typeof TAP_NEEDED,
  count: number,
  start: number,
  participantCount?: number,
): SecretsEngineState {
  let next = state;
  for (let index = 0; index < count; index += 1) {
    next = tapSecret(next, target, start + index * 400, participantCount);
  }
  return next;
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
    state = reduceSecrets(state, { type: 'occupy', now: 40_000, kind: 'sleigh' }).state;
    state = reduceSecrets(state, { type: 'tick', now: 45_000 }).state;
    assert.equal(state.occupant?.kind, 'sleigh');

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

describe('C2 rare scenes', () => {
  it('выбирает не больше одной редкой сцены', () => {
    assert.equal(chooseRareScene(0), 'golden-flake');
    assert.equal(chooseRareScene(0.099), 'golden-flake');
    assert.equal(chooseRareScene(0.10), 'sleigh');
    assert.equal(chooseRareScene(0.30), null);
    assert.equal(chooseRareScene(0.999), null);
  });

  it('проверяет дневной лимит до показа саней и золотой снежинки', () => {
    const saved = emptyProgress();
    saved.lastRareDates = { sleigh: '2026-12-26' };
    let state = reduceSecrets(createSecretsEngine(), {
      type: 'auth',
      userId: 'user-1',
      now: 0,
      today: '2026-12-26',
      progress: saved,
    }).state;
    state = reduceSecrets(state, { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'schedule-random', now: 0, roll: 0.2 }).state;
    assert.equal(state.occupant, null);
    assert.equal(state.progress.lastRareDates.sleigh, '2026-12-26');
  });

  it('ставит дневную отметку в момент показа, а не только после нажатия', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'schedule-random', now: 0, roll: 0.05 }).state;
    assert.equal(state.occupant?.kind, 'golden-flake');
    assert.equal(state.progress.lastRareDates['golden-flake'], '2026-12-26');
    assert.equal(state.progress.found.includes('golden-flake'), false);
  });

  it('убирает сани после пролета и стоянки, снежинку через 15 секунд', () => {
    let sleigh = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    sleigh = reduceSecrets(sleigh, { type: 'schedule-random', now: 0, roll: 0.2 }).state;
    sleigh = reduceSecrets(sleigh, { type: 'tick', now: SLEIGH_TOTAL_MS - 1 }).state;
    assert.equal(sleigh.occupant?.kind, 'sleigh');
    sleigh = reduceSecrets(sleigh, { type: 'tick', now: SLEIGH_TOTAL_MS }).state;
    assert.equal(sleigh.occupant, null);
    assert.equal(sleigh.progress.found.includes('sleigh'), false);

    let flake = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    flake = reduceSecrets(flake, { type: 'schedule-random', now: 0, roll: 0.01 }).state;
    flake = reduceSecrets(flake, { type: 'tick', now: 14_999 }).state;
    assert.equal(flake.occupant?.kind, 'golden-flake');
    flake = reduceSecrets(flake, { type: 'tick', now: 15_000 }).state;
    assert.equal(flake.occupant, null);
  });
});

describe('C2 cookie lobby', () => {
  it('показывает печенье при шансе 30 процентов и не повторяет до следующего входа', () => {
    assert.equal(shouldShowCookie(0.299), true);
    assert.equal(shouldShowCookie(0.30), false);

    let state = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    state = reduceSecrets(state, { type: 'schedule-cookie', now: 0, roll: 0.29 }).state;
    assert.equal(state.occupant?.kind, 'cookie');

    state = reduceSecrets(state, { type: 'collect', now: 200 }).state;
    state = reduceSecrets(state, { type: 'tick', now: 200 + COOKIE_EAT_MS }).state;
    assert.equal(state.progress.found.includes('cookie'), true);
    assert.equal(state.overlay?.id, 'cookie');

    state = reduceSecrets(state, { type: 'close-overlay', now: 2_000 }).state;
    state = reduceSecrets(state, { type: 'schedule-cookie', now: 2_100, roll: 0.01 }).state;
    assert.equal(state.occupant, null);

    state = reduceSecrets(state, { type: 'page', page: 'home', now: 3_000 }).state;
    state = reduceSecrets(state, { type: 'page', page: 'lobby', now: 3_100 }).state;
    state = reduceSecrets(state, { type: 'schedule-cookie', now: 3_100, roll: 0.01 }).state;
    assert.equal(state.occupant?.kind, 'cookie');
  });
});

describe('C2 tap secrets', () => {
  it('открывает Санту после 5 касаний и прячет через 2 секунды', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = tapTimes(state, 'santa', 4, 0);
    assert.equal(state.overlay, null);

    state = tapSecret(state, 'santa', 1_600);
    assert.equal(state.overlay?.id, 'santa');
    assert.equal(state.progress.found.includes('santa'), true);

    state = reduceSecrets(state, { type: 'tick', now: 1_600 + SANTA_PEEK_MS }).state;
    assert.equal(state.overlay, null);
  });

  it('запускает бурю после 3 нажатий на снежинку', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = tapTimes(state, 'blizzard', 3, 0);
    assert.equal(state.overlay?.id, 'blizzard');
    assert.equal(state.progress.found.includes('blizzard'), true);
  });

  it('метель и дискотека сначала затухают и только потом пропадают', () => {
    let blizzard = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    blizzard = tapTimes(blizzard, 'blizzard', 3, 0);
    const blizzardEnd = 800 + BLIZZARD_MS;
    blizzard = reduceSecrets(blizzard, { type: 'tick', now: blizzardEnd - SCENE_FADE_MS }).state;
    assert.equal(blizzard.overlay?.id, 'blizzard');
    assert.equal(blizzard.overlay?.fading, true);

    blizzard = reduceSecrets(blizzard, { type: 'tick', now: blizzardEnd }).state;
    assert.equal(blizzard.overlay, null);

    let disco = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    disco = tapTimes(disco, 'disco', 7, 0, 3);
    disco = reduceSecrets(disco, { type: 'close-overlay', now: 2_500 }).state;
    assert.equal(disco.overlay?.id, 'disco');
    assert.equal(disco.overlay?.fading, true);

    disco = reduceSecrets(disco, { type: 'tick', now: 2_500 + SCENE_FADE_MS }).state;
    assert.equal(disco.overlay, null);
  });

  it('включает дискотеку только при 3 и более участниках и не трогает жеребьевку', () => {
    let few = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    few = tapTimes(few, 'disco', 7, 0, 2);
    assert.equal(few.overlay, null);

    let enough = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    enough = tapTimes(enough, 'disco', 7, 0, 3);
    assert.equal(enough.overlay?.id, 'disco');
    assert.equal(enough.progress.found.includes('disco'), true);
  });

  it('открывает открытку после 7 нажатий на подпись Sweet Santa', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = tapTimes(state, 'postcard', 7, 0);
    assert.equal(state.overlay?.id, 'postcard');
    assert.equal(state.progress.found.includes('postcard'), true);
  });

  it('держит паузу 10 секунд перед повтором той же ручной сцены', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = tapTimes(state, 'santa', 5, 0);
    state = reduceSecrets(state, { type: 'tick', now: SANTA_PEEK_MS + 1_600 }).state;
    assert.equal(state.overlay, null);

    state = tapTimes(state, 'santa', 5, SANTA_PEEK_MS + 1_700);
    assert.equal(state.overlay, null);

    const later = SANTA_PEEK_MS + 1_600 + MANUAL_REPEAT_MS;
    state = tapTimes(state, 'santa', 5, later);
    assert.equal(state.overlay?.id, 'santa');
  });

  it('сбрасывает серию касаний при смене страницы', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = tapTimes(state, 'santa', 4, 0);
    state = reduceSecrets(state, { type: 'page', page: 'lobby', now: 2_000 }).state;
    state = tapSecret(state, 'santa', 2_100);
    assert.equal(state.overlay, null);
    assert.equal(state.tap.count, 1);
  });
});

describe('C2 secret titles', () => {
  it('сравнивает название после обрезки, схлопывания пробелов и нижнего регистра', () => {
    assert.equal(matchSecretTitle('  ХО-хо-хо  '), 'ho-ho-ho');
    assert.equal(matchSecretTitle('северный  полюс'), 'north-pole');
    assert.equal(matchSecretTitle('Операция Мандарин'), null);
    assert.equal(matchSecretTitle('404'), 'missing');
  });

  it('засчитывает одну находку по фактическому названию и не увеличивает мандарины', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, { type: 'created-title', now: 100, title: '  Мандарин ' }).state;
    assert.equal(state.overlay?.id, 'title');
    assert.equal(state.overlay?.titleKey, 'mandarin');
    assert.equal(state.progress.found.includes('title'), true);
    assert.equal(state.progress.mandarins, 0);

    state = reduceSecrets(state, { type: 'close-overlay', now: 200 }).state;
    state = reduceSecrets(state, { type: 'created-title', now: 300, title: 'оливье' }).state;
    assert.equal(state.overlay?.titleKey, 'olivier');
    assert.deepEqual(state.progress.found.filter((id) => id === 'title'), ['title']);
  });

  it('держит тексты сцен из словаря', () => {
    assert.equal(secretSceneText({ id: 'santa' }), 'Хо-хо-хо! Ты меня нашел!');
    assert.equal(secretSceneText({ id: 'mandarin' }), 'Мандарин найден! +1 к новогоднему настроению');
    assert.equal(secretSceneText({ id: 'cookie' }), 'Спасибо! Теперь хватит сил еще на 347 подарков');
    assert.equal(secretSceneText({ id: 'golden-flake' }), 'Ты поймал новогоднее чудо! Загадывай желание');
    assert.equal(
      secretSceneText({ id: 'postcard' }),
      'Спасибо, что создаете праздник друг для друга. Пусть в новом году у каждого найдется свой Тайный Санта!',
    );
    assert.equal(secretSceneText({ id: 'title', titleKey: 'olivier' }), 'Шеф-повар Санты одобряет. Горошек на месте!');
    assert.equal(secretSceneText({ id: 'title', titleKey: 'missing' }), 'Санта не найден. Возможно, застрял в дымоходе');
  });
});

describe('C2 collect messages', () => {
  it('после сбора мандарина, саней, снежинки и оленя открывает ответ сцены', () => {
    let mandarin = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    mandarin = reduceSecrets(mandarin, { type: 'tick', now: 8_000 }).state;
    const appearanceId = mandarin.occupant?.appearanceId ?? '';
    mandarin = reduceSecrets(mandarin, { type: 'collect', now: 8_100, appearanceId }).state;
    assert.equal(mandarin.overlay?.id, 'mandarin');
    assert.equal(mandarin.progress.mandarins, 1);

    let sleigh = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    sleigh = reduceSecrets(sleigh, { type: 'schedule-random', now: 0, roll: 0.2 }).state;
    sleigh = reduceSecrets(sleigh, { type: 'collect', now: 100 }).state;
    assert.equal(sleigh.overlay?.id, 'sleigh');
    assert.equal(sleigh.progress.found.includes('sleigh'), true);

    let deer = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    deer = reduceSecrets(deer, { type: 'occupy', now: 0, kind: 'deer' }).state;
    deer = reduceSecrets(deer, { type: 'collect', now: 50 }).state;
    assert.equal(deer.overlay?.id, 'deer');
    assert.equal(deer.progress.found.includes('deer'), true);
  });
});

describe('calendar scene', () => {
  it('запускает календарную сцену, отмечает дату и не перекрывает открытый результат', () => {
    let state = reduceSecrets(boot(0), { type: 'page', page: 'home', now: 0 }).state;
    state = reduceSecrets(state, {
      type: 'calendar-scene',
      now: 10,
      kind: 'salute',
      dateKey: '2027-01-01',
    }).state;
    assert.equal(state.overlay?.id, 'calendar');
    assert.equal(state.overlay?.calendarKind, 'salute');
    assert.equal(state.progress.lastCelebrationDate, '2027-01-01');

    let blocked = reduceSecrets(boot(0), { type: 'page', page: 'lobby', now: 0 }).state;
    blocked = reduceSecrets(blocked, {
      type: 'blockers',
      now: 1,
      blockers: {
        hasError: false,
        isFormOpen: false,
        isDrawOrResult: true,
        isLoading: false,
        isTyping: false,
        isBackground: false,
      },
    }).state;
    blocked = reduceSecrets(blocked, {
      type: 'calendar-scene',
      now: 2,
      kind: 'salute',
      dateKey: '2027-01-01',
    }).state;
    assert.equal(blocked.overlay, null);
    assert.equal(blocked.progress.lastCelebrationDate, null);
  });
});

