import type { HolidayStorage } from './progress';

export type SoundPrefs = {
  sfx: boolean;
  music: boolean;
  haptic: boolean;
};

export const DEFAULT_SOUND_PREFS: SoundPrefs = {
  sfx: false,
  music: false,
  haptic: true,
};

export type HolidaySfx = 'paper' | 'bell' | 'shuffle' | 'laugh' | 'wind' | 'disco';

const SFX_SRC: Record<HolidaySfx, string> = {
  paper: '/holiday/audio/paper.wav',
  bell: '/holiday/audio/bell.wav',
  shuffle: '/holiday/audio/shuffle.wav',
  laugh: '/holiday/audio/laugh.wav',
  wind: '/holiday/audio/wind.wav',
  disco: '/holiday/audio/disco.wav',
};

export function holidaySfxSrc(kind: HolidaySfx): string {
  return SFX_SRC[kind];
}

export function sfxForSecretOverlay(id: string | undefined): HolidaySfx | null {
  if (id === 'blizzard') return 'wind';
  if (id === 'disco') return 'disco';
  return null;
}

const MUSIC_SRC = '/holiday/audio/winter.wav';

let musicEl: HTMLAudioElement | null = null;
const sfxEls = new Map<HolidaySfx, HTMLAudioElement>();

export function soundStorageKey(userId: string): string {
  return `sweet-santa:holiday:sound:v1:${userId}`;
}

function isSoundPrefs(value: unknown): value is SoundPrefs {
  if (!value || typeof value !== 'object') return false;
  const prefs = value as Record<string, unknown>;
  return typeof prefs.sfx === 'boolean' && typeof prefs.music === 'boolean' && typeof prefs.haptic === 'boolean';
}

export function readSoundPreference(userId: string, storage: HolidayStorage | null): SoundPrefs {
  if (!storage) return { ...DEFAULT_SOUND_PREFS };
  try {
    const raw = storage.getItem(soundStorageKey(userId));
    if (!raw) return { ...DEFAULT_SOUND_PREFS };
    const parsed: unknown = JSON.parse(raw);
    return isSoundPrefs(parsed) ? parsed : { ...DEFAULT_SOUND_PREFS };
  } catch {
    return { ...DEFAULT_SOUND_PREFS };
  }
}

export function writeSoundPreference(
  userId: string,
  prefs: SoundPrefs,
  storage: HolidayStorage | null,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(soundStorageKey(userId), JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function shouldPlaySfx(prefs: SoundPrefs, isVisible: boolean): boolean {
  return prefs.sfx && isVisible;
}

export function shouldPlayMusic(prefs: SoundPrefs, isVisible: boolean): boolean {
  return prefs.music && isVisible;
}

function getSfx(kind: HolidaySfx): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  const existing = sfxEls.get(kind);
  if (existing) return existing;
  const audio = new Audio(SFX_SRC[kind]);
  audio.preload = 'auto';
  sfxEls.set(kind, audio);
  return audio;
}

export function playHolidaySfx(kind: HolidaySfx, prefs: SoundPrefs, isVisible: boolean): void {
  if (!shouldPlaySfx(prefs, isVisible)) return;
  try {
    const audio = getSfx(kind);
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  } catch {
    // сбой звука не должен ломать игру
  }
}

export function stopHolidaySfx(): void {
  for (const audio of sfxEls.values()) {
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // игнор
    }
  }
}

export function stopHolidaySfxKind(kind: HolidaySfx): void {
  const audio = sfxEls.get(kind);
  if (!audio) return;
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // игнор
  }
}

export function syncHolidayMusic(prefs: SoundPrefs, isVisible: boolean): void {
  if (typeof Audio === 'undefined') return;
  try {
    if (!shouldPlayMusic(prefs, isVisible)) {
      if (musicEl) {
        musicEl.pause();
      }
      return;
    }
    if (!musicEl) {
      musicEl = new Audio(MUSIC_SRC);
      musicEl.loop = true;
      musicEl.preload = 'auto';
    }
    void musicEl.play().catch(() => {});
  } catch {
    // сбой фона не должен ломать игру
  }
}

export function stopHolidayAudio(): void {
  stopHolidaySfx();
  try {
    musicEl?.pause();
  } catch {
    // игнор
  }
}
