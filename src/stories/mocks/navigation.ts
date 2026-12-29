import { useSyncExternalStore } from 'react';
import { getStoryPath, setStoryPath, subscribeStorySession } from './session';

function subscribe(listener: () => void) {
  return subscribeStorySession(listener);
}

export function usePathname() {
  return useSyncExternalStore(subscribe, getStoryPath, getStoryPath);
}

export function useParams() {
  const path = usePathname();
  const match = path.match(/^\/game\/([^/?#]+)/);
  return { id: match?.[1] ?? '' };
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function useRouter() {
  return {
    push(href: string) {
      setStoryPath(href);
    },
    replace(href: string) {
      setStoryPath(href);
    },
    back() {
      setStoryPath('/');
    },
    prefetch() {},
    refresh() {},
  };
}

export function redirect(href: string) {
  setStoryPath(href);
}

export function notFound() {
  setStoryPath('/missing');
}
