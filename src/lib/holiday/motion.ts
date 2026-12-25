export type MotionMode = 'full' | 'light' | 'off';

export type MotionStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function isMotionMode(value: unknown): value is MotionMode {
  return value === 'full' || value === 'light' || value === 'off';
}

export function motionStorageKey(userId: string): string {
  return `sweet-santa:holiday:motion:v1:${userId}`;
}

export function resolveMotion(
  mode: MotionMode,
  prefersReducedMotion: boolean,
  isVisible: boolean,
): MotionMode {
  return prefersReducedMotion || !isVisible ? 'off' : mode;
}

export function readMotionPreference(
  userId: string,
  storage: MotionStorage | null,
): MotionMode {
  if (!storage) return 'full';

  try {
    const raw = storage.getItem(motionStorageKey(userId));
    return isMotionMode(raw) ? raw : 'full';
  } catch {
    return 'full';
  }
}

export function writeMotionPreference(
  userId: string,
  mode: MotionMode,
  storage: MotionStorage | null,
): boolean {
  if (!storage) return false;

  try {
    storage.setItem(motionStorageKey(userId), mode);
    return true;
  } catch {
    return false;
  }
}
