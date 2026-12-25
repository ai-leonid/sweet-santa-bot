export const DRAW_CONFIRM_TEXT = 'Жеребьевку нельзя отменить. Начать?';
export const DRAW_ASSIGNMENT_ERROR = 'Не удалось подобрать пары. Проверьте стоп-листы';
export const DRAW_UNKNOWN_ERROR = 'Не удалось провести жеребьевку. Обновите игру';
export const DRAW_REFRESH_AFTER_SUCCESS = 'Жеребьевка прошла. Обновите игру, чтобы увидеть результат';
export const DRAW_REFRESH_ONLY = 'Обновите игру';
export const DRAW_WAIT_SERVER = 'Ждем ответ сервера';
export const DRAW_PENDING_START = 'Письма летят в мешок...';
export const DRAW_SKIP_TEXT = 'Пропустить';
export const DRAW_SUCCESS_TEXT = 'Жеребьевка прошла';

export const DRAW_PENDING_CAPTIONS = [
  'Пересчитываем мандарины...',
  'Олени перемешивают письма...',
  'Санта распределяет подарки...',
  'Последние приготовления...',
] as const;

const PENDING_CAPTION_DELAY_MS = 1500;
const PENDING_CAPTION_STEP_MS = 1500;
const PENDING_LONG_WAIT_MS = 8000;

export type DrawPhase =
  | 'idle'
  | 'pending'
  | 'success'
  | 'error'
  | 'checking'
  | 'refresh-only';

export type DrawSceneState = {
  phase: DrawPhase;
  runDrawCalls: number;
  showFinale: boolean;
  message: string | null;
  lockActions: boolean;
};

export type DrawSceneEvent =
  | { type: 'cancel' }
  | { type: 'confirm' }
  | { type: 'success' }
  | { type: 'failure'; assignmentImpossible: boolean }
  | { type: 'transport-error' }
  | { type: 'reload-ok'; status: 'DRAFT' | 'STARTED' | 'COMPLETED' }
  | { type: 'reload-error' };

export type DrawSceneEffect = 'none' | 'run-draw' | 'reload-lobby';

export function createDrawSceneState(): DrawSceneState {
  return {
    phase: 'idle',
    runDrawCalls: 0,
    showFinale: false,
    message: null,
    lockActions: false,
  };
}

export function shouldShowDrawFinale(state: DrawSceneState): boolean {
  return state.showFinale && state.phase === 'success';
}

export function isAssignmentDrawError(error: string | undefined): boolean {
  if (!error) return false;
  return error.includes('valid assignment') || error.includes('exclusions');
}

export function pendingCaption(elapsedMs: number): string {
  if (elapsedMs < PENDING_CAPTION_DELAY_MS) return DRAW_PENDING_START;
  if (elapsedMs >= PENDING_LONG_WAIT_MS) return DRAW_WAIT_SERVER;
  const index = Math.min(
    DRAW_PENDING_CAPTIONS.length - 1,
    Math.floor((elapsedMs - PENDING_CAPTION_DELAY_MS) / PENDING_CAPTION_STEP_MS),
  );
  return DRAW_PENDING_CAPTIONS[index];
}

function withPhase(
  state: DrawSceneState,
  patch: Partial<DrawSceneState>,
): DrawSceneState {
  return { ...state, ...patch };
}

export function reduceDrawScene(
  state: DrawSceneState,
  event: DrawSceneEvent,
): { state: DrawSceneState; effect: DrawSceneEffect } {
  if (event.type === 'cancel') {
    return { state, effect: 'none' };
  }

  if (event.type === 'confirm') {
    if (state.phase !== 'idle' || state.lockActions) {
      return { state, effect: 'none' };
    }
    return {
      state: withPhase(state, {
        phase: 'pending',
        runDrawCalls: state.runDrawCalls + 1,
        showFinale: false,
        message: null,
        lockActions: true,
      }),
      effect: 'run-draw',
    };
  }

  if (event.type === 'success') {
    if (state.phase !== 'pending') return { state, effect: 'none' };
    return {
      state: withPhase(state, {
        phase: 'success',
        showFinale: true,
        message: DRAW_SUCCESS_TEXT,
        lockActions: true,
      }),
      effect: 'reload-lobby',
    };
  }

  if (event.type === 'failure') {
    if (state.phase !== 'pending') return { state, effect: 'none' };
    return {
      state: withPhase(state, {
        phase: 'error',
        showFinale: false,
        message: event.assignmentImpossible ? DRAW_ASSIGNMENT_ERROR : DRAW_UNKNOWN_ERROR,
        lockActions: true,
      }),
      effect: 'reload-lobby',
    };
  }

  if (event.type === 'transport-error') {
    if (state.phase !== 'pending') return { state, effect: 'none' };
    return {
      state: withPhase(state, {
        phase: 'checking',
        showFinale: false,
        message: DRAW_WAIT_SERVER,
        lockActions: true,
      }),
      effect: 'reload-lobby',
    };
  }

  if (event.type === 'reload-error') {
    if (state.phase === 'success' || state.phase === 'checking') {
      return {
        state: withPhase(state, {
          phase: 'refresh-only',
          message: state.phase === 'success' ? DRAW_REFRESH_AFTER_SUCCESS : DRAW_REFRESH_ONLY,
          lockActions: true,
        }),
        effect: 'none',
      };
    }
    if (state.phase === 'error') {
      return {
        state: withPhase(state, {
          phase: 'refresh-only',
          lockActions: true,
        }),
        effect: 'none',
      };
    }
    return { state, effect: 'none' };
  }

  if (event.type === 'reload-ok') {
    if (event.status === 'COMPLETED') {
      if (state.phase === 'success') {
        return {
          state: withPhase(state, {
            lockActions: true,
          }),
          effect: 'none',
        };
      }
      return {
        state: withPhase(state, {
          phase: 'idle',
          showFinale: false,
          lockActions: true,
        }),
        effect: 'none',
      };
    }

    if (state.phase === 'checking' || state.phase === 'error' || state.phase === 'refresh-only') {
      return {
        state: withPhase(state, {
          phase: 'idle',
          showFinale: false,
          lockActions: false,
        }),
        effect: 'none',
      };
    }

    if (state.phase === 'success') {
      return {
        state: withPhase(state, {
          lockActions: true,
        }),
        effect: 'none',
      };
    }
  }

  return { state, effect: 'none' };
}
