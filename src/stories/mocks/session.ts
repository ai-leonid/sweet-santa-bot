import {
  getStoreScenario,
  resetStoryStore,
  seedHolidayFound,
  type StoryScenario,
} from './store';
import { CREATOR_USER, GUEST_USER, type MockUser } from './users';

export type StoryRole = 'creator' | 'guest';
export type StoryTheme = 'light' | 'dark';

export type StorySession = {
  scenario: StoryScenario;
  role: StoryRole;
  theme: StoryTheme;
  path: string;
  authError: string | null;
};

type SessionListener = () => void;

const listeners = new Set<SessionListener>();

let session: StorySession = {
  scenario: 'home-list',
  role: 'creator',
  theme: 'light',
  path: '/',
  authError: null,
};

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeStorySession(listener: SessionListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStorySession(): StorySession {
  return session;
}

export function getStoryPath(): string {
  return session.path;
}

export function setStoryPath(path: string) {
  session = { ...session, path };
  emit();
}

export function setStoryTheme(theme: StoryTheme) {
  session = { ...session, theme };
  emit();
}

export function getCurrentMockUser(): MockUser | null {
  if (session.authError) return null;
  return session.role === 'guest' ? GUEST_USER : CREATOR_USER;
}

function roleForScenario(scenario: StoryScenario): StoryRole {
  return scenario === 'participant-draft' || scenario === 'participant-completed' ? 'guest' : 'creator';
}

function pathForScenario(scenario: StoryScenario): string {
  if (
    scenario === 'empty'
    || scenario === 'home-list'
    || scenario === 'home-archive'
    || scenario === 'auth-error'
    || scenario === 'games-load-error'
  ) {
    return '/';
  }
  if (scenario === 'participant-draft' || scenario === 'participant-completed') return '/game/game-guest';
  if (scenario === 'creator-draft-short') return '/game/game-short';
  if (scenario === 'creator-completed' || scenario === 'creator-archived') return '/game/game-done';
  if (scenario === 'game-missing') return '/game/missing-game';
  return '/game/game-ready';
}

export function applyStoryScenario(input: {
  scenario: StoryScenario;
  path?: string;
  theme?: StoryTheme;
  holidayFound?: boolean;
}) {
  resetStoryStore(input.scenario);
  if (input.holidayFound) seedHolidayFound();
  session = {
    scenario: input.scenario,
    role: roleForScenario(input.scenario),
    theme: input.theme ?? session.theme,
    path: input.path ?? pathForScenario(input.scenario),
    authError: input.scenario === 'auth-error' ? 'Invalid Telegram data' : null,
  };
  emit();
}

export function getAppliedScenario(): StoryScenario {
  return getStoreScenario();
}
