export const GIFT_OPEN_LABEL = 'Показать кому мой подарок';
export const GIFT_HIDE_LABEL = 'Спрятать';
export const GIFT_OPEN_ERROR = 'Не удалось открыть подарок. Попробуйте еще раз';
export const GIFT_OWN_LINE = 'В этом году вы Тайный Санта для:';
export const GIFT_SECRET_LINE = 'Только никому не рассказывайте!';
export const GIFT_OWN_CONFIRM = 'Вы уверены, что хотите посмотреть, кому вы дарите?';

export function offlineGiftConfirmText(participantName: string): string {
  return `Вы уверены, что хотите посмотреть, кому дарит ${participantName}?`;
}

export type GiftPhase = 'closed' | 'loading' | 'open' | 'hidden' | 'error';

export type GiftViewState = {
  phase: GiftPhase;
  receiverName: string | null;
  message: string | null;
  hapticPlayed: boolean;
};

export type GiftViewEvent =
  | { type: 'open' }
  | { type: 'hide' }
  | { type: 'success'; receiverName: string }
  | { type: 'failure' }
  | { type: 'background' }
  | { type: 'reset' }
  | { type: 'haptic-played' };

export type GiftViewEffect = 'none' | 'fetch-result';

export function createGiftViewState(): GiftViewState {
  return {
    phase: 'closed',
    receiverName: null,
    message: null,
    hapticPlayed: false,
  };
}

export function shouldRenderReceiverName(state: GiftViewState): boolean {
  return state.phase === 'open' && Boolean(state.receiverName);
}

export function offlineGiftLine(participantName: string): string {
  return `${participantName} дарит подарок:`;
}

export function reduceGiftView(
  state: GiftViewState,
  event: GiftViewEvent,
): { state: GiftViewState; effect: GiftViewEffect } {
  if (event.type === 'reset') {
    return { state: createGiftViewState(), effect: 'none' };
  }

  if (event.type === 'haptic-played') {
    return { state: { ...state, hapticPlayed: true }, effect: 'none' };
  }

  if (event.type === 'hide') {
    if (state.phase !== 'open') return { state, effect: 'none' };
    return {
      state: { ...state, phase: 'hidden', message: null },
      effect: 'none',
    };
  }

  if (event.type === 'background') {
    if (state.phase === 'open') {
      return { state: { ...state, phase: 'hidden', message: null }, effect: 'none' };
    }
    if (state.phase === 'loading') {
      return {
        state: { ...state, phase: 'closed', message: null },
        effect: 'none',
      };
    }
    return { state, effect: 'none' };
  }

  if (event.type === 'open') {
    if (state.phase === 'loading') return { state, effect: 'none' };
    if (state.receiverName && (state.phase === 'hidden' || state.phase === 'open')) {
      return {
        state: { ...state, phase: 'open', message: null },
        effect: 'none',
      };
    }
    if (state.phase === 'closed' || state.phase === 'error' || state.phase === 'hidden') {
      return {
        state: { ...state, phase: 'loading', message: null },
        effect: 'fetch-result',
      };
    }
    return { state, effect: 'none' };
  }

  if (event.type === 'success') {
    if (state.phase !== 'loading') return { state, effect: 'none' };
    return {
      state: {
        ...state,
        phase: 'open',
        receiverName: event.receiverName,
        message: null,
      },
      effect: 'none',
    };
  }

  if (event.type === 'failure') {
    if (state.phase !== 'loading') return { state, effect: 'none' };
    return {
      state: {
        ...state,
        phase: 'error',
        receiverName: null,
        message: GIFT_OPEN_ERROR,
      },
      effect: 'none',
    };
  }

  return { state, effect: 'none' };
}
