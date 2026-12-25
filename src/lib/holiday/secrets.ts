import {
  SECRET_IDS,
  collectMandarin,
  emptyProgress,
  isSecretId,
  markRareDate,
  recordFind,
  type HolidayProgress,
  type SecretId,
} from './progress';

export { SECRET_IDS, isSecretId };
export type { SecretId };

export const TAP_GAP_MS = 1000;
export const MANDARIN_APPEAR_MS = 8000;
export const MANDARIN_NEXT_MS = 60_000;
export const PICKUP_TIMEOUT_MS = 15_000;
export const DEER_IDLE_MS = 45_000;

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
};

export type SecretsOverlay = {
  id: SecretId | 'calendar';
  priority: ScenePriority;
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
  mandarinWaitFrom: number | null;
  mandarinSeq: number;
  lastCollectedAppearanceId: string | null;
  lastActivityAt: number;
  deerShownThisSession: boolean;
  pendingDeer: boolean;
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
  | { type: 'schedule-random'; now: number; roll: number }
  | { type: 'manual-scene'; now: number; id: SecretId }
  | { type: 'calendar-scene'; now: number }
  | { type: 'close-overlay'; now: number };

const PRIORITY_RANK: Record<ScenePriority, number> = {
  'error-or-form': 5,
  'draw-or-result': 4,
  calendar: 3,
  manual: 2,
  random: 1,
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
  };
}

function resetSessionScenes(state: SecretsEngineState, now: number): SecretsEngineState {
  return {
    ...state,
    tap: resetTapSeries(),
    overlay: null,
    occupant: null,
    randomDecided: false,
    mandarinWaitFrom: null,
    lastCollectedAppearanceId: null,
    lastActivityAt: now,
    deerShownThisSession: false,
    pendingDeer: false,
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

function expirePickup(state: SecretsEngineState, now: number): SecretsEngineState {
  const occupant = state.occupant;
  if (!occupant) return state;
  if (occupant.kind !== 'mandarin' && occupant.kind !== 'cookie') return state;
  if (now - occupant.startedAt < PICKUP_TIMEOUT_MS) return state;
  return releaseOccupant(state, now);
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
    return startMandarinWait({
      ...state,
      progress: collected.progress,
      occupant: null,
      lastCollectedAppearanceId: occupant.appearanceId,
    }, now);
  }

  if (occupant.kind === 'cookie' || occupant.kind === 'sleigh' || occupant.kind === 'golden-flake' || occupant.kind === 'deer') {
    const id: SecretId = occupant.kind;
    let progress = recordFind(state.progress, id).progress;
    if ((id === 'sleigh' || id === 'golden-flake') && state.today) {
      progress = markRareDate(progress, id, state.today);
    }
    return startMandarinWait({
      ...state,
      progress,
      occupant: null,
      deerShownThisSession: occupant.kind === 'deer' ? true : state.deerShownThisSession,
    }, now);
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
    mandarinWaitFrom: null,
    mandarinSeq: 0,
    lastCollectedAppearanceId: null,
    lastActivityAt: 0,
    deerShownThisSession: false,
    pendingDeer: false,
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
    if (!canReplaceScene(currentPriority(next), 'manual')) return { state: next };
    const found = recordFind(next.progress, event.id).progress;
    return {
      state: {
        ...next,
        progress: found,
        occupant: null,
        overlay: { id: event.id, priority: 'manual' },
        lastActivityAt: event.now,
      },
    };
  }

  if (event.type === 'calendar-scene') {
    if (!canReplaceScene(currentPriority(next), 'calendar')) return { state: next };
    return {
      state: {
        ...next,
        occupant: null,
        overlay: { id: 'calendar', priority: 'calendar' },
      },
    };
  }

  if (event.type === 'close-overlay') {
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
    return { state: occupy(decided, rare, event.now) };
  }

  if (event.type === 'tick') {
    let ticked = expirePickup(next, event.now);
    ticked = startMandarinWait(ticked, event.now);
    ticked = trySpawnMandarin(ticked, event.now);
    ticked = trySpawnDeer(ticked, event.now);
    return { state: ticked };
  }

  return { state: next };
}
