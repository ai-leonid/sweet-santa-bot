'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SecretScene } from '@/components/holiday/secret-scene';
import { useTelegram } from '@/components/providers/telegram-provider';
import { getHolidayProgress, saveHolidayProgress } from '@/app/actions/holiday';
import {
  getCalendarScene,
  getHolidaySeason,
  getSeasonDecor,
  type SeasonDecor,
} from '@/lib/holiday/calendar';
import {
  localDateKey,
  mergeHolidayProgress,
  readProgress,
  toHolidaySyncPayload,
  writeProgress,
  type HolidayProgress,
} from '@/lib/holiday/progress';
import {
  DEFAULT_SOUND_PREFS,
  fadeHolidaySfxKind,
  playHolidaySfx,
  readSoundPreference,
  sfxForSecretOverlay,
  stopHolidayAudio,
  stopHolidaySfx,
  stopHolidaySfxKind,
  syncHolidayMusic,
  writeSoundPreference,
  type HolidaySfx,
  type SoundPrefs,
} from '@/lib/holiday/sound';
import {
  SCENE_FADE_MS,
  createSecretsEngine,
  openSceneBlockers,
  reduceSecrets,
  type SceneBlockers,
  type SecretTapTarget,
  type SecretsEngineState,
  type SecretsEvent,
  type SecretsPage,
} from '@/lib/holiday/secrets';
import {
  readMotionPreference,
  resolveMotion,
  writeMotionPreference,
  type MotionMode,
  type MotionStorage,
} from '@/lib/holiday/motion';

type ColorScheme = 'light' | 'dark';

type HolidayContextValue = {
  colorScheme: ColorScheme;
  motionPreference: MotionMode;
  resolvedMotion: MotionMode;
  settingsReady: boolean;
  setMotionPreference: (mode: MotionMode) => void;
  progress: HolidayProgress;
  secrets: SecretsEngineState;
  setSecretsPage: (page: SecretsPage) => void;
  patchSecretsBlockers: (patch: Partial<SceneBlockers>) => void;
  collectSecret: (appearanceId?: string) => void;
  closeSecretOverlay: () => void;
  tapSecret: (target: SecretTapTarget, participantCount?: number) => void;
  noteCreatedTitle: (title: string) => void;
  seasonDecor: SeasonDecor;
  soundPrefs: SoundPrefs;
  setSoundPreference: (prefs: SoundPrefs) => void;
  playSfx: (kind: HolidaySfx) => void;
};

const DEFAULT_SEASON_DECOR: SeasonDecor = {
  autoSnow: true,
  goldLights: false,
  lightsIgnite: false,
  christmasStar: false,
};

const emptySecrets = createSecretsEngine();

const HolidayContext = createContext<HolidayContextValue>({
  colorScheme: 'light',
  motionPreference: 'full',
  resolvedMotion: 'off',
  settingsReady: false,
  setMotionPreference: () => {},
  progress: emptySecrets.progress,
  secrets: emptySecrets,
  setSecretsPage: () => {},
  patchSecretsBlockers: () => {},
  collectSecret: () => {},
  closeSecretOverlay: () => {},
  tapSecret: () => {},
  noteCreatedTitle: () => {},
  seasonDecor: DEFAULT_SEASON_DECOR,
  soundPrefs: DEFAULT_SOUND_PREFS,
  setSoundPreference: () => {},
  playSfx: () => {},
});

export const useHoliday = () => useContext(HolidayContext);

export function useSecretsPage(page: SecretsPage) {
  const { setSecretsPage, secrets } = useHoliday();

  useEffect(() => {
    // после сброса движка при входе страница должна зарегистрироваться снова
    if (!secrets.userId) return;
    setSecretsPage(page);
    return () => setSecretsPage('none');
  }, [page, secrets.userId, setSecretsPage]);
}

function getBrowserStorage(): MotionStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function applyColorScheme(scheme: ColorScheme) {
  document.documentElement.classList.toggle('dark', scheme === 'dark');
}

function detectDomBlockers(): Pick<SceneBlockers, 'isFormOpen' | 'isTyping'> {
  const active = document.activeElement;
  const isTyping = active instanceof HTMLElement
    && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
  return {
    isFormOpen: Boolean(document.querySelector('[role="dialog"]')),
    isTyping,
  };
}

export function HolidayProvider({ children }: { children: ReactNode }) {
  const { user, webApp, isLoading } = useTelegram();
  const [colorScheme, setColorScheme] = useState<ColorScheme>('light');
  const [motionPreference, setMotionPreferenceState] = useState<MotionMode>('full');
  const [settingsReady, setSettingsReady] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [secrets, setSecrets] = useState<SecretsEngineState>(createSecretsEngine);
  const [seasonDecor, setSeasonDecor] = useState<SeasonDecor>(DEFAULT_SEASON_DECOR);
  const [soundPrefs, setSoundPrefs] = useState<SoundPrefs>(DEFAULT_SOUND_PREFS);
  const userId = user?.id ?? null;
  const secretsRef = useRef(secrets);
  const pageBlockersRef = useRef<Partial<SceneBlockers>>({});
  const randomStartedRef = useRef(false);
  const cookieStartedRef = useRef(false);
  secretsRef.current = secrets;

  const commitSecrets = useCallback((event: SecretsEvent) => {
    setSecrets((current) => {
      const next = reduceSecrets(current, event).state;
      if (
        next.userId
        && JSON.stringify(next.progress) !== JSON.stringify(current.progress)
      ) {
        writeProgress(next.userId, next.progress, getBrowserStorage());
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const syncScheme = (scheme: ColorScheme) => {
      setColorScheme(scheme);
      applyColorScheme(scheme);
    };

    if (webApp) {
      syncScheme(webApp.colorScheme === 'dark' ? 'dark' : 'light');
      const onThemeChanged = () => {
        syncScheme(webApp.colorScheme === 'dark' ? 'dark' : 'light');
      };
      webApp.onEvent('themeChanged', onThemeChanged);
      return () => {
        webApp.offEvent('themeChanged', onThemeChanged);
      };
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    syncScheme(media.matches ? 'dark' : 'light');
    const onSystemTheme = () => {
      syncScheme(media.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', onSystemTheme);
    return () => media.removeEventListener('change', onSystemTheme);
  }, [webApp]);

  useEffect(() => {
    const motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setPrefersReducedMotion(motionMedia.matches);
    syncMotion();
    motionMedia.addEventListener('change', syncMotion);

    const syncVisible = () => setIsVisible(document.visibilityState === 'visible');
    syncVisible();
    document.addEventListener('visibilitychange', syncVisible);

    return () => {
      motionMedia.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', syncVisible);
    };
  }, []);

  useEffect(() => {
    if (!webApp) return;

    const onActivated = () => setIsVisible(true);
    const onDeactivated = () => setIsVisible(false);
    webApp.onEvent('activated', onActivated);
    webApp.onEvent('deactivated', onDeactivated);
    return () => {
      webApp.offEvent('activated', onActivated);
      webApp.offEvent('deactivated', onDeactivated);
    };
  }, [webApp]);

  useEffect(() => {
    // сначала сбрасываем прошлые настройки в памяти, потом читаем выбор текущего пользователя
    setMotionPreferenceState('full');
    setSoundPrefs(DEFAULT_SOUND_PREFS);
    setSettingsReady(false);
    randomStartedRef.current = false;
    cookieStartedRef.current = false;
    pageBlockersRef.current = {};
    setSecrets(createSecretsEngine());
    stopHolidayAudio();

    if (isLoading) return;

    if (!userId) {
      setSettingsReady(true);
      commitSecrets({
        type: 'auth',
        userId: null,
        now: Date.now(),
        progress: emptySecrets.progress,
      });
      return;
    }

    setMotionPreferenceState(readMotionPreference(userId, getBrowserStorage()));
    setSoundPrefs(readSoundPreference(userId, getBrowserStorage()));
    commitSecrets({
      type: 'auth',
      userId,
      now: Date.now(),
      today: localDateKey(new Date()),
      progress: readProgress(userId, getBrowserStorage()),
    });
    setSettingsReady(true);
  }, [commitSecrets, isLoading, userId]);

  const resolvedMotion = settingsReady
    ? resolveMotion(motionPreference, prefersReducedMotion, isVisible)
    : 'off';

  useEffect(() => {
    document.documentElement.dataset.motion = resolvedMotion;
  }, [resolvedMotion]);

  useEffect(() => {
    if (!userId) return;

    const syncBlockers = () => {
      const now = Date.now();
      if (!isVisible) {
        commitSecrets({ type: 'background', now });
        return;
      }

      const dom = detectDomBlockers();
      const page = pageBlockersRef.current;
      commitSecrets({
        type: 'blockers',
        now,
        blockers: {
          ...openSceneBlockers(),
          ...page,
          isFormOpen: Boolean(page.isFormOpen || dom.isFormOpen),
          isTyping: Boolean(page.isTyping || dom.isTyping),
          isDrawOrResult: Boolean(
            page.isDrawOrResult || document.querySelector('[data-gift-open="true"]'),
          ),
          isBackground: false,
        },
      });
    };

    const onActivity = () => {
      commitSecrets({ type: 'activity', now: Date.now() });
    };

    syncBlockers();
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    window.addEventListener('scroll', onActivity, true);
    document.addEventListener('focusin', syncBlockers);
    document.addEventListener('focusout', syncBlockers);

    const timer = window.setInterval(() => {
      const now = Date.now();
      syncBlockers();
      commitSecrets({ type: 'tick', now });

      const current = secretsRef.current;
      if (
        current.userId
        && current.page === 'home'
        && !current.randomDecided
        && !randomStartedRef.current
      ) {
        randomStartedRef.current = true;
        commitSecrets({ type: 'schedule-random', now, roll: Math.random() });
      }
      if (
        current.userId
        && current.page === 'lobby'
        && !current.cookieDecided
        && !cookieStartedRef.current
      ) {
        cookieStartedRef.current = true;
        commitSecrets({ type: 'schedule-cookie', now, roll: Math.random() });
      }

      const today = new Date();
      const scene = getCalendarScene(today);
      if (
        current.userId
        && scene
        && current.progress.lastCelebrationDate !== localDateKey(today)
      ) {
        commitSecrets({
          type: 'calendar-scene',
          now,
          kind: scene,
          dateKey: localDateKey(today),
        });
      }
    }, 250);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('scroll', onActivity, true);
      document.removeEventListener('focusin', syncBlockers);
      document.removeEventListener('focusout', syncBlockers);
    };
  }, [commitSecrets, isVisible, userId]);

  const setMotionPreference = useCallback((mode: MotionMode) => {
    setMotionPreferenceState(mode);
    if (!userId) return;
    writeMotionPreference(userId, mode, getBrowserStorage());
  }, [userId]);

  const setSecretsPage = useCallback((page: SecretsPage) => {
    // сессия редких сцен живет до смены пользователя, повторный заход на главную не крутит roll заново
    if (page !== 'lobby') cookieStartedRef.current = false;
    commitSecrets({ type: 'page', page, now: Date.now() });
  }, [commitSecrets]);

  const patchSecretsBlockers = useCallback((patch: Partial<SceneBlockers>) => {
    pageBlockersRef.current = { ...pageBlockersRef.current, ...patch };
  }, []);

  const collectSecret = useCallback((appearanceId?: string) => {
    commitSecrets({ type: 'collect', now: Date.now(), appearanceId });
    playHolidaySfx('bell', soundPrefs, isVisible);
  }, [commitSecrets, isVisible, soundPrefs]);

  const closeSecretOverlay = useCallback(() => {
    commitSecrets({ type: 'close-overlay', now: Date.now() });
  }, [commitSecrets]);

  const tapSecret = useCallback((target: SecretTapTarget, participantCount?: number) => {
    commitSecrets({ type: 'tap-secret', now: Date.now(), target, participantCount });
  }, [commitSecrets]);

  const noteCreatedTitle = useCallback((title: string) => {
    commitSecrets({ type: 'created-title', now: Date.now(), title });
  }, [commitSecrets]);

  const setSoundPreference = useCallback((prefs: SoundPrefs) => {
    setSoundPrefs(prefs);
    if (!userId) return;
    writeSoundPreference(userId, prefs, getBrowserStorage());
    if (!prefs.sfx) stopHolidaySfx();
    syncHolidayMusic(prefs, isVisible);
  }, [isVisible, userId]);

  const playSfx = useCallback((kind: HolidaySfx) => {
    playHolidaySfx(kind, soundPrefs, isVisible);
  }, [isVisible, soundPrefs]);

  useEffect(() => {
    const refreshSeason = () => setSeasonDecor(getSeasonDecor(new Date()));
    refreshSeason();
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshSeason();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [secrets.progress.lastCelebrationDate]);

  useEffect(() => {
    if (!settingsReady) return;
    syncHolidayMusic(soundPrefs, isVisible);
    if (!isVisible) stopHolidaySfx();
  }, [isVisible, settingsReady, soundPrefs]);

  const overlaySfxRef = useRef<HolidaySfx | null>(null);

  useEffect(() => {
    const kind = sfxForSecretOverlay(secrets.overlay?.id);
    if (!kind) {
      if (overlaySfxRef.current) {
        // смех длиннее короткой сцены Санты, поэтому даем записи доиграть
        if (overlaySfxRef.current !== 'laugh') {
          stopHolidaySfxKind(overlaySfxRef.current);
        }
        overlaySfxRef.current = null;
      }
      return;
    }

    overlaySfxRef.current = kind;
    if (secrets.overlay?.fading) {
      fadeHolidaySfxKind(kind, SCENE_FADE_MS);
      return;
    }
    playHolidaySfx(kind, soundPrefs, isVisible);
  }, [isVisible, secrets.overlay?.fading, secrets.overlay?.id, soundPrefs]);

  useEffect(() => {
    if (!userId || !webApp?.initData) return;
    let cancelled = false;

    const pull = async () => {
      try {
        const remote = await getHolidayProgress(webApp.initData, getHolidaySeason(new Date()));
        if (cancelled || !remote.success || !remote.progress) return;
        const local = readProgress(userId, getBrowserStorage());
        const merged = mergeHolidayProgress(local, {
          ...local,
          found: remote.progress.found,
          mandarins: remote.progress.mandarins,
        });
        writeProgress(userId, merged, getBrowserStorage());
        commitSecrets({ type: 'sync-progress', now: Date.now(), progress: merged });
        await saveHolidayProgress(webApp.initData, getHolidaySeason(new Date()), toHolidaySyncPayload(merged));
      } catch {
        // синхронизация не должна блокировать игру
      }
    };

    void pull();
    return () => {
      cancelled = true;
    };
  }, [commitSecrets, userId, webApp]);

  useEffect(() => {
    if (!userId || !webApp?.initData || !settingsReady) return;
    const timer = window.setTimeout(() => {
      void saveHolidayProgress(
        webApp.initData,
        getHolidaySeason(new Date()),
        toHolidaySyncPayload(secrets.progress),
      ).catch(() => {});
    }, 700);
    return () => window.clearTimeout(timer);
  }, [secrets.progress, settingsReady, userId, webApp]);

  const value = useMemo(
    () => ({
      colorScheme,
      motionPreference,
      resolvedMotion,
      settingsReady,
      setMotionPreference,
      progress: secrets.progress,
      secrets,
      setSecretsPage,
      patchSecretsBlockers,
      collectSecret,
      closeSecretOverlay,
      tapSecret,
      noteCreatedTitle,
      seasonDecor,
      soundPrefs,
      setSoundPreference,
      playSfx,
    }),
    [
      closeSecretOverlay,
      collectSecret,
      noteCreatedTitle,
      tapSecret,
      colorScheme,
      motionPreference,
      patchSecretsBlockers,
      playSfx,
      resolvedMotion,
      seasonDecor,
      secrets,
      setMotionPreference,
      setSecretsPage,
      setSoundPreference,
      settingsReady,
      soundPrefs,
    ],
  );

  return (
    <HolidayContext.Provider value={value}>
      {children}
      <SecretScene />
    </HolidayContext.Provider>
  );
}
