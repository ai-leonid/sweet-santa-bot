import { getStorySession } from './session';

type EventHandler = () => void;

const eventHandlers = new Map<string, Set<EventHandler>>();
const backHandlers = new Set<() => void>();

function handlersFor(event: string) {
  const current = eventHandlers.get(event) ?? new Set<EventHandler>();
  eventHandlers.set(event, current);
  return current;
}

export const mockWebApp = {
  initData: 'storybook-init-data',
  initDataUnsafe: {},
  get colorScheme() {
    return getStorySession().theme;
  },
  ready() {},
  expand() {},
  openTelegramLink(url: string) {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
  isVersionAtLeast() {
    return false;
  },
  onEvent(event: string, handler: EventHandler) {
    handlersFor(event).add(handler);
  },
  offEvent(event: string, handler: EventHandler) {
    handlersFor(event).delete(handler);
  },
  BackButton: {
    show() {},
    hide() {},
    onClick(handler: () => void) {
      backHandlers.add(handler);
    },
    offClick(handler: () => void) {
      backHandlers.delete(handler);
    },
  },
};
