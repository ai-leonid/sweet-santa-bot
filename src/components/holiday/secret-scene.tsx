'use client';

import { useState } from 'react';
import { secretSceneText } from '@/lib/holiday/copy';
import type { OccupantKind, SecretsOverlay, TitleSecretKey } from '@/lib/holiday/secrets';
import { useHoliday } from '@/components/providers/holiday-provider';
import { useTelegram } from '@/components/providers/telegram-provider';
import styles from './secret-scene.module.css';

const OCCUPANT_LABEL: Record<OccupantKind, string> = {
  sleigh: 'Сани Санты',
  'golden-flake': 'Золотая снежинка',
  cookie: 'Печенье для Санты',
  mandarin: 'Спрятанный мандарин',
  deer: 'Спящий олень',
};

type ArtKind = OccupantKind | 'santa' | 'blizzard' | 'snowman';

function overlayArt({ id, titleKey }: SecretsOverlay): ArtKind | null {
  if (id === 'title' && titleKey === 'snowman') return 'snowman';
  if (id === 'title' && titleKey === 'ho-ho-ho') return 'santa';
  if (id === 'title' || id === 'calendar' || id === 'disco' || id === 'postcard') return null;
  return id;
}

function SecretArt({ kind }: { kind: ArtKind }) {
  return (
    <span className={styles.art} data-kind={kind} aria-hidden="true">
      {kind === 'blizzard' || kind === 'golden-flake' ? (
        <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle} 18 18)`}
              d="M18 18V3.2 M18 7.2 14.2 4.6 M18 7.2 21.8 4.6 M18 11.4 15.1 9.6 M18 11.4 20.9 9.6"
            />
          ))}
          <circle cx="18" cy="18" r="1.35" fill="currentColor" stroke="none" />
        </svg>
      ) : (
        <img src={`/holiday/${kind}.svg`} alt="" draggable={false} />
      )}
      <i />
      <i />
    </span>
  );
}

function HeaderSecretButton({ kind }: { kind: 'blizzard' | 'santa' }) {
  const { tapSecret, secrets } = useHoliday();
  const [tap, setTap] = useState(0);
  const active = secrets.overlay?.id === kind;

  return (
    <button
      type="button"
      className={`${styles.slotBtn} ${active ? styles.active : ''}`}
      aria-label={kind === 'blizzard' ? 'Снежинка у заголовка' : 'Санта в шапке'}
      onClick={() => {
        if (!active) setTap((value) => value + 1);
        tapSecret(kind);
      }}
    >
      <span key={tap} className={tap ? styles.tapped : undefined}>
        <SecretArt kind={kind} />
      </span>
    </button>
  );
}

function OccupantButton({
  kind,
  appearanceId,
  eating,
}: {
  kind: OccupantKind;
  appearanceId: string;
  eating?: boolean;
}) {
  const { collectSecret } = useHoliday();

  return (
    <button
      type="button"
      className={`${styles.slotBtn} ${eating ? styles.active : styles.waiting}`}
      aria-label={OCCUPANT_LABEL[kind]}
      disabled={eating}
      onClick={() => collectSecret(appearanceId)}
    >
      <SecretArt kind={kind} />
      {kind === 'cookie' && eating ? (
        <span className={styles.bites} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}
    </button>
  );
}

export function HeaderSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;

  return (
    <div className={styles.headerSlot}>
      <HeaderSecretButton kind="blizzard" />
      <HeaderSecretButton kind="santa" />
      {occupant && occupant.kind !== 'cookie' ? (
        <OccupantButton key={occupant.appearanceId} kind={occupant.kind} appearanceId={occupant.appearanceId} />
      ) : null}
    </div>
  );
}

export function TreeSecretSlot() {
  const { secrets } = useHoliday();
  const occupant = secrets.occupant;
  const show = occupant && (occupant.kind === 'cookie' || occupant.kind === 'mandarin');

  if (!show || !occupant) return null;

  return (
    <div className={styles.treeSlot}>
      <OccupantButton
        kind={occupant.kind}
        appearanceId={occupant.appearanceId}
        eating={occupant.eating}
      />
    </div>
  );
}

export function SecretScene() {
  const { secrets, resolvedMotion, closeSecretOverlay } = useHoliday();
  const { user } = useTelegram();
  const overlay = secrets.overlay;
  if (!overlay) return null;

  const art = overlayArt(overlay);
  const blizzardStill = overlay.id === 'blizzard' && resolvedMotion !== 'full';
  const titleKey = overlay.titleKey as TitleSecretKey | null | undefined;
  const calendarStill = overlay.id === 'calendar' && resolvedMotion === 'off';
  const salute = overlay.id === 'calendar' && overlay.calendarKind === 'salute' && resolvedMotion === 'full';

  return (
    <div
      className={`${styles.overlay} ${overlay.id === 'santa' ? styles.santaPeek : ''} ${blizzardStill || calendarStill ? styles.snowCard : ''} ${salute ? styles.salute : ''} ${overlay.fading ? styles.overlayEnding : ''}`}
      role="status"
    >
      {salute ? (
        <div className={styles.saluteSparks} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      ) : null}
      {overlay.id === 'calendar' && overlay.calendarKind === 'christmas' ? (
        <span className={styles.overlayArt} aria-hidden="true">*</span>
      ) : null}
      {art ? (
        <div className={`${styles.overlayArt} ${styles.active}`}>
          <SecretArt kind={art} />
        </div>
      ) : null}
      <p className="text-sm">{secretSceneText({
        id: overlay.id,
        titleKey,
        calendarKind: overlay.calendarKind,
        firstName: user?.firstName,
      })}</p>
      <button
        type="button"
        className="mt-2 min-h-11 text-sm underline"
        onClick={closeSecretOverlay}
      >
        Закрыть
      </button>
    </div>
  );
}
