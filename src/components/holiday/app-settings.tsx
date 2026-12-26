'use client';

import { useState } from 'react';
import { Archive, Loader2, Settings } from 'lucide-react';
import { useHoliday } from '@/components/providers/holiday-provider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { MotionMode } from '@/lib/holiday/motion';
import { cn } from '@/lib/utils';

const MOTION_OPTIONS: Array<{ id: MotionMode; label: string }> = [
  { id: 'full', label: 'Все эффекты' },
  { id: 'light', label: 'Меньше эффектов' },
  { id: 'off', label: 'Без движения' },
];

type AppSettingsProps = {
  archiveAction?: {
    archived: boolean;
    busy: boolean;
    onToggle: () => void;
  };
};

export function AppSettings({ archiveAction }: AppSettingsProps) {
  const [open, setOpen] = useState(false);
  const { motionPreference, setMotionPreference, settingsReady, soundPrefs, setSoundPreference } = useHoliday();
  const currentLabel = MOTION_OPTIONS.find((option) => option.id === motionPreference)?.label ?? 'Эффекты';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        className="min-h-11 min-w-11"
        aria-label={`Настройки, режим эффектов: ${currentLabel}`}
        onClick={() => setOpen(true)}
      >
        <Settings className="h-4 w-4" />
      </Button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Настройки</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Визуальные эффекты</p>
            <div className="grid gap-2">
              {MOTION_OPTIONS.map((option) => (
                <Button
                  key={option.id}
                  type="button"
                  variant={motionPreference === option.id ? 'default' : 'outline'}
                  className={cn('min-h-11 w-full justify-start')}
                  disabled={!settingsReady}
                  onClick={() => setMotionPreference(option.id)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Звук и вибрация</p>
            <Button
              type="button"
              variant={soundPrefs.sfx ? 'default' : 'outline'}
              className="min-h-11 w-full justify-start"
              disabled={!settingsReady}
              onClick={() => setSoundPreference({ ...soundPrefs, sfx: !soundPrefs.sfx })}
            >
              {soundPrefs.sfx ? 'Звуковые эффекты: вкл' : 'Звуковые эффекты: выкл'}
            </Button>
            <Button
              type="button"
              variant={soundPrefs.music ? 'default' : 'outline'}
              className="min-h-11 w-full justify-start"
              disabled={!settingsReady}
              onClick={() => setSoundPreference({ ...soundPrefs, music: !soundPrefs.music })}
            >
              {soundPrefs.music ? 'Фоновая музыка: вкл' : 'Фоновая музыка: выкл'}
            </Button>
            <Button
              type="button"
              variant={soundPrefs.haptic ? 'default' : 'outline'}
              className="min-h-11 w-full justify-start"
              disabled={!settingsReady}
              onClick={() => setSoundPreference({ ...soundPrefs, haptic: !soundPrefs.haptic })}
            >
              {soundPrefs.haptic ? 'Вибрация: вкл' : 'Вибрация: выкл'}
            </Button>
          </div>
          {archiveAction ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full"
              disabled={archiveAction.busy}
              onClick={() => {
                archiveAction.onToggle();
                setOpen(false);
              }}
            >
              {archiveAction.busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Archive className="mr-2 h-4 w-4" />}
              {archiveAction.archived ? 'Вернуть из архива' : 'В архив'}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
