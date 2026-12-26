import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatParticipantsCount, gameStatusLabel, giftVariantIndex } from '@/lib/holiday/game-style';
import { cn } from '@/lib/utils';
import { Users } from 'lucide-react';

const RIBBON_CLASS = [
  'bg-holiday-cranberry',
  'bg-holiday-pine',
  'bg-holiday-gold',
  'bg-holiday-ribbon',
] as const;

type GameGiftCardProps = {
  title: string;
  status: string;
  participantsCount: number;
  gameId: string;
  animateRibbon?: boolean;
  archived?: boolean;
};

export function GameGiftCard({
  title,
  status,
  participantsCount,
  gameId,
  animateRibbon = false,
  archived = false,
}: GameGiftCardProps) {
  const variant = giftVariantIndex(gameId);
  const isCompleted = status === 'COMPLETED';

  return (
    <Card className="relative overflow-hidden pt-5">
      <span
        className={cn(
          'absolute inset-x-0 top-0 h-2',
          RIBBON_CLASS[variant],
          animateRibbon && 'origin-left animate-in slide-in-from-left duration-500',
        )}
        aria-hidden="true"
      />
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-2">
        <CardTitle className="break-words rounded-md bg-secondary px-2 py-1 text-lg font-medium">
          {title}
        </CardTitle>
        {archived ? (
          <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-xs text-secondary-foreground">
            В архиве
          </span>
        ) : isCompleted ? (
          <span className="shrink-0 rounded-full bg-holiday-gold/20 px-2 py-1 text-xs font-medium text-foreground">
            Печать Санты
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-secondary px-2 py-1 text-xs text-secondary-foreground">
            {gameStatusLabel(status)}
          </span>
        )}
      </CardHeader>
      <CardContent>
        <div className="flex items-center text-sm text-muted-foreground">
          <Users className="mr-1 h-4 w-4" />
          {formatParticipantsCount(participantsCount)}
        </div>
        {isCompleted ? (
          <p className="mt-2 text-xs text-muted-foreground">{gameStatusLabel(status)}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
