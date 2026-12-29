'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { getCurrentMockUser, getStorySession, subscribeStorySession } from './session';
import { mockWebApp } from './web-app';

type TelegramSnapshot = {
  user: ReturnType<typeof getCurrentMockUser>;
  isLoading: boolean;
  error: string | null;
  startParam: string | null;
  webApp: typeof mockWebApp;
};

let snapshot: TelegramSnapshot = readSnapshot();

function readSnapshot(): TelegramSnapshot {
  const session = getStorySession();
  return {
    user: getCurrentMockUser(),
    isLoading: false,
    error: session.authError,
    startParam: null,
    webApp: mockWebApp,
  };
}

function subscribe(listener: () => void) {
  return subscribeStorySession(() => {
    snapshot = readSnapshot();
    listener();
  });
}

function getSnapshot() {
  const nextUser = getCurrentMockUser();
  const nextError = getStorySession().authError;
  if (snapshot.user === nextUser && snapshot.error === nextError) {
    return snapshot;
  }
  snapshot = readSnapshot();
  return snapshot;
}

export function useTelegram() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function TelegramProvider({ children }: { children: ReactNode }) {
  return children;
}
