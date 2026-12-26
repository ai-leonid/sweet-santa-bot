import {
  SECRET_IDS,
  collectMandarin,
  emptyProgress,
  isSecretId,
  markCelebration,
  markRareDate,
  recordFind,
  type HolidayProgress,
  type SecretId,
} from './progress';
import type { CalendarSceneKind } from './calendar';

export { SECRET_IDS, isSecretId };
export type { SecretId };

export const TAP_GAP_MS = 1000;
export const MANDARIN_APPEAR_MS = 8000;
export const MANDARIN_NEXT_MS = 60_000;
export const PICKUP_TIMEOUT_MS = 15_000;
export const DEER_IDLE_MS = 45_000;
export const MANUAL_REPEAT_MS = 10_000;
export const SANTA_PEEK_MS = 2_000;
export const BLIZZARD_MS = 4_500;
export const DISCO_MS = 4_000;
export const SCENE_FADE_MS = 800;
export const SLEIGH_FLY_MS = 6_000;
export const SLEIGH_STAY_MS = 8_000;
export const SLEIGH_TOTAL_MS = SLEIGH_FLY_MS + SLEIGH_STAY_MS;
export const FLAKE_MS = 15_000;
export const COOKIE_EAT_MS = 1_200;
export const COOKIE_CHANCE = 0.30;
export const FIND_REPLY_MS = 3_000;
export const CALENDAR_SCENE_MS = 3_000;

export const TAP_NEEDED = {
  santa: 5,
  blizzard: 3,
  disco: 7,
  postcard: 7,
} as const;

export type SecretTapTarget = keyof typeof TAP_NEEDED;

export type TitleSecretKey =
  | 'ho-ho-ho'
  | 'mandarin'
  | 'snowman'
  | 'north-pole'
  | 'olivier'
  | 'missing';

const TITLE_SECRETS: Record<string, TitleSecretKey> = {
  'хо-хо-хо': 'ho-ho-ho',
  мандарин: 'mandarin',
  снеговик: 'snowman',
  'северный полюс': 'north-pole',
  оливье: 'olivier',
  '404': 'missing',
};

export type ScenePriority =
  | 'error-or-form'
  | 'draw-or-result'
  | 'calendar'
  | 'manual'
  | 'random';

export type SceneBlockers = {
  hasError: boolean;
  isFormOpen: boolean;
  isDrawOrResult: boolean;
  isLoading: boolean;
  isTyping: boolean;
  isBackground: boolean;
};

export type SecretsPage = 'none' | 'home' | 'lobby';

export type OccupantKind = 'sleigh' | 'golden-flake' | 'cookie' | 'mandarin' | 'deer';

export type SecretsOccupant = {
  kind: OccupantKind;
  startedAt: number;
  appearanceId: string;
  eating?: boolean;
};

export type SecretsOverlay = {
  id: SecretId | 'calendar';
  priority: ScenePriority;
  until?: number | null;
  titleKey?: TitleSecretKey | null;
  calendarKind?: CalendarSceneKind | null;
  fading?: boolean;
};

export type TapSeriesState = {
  target: string | null;
  count: number;
  lastTapAt: number | null;
};

export type SecretsEngineState = {
  userId: string | null;
  today: string | null;
  progress: HolidayProgress;
  tap: TapSeriesState;
  page: SecretsPage;
  blockers: SceneBlockers;
  overlay: SecretsOverlay | null;
  occupant: SecretsOccupant | null;
  randomDecided: boolean;
  cookieDecided: boolean;
  mandarinWaitFrom: number | null;
  mandarinSeq: number;
  lastCollectedAppearanceId: string | null;
  lastActivityAt: number;
  deerShownThisSession: boolean;
  pendingDeer: boolean;
  lastManualAt: Partial<Record<SecretId, number>>;
};

export type SecretsEvent =
  | {
    type: 'auth';
    userId: string | null;
    now: number;
    progress: HolidayProgress;
    today?: string;
  }
  | { type: 'page'; page: SecretsPage; now: number }
  | { type: 'tick'; now: number }
  | { type: 'blockers'; now: number; blockers: SceneBlockers }
  | { type: 'activity'; now: number }
  | { type: 'background'; now: number }
  | { type: 'occupy'; now: number; kind: OccupantKind; appearanceId?: string }
  | { type: 'release'; now: number }
  | { type: 'collect'; now: number; appearanceId?: string }
  | { type: 'tap-target'; now: number; target: string }
  | { type: 'tap-secret'; now: number; target: SecretTapTarget; participantCount?: number }
  | { type: 'schedule-random'; now: number; roll: number }
  | { type: 'schedule-cookie'; now: number; roll: number }
  | { type: 'created-title'; now: number; title: string }
  | { type: 'manual-scene'; now: number; id: SecretId }
  | { type: 'calendar-scene'; now: number; kind: CalendarSceneKind; dateKey: string }
  | { type: 'sync-progress'; now: number; progress: HolidayProgress }
  | { type: 'close-overlay'; now: number };

const PRIORITY_RANK: Record<ScenePriority, number> = {
  'error-or-form': 5,
  'draw-or-result': 4,
  calendar: 3,
  manual: 2,
  random: 1,
};

const MANUAL_TAP_IDS: Record<SecretTapTarget, SecretId> = {
  santa: 'santa',
  blizzard: 'blizzard',
  disco: 'disco',
  postcard: 'postcard',
};

export function openSceneBlockers(): SceneBlockers {
  return {
    hasError: false,
    isFormOpen: false,
    isDrawOrResult: false,
    isLoading: false,
    isTyping: false,
    isBackground: false,
  };
}

export function canReplaceScene(
  current: ScenePriority | null,
  next: ScenePriority,
): boolean {
  if (current === null) return true;
  return PRIORITY_RANK[next] > PRIORITY_RANK[current];
}

export function isRandomBlocked(blockers: SceneBlockers): boolean {
  return blockers.hasError
    || blockers.isFormOpen
    || blockers.isDrawOrResult
    || blockers.isLoading
    || blockers.isTyping
    || blockers.isBackground;
}

export function shouldDecideScheduledAppearance(
  alreadyDecided: boolean,
  roll: number,
): boolean {
  return !alreadyDecided && Number.isFinite(roll);
}

export function resetTapSeries(): TapSeriesState {
  return { target: null, count: 0, lastTapAt: null };
}

export function registerTap(
  state: TapSeriesState,
  target: string,
  now: number,
  needed: number,
): { series: TapSeriesState; triggered: boolean } {
  const expired = state.lastTapAt !== null && now - state.lastTapAt > TAP_GAP_MS;
  const switched = state.target !== null && state.target !== target;
  const count = expired || switched || state.target === null ? 1 : state.count + 1;

  if (count >= needed) {
    return { series: resetTapSeries(), triggered: true };
  }

  return {
    series: { target, count, lastTapAt: now },
    triggered: false,
  };
}

export function chooseRareScene(roll: number): 'golden-flake' | 'sleigh' | null {
  if (roll < 0.10) return 'golden-flake';
  if (roll < 0.30) return 'sleigh';
  return null;
}

export function shouldShowCookie(roll: number): boolean {
  return Number.isFinite(roll) && roll >= 0 && roll < COOKIE_CHANCE;
}

export function normalizeSecretTitle(title: string): string {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function matchSecretTitle(title: string): TitleSecretKey | null {
  return TITLE_SECRETS[normalizeSecretTitle(title)] ?? null;
}

function overlayDuration(id: SecretId | 'calendar'): number | null {
  if (id === 'santa') return SANTA_PEEK_MS;
  if (id === 'blizzard') return BLIZZARD_MS;
  if (id === 'disco') return DISCO_MS;
  if (id === 'postcard') return null;
  if (id === 'calendar') return null;
  return FIND_REPLY_MS;
}

function needsSoftEnd(id: SecretsOverlay['id']): boolean {
  return id === 'blizzard' || id === 'disco';
}

function beginOverlayFade(state: SecretsEngineState, now: number): SecretsEngineState {
  if (!state.overlay) return state;
  return {
    ...state,
    overlay: {
      ...state.overlay,
      fading: true,
      until: now + SCENE_FADE_MS,
    },
  };
}

function currentPriority(state: SecretsEngineState): ScenePriority | null {
  if (state.overlay) return state.overlay.priority;
  if (state.occupant) return 'random';
  return null;
}

function isViewPage(page: SecretsPage): boolean {
  return page === 'home' || page === 'lobby';
}

function cloneState(state: SecretsEngineState): SecretsEngineState {
  return {
    ...state,
    progress: {
      ...state.progress,
      found: [...state.progress.found],
      lastRareDates: { ...state.progress.lastRareDates },
    },
    tap: { ...state.tap },
    blockers: { ...state.blockers },
    overlay: state.overlay ? { ...state.overlay } : null,
    occupant: state.occupant ? { ...state.occupant } : null,
    lastManualAt: { ...state.lastManualAt },
  };
}

function resetSessionScenes(state: SecretsEngineState, now: number): SecretsEngineState {
  return {
    ...state,
    tap: resetTapSeries(),
    overlay: null,
    occupant: null,
    randomDecided: false,
    cookieDecided: false,
    mandarinWaitFrom: null,
    lastCollectedAppearanceId: null,
    lastActivityAt: now,
    deerShownThisSession: false,
    pendingDeer: false,
    lastManualAt: {},
  };
}

function startMandarinWait(state: SecretsEngineState, now: number): SecretsEngineState {
  if (!isViewPage(state.page) || isRandomBlocked(state.blockers) || state.overlay || state.occupant) {
    return { ...state, mandarinWaitFrom: null };
  }
  if (state.mandarinWaitFrom !== null) return state;
  return { ...state, mandarinWaitFrom: now };
}

function occupy(
  state: SecretsEngineState,
  kind: OccupantKind,
  now: number,
  appearanceId?: string,
): SecretsEngineState {
  if (state.overlay || state.occupant) return state;
  if (!canReplaceScene(currentPriority(state), 'random')) return state;

  return {
    ...state,
    occupant: {
      kind,
      startedAt: now,
      appearanceId: appearanceId ?? `${kind}-${now}`,
    },
    mandarinWaitFrom: null,
  };
}

function releaseOccupant(state: SecretsEngineState, now: number): SecretsEngineState {
  if (!state.occupant) return state;
  return startMandarinWait({ ...state, occupant: null }, now);
}

function openOverlay(
  state: SecretsEngineState,
  id: SecretId,
  now: number,
  priority: ScenePriority,
  titleKey: TitleSecretKey | null = null,
): SecretsEngineState {
  if (!canReplaceScene(currentPriority(state), priority) && state.overlay?.id !== id) {
    return state;
  }

  const duration = overlayDuration(id);
  return {
    ...state,
    occupant: null,
    overlay: {
      id,
      priority,
      until: duration === null ? null : now + duration,
      titleKey,
    },
    lastActivityAt: now,
  };
}

function canRepeatManual(state: SecretsEngineState, id: SecretId, now: number): boolean {
  const last = state.lastManualAt[id];
  return last === undefined || now - last >= MANUAL_REPEAT_MS;
}

function startManualScene(
  state: SecretsEngineState,
  id: SecretId,
  now: number,
  titleKey: TitleSecretKey | null = null,
): SecretsEngineState {
  if (state.overlay) return state;
  // повтор названия после нового создания не ждет кулдаун ручных касаний
  if (id !== 'title' && !canRepeatManual(state, id, now)) return state;
  if (!canReplaceScene(currentPriority(state), 'manual')) return state;

  const found = recordFind(state.progress, id).progress;
  return openOverlay(
    {
      ...state,
      progress: found,
      lastManualAt: { ...state.lastManualAt, [id]: now },
    },
    id,
    now,
    'manual',
    titleKey,
  );
}

function expireOverlay(state: SecretsEngineState, now: number): SecretsEngineState {
  if (!state.overlay || state.overlay.until == null) return state;
  if (state.overlay.fading) {
    if (now < state.overlay.until) return state;
    return startMandarinWait({ ...state, overlay: null }, now);
  }
  if (needsSoftEnd(state.overlay.id) && now >= state.overlay.until - SCENE_FADE_MS) {
    if (now >= state.overlay.until) {
      return startMandarinWait({ ...state, overlay: null }, now);
    }
    return beginOverlayFade(state, state.overlay.until - SCENE_FADE_MS);
  }
  if (now < state.overlay.until) return state;
  return startMandarinWait({ ...state, overlay: null }, now);
}

function expireOccupant(state: SecretsEngineState, now: number): SecretsEngineState {
  const occupant = state.occupant;
  if (!occupant) return state;

  if (occupant.kind === 'cookie' && occupant.eating) {
    if (now - occupant.startedAt < COOKIE_EAT_MS) return state;
    return openOverlay({ ...state, occupant: null }, 'cookie', now, 'manual');
  }

  if (occupant.kind === 'mandarin' || (occupant.kind === 'cookie' && !occupant.eating)) {
    if (now - occupant.startedAt < PICKUP_TIMEOUT_MS) return state;
    return releaseOccupant(state, now);
  }

  if (occupant.kind === 'sleigh' && now - occupant.startedAt >= SLEIGH_TOTAL_MS) {
    return releaseOccupant(state, now);
  }

  if (occupant.kind === 'golden-flake' && now - occupant.startedAt >= FLAKE_MS) {
    return releaseOccupant(state, now);
  }

  return state;
}

function trySpawnMandarin(state: SecretsEngineState, now: number): SecretsEngineState {
  if (state.occupant || state.overlay) return state;
  if (!isViewPage(state.page) || isRandomBlocked(state.blockers)) return state;
  if (state.mandarinWaitFrom === null) return state;

  // первый мандарин через 8с, следующие появления не раньше чем через 60с просмотра
  const delay = state.mandarinSeq > 0 ? MANDARIN_NEXT_MS : MANDARIN_APPEAR_MS;
  if (now - state.mandarinWaitFrom < delay) return state;

  const seq = state.mandarinSeq + 1;
  return occupy(
    { ...state, mandarinSeq: seq },
    'mandarin',
    now,
    `mandarin-${seq}`,
  );
}

function trySpawnDeer(state: SecretsEngineState, now: number): SecretsEngineState {
  if (state.page !== 'home' || state.deerShownThisSession) return state;
  if (isRandomBlocked(state.blockers) || state.overlay) return state;

  const idleFor = now - state.lastActivityAt;
  if (idleFor < DEER_IDLE_MS) return { ...state, pendingDeer: false };

  if (state.occupant) {
    return { ...state, pendingDeer: true };
  }

  return occupy({ ...state, pendingDeer: false, deerShownThisSession: true }, 'deer', now);
}

function applyCollect(state: SecretsEngineState, now: number, appearanceId?: string): SecretsEngineState {
  const occupant = state.occupant;
  if (!occupant) {
    if (appearanceId && appearanceId === state.lastCollectedAppearanceId) return state;
    return state;
  }

  if (appearanceId && appearanceId !== occupant.appearanceId) return state;

  if (occupant.kind === 'mandarin') {
    const collected = collectMandarin(
      state.progress,
      occupant.appearanceId,
      state.lastCollectedAppearanceId,
    );
    return openOverlay({
      ...state,
      progress: collected.progress,
      occupant: null,
      lastCollectedAppearanceId: occupant.appearanceId,
    }, 'mandarin', now, 'manual');
  }

  if (occupant.kind === 'cookie') {
    if (occupant.eating) return state;
    const progress = recordFind(state.progress, 'cookie').progress;
    return {
      ...state,
      progress,
      occupant: { ...occupant, eating: true, startedAt: now },
      lastActivityAt: now,
    };
  }

  if (occupant.kind === 'sleigh' || occupant.kind === 'golden-flake' || occupant.kind === 'deer') {
    const id: SecretId = occupant.kind;
    const progress = recordFind(state.progress, id).progress;
    return openOverlay({
      ...state,
      progress,
      occupant: null,
      deerShownThisSession: occupant.kind === 'deer' ? true : state.deerShownThisSession,
    }, id, now, 'manual');
  }

  return state;
}

export function createSecretsEngine(): SecretsEngineState {
  return {
    userId: null,
    today: null,
    progress: emptyProgress(),
    tap: resetTapSeries(),
    page: 'none',
    blockers: openSceneBlockers(),
    overlay: null,
    occupant: null,
    randomDecided: false,
    cookieDecided: false,
    mandarinWaitFrom: null,
    mandarinSeq: 0,
    lastCollectedAppearanceId: null,
    lastActivityAt: 0,
    deerShownThisSession: false,
    pendingDeer: false,
    lastManualAt: {},
  };
}

export function reduceSecrets(
  state: SecretsEngineState,
  event: SecretsEvent,
): { state: SecretsEngineState } {
  const next = cloneState(state);

  if (event.type === 'auth') {
    const switched = next.userId !== event.userId;
    const reset = switched ? resetSessionScenes(next, event.now) : next;
    return {
      state: {
        ...reset,
        userId: event.userId,
        today: event.today ?? reset.today,
        progress: event.userId ? event.progress : emptyProgress(),
        lastActivityAt: event.now,
      },
    };
  }

  if (!next.userId) return { state: next };

  if (event.type === 'sync-progress') {
    return { state: { ...next, progress: event.progress } };
  }

  if (event.type === 'page') {
    const pageChanged = next.page !== event.page;
    const withPage = {
      ...next,
      page: event.page,
      tap: pageChanged ? resetTapSeries() : next.tap,
      occupant: pageChanged ? null : next.occupant,
      overlay: pageChanged ? null : next.overlay,
      lastActivityAt: event.now,
      pendingDeer: false,
      mandarinWaitFrom: null,
      cookieDecided: pageChanged && event.page === 'lobby' ? false : next.cookieDecided,
    };
    return { state: startMandarinWait(withPage, event.now) };
  }

  if (event.type === 'blockers') {
    const withBlockers = { ...next, blockers: event.blockers };
    if (isRandomBlocked(event.blockers)) {
      return {
        state: {
          ...withBlockers,
          mandarinWaitFrom: null,
        },
      };
    }
    return { state: startMandarinWait(withBlockers, event.now) };
  }

  if (event.type === 'background') {
    return {
      state: {
        ...next,
        blockers: { ...next.blockers, isBackground: true },
        tap: resetTapSeries(),
        lastActivityAt: event.now,
        pendingDeer: false,
        mandarinWaitFrom: null,
      },
    };
  }

  if (event.type === 'activity') {
    return {
      state: {
        ...next,
        lastActivityAt: event.now,
        pendingDeer: false,
      },
    };
  }

  if (event.type === 'tap-target') {
    const tap = registerTap(next.tap, event.target, event.now, Number.POSITIVE_INFINITY);
    return {
      state: {
        ...next,
        tap: tap.series,
        lastActivityAt: event.now,
        pendingDeer: false,
      },
    };
  }

  if (event.type === 'tap-secret') {
    if (next.overlay || isRandomBlocked(next.blockers)) {
      return {
        state: {
          ...next,
          lastActivityAt: event.now,
          pendingDeer: false,
        },
      };
    }

    if (event.target === 'disco' && (event.participantCount ?? 0) < 3) {
      return {
        state: {
          ...next,
          lastActivityAt: event.now,
          pendingDeer: false,
        },
      };
    }

    const tap = registerTap(next.tap, event.target, event.now, TAP_NEEDED[event.target]);
    const afterTap = {
      ...next,
      tap: tap.series,
      lastActivityAt: event.now,
      pendingDeer: false,
    };

    if (!tap.triggered) return { state: afterTap };
    return { state: startManualScene(afterTap, MANUAL_TAP_IDS[event.target], event.now) };
  }

  if (event.type === 'occupy') {
    return { state: occupy(next, event.kind, event.now, event.appearanceId) };
  }

  if (event.type === 'release') {
    return { state: releaseOccupant(next, event.now) };
  }

  if (event.type === 'collect') {
    return { state: applyCollect(next, event.now, event.appearanceId) };
  }

  if (event.type === 'manual-scene') {
    return { state: startManualScene(next, event.id, event.now) };
  }

  if (event.type === 'created-title') {
    const titleKey = matchSecretTitle(event.title);
    if (!titleKey) return { state: next };
    return { state: startManualScene(next, 'title', event.now, titleKey) };
  }

  if (event.type === 'calendar-scene') {
    if (isRandomBlocked(next.blockers) || !canReplaceScene(currentPriority(next), 'calendar')) {
      return { state: next };
    }
    const until = event.kind === 'old-new-year' ? null : event.now + CALENDAR_SCENE_MS;
    return {
      state: {
        ...next,
        occupant: null,
        progress: markCelebration(next.progress, event.dateKey),
        overlay: {
          id: 'calendar',
          priority: 'calendar',
          until,
          titleKey: null,
          calendarKind: event.kind,
        },
      },
    };
  }

  if (event.type === 'close-overlay') {
    if (next.overlay && needsSoftEnd(next.overlay.id) && !next.overlay.fading) {
      return { state: beginOverlayFade(next, event.now) };
    }
    return { state: startMandarinWait({ ...next, overlay: null }, event.now) };
  }

  if (event.type === 'schedule-random') {
    if (!shouldDecideScheduledAppearance(next.randomDecided, event.roll)) {
      return { state: next };
    }

    const decided = { ...next, randomDecided: true };
    if (isRandomBlocked(decided.blockers) || decided.overlay || decided.occupant) {
      return { state: decided };
    }

    const rare = chooseRareScene(event.roll);
    if (!rare) return { state: decided };
    if (decided.today && decided.progress.lastRareDates[rare] === decided.today) {
      return { state: decided };
    }

    const occupied = occupy(decided, rare, event.now);
    if (!occupied.occupant || occupied.occupant.kind !== rare) {
      return { state: occupied };
    }

    return {
      state: {
        ...occupied,
        progress: decided.today
          ? markRareDate(occupied.progress, rare, decided.today)
          : occupied.progress,
      },
    };
  }

  if (event.type === 'schedule-cookie') {
    if (!shouldDecideScheduledAppearance(next.cookieDecided, event.roll)) {
      return { state: next };
    }

    const decided = { ...next, cookieDecided: true };
    if (decided.page !== 'lobby') return { state: decided };
    if (isRandomBlocked(decided.blockers) || decided.overlay || decided.occupant) {
      return { state: decided };
    }
    if (!shouldShowCookie(event.roll)) return { state: decided };
    return { state: occupy(decided, 'cookie', event.now) };
  }

  if (event.type === 'tick') {
    let ticked = expireOverlay(next, event.now);
    ticked = expireOccupant(ticked, event.now);
    ticked = startMandarinWait(ticked, event.now);
    ticked = trySpawnMandarin(ticked, event.now);
    ticked = trySpawnDeer(ticked, event.now);
    return { state: ticked };
  }

  return { state: next };
}
