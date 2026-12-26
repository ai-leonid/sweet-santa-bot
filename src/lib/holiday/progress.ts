import { getLocalDateKey } from './calendar';

export type SecretId =
  | 'santa' | 'blizzard' | 'sleigh' | 'mandarin' | 'disco'
  | 'cookie' | 'title' | 'golden-flake' | 'deer' | 'postcard';

export const SECRET_IDS: SecretId[] = [
  'santa',
  'blizzard',
  'sleigh',
  'mandarin',
  'disco',
  'cookie',
  'title',
  'golden-flake',
  'deer',
  'postcard',
];

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MANDARIN_CAP = 10;

export type HolidayProgress = {
  version: 1;
  found: SecretId[];
  mandarins: number;
  lastCelebrationDate: string | null;
  lastRareDates: Partial<Record<SecretId, string>>;
};

export type HolidayStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function isSecretId(value: unknown): value is SecretId {
  return typeof value === 'string' && (SECRET_IDS as readonly string[]).includes(value);
}

export function emptyProgress(): HolidayProgress {
  return {
    version: 1,
    found: [],
    mandarins: 0,
    lastCelebrationDate: null,
    lastRareDates: {},
  };
}

export function progressStorageKey(userId: string): string {
  return `sweet-santa:holiday:v1:${userId}`;
}

export function localDateKey(now: Date): string {
  return getLocalDateKey(now);
}

function isDateKey(value: unknown): value is string {
  return typeof value === 'string' && DATE_KEY_RE.test(value);
}

function clampMandarins(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(MANDARIN_CAP, Math.max(0, Math.floor(value)));
}

export function sanitizeProgress(raw: unknown): HolidayProgress {
  if (!raw || typeof raw !== 'object') return emptyProgress();

  const value = raw as Record<string, unknown>;
  if (value.version !== 1) return emptyProgress();

  const found: SecretId[] = [];
  if (Array.isArray(value.found)) {
    for (const item of value.found) {
      if (isSecretId(item) && !found.includes(item)) found.push(item);
    }
  }

  const lastRareDates: Partial<Record<SecretId, string>> = {};
  if (value.lastRareDates && typeof value.lastRareDates === 'object') {
    for (const [key, date] of Object.entries(value.lastRareDates as Record<string, unknown>)) {
      if (isSecretId(key) && isDateKey(date)) lastRareDates[key] = date;
    }
  }

  return {
    version: 1,
    found,
    mandarins: clampMandarins(value.mandarins),
    lastCelebrationDate: isDateKey(value.lastCelebrationDate) ? value.lastCelebrationDate : null,
    lastRareDates,
  };
}

export function readProgress(userId: string, storage: HolidayStorage | null): HolidayProgress {
  if (!storage) return emptyProgress();

  try {
    const raw = storage.getItem(progressStorageKey(userId));
    if (!raw) return emptyProgress();
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function writeProgress(
  userId: string,
  progress: HolidayProgress,
  storage: HolidayStorage | null,
): boolean {
  if (!storage) return false;

  try {
    storage.setItem(progressStorageKey(userId), JSON.stringify(sanitizeProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

export function recordFind(
  progress: HolidayProgress,
  id: SecretId,
): { progress: HolidayProgress; isNew: boolean } {
  if (progress.found.includes(id)) {
    return { progress, isNew: false };
  }

  return {
    progress: { ...progress, found: [...progress.found, id] },
    isNew: true,
  };
}

export function collectMandarin(
  progress: HolidayProgress,
  appearanceId: string,
  collectedAppearanceId: string | null,
): { progress: HolidayProgress; collected: boolean } {
  if (!appearanceId || appearanceId === collectedAppearanceId) {
    return { progress, collected: false };
  }

  const found = recordFind(progress, 'mandarin').progress;
  return {
    progress: {
      ...found,
      mandarins: Math.min(MANDARIN_CAP, found.mandarins + 1),
    },
    collected: true,
  };
}

export function markRareDate(
  progress: HolidayProgress,
  id: SecretId,
  date: string,
): HolidayProgress {
  if (!isDateKey(date)) return progress;
  return {
    ...progress,
    lastRareDates: { ...progress.lastRareDates, [id]: date },
  };
}

export function markCelebration(progress: HolidayProgress, date: string): HolidayProgress {
  if (!isDateKey(date)) return progress;
  return { ...progress, lastCelebrationDate: date };
}

function laterDate(left: string | null, right: string | null): string | null {
  if (!left) return right;
  if (!right) return left;
  return left >= right ? left : right;
}

export function mergeHolidayProgress(local: HolidayProgress, remote: HolidayProgress): HolidayProgress {
  const found: SecretId[] = [];
  for (const id of [...local.found, ...remote.found]) {
    if (isSecretId(id) && !found.includes(id)) found.push(id);
  }

  const lastRareDates: Partial<Record<SecretId, string>> = { ...local.lastRareDates };
  for (const [key, date] of Object.entries(remote.lastRareDates)) {
    if (!isSecretId(key) || !isDateKey(date)) continue;
    lastRareDates[key] = laterDate(lastRareDates[key] ?? null, date) ?? date;
  }

  return sanitizeProgress({
    version: 1,
    found,
    mandarins: Math.max(local.mandarins, remote.mandarins),
    lastCelebrationDate: laterDate(local.lastCelebrationDate, remote.lastCelebrationDate),
    lastRareDates,
  });
}

export type HolidaySyncPayload = {
  found: SecretId[];
  mandarins: number;
};

export function toHolidaySyncPayload(progress: HolidayProgress): HolidaySyncPayload {
  const clean = sanitizeProgress(progress);
  return { found: clean.found, mandarins: clean.mandarins };
}

export function parseHolidaySyncPayload(raw: unknown): HolidaySyncPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const clean = sanitizeProgress({
    version: 1,
    found: value.found,
    mandarins: value.mandarins,
    lastCelebrationDate: null,
    lastRareDates: {},
  });
  return { found: clean.found, mandarins: clean.mandarins };
}
