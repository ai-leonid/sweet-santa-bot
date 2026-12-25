'use client';

import { Sparkles } from 'lucide-react';
import { useHoliday } from '@/components/providers/holiday-provider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select';
import { isMotionMode, type MotionMode } from '@/lib/holiday/motion';

const MOTION_OPTIONS: Array<{ id: MotionMode; label: string }> = [
  { id: 'full', label: 'Все эффекты' },
  { id: 'light', label: 'Меньше эффектов' },
  { id: 'off', label: 'Без движения' },
];

export function EffectSettings() {
  const { motionPreference, setMotionPreference, settingsReady } = useHoliday();
  const currentLabel = MOTION_OPTIONS.find((option) => option.id === motionPreference)?.label ?? 'Эффекты';

  return (
    <Select
      value={settingsReady ? motionPreference : undefined}
      disabled={!settingsReady}
      onValueChange={(value) => {
        if (isMotionMode(value)) setMotionPreference(value);
      }}
    >
      <SelectTrigger
        size="sm"
        className="size-9 min-h-9 w-9 justify-center px-0 [&>svg:last-child]:hidden"
        aria-label={`Режим эффектов: ${currentLabel}`}
      >
        <Sparkles className="h-4 w-4" />
      </SelectTrigger>
      <SelectContent align="end" position="popper">
        {MOTION_OPTIONS.map((option) => (
          <SelectItem key={option.id} value={option.id}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
