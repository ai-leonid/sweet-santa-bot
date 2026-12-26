'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { LobbyParticipant } from '@/lib/game-access';
import { getParticipantResult } from '@/app/actions/draw';
import { useTelegram } from '@/components/providers/telegram-provider';
import { Gift, Loader2 } from 'lucide-react';
import {
  GIFT_HIDE_LABEL,
  createGiftViewState,
  offlineGiftConfirmText,
  offlineGiftLine,
  reduceGiftView,
  shouldRenderReceiverName,
  type GiftViewState,
} from '@/lib/holiday/result-gift';

interface ResultsViewProps {
  gameId: string;
  participant: LobbyParticipant;
}

export function ResultsView({ gameId, participant }: ResultsViewProps) {
  const { webApp, user } = useTelegram();
  const [view, setView] = useState<GiftViewState>(createGiftViewState);
  const requestIdRef = useRef(0);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    requestIdRef.current += 1;
    setView(createGiftViewState());
  }, [gameId, participant.id, user?.id]);

  useEffect(() => {
    const hideIfBackground = () => {
      if (document.visibilityState !== 'visible') {
        setView((current) => reduceGiftView(current, { type: 'background' }).state);
      }
    };
    document.addEventListener('visibilitychange', hideIfBackground);
    return () => document.removeEventListener('visibilitychange', hideIfBackground);
  }, []);

  const confirmReveal = () => {
    if (!window.confirm(offlineGiftConfirmText(participant.name))) return;
    void handleReveal();
  };

  const handleReveal = async () => {
    const started = reduceGiftView(viewRef.current, { type: 'open' });
    setView(started.state);
    if (started.effect !== 'fetch-result') return;
    if (!webApp?.initData) {
      setView(reduceGiftView(started.state, { type: 'failure' }).state);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    try {
      const result = await getParticipantResult(webApp.initData, gameId, participant.id);
      if (requestId !== requestIdRef.current) return;
      const receiverName = result.receiver?.name;
      if (result.success && receiverName) {
        setView((current) => reduceGiftView(current, { type: 'success', receiverName }).state);
      } else {
        setView((current) => reduceGiftView(current, { type: 'failure' }).state);
      }
    } catch {
      if (requestId !== requestIdRef.current) return;
      setView((current) => reduceGiftView(current, { type: 'failure' }).state);
    }
  };

  const isOpen = shouldRenderReceiverName(view);

  return (
    <div className="w-full" data-gift-open={isOpen ? 'true' : undefined}>
      {isOpen ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full justify-between"
          onClick={() => setView((current) => reduceGiftView(current, { type: 'hide' }).state)}
        >
          <span className="flex items-center gap-2">
            <Gift className="h-4 w-4" />
            {GIFT_HIDE_LABEL}
          </span>
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 h-auto w-full justify-between whitespace-normal py-2 text-left"
          onClick={confirmReveal}
          disabled={view.phase === 'loading'}
        >
          <span className="flex min-w-0 items-center gap-2">
            <Gift className="h-4 w-4 shrink-0" />
            <span className="break-words">{`Результат для ${participant.name}`}</span>
          </span>
          {view.phase === 'loading' ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : null}
        </Button>
      )}

      {isOpen && view.receiverName ? (
        <div className="mt-2 rounded-lg border bg-muted/50 p-3 text-center">
          <p className="text-sm text-muted-foreground">{offlineGiftLine(participant.name)}</p>
          <p className="text-lg font-bold break-words">{view.receiverName}</p>
        </div>
      ) : null}

      {view.message ? (
        <p className="mt-2 text-xs text-destructive">{view.message}</p>
      ) : null}
    </div>
  );
}
