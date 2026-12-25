'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useHoliday } from '@/components/providers/holiday-provider';
import {
  DRAW_SKIP_TEXT,
  pendingCaption,
  type DrawSceneState,
} from '@/lib/holiday/draw-scene';
import styles from './draw-scene.module.css';

const SPARKS = [
  { left: '18%', top: '28%' },
  { left: '32%', top: '18%' },
  { left: '50%', top: '12%' },
  { left: '66%', top: '20%' },
  { left: '80%', top: '30%' },
  { left: '42%', top: '36%' },
];

type DrawSceneProps = {
  state: DrawSceneState;
  skipVisual: boolean;
  onSkip: () => void;
};

function SackDrawing({ flying }: { flying: boolean }) {
  return (
    <svg className={styles.svg} viewBox="0 0 180 120" aria-hidden="true">
      {flying ? (
        <g className={styles.letters}>
          <rect x="28" y="18" width="22" height="14" rx="2" fill="var(--card)" stroke="var(--holiday-pine)" />
          <rect x="78" y="10" width="22" height="14" rx="2" fill="var(--card)" stroke="var(--holiday-cranberry)" />
          <rect x="124" y="20" width="22" height="14" rx="2" fill="var(--card)" stroke="var(--holiday-gold)" />
        </g>
      ) : null}
      <g className={styles.sack}>
        <path d="M58 48 h64 l10 18 v38 a16 16 0 0 1-16 16 H64 a16 16 0 0 1-16-16 V66 Z" fill="var(--holiday-cranberry)" />
        <path d="M70 48 c8-16 32-16 40 0" fill="none" stroke="var(--holiday-gold)" strokeWidth="4" />
        <circle cx="90" cy="82" r="6" fill="var(--holiday-gold)" />
      </g>
    </svg>
  );
}

export function DrawScene({ state, skipVisual, onSkip }: DrawSceneProps) {
  const { resolvedMotion } = useHoliday();
  const [elapsedMs, setElapsedMs] = useState(0);
  const showPending = state.phase === 'pending' || state.phase === 'checking';
  const hideVisual = skipVisual || resolvedMotion === 'off';
  const showFinale = state.showFinale && state.phase === 'success' && !hideVisual;

  useEffect(() => {
    if (!showPending) {
      setElapsedMs(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(timer);
  }, [showPending]);

  if (state.phase === 'idle' || state.phase === 'refresh-only') return null;

  const caption = showPending
    ? pendingCaption(elapsedMs)
    : state.message;

  return (
    <div className={styles.wrap}>
      <div className={styles.scene}>
        {hideVisual || (!showPending && !showFinale) ? null : (
          <SackDrawing flying={showPending && resolvedMotion === 'full'} />
        )}
        {showFinale ? (
          <div className={styles.confetti} aria-hidden="true">
            {SPARKS.map((spark, index) => (
              <span
                key={index}
                className={styles.spark}
                style={{ left: spark.left, top: spark.top, animationDelay: `${index * 0.05}s` }}
              />
            ))}
          </div>
        ) : null}
        {caption ? <p className={styles.caption}>{caption}</p> : null}
        {(showPending || showFinale) && !hideVisual ? (
          <Button type="button" variant="outline" className="min-h-11" onClick={onSkip}>
            {DRAW_SKIP_TEXT}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
