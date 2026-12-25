'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useTelegram } from '@/components/providers/telegram-provider';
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
};

const HolidayContext = createContext<HolidayContextValue>({
  colorScheme: 'light',
  motionPreference: 'full',
  resolvedMotion: 'off',
  settingsReady: false,
  setMotionPreference: () => {},
});

export const useHoliday = () => useContext(HolidayContext);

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

export function HolidayProvider({ children }: { children: ReactNode }) {
  const { user, webApp, isLoading } = useTelegram();
  const [colorScheme, setColorScheme] = useState<ColorScheme>('light');
  const [motionPreference, setMotionPreferenceState] = useState<MotionMode>('full');
  const [settingsReady, setSettingsReady] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const userId = user?.id ?? null;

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
    setSettingsReady(false);

    if (isLoading) return;

    if (!userId) {
      setSettingsReady(true);
      return;
    }

    setMotionPreferenceState(readMotionPreference(userId, getBrowserStorage()));
    setSettingsReady(true);
  }, [isLoading, userId]);

  const resolvedMotion = settingsReady
    ? resolveMotion(motionPreference, prefersReducedMotion, isVisible)
    : 'off';

  useEffect(() => {
    document.documentElement.dataset.motion = resolvedMotion;
  }, [resolvedMotion]);

  const setMotionPreference = useCallback((mode: MotionMode) => {
    setMotionPreferenceState(mode);
    if (!userId) return;
    writeMotionPreference(userId, mode, getBrowserStorage());
  }, [userId]);

  const value = useMemo(
    () => ({
      colorScheme,
      motionPreference,
      resolvedMotion,
      settingsReady,
      setMotionPreference,
    }),
    [colorScheme, motionPreference, resolvedMotion, settingsReady, setMotionPreference],
  );

  return <HolidayContext.Provider value={value}>{children}</HolidayContext.Provider>;
}
