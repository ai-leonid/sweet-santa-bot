'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useTelegram } from '@/components/providers/telegram-provider';
import { useHoliday } from '@/components/providers/holiday-provider';
import { getParticipantResult } from '@/app/actions/draw';
import type { LobbyParticipant } from '@/lib/game-access';
import {
  GIFT_HIDE_LABEL,
  GIFT_OPEN_LABEL,
  GIFT_OWN_CONFIRM,
  GIFT_OWN_LINE,
  GIFT_SECRET_LINE,
  createGiftViewState,
  reduceGiftView,
  shouldRenderReceiverName,
  type GiftViewState,
} from '@/lib/holiday/result-gift';
import { playSuccessHaptic } from '@/lib/holiday/haptic';
import styles from './result-gift.module.css';

type ResultGiftProps = {
  gameId: string;
  participant: LobbyParticipant;
};

function GiftDrawing({ open }: { open: boolean }) {
  return (
    <svg className={styles.svg} viewBox="0 -8 160 140" aria-hidden="true">
      <rect x="28" y="52" width="104" height="64" rx="8" fill="var(--holiday-cranberry)" />
      <rect className={open ? styles.ribbonOpen : undefined} x="74" y="52" width="12" height="64" fill="var(--holiday-gold)" />
      <g className={`${styles.lid} ${open ? styles.lidOpen : ''}`}>
        <rect x="22" y="34" width="116" height="24" rx="6" fill="var(--holiday-pine)" />
        <rect x="74" y="34" width="12" height="24" fill="var(--holiday-gold)" />
        <path d="M80 36 C64 12 46 18 54 32 C58 40 72 40 80 36 Z" fill="var(--holiday-gold)" />
        <path d="M80 36 C96 12 114 18 106 32 C102 40 88 40 80 36 Z" fill="var(--holiday-gold)" />
        <ellipse cx="80" cy="36" rx="6" ry="5" fill="var(--holiday-cranberry)" />
      </g>
    </svg>
  );
}

export function ResultGift({ gameId, participant }: ResultGiftProps) {
  const { webApp, user } = useTelegram();
  const { resolvedMotion, soundPrefs, playSfx } = useHoliday();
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

  useEffect(() => {
    if (!webApp) return;
    const onDeactivated = () => {
      setView((current) => reduceGiftView(current, { type: 'background' }).state);
    };
    webApp.onEvent('deactivated', onDeactivated);
    return () => {
      webApp.offEvent('deactivated', onDeactivated);
    };
  }, [webApp]);

  const confirmReveal = () => {
    if (!window.confirm(GIFT_OWN_CONFIRM)) return;
    void applyOpen();
  };

  const applyOpen = async () => {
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
        setView((current) => reduceGiftView(current, {
          type: 'success',
          receiverName,
        }).state);
      } else {
        setView((current) => reduceGiftView(current, { type: 'failure' }).state);
      }
    } catch {
      if (requestId !== requestIdRef.current) return;
      setView((current) => reduceGiftView(current, { type: 'failure' }).state);
    }
  };

  useEffect(() => {
    if (view.phase !== 'open' || view.hapticPlayed) return;
    if (resolvedMotion === 'off') {
      setView((current) => reduceGiftView(current, { type: 'haptic-played' }).state);
      return;
    }
    playSuccessHaptic(webApp, soundPrefs.haptic);
    playSfx('paper');
    setView((current) => reduceGiftView(current, { type: 'haptic-played' }).state);
  }, [playSfx, resolvedMotion, soundPrefs.haptic, view.hapticPlayed, view.phase, webApp]);

  const isOpen = shouldRenderReceiverName(view);
  const isLoading = view.phase === 'loading';

  return (
    <div className={styles.box} data-gift-open={isOpen ? 'true' : undefined}>
      <div className={styles.scene}>
        <GiftDrawing open={isOpen} />
        {isOpen && resolvedMotion === 'full' ? (
          <div className={styles.sparks} aria-hidden="true">
            <span className={styles.spark} style={{ left: '18%', top: '22%' }} />
            <span className={styles.spark} style={{ left: '78%', top: '18%' }} />
            <span className={styles.spark} style={{ left: '50%', top: '8%' }} />
          </div>
        ) : null}
      </div>

      {isOpen && view.receiverName ? (
        <div className={`${styles.postcard} ${styles.postcardOpen}`}>
          <p className="text-sm text-muted-foreground">{GIFT_OWN_LINE}</p>
          <p className="mt-1 text-xl font-bold break-words">{view.receiverName}</p>
          <p className="mt-2 text-sm text-muted-foreground">{GIFT_SECRET_LINE}</p>
        </div>
      ) : null}

      {view.message ? (
        <p className="text-sm text-destructive text-center">{view.message}</p>
      ) : null}

      {isOpen ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={() => setView((current) => reduceGiftView(current, { type: 'hide' }).state)}
        >
          {GIFT_HIDE_LABEL}
        </Button>
      ) : (
        <Button
          type="button"
          className="min-h-11 w-full"
          onClick={confirmReveal}
          disabled={isLoading}
        >
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {GIFT_OPEN_LABEL}
        </Button>
      )}
    </div>
  );
}
