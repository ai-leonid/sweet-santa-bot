'use client';

import { useState } from 'react';
import { Check, Lock, Sparkles, Trophy } from 'lucide-react';
import {
  canOpenSecretsGallery,
  foundSecretCount,
  listAchievementStates,
  listSecretCards,
} from '@/lib/holiday/achievements';
import type { SecretId } from '@/lib/holiday/progress';
import { useHoliday } from '@/components/providers/holiday-provider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export function AchievementsDialog() {
  const [open, setOpen] = useState(false);
  const [openedSecret, setOpenedSecret] = useState<SecretId | null>(null);
  const { progress } = useHoliday();
  if (!canOpenSecretsGallery(progress)) return null;

  const cards = listSecretCards(progress);
  const awards = listAchievementStates(progress);
  const found = foundSecretCount(progress);
  const unlockedAwards = awards.filter((award) => award.unlocked).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setOpenedSecret(null);
      }}
    >
      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-full"
        onClick={() => setOpen(true)}
      >
        <Sparkles className="mr-2 h-4 w-4" />
        Новогодние секреты
      </Button>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Новогодние секреты</DialogTitle>
          <DialogDescription>
            Это коллекция праздничных пасхалок. Они не влияют на игру и жеребьевку.
            Ищи их на главной и в лобби, а потом возвращайся сюда.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">Найдено {found} из 10</p>
        <ul className="grid gap-2">
          {cards.map((card) => {
            const expanded = openedSecret === card.id;
            if (!card.found) {
              return (
                <li
                  key={card.id}
                  className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
                >
                  <p className="text-xs font-medium uppercase tracking-wide">Еще не найден</p>
                  <p className="mt-1">{card.title}</p>
                </li>
              );
            }

            return (
              <li key={card.id}>
                <button
                  type="button"
                  className={cn(
                    'min-h-11 w-full rounded-md border border-[var(--holiday-gold)] bg-card px-3 py-2 text-left text-sm',
                    expanded && 'bg-accent',
                  )}
                  aria-expanded={expanded}
                  onClick={() => setOpenedSecret(expanded ? null : card.id)}
                >
                  <span className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[var(--holiday-pine)]" />
                    <span className="font-medium">{card.title}</span>
                    <span className="ml-auto text-xs text-muted-foreground">Найден</span>
                  </span>
                  {expanded && card.reveal ? (
                    <span className="mt-2 block text-sm text-muted-foreground">{card.reveal}</span>
                  ) : (
                    <span className="mt-1 block text-xs text-muted-foreground">Нажми, чтобы вспомнить, как нашел</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="space-y-2 pt-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--holiday-gold)]" />
            <p className="text-sm font-medium">Достижения</p>
            <p className="ml-auto text-xs text-muted-foreground">{unlockedAwards} из {awards.length}</p>
          </div>
          <ul className="grid gap-2">
            {awards.map((award) => (
              <li
                key={award.id}
                className={cn(
                  'rounded-md border px-3 py-2 text-sm',
                  award.unlocked
                    ? 'border-[var(--holiday-gold)] bg-card'
                    : 'border-border bg-muted/30 text-muted-foreground',
                )}
              >
                <span className="flex items-center gap-2">
                  {award.unlocked ? (
                    <Trophy className="h-4 w-4 text-[var(--holiday-gold)]" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  <span className={award.unlocked ? 'font-medium' : ''}>{award.title}</span>
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {award.unlocked ? 'Получено' : award.hint}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
