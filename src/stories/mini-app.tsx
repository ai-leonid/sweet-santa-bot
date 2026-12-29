'use client';

import { useSyncExternalStore } from 'react';
import Home from '@/app/page';
import GameLobbyPage from '@/app/game/[id]/page';
import { getStoryPath, subscribeStorySession } from '@/stories/mocks/session';

function subscribe(listener: () => void) {
  return subscribeStorySession(listener);
}

export function MiniApp() {
  const path = useSyncExternalStore(subscribe, getStoryPath, getStoryPath);
  if (path.startsWith('/game/')) {
    return <GameLobbyPage key={path} />;
  }
  return <Home key={path} />;
}
